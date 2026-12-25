// catalog/plant9.js — しょくぶつの ずかん画: はたけ・たんぼ（v0.27.1 で 足した 8種）。部品は plant.js、作り方は plant5.js と 同じ。
// やさいは、こどもが 知って いる「み・ね・いも」を 大きく 見せる。ねや いもは 土の 中を いっしょに 見せる 絵
// （サツマイモと 同じ。土は うすい 帯だけ）。みは くき・つるに つながった まま 描く。

import { PI, shape, stroke, disc, within, rgrad, lgrad, seeded, ell, resample } from '../draw.js';
import { TAU, place, tiltPts, leaf, stalk, petals, soilShadow } from './plant.js';

// たくさんの みじかい 線を 1つの パスで 描く（毛・すじを 1本ずつ stroke すると おそい）
function lines(ctx, segs, color, w) {
  ctx.beginPath();
  for (const [a, b] of segs) {
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// たくさんの 小さな 多角形を 1つの パスで ぬる（いぼ・あな・しずく）
function polys(ctx, list, fill, edge = null, w = 0.3) {
  ctx.beginPath();
  for (const p of list) {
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

// 小さな だ円の 点（(x, y) 中心、a = むき）
function grain(x, y, rx, ry, a = 0) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [[1, 0], [0.5, 0.87], [-0.5, 0.87], [-1, 0], [-0.5, -0.87], [0.5, -0.87]].map(([u, v]) => [x + u * rx * c - v * ry * s, y + u * rx * s + v * ry * c]);
}

// くき・つるの 毛（りんかくから 外へ みじかい 線）
function hairs(ctx, S, step, len, color, seed) {
  const q = seeded(seed);
  const segs = [];
  for (let i = 1; i < S.c.length - 1; i += step) {
    for (const edge of [S.up, S.down]) {
      const [cx, cy] = S.c[i];
      const [ex, ey] = edge[i];
      const d = Math.hypot(ex - cx, ey - cy) || 1;
      const l = len * (0.6 + q() * 0.7);
      segs.push([[ex, ey], [ex + ((ex - cx) / d) * l + (q() - 0.5) * 0.6, ey + ((ey - cy) / d) * l - 0.3]]);
    }
  }
  lines(ctx, segs, color, 0.28);
}

// 土の 線（うすい 帯。上と 下を 分ける ためだけ。けしきは 描かない）
function soilBand(ctx, x0, x1, y, color = 'rgba(150,112,72,0.42)', h = 3.2) {
  const top = [];
  const bot = [];
  for (let i = 0; i <= 16; i++) {
    const x = x0 + (i / 16) * (x1 - x0);
    top.push([x, y + Math.sin(i * 1.7) * 0.7]);
    bot.push([x, y + h + Math.sin(i * 2.3 + 1) * 0.9]);
  }
  shape(ctx, [...top, ...bot.reverse()], color);
}

// 2色の 線（ふち → 中）。ほそい え・つるに 使う
function twig(ctx, pts, edge, fill, w) {
  stroke(ctx, pts, edge, w);
  stroke(ctx, pts, fill, w * 0.58);
}

// 光は 左上から: はばの 方向の グラデーションを、あかるい ほうが 上（左）に なる むきで 作る
function across(ctx, a, b, stops) {
  const up = a[0] + a[1] <= b[0] + b[1];
  return lgrad(ctx, up ? a[0] : b[0], up ? a[1] : b[1], up ? b[0] : a[0], up ? b[1] : a[1], stops);
}

// まきひげ（ばねの ように まく）。(x, y) から ang の むきへ。はじめは まっすぐ、先で くるくる
function tendril(ctx, x, y, ang, len, coils, r, color = '#5a8a3a', w = 0.7) {
  const pts = [];
  const n = 14 + coils * 12;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const k = Math.max(0, (t - 0.3) / 0.7);
    const phi = k * coils * TAU;
    const rr = r * Math.min(1, k * 3) * (1 - k * 0.35);
    pts.push([t * len + rr * (Math.cos(phi) - 1) * 0.7, rr * Math.sin(phi)]);
  }
  stroke(ctx, place(pts, x, y, ang), color, w);
}

// てのひらの 形の は（ウリの なかま）。(x, y) = えが つく くぼみ、ang = まんなかの 先の むき、R = 大きさ。
// dirs・lens = でっぱりの むき（まんなか = 0）と 長さ。sharp = でっぱりの 先を とがらせる（キュウリ）、notch = くぼみの ふかさ
function palmLeaf(ctx, x, y, ang, R, { dirs, lens, notch = 0.66, sharp = true, half = 0.2, shoulder = 0.8, tone, edge = '#2a5424', vein = 'rgba(222,236,196,0.65)', seed = 1 }) {
  const q = seeded(seed);
  const pol = (th, r) => [Math.cos(th) * r * R, Math.sin(th) * r * R];
  const out = [[R * 0.03, 0, 1]];
  const tips = [];
  for (let k = 0; k < dirs.length; k++) {
    const th = dirs[k] + (q() - 0.5) * 0.06;
    const l = lens[k] * (0.95 + q() * 0.1);
    if (k === 0) out.push(pol(th - half * 1.5, l * 0.5));
    out.push(pol(th - half, l * shoulder));
    const tip = pol(th, l);
    out.push(sharp ? [tip[0], tip[1], 1] : tip);
    tips.push(pol(th, l * 0.93));
    out.push(pol(th + half, l * shoulder));
    if (k < dirs.length - 1) out.push(pol((th + dirs[k + 1]) / 2, notch * Math.min(l, lens[k + 1])));
    else out.push(pol(th + half * 1.5, l * 0.5));
  }
  const P = (pts) => place(pts, x, y, ang);
  const pts = P(out);
  const [a, b] = P([[R * 0.3, -R * 0.7], [R * 0.3, R * 0.7]]);
  shape(ctx, pts, across(ctx, a, b, tone), edge, 0.5);
  within(ctx, pts, () => {
    const segs = [];
    for (const t of tips) {
      segs.push(P([[R * 0.03, 0], t]));
      // えだ分かれの 脈
      for (const f of [0.45, 0.7]) for (const sg of [-1, 1]) segs.push(P([[t[0] * f, t[1] * f], [t[0] * (f + 0.16) - sg * t[1] * 0.16, t[1] * (f + 0.16) + sg * t[0] * 0.16]]));
    }
    lines(ctx, segs, vein, 0.5);
  });
  return P;
}

// きいろい 花（ウリの なかま。5つに 分かれた ラッパの 形）。うしろに みどりの がく
function gourdFlower(ctx, x, y, r, rot, squash, tilt) {
  petals(ctx, x, y, 5, r * 1.02, r * 0.26, { rot: rot + TAU / 10, squash, tilt, fill: '#6aa446', edge: '#2a5424', edgeW: 0.3, opts: { pos: 0.35, tip: 1, base: 0.5 } });
  petals(ctx, x, y, 5, r, r * 1.02, {
    rot, squash, tilt, r0: r * 0.08,
    fill: rgrad(ctx, x, y, r * 1.05, ['#ee9a14', '#f6c21e', '#fad83a', '#fbe266']),
    edge: 'rgba(170,112,0,0.85)', edgeW: 0.4, opts: { pos: 0.58, base: 0.5 }, vein: 'rgba(200,130,0,0.5)',
  });
  shape(ctx, ell(x, y, r * 0.2, r * 0.2 * squash, 12, tilt), '#e08a10', 'rgba(140,84,0,0.8)', 0.3);
}

// ---------- ナス ----------
// こい むらさきの くきに、ふちが ゆるく なみうつ 大きな は（脈も むらさき）。みは つやつやの こい むらさきで、
// 下が ふくらんだ ながい たまご形。へたは むらさきがかった とがった 片。花は うすむらさきの ほし形で 下を むく

function eggplantLeaf(ctx, x, y, ang, len, w, far, seed) {
  const q = seeded(seed);
  const n = 9;
  const prof = (t) => (t < 0.4 ? Math.sin(((t / 0.4) * PI) / 2) ** 0.8 : Math.cos((((t - 0.4) / 0.6) * PI) / 2) ** 0.75);
  const side = (sg) => {
    const out = [];
    for (let i = 1; i < n; i++) {
      const t = i / n;
      out.push([len * t, sg * (w / 2) * prof(t) * (1 + (i % 2 ? 0.1 : -0.08) + (q() - 0.5) * 0.07)]);
    }
    return out;
  };
  const P = (pts) => place(pts, x, y, ang);
  const out = P([[0, 0, 1], ...side(-1), [len, 0, 1], ...side(1).reverse()]);
  const [a, b] = P([[len * 0.45, -w * 0.5], [len * 0.45, w * 0.5]]);
  shape(ctx, out, across(ctx, a, b, far ? ['#5f8e48', '#4a7a3c', '#3a6834'] : ['#86b85a', '#5f9a44', '#447c38']), '#2c4f2a', 0.5);
  within(ctx, out, () => {
    const v = far ? 'rgba(110,70,120,0.5)' : 'rgba(118,72,134,0.75)';
    stroke(ctx, P([[0, 0], [len * 0.5, 0], [len * 0.96, 0]]), v, 0.9);
    const segs = [];
    for (let i = 1; i <= 5; i++) {
      const t = 0.1 + i * 0.14;
      for (const sg of [-1, 1]) segs.push(P([[len * t, 0], [len * (t + 0.16), sg * (w / 2) * prof(t + 0.12) * 0.9]]));
    }
    lines(ctx, segs, v, 0.5);
  });
}

// み 1つ。top = へたの つけね、ang = のびる むき、L = 長さ、W = いちばん ふとい はば、bend = そり
function eggplantFruit(ctx, top, ang, L, W, bend, seed) {
  const q = seeded(seed);
  const prof = [[0, 0.34], [0.08, 0.5], [0.24, 0.66], [0.46, 0.86], [0.68, 1], [0.86, 0.9], [0.96, 0.56]];
  const yMid = (t) => bend * L * t * t;
  const up = prof.map(([t, h]) => [L * t, yMid(t) - (W / 2) * h]);
  const down = prof.map(([t, h]) => [L * t, yMid(t) + (W / 2) * h]).reverse();
  const P = (pts) => place(pts, top[0], top[1], ang);
  const body = P([...up, [L, yMid(1)], ...down]);
  const [a, b] = P([[L * 0.6, -W * 0.5], [L * 0.6, W * 0.5]]);
  shape(ctx, body, across(ctx, a, b, ['#8a5cae', '#4e2870', '#2c1444', '#1c0a2c']), '#16081f', 0.55);
  within(ctx, body, () => {
    // つや（光が たてに ながく うつる）
    const lit = a[0] + a[1] <= b[0] + b[1] ? -1 : 1;
    stroke(ctx, P([[L * 0.3, yMid(0.3) + lit * W * 0.2], [L * 0.55, yMid(0.55) + lit * W * 0.31], [L * 0.8, yMid(0.8) + lit * W * 0.3]]), 'rgba(255,255,255,0.5)', W * 0.1);
    stroke(ctx, P([[L * 0.86, yMid(0.86) + lit * W * 0.24], [L * 0.92, yMid(0.92) + lit * W * 0.16]]), 'rgba(255,255,255,0.42)', W * 0.07);
  });
  // へた（みの 上に かぶさる。先が とがった 片に 分かれる）
  const cap = [[-1.4, -W * 0.16], [L * 0.1, -W * 0.33]];
  const tips = [-0.82, -0.42, 0, 0.42, 0.82];
  tips.forEach((v, i) => {
    const reach = L * (0.25 + (1 - Math.abs(v)) * 0.06 + q() * 0.03);
    cap.push([reach, v * W * 0.36 + yMid(0.26), 1]);
    if (i < tips.length - 1) cap.push([L * 0.15, (v + 0.21) * W * 0.36, 1]);
  });
  cap.push([L * 0.1, W * 0.33], [-1.4, W * 0.16]);
  shape(ctx, P(cap), across(ctx, a, b, ['#9a8aa6', '#66507a', '#44305a']), '#22122c', 0.45);
}

// 花（うすむらさきの ほし形。まんなかに きいろい つつ。ななめ下を むく）
function eggplantFlower(ctx, x, y, r, rot, squash, tilt) {
  petals(ctx, x, y, 6, r * 0.98, r * 0.3, { rot: rot + TAU / 12, squash, tilt, fill: '#6a5a7c', edge: '#2a1a34', edgeW: 0.3, opts: { pos: 0.35, tip: 1, base: 0.6 } });
  petals(ctx, x, y, 6, r, r * 0.86, {
    rot, squash, tilt, r0: r * 0.04,
    fill: rgrad(ctx, x, y, r * 1.05, ['#b494dc', '#cdb6ea', '#e2d4f4']),
    edge: 'rgba(110,80,150,0.9)', edgeW: 0.4, opts: { pos: 0.5, tip: 1, base: 0.8 }, vein: 'rgba(140,100,180,0.6)',
  });
  const a = tilt + PI / 2;
  shape(ctx, place([[0, -r * 0.2], [r * 0.3, -r * 0.2], [r * 0.56, 0], [r * 0.3, r * 0.2], [0, r * 0.2]], x, y, a), lgrad(ctx, x - r * 0.2, y, x + r * 0.2, y, ['#f8d83a', '#e0a010']), 'rgba(140,96,0,0.85)', 0.3);
}

const eggplant = {
  group: 'nightshade', level: 1, similar: ['tomato', 'potato', 'akebiVine', 'figTree'],
  box: [-56, -66, 60, 62],
  draw(ctx) {
    const G = 56;
    soilShadow(ctx, -26, 26, G + 2.4, 2.8);
    const stemFill = ['#7a5a8a', '#3e2a4e'];
    const stemEdge = '#22122c';
    // むこうの は（まんなか上）
    eggplantLeaf(ctx, 2, -22, -1.45, 34, 23, true, 911);
    // くきと えだ
    stalk(ctx, [[1, -10], [14, -18], [26, -24]], [3, 2.4, 1.6], stemFill, stemEdge, 0.45, 18);
    stalk(ctx, [[-2, G], [-3, 30], [0, 4], [2, -22], [0, -38]], [5.2, 4.5, 3.8, 2.9, 1.8], stemFill, stemEdge, 0.5, 36);
    // 手前の は（上に 2まい、左右に 1まいずつ）
    eggplantLeaf(ctx, 0, -37, -2.3, 34, 23, false, 914);
    eggplantLeaf(ctx, 0, -37, -0.9, 33, 22, false, 915);
    eggplantLeaf(ctx, 1, -14, 3.02, 40, 27, false, 912);
    eggplantLeaf(ctx, 26, -24, -0.42, 35, 24, false, 916);
    // 花（右。えが たれて ななめ下を むく）
    twig(ctx, [[1, -3], [16, -8], [28, -2]], stemEdge, '#6a4a7a', 2);
    eggplantFlower(ctx, 31, 3, 11.5, 0.4, 0.84, -0.4);
    // み 2つ（ふとい えで たれさがる）
    twig(ctx, [[-1, 4], [-13, -3], [-22, 1]], stemEdge, '#5c3e6c', 3.2);
    eggplantFruit(ctx, [-22, 0], 1.75, 52, 24, 0.03, 921);
    twig(ctx, [[-2, 22], [10, 13], [19, 16]], stemEdge, '#5c3e6c', 3);
    eggplantFruit(ctx, [19, 15], 1.42, 44, 21, 0.05, 922);
  },
};

// ---------- ジャガイモ ----------
// 土の 上と 下を いっしょに 見せる 絵。上は はねの ように ならぶ は（大きな はの あいだに 小さな はが はさまる）と、
// 白〜うすむらさきの ほし形の 花。下は ほそい くき（ストロン）の 先が ふくらんだ まるい いも（うすい きつね色。くぼみ＝め）

// はね形の は 1まい（spine = えの 芯。もとから 先へ）
function potatoLeaf(ctx, spine, size, seed, far = false) {
  const q = seeded(seed);
  const c = resample(spine, 13);
  const fill = far ? ['#5a8e42', '#467a36', '#386a30'] : ['#78ae50', '#588f40', '#3f7634'];
  twig(ctx, c, '#3a6a2c', '#86b458', 1.6);
  const dirAt = (i) => Math.atan2(c[Math.min(12, i + 1)][1] - c[Math.max(0, i - 1)][1], c[Math.min(12, i + 1)][0] - c[Math.max(0, i - 1)][0]);
  const one = (i, sg, l) => {
    const a = dirAt(i) + sg * (1.0 + (q() - 0.5) * 0.3);
    leaf(ctx, c[i][0], c[i][1], a, l, l * (0.6 + q() * 0.08), { pos: 0.44, veins: 4, veinW: 0.45, round: 0.8, fill, edge: '#284e22', vein: 'rgba(206,232,170,0.5)', bend: sg * 0.05, flip: sg });
  };
  for (const i of [3, 6, 9]) for (const sg of [-1, 1]) one(i, sg, size * (0.2 + q() * 0.08));
  for (const [i, s] of [[4, 0.62], [7, 0.84], [10, 0.88]]) for (const sg of [-1, 1]) one(i, sg, size * s * (0.92 + q() * 0.16));
  leaf(ctx, c[12][0], c[12][1], dirAt(12), size * 1.05, size * 0.68, { pos: 0.44, veins: 5, veinW: 0.45, round: 0.8, fill, edge: '#284e22', vein: 'rgba(206,232,170,0.5)' });
}

// 花（ほし形の 5まいが つながった 形。白に うすい むらさき。まんなかに きいろい つつ）
function potatoFlower(ctx, x, y, r, rot, squash, tilt) {
  petals(ctx, x, y, 5, r, r * 1.02, {
    rot, squash, tilt, r0: r * 0.02,
    fill: rgrad(ctx, x, y, r * 1.05, ['#d9c8f0', '#f0e8fa', '#ffffff']),
    edge: 'rgba(126,110,160,0.9)', edgeW: 0.4, opts: { pos: 0.5, tip: 1, base: 0.9 }, vein: 'rgba(170,140,210,0.6)',
  });
  const a = tilt + PI / 2;
  shape(ctx, place([[0, -r * 0.2], [r * 0.3, -r * 0.2], [r * 0.52, 0], [r * 0.3, r * 0.2], [0, r * 0.2]], x, y, a + PI), lgrad(ctx, x - r * 0.2, y, x + r * 0.2, y, ['#f8d83a', '#e0a010']), 'rgba(140,96,0,0.85)', 0.3);
}

// いも 1こ（まるい だえん。ひょうめんに くぼみ＝め）
function potatoTuber(ctx, x, y, rx, ry, rot, seed) {
  const q = seeded(seed);
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    const k = 1 + (q() - 0.5) * 0.1 + 0.05 * Math.sin(a * 3 + seed);
    pts.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k]);
  }
  const body = place(pts, x, y, rot);
  shape(ctx, body, rgrad(ctx, x - rx * 0.35, y - ry * 0.4, Math.max(rx, ry) * 1.5, ['#f6e4b0', '#e6c88c', '#c8a468', '#a88450']), '#7c5c34', 0.55);
  within(ctx, body, () => {
    const eyes = [];
    const dots = [];
    for (let i = 0; i < 5; i++) {
      const a = q() * TAU;
      const rr = 0.25 + q() * 0.5;
      const ex = x + Math.cos(a) * rx * rr;
      const ey = y + Math.sin(a) * ry * rr;
      eyes.push([[ex - 1.5, ey - 0.4], [ex + 1.5, ey + 0.2]]);
    }
    for (let i = 0; i < 16; i++) dots.push(grain(x + (q() - 0.5) * rx * 1.6, y + (q() - 0.5) * ry * 1.6, 0.35, 0.35));
    polys(ctx, dots, 'rgba(120,84,40,0.4)');
    lines(ctx, eyes, 'rgba(110,72,34,0.7)', 0.6);
  });
}

const potato = {
  group: 'nightshade', level: 2, similar: ['sweetPotato', 'peanut', 'eggplant', 'kiwifruit', 'taro'],
  box: [-62, -62, 62, 58],
  draw(ctx) {
    const q = seeded(931);
    soilBand(ctx, -60, 60, 0.4);
    // ---- 土の 下: ほそい ね、ストロン（いもを つなぐ ほそい くき）、いも
    const base = [0, 3];
    const roots = [];
    for (const [x1, y1, x2, y2] of [[-10, 10, -22, 8], [8, 10, 22, 6], [-4, 14, -10, 26], [6, 16, 4, 30], [-16, 6, -30, 4], [16, 5, 34, 10], [1, 20, -2, 34]]) {
      roots.push([base, [x1, y1]], [[x1, y1], [x2 + q() * 2, y2 + q() * 2]]);
    }
    lines(ctx, roots, 'rgba(150,116,84,0.8)', 0.5);
    const tubers = [
      // [x, y, rx, ry, むき, ストロンの とちゅう]
      [-40, 22, 15, 11.5, 0.25, [-18, 9]],
      [-14, 41, 17, 13, -0.15, [-6, 18]],
      [20, 27, 17.5, 13.5, 0.2, [8, 10]],
      [43, 42, 13.5, 10.5, -0.3, [24, 44]],
      [-3, 16, 7.5, 6, 0.1, [-1, 8]],
    ];
    for (const [x, y, rx, , , mid] of tubers) {
      const end = [x + (x < 0 ? rx * 0.7 : -rx * 0.7), y - 4];
      twig(ctx, [base, mid, end], '#8a6a48', '#d8c8a0', 1.5);
    }
    twig(ctx, [[20, 27], [30, 40], [43, 42]], '#8a6a48', '#d8c8a0', 1.4);
    for (const [x, y, rx, ry, rot] of [tubers[4], tubers[0], tubers[3], tubers[2], tubers[1]]) potatoTuber(ctx, x, y, rx, ry, rot, 940 + Math.round(x));

    // ---- 土の 上: くき 3本と はね形の は、てっぺんに 花
    const green = ['#9cbc62', '#5f8c3c'];
    const edge = '#365a26';
    potatoLeaf(ctx, [[-6, -22], [-22, -36], [-40, -34]], 15, 951, true);
    potatoLeaf(ctx, [[8, -18], [26, -34], [44, -36]], 15, 952, true);
    stalk(ctx, [[-1, 2], [-8, -12], [-18, -28], [-26, -40]], [4, 3.4, 2.6, 1.6], green, edge, 0.45, 24);
    stalk(ctx, [[1, 2], [10, -12], [18, -26], [22, -34]], [4, 3.4, 2.6, 1.6], green, edge, 0.45, 24);
    stalk(ctx, [[0, 2], [0, -16], [2, -34], [2, -44]], [4.4, 3.6, 2.8, 1.8], green, edge, 0.45, 24);
    potatoLeaf(ctx, [[-8, -11], [-26, -12], [-45, -6]], 16, 953);
    potatoLeaf(ctx, [[10, -11], [28, -8], [46, -12]], 16, 954);
    potatoLeaf(ctx, [[-26, -40], [-34, -50], [-46, -52]], 11, 955);
    potatoLeaf(ctx, [[22, -34], [32, -46], [46, -52]], 12.5, 956);
    // 花の ふさ（まんなかの くきの 先）
    for (const [x, y] of [[-8, -54], [2, -56], [12, -51]]) twig(ctx, [[2, -43], [(x + 2) / 2, -50], [x, y]], edge, '#8ab456', 1.2);
    potatoFlower(ctx, -9, -53, 7, 0.3, 0.86, -0.3);
    potatoFlower(ctx, 13, -50, 7, 1.0, 0.86, 0.3);
    potatoFlower(ctx, 2, -55, 8, -0.2, 1, 0);
  },
};

// ---------- キュウリ ----------
// ささえの ぼうに つるが のぼる。はは てのひら形で かどが とがる。まきひげは ばねの ように まく。
// 花は きいろ（5つに 分かれる）。みは ほそながい みどりで、ひょうめんに いぼ。先の ほうは 色が うすい

// み 1本。pts = へたの がわ → 先、W = ふとさ、wither = 先に しおれた 花が のこる
function cucumberFruit(ctx, pts, W, seed, wither) {
  const q = seeded(seed);
  const S = stalk(ctx, pts, [W * 0.62, W * 0.92, W, W, W * 0.94, W * 0.7], '#3c7a32', '#1f4a22', 0.55, 30);
  const [a, b] = [S.up[15], S.down[15]];
  within(ctx, S.outline, () => {
    shape(ctx, S.outline, across(ctx, a, b, ['#78b454', '#3f8236', '#2c642c', '#204e26']));
    // 先の ほうは うすい きみどり
    const tip = S.c[29];
    ctx.fillStyle = rgrad(ctx, tip[0], tip[1], W * 2.2, ['rgba(214,232,140,0.85)', 'rgba(190,220,120,0.4)', 'rgba(170,210,110,0)']);
    ctx.fillRect(tip[0] - W * 3, tip[1] - W * 3, W * 6, W * 6);
    // たての うすい すじ
    const mid = [];
    for (let i = 2; i < 27; i++) mid.push([S.up[i][0] + (S.down[i][0] - S.up[i][0]) * 0.3, S.up[i][1] + (S.down[i][1] - S.up[i][1]) * 0.3]);
    stroke(ctx, mid, 'rgba(210,240,180,0.28)', W * 0.13);
    // いぼ（小さな つぶ。ならびを ふぞろいに）
    const bumps = [];
    const lights = [];
    for (let i = 2; i < 28; i++) {
      for (let k = 0; k < 2; k++) {
        const f = 0.12 + q() * 0.76;
        const x = S.up[i][0] + (S.down[i][0] - S.up[i][0]) * f + (q() - 0.5);
        const y = S.up[i][1] + (S.down[i][1] - S.up[i][1]) * f + (q() - 0.5);
        bumps.push(grain(x, y, 0.62, 0.62));
        lights.push(grain(x - 0.22, y - 0.22, 0.28, 0.28));
      }
    }
    polys(ctx, bumps, 'rgba(24,60,28,0.6)');
    polys(ctx, lights, 'rgba(220,244,190,0.75)');
  });
  shape(ctx, S.outline, null, '#1f4a22', 0.55);
  // ふちから 出る いぼの とげ
  const spikes = [];
  for (let i = 3; i < 27; i += 2) for (const e of [S.up, S.down]) {
    const d = Math.hypot(e[i][0] - S.c[i][0], e[i][1] - S.c[i][1]) || 1;
    spikes.push([e[i], [e[i][0] + ((e[i][0] - S.c[i][0]) / d) * 0.9, e[i][1] + ((e[i][1] - S.c[i][1]) / d) * 0.9]]);
  }
  lines(ctx, spikes, '#1f4a22', 0.5);
  if (wither) {
    const t = S.c[29];
    const dir = Math.atan2(t[1] - S.c[26][1], t[0] - S.c[26][0]);
    shape(ctx, place([[0, -1.2], [3, -2.6], [6.4, -1.8], [5.2, 0], [6.6, 2], [3, 2.4], [0, 1.2]], t[0], t[1], dir), '#c89a3c', '#7a5a1c', 0.35);
  }
  return S;
}

const CUKE_LEAF = { dirs: [-2.25, -1.15, 0, 1.15, 2.25], lens: [0.74, 0.92, 1, 0.92, 0.74], notch: 0.84, sharp: true, half: 0.3, shoulder: 0.84 };

const cucumber = {
  group: 'gourd', level: 1, similar: ['watermelon', 'pumpkin', 'grapeVine', 'bellPepper', 'okra'],
  box: [-58, -68, 58, 66],
  draw(ctx) {
    const G = 60;
    soilShadow(ctx, -16, 18, G + 2.4, 2.6);
    // ささえの ぼう
    stalk(ctx, [[-5, G + 1], [-4, 0], [-5, -66]], [2.6, 2.4, 2.2], ['#dcc890', '#b09a5e'], '#7a6a3c', 0.4, 12);
    const near = ['#86bc54', '#5c9a40', '#3f7c34'];
    const far = ['#5c9442', '#487e38', '#3a6c30'];
    const vineEdge = '#2f5a26';
    const petiole = (a, b) => twig(ctx, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 2], b], vineEdge, '#8ab858', 1.9);
    // むこうの は
    petiole([-3, 24], [-24, 16]);
    palmLeaf(ctx, -24, 16, 2.75, 23, { ...CUKE_LEAF, tone: far, seed: 961 });
    petiole([-2, -30], [16, -40]);
    palmLeaf(ctx, 16, -40, -0.5, 22, { ...CUKE_LEAF, tone: far, seed: 962 });
    // つる（ぼうに そって のぼる。ぼうの 前と うしろを 行き来する ように ゆれる）
    const S = stalk(ctx, [[1, G], [-1, 40], [-8, 22], [-1, 6], [-8, -12], [-1, -30], [-8, -48], [-3, -62]], [3.2, 3, 2.8, 2.6, 2.3, 2, 1.6, 1], ['#9cc866', '#5f9440'], vineEdge, 0.45, 46);
    hairs(ctx, S, 2, 1, 'rgba(70,110,50,0.7)', 963);
    // まきひげ
    tendril(ctx, -6, -14, -2.6, 22, 3, 2.6);
    tendril(ctx, -2, 6, -0.1, 20, 3, 2.4);
    tendril(ctx, -4, -62, -2.1, 12, 2, 1.8);
    // 手前の は
    petiole([-7, -14], [-28, -30]);
    palmLeaf(ctx, -28, -30, -2.5, 27, { ...CUKE_LEAF, tone: near, seed: 964 });
    petiole([-2, 4], [24, -6]);
    palmLeaf(ctx, 24, -6, -0.45, 26, { ...CUKE_LEAF, tone: near, seed: 965 });
    // 花（きいろ）
    twig(ctx, [[-6, -48], [8, -56], [18, -56]], vineEdge, '#8ab858', 1.5);
    gourdFlower(ctx, 20, -56, 9.5, 0.3, 0.9, 0.2);
    // み 2本（たれさがる）
    twig(ctx, [[-2, 6], [6, 10], [12, 12]], vineEdge, '#6aa048', 2.4);
    cucumberFruit(ctx, [[12, 11], [16, 26], [22, 44], [32, 60]], 10.5, 966, false);
    twig(ctx, [[-7, 22], [-16, 22], [-22, 25]], vineEdge, '#6aa048', 2.2);
    cucumberFruit(ctx, [[-22, 24], [-27, 36], [-36, 48], [-48, 55]], 8.6, 967, true);
  },
};

// ---------- カボチャ ----------
// じめんを はう ふとい つる（毛が ある）。はは とても 大きく、まるっこく あさく 分かれる。花は 大きな きいろの ラッパ形。
// みは ひらたい まる形の こい みどりで、たての みぞが ふかい。うすい いろの まだら。えは コルクの ように かたい

const PUMPKIN_LEAF = { dirs: [-2.3, -1.15, 0, 1.15, 2.3], lens: [0.86, 0.96, 1, 0.96, 0.86], notch: 0.86, sharp: false, half: 0.34, shoulder: 0.92 };

const pumpkin = {
  group: 'gourd', level: 1, similar: ['watermelon', 'cucumber'],
  box: [-66, -52, 66, 50],
  draw(ctx) {
    const G = 42;
    soilShadow(ctx, -60, 62, G + 2.6, 3.4);
    const q = seeded(971);
    const vineFill = ['#9cc468', '#5c8c3c'];
    const vineEdge = '#2f5a26';
    const near = ['#7fb650', '#588f3e', '#3d7432'];
    const far = ['#5a8f42', '#467a36', '#386a30'];
    // むこうの は（右。みの うしろ）
    twig(ctx, [[46, 36], [50, 10], [48, -14]], vineEdge, '#8ab858', 2.6);
    palmLeaf(ctx, 48, -14, -1.35, 21, { ...PUMPKIN_LEAF, tone: far, seed: 972 });
    // つる（じめんを はう。みの うしろを 通る）
    const S = stalk(ctx, [[-64, 38], [-44, 40], [-22, 36], [0, 40], [24, 38], [46, 40], [64, 36]], [3, 4.2, 4.6, 4.6, 4.4, 3.6, 2], vineFill, vineEdge, 0.5, 44);
    hairs(ctx, S, 1, 1.3, 'rgba(70,110,50,0.75)', 973);
    tendril(ctx, -52, 39, -2.2, 16, 3, 2.2);
    tendril(ctx, 56, 38, -0.9, 14, 2, 2);

    // ---- み（ひらたい まる。たての みぞで ふさに 分かれる）
    const cx = 14, cy = 16, rx = 31, ry = 23;
    const body = ell(cx, cy, rx, ry, 36).map(([x, y]) => [x, y < cy ? cy + (y - cy) * 0.94 : y]);
    shape(ctx, body, rgrad(ctx, cx - rx * 0.35, cy - ry * 0.45, rx * 1.5, ['#5c9a52', '#2f6a38', '#1f4e2c', '#153a22']), '#0e2616', 0.6);
    within(ctx, body, () => {
      // ふさ ごとの まるみ（みぞの あいだを あかるく）と、みぞ
      const top = [cx - 1, cy - ry * 0.86];
      const bot = [cx + 1, cy + ry * 0.98];
      const ks = [-1.02, -0.74, -0.44, -0.14, 0.16, 0.46, 0.76, 1.03];
      const arc = (k) => {
        const pts = [];
        for (let i = 0; i <= 10; i++) {
          const t = i / 10;
          const s = Math.sin(t * PI);
          pts.push([top[0] + (bot[0] - top[0]) * t + k * rx * s ** 0.75, top[1] + (bot[1] - top[1]) * t]);
        }
        return pts;
      };
      for (let i = 0; i < ks.length - 1; i++) {
        const m = (ks[i] + ks[i + 1]) / 2 - 0.05;
        stroke(ctx, arc(m).slice(2, 9), 'rgba(140,196,120,0.28)', rx * 0.09);
      }
      for (const k of ks.slice(1, -1)) {
        stroke(ctx, arc(k), 'rgba(8,26,14,0.85)', 1.5);
        stroke(ctx, arc(k + 0.035), 'rgba(120,180,110,0.3)', 0.6);
      }
      // うすい いろの まだら（ふぞろいな 小さな しみ）
      const spots = [];
      for (let i = 0; i < 44; i++) {
        const a = q() * TAU;
        const r = Math.sqrt(q()) * 0.92;
        spots.push(grain(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, 0.6 + q() * 1.5, 0.4 + q() * 0.8, q() * PI));
      }
      polys(ctx, spots, 'rgba(176,206,138,0.55)');
      ctx.fillStyle = rgrad(ctx, cx - rx * 0.4, cy - ry * 0.5, rx * 0.5, ['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']);
      ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    });
    // え（コルクの ように かたい。みの 上から つるへ）
    const stemPts = [[cx - 1, cy - ry * 0.82], [cx - 5, cy - ry - 4], [cx - 14, cy - ry - 2], [cx - 20, cy - ry + 10]];
    const E = stalk(ctx, stemPts, [7, 5, 4.4, 4], ['#cdb884', '#8f7a4c'], '#5a4a28', 0.5, 16);
    const ridges = [];
    for (let i = 1; i < 14; i++) for (const f of [0.3, 0.7]) ridges.push([[E.up[i][0] + (E.down[i][0] - E.up[i][0]) * f, E.up[i][1] + (E.down[i][1] - E.up[i][1]) * f], [E.up[i + 1][0] + (E.down[i + 1][0] - E.up[i + 1][0]) * f, E.up[i + 1][1] + (E.down[i + 1][1] - E.up[i + 1][1]) * f]]);
    lines(ctx, ridges, 'rgba(80,62,30,0.6)', 0.45);
    twig(ctx, [[cx - 20, cy - ry + 9], [cx - 26, 20], [cx - 30, 36]], vineEdge, '#8ab858', 3);

    // ---- 手前の は（左。ふとい えで 立つ）と 花
    twig(ctx, [[-40, 38], [-44, 12], [-42, -12]], vineEdge, '#8ab858', 3);
    palmLeaf(ctx, -42, -12, -1.75, 27, { ...PUMPKIN_LEAF, tone: near, seed: 974 });
    twig(ctx, [[-20, 36], [-22, 14], [-20, 2]], vineEdge, '#8ab858', 2.6);
    palmLeaf(ctx, -20, 2, -1.2, 15, { ...PUMPKIN_LEAF, tone: near, seed: 975 });
    // 花（大きな きいろ。つるから 立つ えの 先）
    twig(ctx, [[-56, 38], [-60, 26], [-56, 16]], vineEdge, '#8ab858', 2.2);
    shape(ctx, [[-59, 18], [-60, 12], [-53, 11], [-52, 17]], '#6aa446', vineEdge, 0.4);
    gourdFlower(ctx, -56, 9, 9.5, -0.3, 0.8, -0.1);
  },
};

// ---------- スイカ ----------
// じめんを はう ほそい つる。はは はいいろがかった みどりで、はねの ように ふかく きれこむ（でっぱりは まるい）。
// みは 大きな まるで、みどりの 地に くろっぽい ぎざぎざの しまが えの ほうから おしりへ はしる

// ふかく きれこんだ は（まんなかの すじの 両がわに まるい でっぱりが 3つずつ、先に 1つ）
function melonLeaf(ctx, x, y, ang, L, W, far, seed) {
  const q = seeded(seed);
  const side = (sg) => {
    const out = [[L * 0.06, sg * W * 0.05]];
    const lobes = [[0.2, 0.74], [0.44, 1], [0.66, 0.78]];
    for (const [t, s] of lobes) {
      const h = (W / 2) * s * (0.92 + q() * 0.16);
      out.push([L * (t - 0.1), sg * W * 0.06]);
      out.push([L * (t - 0.07), sg * h * 0.5]);
      out.push([L * (t - 0.06), sg * h * 0.92]);
      out.push([L * (t + 0.02), sg * h]);
      out.push([L * (t + 0.08), sg * h * 0.8]);
      out.push([L * (t + 0.07), sg * h * 0.46]);
      out.push([L * (t + 0.11), sg * W * 0.07]);
    }
    out.push([L * 0.84, sg * W * 0.15], [L * 0.93, sg * W * 0.16]);
    return out;
  };
  const P = (pts) => place(pts, x, y, ang);
  const out = P([[0, 0, 1], ...side(-1), [L, 0], ...side(1).reverse()]);
  const [a, b] = P([[L * 0.45, -W * 0.5], [L * 0.45, W * 0.5]]);
  shape(ctx, out, across(ctx, a, b, far ? ['#6f9872', '#567f5e', '#456c50'] : ['#98c092', '#6f9f76', '#4f8260']), '#2c5438', 0.5);
  within(ctx, out, () => {
    const v = far ? 'rgba(214,232,210,0.45)' : 'rgba(232,244,226,0.75)';
    stroke(ctx, P([[0, 0], [L * 0.5, 0], [L * 0.95, 0]]), v, 0.8);
    const segs = [];
    for (const [t, s] of [[0.2, 0.74], [0.44, 1], [0.66, 0.78]]) for (const sg of [-1, 1]) segs.push(P([[L * (t - 0.08), 0], [L * (t + 0.01), sg * (W / 2) * s * 0.82]]));
    lines(ctx, segs, v, 0.5);
  });
}

const watermelon = {
  group: 'gourd', level: 1, similar: ['pumpkin', 'cucumber'],
  box: [-66, -50, 66, 50],
  draw(ctx) {
    const G = 43;
    soilShadow(ctx, -60, 62, G + 2.4, 3.4);
    const vineEdge = '#2f5a30';
    const vineFill = ['#9cc47a', '#5c8c4a'];
    // むこうの は（右上）
    twig(ctx, [[52, 37], [54, 14], [50, -8]], vineEdge, '#8ab868', 1.8);
    melonLeaf(ctx, 50, -8, -1.3, 34, 28, true, 981);
    // つる（みの うしろを 通る）
    const S = stalk(ctx, [[-64, 36], [-46, 40], [-26, 37], [-6, 40], [20, 38], [46, 40], [64, 37]], [1.6, 2.6, 3, 3, 2.8, 2.2, 1.2], vineFill, vineEdge, 0.45, 44);
    hairs(ctx, S, 2, 0.9, 'rgba(70,110,60,0.7)', 982);
    tendril(ctx, -34, 38, -2.0, 17, 3, 2.3, '#5a8a48');
    tendril(ctx, 58, 38, -0.7, 13, 2, 1.9, '#5a8a48');

    // ---- み（まる。えは 左上、しまは えから おしりへ）
    const cx = 16, cy = 12, R = 30.5;
    const body = ell(cx, cy, R, R * 0.985, 40);
    shape(ctx, body, rgrad(ctx, cx - R * 0.36, cy - R * 0.42, R * 1.5, ['#b2de88', '#74b658', '#4f9a46', '#3a7e3c']), '#16341c', 0.6);
    const pole = [cx - R * 0.56, cy - R * 0.66]; // えの つく ところ（ななめ上から 見る）
    const anti = [cx + R * 0.5, cy + R * 0.72];
    within(ctx, body, () => {
      const q = seeded(983);
      const ax = anti[0] - pole[0];
      const ay = anti[1] - pole[1];
      const len = Math.hypot(ax, ay);
      const nx = -ay / len;
      const ny = ax / len;
      // 経線（えから おしりへ ふくらむ 線）に そった ぎざぎざの 帯
      for (const k of [-1.0, -0.62, -0.24, 0.14, 0.52, 0.9]) { // しまは 地の みどりと 同じ くらいの はば（太すぎると 黒い みに うすい 線に 見える）
        const left = [];
        const right = [];
        const m = 13;
        for (let i = 0; i <= m; i++) {
          const t = i / m;
          const s = Math.sin(t * PI) ** 0.8;
          const bx = pole[0] + ax * t + nx * k * R * 0.92 * s;
          const by = pole[1] + ay * t + ny * k * R * 0.92 * s;
          const w = (0.5 + 1.9 * s) * (1 - Math.abs(k) * 0.3);
          const z = (i % 2 ? 1 : -0.3) * (1 + q() * 1.3) * s;
          left.push([bx - nx * (w + z), by - ny * (w + z), 1]);
          const z2 = (i % 2 ? -0.3 : 1) * (1 + q() * 1.3) * s;
          right.push([bx + nx * (w + z2), by + ny * (w + z2), 1]);
        }
        shape(ctx, [...left, ...right.reverse()], 'rgba(20,52,28,0.92)');
      }
      ctx.fillStyle = rgrad(ctx, cx - R * 0.4, cy - R * 0.46, R * 0.55, ['rgba(255,255,255,0.3)', 'rgba(255,255,255,0)']);
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    });
    shape(ctx, body, null, '#16341c', 0.6);
    // え（みの 左上から つるへ。つけねに くぼみ）
    disc(ctx, pole[0], pole[1], 2.2, '#2a5a2c', '#16341c', 0.4);
    twig(ctx, [pole, [pole[0] - 9, pole[1] - 7], [-22, 6], [-26, 36]], vineEdge, '#8ab868', 2.6);

    // ---- 手前の は（左）と 花
    twig(ctx, [[-46, 39], [-50, 18], [-46, -4]], vineEdge, '#8ab868', 2);
    melonLeaf(ctx, -46, -4, -1.75, 40, 32, false, 984);
    twig(ctx, [[-26, 12], [-22, -8], [-14, -22]], vineEdge, '#8ab868', 1.8);
    melonLeaf(ctx, -14, -22, -0.95, 26, 21, false, 985);
    // 花（小さな きいろ）
    twig(ctx, [[-58, 37], [-60, 28], [-58, 22]], vineEdge, '#8ab868', 1.4);
    gourdFlower(ctx, -58, 17, 6.5, 0.2, 0.85, 0);
  },
};

// ---------- ニンジン ----------
// 土の 上と 下を いっしょに 見せる 絵。上は こまかく 分かれた はねの ような は（ほそい えの 先に ふさふさ）、
// 下は オレンジいろの ながい ね（上が ふとく、下へ ほそく なる。よこむきの ほそい すじ。かたは すこし みどり）

// こまかく 分かれた は 1まい（spine = えの 芯。左右に 小さな はねが ならび、その はねも こまかく 分かれる）
function carrotLeaf(ctx, spine, size, seed, far) {
  const q = seeded(seed);
  const c = resample(spine, 19);
  twig(ctx, c, far ? '#3a6a2c' : '#3f7230', far ? '#6a9a4a' : '#8cc05a', 1.5);
  const segs = [];
  const fine = [];
  const dirAt = (i) => Math.atan2(c[Math.min(18, i + 1)][1] - c[Math.max(0, i - 1)][1], c[Math.min(18, i + 1)][0] - c[Math.max(0, i - 1)][0]);
  const pinna = (base, a, l) => {
    // 小さな はね: しんの 線と、そこから 出る みじかい 片
    const tip = [base[0] + Math.cos(a) * l, base[1] + Math.sin(a) * l];
    segs.push([base, tip]);
    for (let k = 1; k <= 4; k++) {
      const f = k / 5;
      const p = [base[0] + (tip[0] - base[0]) * f, base[1] + (tip[1] - base[1]) * f];
      for (const sg of [-1, 1]) {
        const aa = a + sg * (0.75 + q() * 0.3);
        const ll = l * (0.42 - f * 0.16) * (0.8 + q() * 0.4);
        fine.push([p, [p[0] + Math.cos(aa) * ll, p[1] + Math.sin(aa) * ll]]);
      }
    }
  };
  for (let i = 7; i <= 17; i += 2) {
    const s = size * (0.5 + 0.5 * Math.sin(((i - 5) / 13) * PI)) * (0.85 + q() * 0.3);
    for (const sg of [-1, 1]) pinna(c[i], dirAt(i) + sg * (0.95 + q() * 0.25), s);
  }
  pinna(c[18], dirAt(18), size * 0.8);
  lines(ctx, segs, far ? '#3f7632' : '#3f7a30', 1.5);
  lines(ctx, fine, far ? '#3f7632' : '#3f7a30', 1.5);
  lines(ctx, segs, far ? '#5c9644' : '#7cba50', 0.8);
  lines(ctx, fine, far ? '#5c9644' : '#7cba50', 0.8);
}

const carrot = {
  group: 'carrot', level: 1, similar: ['radish', 'onion', 'burdock'],
  box: [-44, -66, 44, 66],
  draw(ctx) {
    const q = seeded(991);
    const Y = -2; // 土の 線
    // ---- は（むこうの はを 先に）
    carrotLeaf(ctx, [[-2, -4], [-10, -26], [-24, -46], [-36, -52]], 9.5, 992, true);
    carrotLeaf(ctx, [[3, -4], [12, -28], [26, -44], [38, -46]], 9.5, 993, true);
    soilBand(ctx, -42, 42, Y);
    // ---- ね（オレンジ）
    const top = -5;
    const prof = [[0, 0.62], [0.03, 0.9], [0.1, 1], [0.24, 0.92], [0.42, 0.74], [0.6, 0.54], [0.78, 0.33], [0.92, 0.15]];
    const L = 66, W = 22;
    const xm = (t) => 2.4 * Math.sin(t * 2.2); // わずかに まがる
    const left = prof.map(([t, h]) => [xm(t) - (W / 2) * h, top + L * t]);
    const right = prof.map(([t, h]) => [xm(t) + (W / 2) * h, top + L * t]).reverse();
    const body = [...left, [xm(1), top + L], ...right];
    shape(ctx, body, lgrad(ctx, -W / 2, 0, W / 2, 0, ['#ffb054', '#f58a22', '#e26c12', '#bc520c']), '#8a3c08', 0.6);
    within(ctx, body, () => {
      // かたの みどり
      ctx.fillStyle = lgrad(ctx, 0, top - 1, 0, top + 6, ['rgba(120,160,70,0.85)', 'rgba(150,170,70,0)']);
      ctx.fillRect(-W, top - 2, W * 2, 9);
      // よこむきの すじ（左右から たがいちがいに。長さ ふぞろい）
      const rings = [];
      for (let i = 0; i < 17; i++) {
        const t = 0.08 + i * 0.05 + (q() - 0.5) * 0.02;
        const h = (W / 2) * (1 - t * 0.9);
        const y = top + L * t;
        const sg = i % 2 ? 1 : -1;
        const l = h * (0.35 + q() * 0.5);
        rings.push([[xm(t) + sg * h, y], [xm(t) + sg * (h - l), y + (q() - 0.5) * 0.8]]);
      }
      lines(ctx, rings, 'rgba(140,60,8,0.6)', 0.55);
      stroke(ctx, [[xm(0.1) - W * 0.22, top + L * 0.1], [xm(0.4) - W * 0.16, top + L * 0.4], [xm(0.7) - W * 0.08, top + L * 0.7]], 'rgba(255,226,170,0.4)', 2.2);
    });
    // ほそい ね
    const hair = [];
    for (const [t, sg] of [[0.3, -1], [0.44, 1], [0.58, -1], [0.7, 1], [0.84, -1]]) {
      const h = (W / 2) * (1 - t * 0.9) * 0.9;
      hair.push([[xm(t) + sg * h, top + L * t], [xm(t) + sg * (h + 5 + q() * 4), top + L * t + 2 + q() * 3]]);
    }
    hair.push([[xm(1), top + L - 1], [xm(1) + 1.4, top + L + 5.5]]);
    lines(ctx, hair, 'rgba(170,110,60,0.85)', 0.5);
    // ---- 手前の は（ねの かたから 出る）
    carrotLeaf(ctx, [[-4, -4], [-14, -20], [-30, -28], [-40, -26]], 8, 994, false);
    carrotLeaf(ctx, [[5, -4], [16, -18], [30, -24], [40, -20]], 8, 995, false);
    carrotLeaf(ctx, [[-1, -5], [-5, -30], [-10, -52], [-14, -62]], 10.5, 996, false);
    carrotLeaf(ctx, [[2, -5], [6, -30], [14, -50], [20, -60]], 10.5, 997, false);
    // はの つけね（みどりの かたまり）
    shape(ctx, [[-5, -3.4], [-3, -7], [3.4, -7], [5.6, -3.4], [3, -2.4], [-3, -2.4]], '#7aae4c', '#3f7230', 0.4);
  },
};

// ---------- ダイコン ----------
// 土の 上と 下を いっしょに 見せる 絵。はは 大きく、ふかく きれこむ（先の でっぱりが いちばん 大きい）。まんなかの すじは 白くて ふとい。
// ねは 白くて ふとく 長い。土から 出た かたは みどり。先は ほそい しっぽ。白い 背景でも 見える ように はいいろの かげと ふち

// は 1まい（spine = つけね → 先。左右に でっぱりが ならび、先に 大きな でっぱり）
function radishLeaf(ctx, spine, W, seed, far) {
  const q = seeded(seed);
  const n = 25;
  const c = resample(spine, n);
  const nor = (i) => {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  };
  const side = (sg) => {
    const out = [];
    // [芯の 位置, でっぱりの 高さ]: つけねの ほうは 小さく、先へ 大きく
    const lobes = [[5, 0.34], [9, 0.5], [13, 0.68], [17, 0.86]];
    out.push([c[2][0] + nor(2)[0] * sg * W * 0.05, c[2][1] + nor(2)[1] * sg * W * 0.05]);
    for (const [i, s] of lobes) {
      const h = (W / 2) * s * (0.9 + q() * 0.2);
      const at = (j, k) => [c[j][0] + nor(j)[0] * sg * k, c[j][1] + nor(j)[1] * sg * k];
      out.push(at(i - 2, W * 0.06));
      out.push(at(i - 1, h * 0.7));
      out.push(at(i, h));
      out.push(at(i + 1, h * 0.86));
      out.push(at(i + 1, h * 0.3));
    }
    // 先の 大きな でっぱり
    for (const [j, k] of [[19, 0.08], [20, 0.4], [21, 0.5], [22, 0.46], [23, 0.3]]) out.push([c[j][0] + nor(j)[0] * sg * W * k, c[j][1] + nor(j)[1] * sg * W * k]);
    return out;
  };
  const out = [[c[0][0], c[0][1], 1], ...side(1), c[n - 1], ...side(-1).reverse()];
  const a = [c[14][0] + nor(14)[0] * W * 0.5, c[14][1] + nor(14)[1] * W * 0.5];
  const b = [c[14][0] - nor(14)[0] * W * 0.5, c[14][1] - nor(14)[1] * W * 0.5];
  shape(ctx, out, across(ctx, a, b, far ? ['#5a9040', '#467c36', '#386c30'] : ['#84bc52', '#5c9a40', '#407c34']), '#2a5424', 0.5);
  within(ctx, out, () => {
    const segs = [];
    for (const i of [5, 9, 13, 17, 20]) for (const sg of [-1, 1]) segs.push([c[i - 2], [c[i][0] + nor(i)[0] * sg * W * 0.34, c[i][1] + nor(i)[1] * sg * W * 0.34]]);
    lines(ctx, segs, far ? 'rgba(210,230,190,0.4)' : 'rgba(226,240,204,0.65)', 0.5);
  });
  // 白くて ふとい まんなかの すじ（つけねが いちばん ふとい）
  const rib = stalk(ctx, c.slice(0, 22), [W * 0.17, W * 0.12, W * 0.07, W * 0.03], far ? ['#dfe6d2', '#b8c4a6'] : ['#fbfdf4', '#d4dcc2'], 'rgba(96,120,80,0.75)', 0.35, 20);
  return rib;
}

const radish = {
  group: 'cropMustard', level: 2, similar: ['carrot', 'onion', 'shepherdsPurse', 'turnip'],
  box: [-48, -66, 48, 66],
  draw(ctx) {
    const q = seeded(1001);
    const top = -20; // ねの いちばん 上（はの つけね）
    const Y = -6; // 土の 線（かたは 土の 上に 出る）
    // ---- むこうの は
    radishLeaf(ctx, [[-3, top], [-14, -36], [-30, -48], [-44, -46]], 20, 1002, true);
    radishLeaf(ctx, [[3, top], [14, -38], [30, -50], [44, -48]], 20, 1003, true);
    soilBand(ctx, -46, 46, Y);
    // ---- ね（白い。上は みどり）
    const L = 80, W = 25;
    const prof = [[0, 0.6], [0.03, 0.86], [0.1, 0.98], [0.3, 1], [0.52, 0.96], [0.7, 0.8], [0.82, 0.56], [0.9, 0.3], [0.95, 0.14]];
    const xm = (t) => -1.6 * Math.sin(t * 2.6);
    const left = prof.map(([t, h]) => [xm(t) - (W / 2) * h, top + L * t]);
    const right = prof.map(([t, h]) => [xm(t) + (W / 2) * h, top + L * t]).reverse();
    const tail = [xm(1) + 1.5, top + L + 4];
    const body = [...left, tail, ...right];
    shape(ctx, body, lgrad(ctx, -W / 2, 0, W / 2, 0, ['#ffffff', '#fbfbf4', '#e6e6da', '#c2c2b4']), '#77776a', 0.65);
    within(ctx, body, () => {
      // かたの みどり（土から 出た ところ）
      ctx.fillStyle = lgrad(ctx, 0, top, 0, Y + 6, ['rgba(126,176,84,0.95)', 'rgba(176,206,120,0.8)', 'rgba(210,226,170,0)']);
      ctx.fillRect(-W, top - 2, W * 2, Y + 8 - top);
      // 右がわの かげ（白い ねの まるみ）
      ctx.fillStyle = lgrad(ctx, W * 0.1, 0, W * 0.56, 0, ['rgba(120,120,104,0)', 'rgba(120,120,104,0.32)']);
      ctx.fillRect(0, top, W, L + 6);
      // よこむきの ほそい くぼみ
      const dents = [];
      for (let i = 0; i < 13; i++) {
        const t = 0.2 + i * 0.055 + (q() - 0.5) * 0.02;
        const sg = i % 2 ? 1 : -1;
        const x = xm(t) + sg * (W / 2) * (0.25 + q() * 0.5);
        dents.push([[x - 2.2, top + L * t], [x + 2.2, top + L * t + (q() - 0.5)]]);
      }
      lines(ctx, dents, 'rgba(120,120,104,0.5)', 0.5);
    });
    // ほそい ね（しっぽの まわり）
    const hair = [];
    for (const [t, sg] of [[0.62, -1], [0.74, 1], [0.84, -1], [0.92, 1]]) {
      const h = (W / 2) * (t < 0.7 ? 0.8 : t < 0.84 ? 0.52 : 0.26);
      hair.push([[xm(t) + sg * h, top + L * t], [xm(t) + sg * (h + 5 + q() * 3), top + L * t + 2 + q() * 2]]);
    }
    lines(ctx, hair, 'rgba(150,140,120,0.85)', 0.5);
    // ---- 手前の は（ねの 上から 出る）
    radishLeaf(ctx, [[-5, top + 1], [-18, -26], [-34, -26], [-45, -18]], 17, 1004, false);
    radishLeaf(ctx, [[5, top + 1], [18, -27], [34, -28], [45, -20]], 17, 1005, false);
    radishLeaf(ctx, [[-2, top], [-6, -40], [-12, -56], [-16, -64]], 21, 1006, false);
    radishLeaf(ctx, [[2, top], [7, -40], [14, -54], [20, -62]], 20, 1007, false);
    // はの つけね
    shape(ctx, [[-7, top + 2.5], [-5, top - 2.5], [5, top - 2.5], [7, top + 2.5], [3, top + 3.6], [-3, top + 3.6]], '#a8cc70', '#4a7c36', 0.4);
  },
};

// ---------- ハス（レンコン） ----------
// 水の 上と どろの 中を いっしょに 見せる 絵（水面は うすい 青はいいろの 線、どろは うすい ちゃいろの 帯）。
// 上は ながい えの 先の まるい 大きな は（えは はの まんなかに つく。水を はじいて しずくが たまる）、ピンクの 大きな 花、
// じょうろの 口の ような み。下は どろの 中を よこに のびる くき＝レンコン（ふしで つながる。切り口に あなの わ）

// 花びら 1まい（つけね → 先が とがる。つけねは 白っぽく、先は ピンク）
function lotusPetal(ctx, x, y, ang, len, w, far) {
  const h = w / 2;
  const pts = place([[0, -h * 0.2], [len * 0.2, -h * 0.72], [len * 0.5, -h], [len * 0.8, -h * 0.62], [len, 0, 1], [len * 0.8, h * 0.62], [len * 0.5, h], [len * 0.2, h * 0.72], [0, h * 0.2]], x, y, ang);
  const tip = [x + Math.cos(ang) * len, y + Math.sin(ang) * len];
  shape(ctx, pts, lgrad(ctx, x, y, tip[0], tip[1], far ? ['#f6dce6', '#f2b6cc', '#e488a8'] : ['#fff4f8', '#fbcfde', '#f090b0']), 'rgba(186,96,128,0.85)', 0.45);
  stroke(ctx, [[x + Math.cos(ang) * len * 0.15, y + Math.sin(ang) * len * 0.15], [x + Math.cos(ang) * len * 0.82, y + Math.sin(ang) * len * 0.82]], 'rgba(214,120,150,0.4)', 0.4);
}

// レンコン 1ふし（a → b。まるみの ある つつ）
function lotusRoot(ctx, a, b, w) {
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1];
  const S = stalk(ctx, [a, [a[0] + (b[0] - a[0]) * 0.25, a[1] + (b[1] - a[1]) * 0.25 + 0.6], mid, [a[0] + (b[0] - a[0]) * 0.75, a[1] + (b[1] - a[1]) * 0.75 + 0.6], b], [w * 0.5, w * 0.94, w, w * 0.94, w * 0.5], '#e8dcc0', '#8a7858', 0.55, 26);
  within(ctx, S.outline, () => {
    shape(ctx, S.outline, lgrad(ctx, 0, mid[1] - w / 2, 0, mid[1] + w / 2, ['#fbf6e6', '#eee2c6', '#d6c6a0', '#b8a47c']));
    const specks = [];
    for (let i = 3; i < 23; i += 2) specks.push(grain(S.c[i][0] + ((i * 7) % 5) - 2, S.c[i][1] + ((i * 11) % 7) - 3, 0.5, 0.4));
    polys(ctx, specks, 'rgba(130,104,66,0.45)');
  });
  shape(ctx, S.outline, null, '#8a7858', 0.55);
}

const lotus = {
  group: 'lotus', level: 2, similar: ['tulip', 'taro', 'waterHyacinth', 'giantWaterLily'],
  box: [-64, -68, 64, 62],
  draw(ctx) {
    const WY = 10; // 水面
    const MY = 24; // どろの 上
    const stemFill = ['#a8c878', '#6c9648'];
    const stemEdge = '#3a6230';
    // 水面（うすい 青はいいろの 線）と どろ（うすい ちゃいろの 帯）
    soilBand(ctx, -62, 62, WY, 'rgba(120,164,196,0.5)', 1.8);
    soilBand(ctx, -62, 62, MY, 'rgba(126,100,74,0.45)', 3.4);

    // ---- どろの 中: レンコン（3ふし）と ふしの ひげね
    const RY = 44;
    const nodes = [[-58, RY + 1], [-24, RY - 1], [14, RY + 1], [50, RY - 1]];
    const hair = [];
    const q = seeded(1011);
    for (const [nx, ny] of nodes.slice(0, 3)) for (let i = 0; i < 7; i++) hair.push([[nx + (q() - 0.5) * 3, ny + 2], [nx + (q() - 0.5) * 12, ny + 9 + q() * 6]]);
    lines(ctx, hair, 'rgba(120,96,70,0.8)', 0.45);
    // え（ふしから 水の 上へ）: は・花・みの えを 先に 描く
    stalk(ctx, [[-24, RY - 4], [-28, 10], [-30, -18], [-28, -36]], [3.4, 3.2, 2.9, 2.6], stemFill, stemEdge, 0.45, 30);
    stalk(ctx, [[14, RY - 4], [16, 12], [20, -14], [22, -26]], [3.2, 3, 2.8, 2.6], stemFill, stemEdge, 0.45, 30);
    stalk(ctx, [[-22, RY - 4], [-6, 12], [-2, -2], [-4, -10]], [2.6, 2.4, 2.2, 2], stemFill, stemEdge, 0.45, 24);
    lotusRoot(ctx, nodes[0], nodes[1], 15);
    lotusRoot(ctx, nodes[1], nodes[2], 17);
    lotusRoot(ctx, nodes[2], nodes[3], 16);
    // ふしの わ
    for (const [nx, ny] of nodes.slice(1, 3)) shape(ctx, ell(nx, ny, 2.4, 5.4, 12), '#b09468', '#6e5a3c', 0.45);
    shape(ctx, ell(nodes[0][0], nodes[0][1], 2, 4, 10), '#b09468', '#6e5a3c', 0.45);
    // 切り口（右の はし。あなが わに ならぶ）
    const cut = [nodes[3][0] + 2.5, nodes[3][1]];
    shape(ctx, ell(cut[0], cut[1], 6.4, 8.6, 18), rgrad(ctx, cut[0] - 1, cut[1] - 2, 9, ['#fffaea', '#ecdfc2']), '#8a7858', 0.55);
    const holes = [grain(cut[0], cut[1], 1, 1.3)];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      holes.push(grain(cut[0] + Math.cos(a) * 3.7, cut[1] + Math.sin(a) * 5.4, 1.15, 1.6, a));
    }
    polys(ctx, holes, '#7a6646', 'rgba(70,56,36,0.7)', 0.3);

    // ---- み（じょうろの 口の 形。まんなかの えの 先。花より 先に 描く）
    const px = -4, py = -16;
    shape(ctx, [[px - 2, py + 8], [px - 9.5, py - 5], [px + 9.5, py - 5], [px + 2, py + 8]], lgrad(ctx, px - 9, 0, px + 9, 0, ['#8cba5c', '#5c8c3e']), stemEdge, 0.5);
    const face = ell(px, py - 5, 9.8, 4.2, 20);
    shape(ctx, face, '#a6cc72', stemEdge, 0.5);
    const cells = [grain(px, py - 5, 1.3, 0.8)];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.3;
      cells.push(grain(px + Math.cos(a) * 6, py - 5 + Math.sin(a) * 2.4, 1.3, 0.8));
    }
    polys(ctx, cells, '#3f6a30', 'rgba(30,60,24,0.8)', 0.3);

    // ---- は（まるい たて。ななめ上から 見た だえん。えは まんなかに つく）
    const lx = -28, ly = -40, lrx = 33, lry = 13.5;
    const rim = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      const k = 1 + 0.035 * Math.sin(a * 7 + 1) + 0.02 * Math.sin(a * 13);
      rim.push([lx + Math.cos(a) * lrx * k, ly + Math.sin(a) * lry * k]);
    }
    shape(ctx, rim, rgrad(ctx, lx - 8, ly - 4, lrx * 1.2, ['#9ccc78', '#6aa856', '#4a8a46', '#3a7440']), '#2c5a30', 0.55);
    within(ctx, rim, () => {
      const veins = [];
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU + 0.1;
        veins.push([[lx + Math.cos(a) * 2.4, ly + Math.sin(a) * 1], [lx + Math.cos(a) * lrx * 0.95, ly + Math.sin(a) * lry * 0.95]]);
      }
      lines(ctx, veins, 'rgba(210,236,190,0.6)', 0.5);
    });
    shape(ctx, ell(lx, ly, 2.8, 1.3, 12), '#cfe6b0', 'rgba(60,110,60,0.7)', 0.35);
    // しずく（水を はじいて 玉に なる）
    for (const [dx, dy, r] of [[-12, 3, 2.6], [9, -4, 1.9], [15, 4, 1.5], [-20, -3, 1.3]]) {
      shape(ctx, ell(lx + dx, ly + dy, r, r * 0.6, 12), 'rgba(226,244,252,0.92)', 'rgba(110,150,170,0.8)', 0.35);
      disc(ctx, lx + dx - r * 0.3, ly + dy - r * 0.2, r * 0.22, '#ffffff');
    }

    // ---- 花（ピンク。よこから。むこうの 花びら → きいろい まんなか → 手前の 花びら）
    const fx = 22, fy = -30;
    for (const [a, l, w] of [[-2.75, 24, 11], [-0.4, 24, 11], [-2.35, 28, 12], [-0.8, 28, 12], [-1.95, 31, 13], [-1.2, 31, 13], [-1.57, 32, 13]]) lotusPetal(ctx, fx, fy, a, l, w, true);
    // まんなか（きいろい 花たくと おしべ）
    const stam = [];
    for (let i = 0; i < 22; i++) {
      const a = -PI + 0.3 + (i / 21) * (PI - 0.6);
      stam.push([[fx + Math.cos(a) * 3, fy - 4 + Math.sin(a) * 2], [fx + Math.cos(a) * 9.5, fy - 5 + Math.sin(a) * 7]]);
    }
    lines(ctx, stam, '#e8b020', 0.7);
    shape(ctx, ell(fx, fy - 6, 5.4, 3, 14), '#f0d04a', 'rgba(150,110,10,0.8)', 0.4);
    for (const [a, l, w] of [[-3.0, 20, 11], [-0.14, 20, 11], [-2.5, 22, 12.5], [-0.64, 22, 12.5], [2.9, 15, 9], [0.24, 15, 9]]) lotusPetal(ctx, fx, fy, a, l, w, false);
    for (const [a, l, w] of [[-2.05, 17, 12], [-1.1, 17, 12]]) lotusPetal(ctx, fx + (a < -1.57 ? -3 : 3), fy + 1, a, l, w, false);
    // がくの あたり（花の つけね）
    shape(ctx, ell(fx, fy + 1.5, 4.4, 2.6, 12), '#8cba5c', stemEdge, 0.4);
  },
};

export const SPECIES = {
  eggplant,
  potato,
  cucumber,
  pumpkin,
  watermelon,
  carrot,
  radish,
  lotus,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  eggplant: [[-29, 36], [-24, 8], [31, 3]],
  potato: [[20, 27], [2, -55], [32, -8]],
  cucumber: [[22, 42], [20, -56], [14, 8], [26, -14]],
  pumpkin: [[22, 22], [-56, 9], [-44, -26]],
  watermelon: [[22, 16], [-46, -24], [-34, 38]],
  carrot: [[2, 30], [-6, -46], [-6, 14]],
  radish: [[0, 34], [0, -12], [-22, -32]],
  lotus: [[22, -44], [-30, -40], [-4, -21], [52, 43]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
