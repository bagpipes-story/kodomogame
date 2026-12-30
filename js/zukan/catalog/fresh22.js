// catalog/fresh22.js — たんすいの ずかん画の 描きなおし（v0.59.0）: アメリカザリガニ。
// まえの 絵（fresh4.js）は ほそい どうに 小さな はさみが まっすぐ 立ち、おもちゃに 見えた。
// ここでは 大きな おすの「いかく」（はさみを ひろげて あいてを おどす すがた）を ななめ上から 描く。
// きまり: からだの 点は せなかの 線（AXIS）に そった (s, φ) で 決める。s = はなさきからの 長さ、φ = せなかの まんなかからの 角度。
// こうらを つつの ように まるめ、少し ころがした（ROLL）むきで うつすので、右と 左が 鏡うつしに ならない。
import { PI, shape, stroke, within, lgrad, rgrad, shift, bbox, ribbon, resample, seeded, disc, oval } from '../draw.js';

// ---------- 色と まるみの 部品 ----------

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgb = (c) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(',')})`;
const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// 光は 左上の 手前から
const LIGHT = [-0.34, -0.64, 0.69];

// かたい からの まるみ。形の ふちを 光と 反対がわへ 少しずつ ずらしながら うすい かげを 3〜7だん かさねる
// （だんが 少ないと 帯の さかいが 見えて、はりつけた 紙の ように なる）
function carve(ctx, pts, [lit, mid, deep], wide, edge, { steps = 7, dark = 0.5, width = 0.45 } = {}) {
  const [x0, y0, x1, y1] = bbox(pts);
  const w = x1 - x0;
  shape(ctx, pts, lgrad(ctx, x0 + w * 0.3, y0, x0 + w * 0.6, y1, [lit, mid, mid]), null);
  const [r, g, b] = hex(deep);
  // かげの 線は 太く ぼけて いるので、点の 多い 形（とげの ある うで）は 3つに 1つで 足りる（速い）
  const loop = pts.length > 40 ? pts.filter((_, i) => i % 3 === 0) : pts;
  within(ctx, pts, () => {
    ctx.strokeStyle = `rgba(${r},${g},${b},${(dark * 2.2) / steps})`;
    ctx.lineJoin = 'bevel';
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const off = wide * 0.42 * (1 - t);
      poly(ctx, shift(loop, -off * 0.45, -off * 0.9));
      ctx.lineWidth = wide * t * 1.25;
      ctx.stroke();
    }
  });
  if (edge) shape(ctx, pts, null, edge, width);
}

const SPINDLE = Array.from({ length: 13 }, (_, i) => Math.sin((PI * i) / 12) ** 0.8);
// つやの すじ（ぬれた からの 光）。両はしを 細く した 形を 4かい かさね、ふちを ぼかす（同じ 太さの 線は テープに 見える）
function sheen(ctx, pts, path, w, alpha, color = '255,190,168') {
  const lay = () => {
    ctx.fillStyle = `rgba(${color},${alpha / 3.2})`;
    for (let k = 1; k <= 4; k++) {
      const v = (w * k) / 4;
      poly(ctx, ribbon(path, SPINDLE.map((q) => q * v + 0.03), { n: 15 }));
      ctx.fill();
    }
  };
  // 形の まんなかだけの 光なら 切りぬきは いらない（速い）
  if (pts) within(ctx, pts, lay);
  else lay();
}

// 点の れつを 1つの パスで まとめて ぬる（1つずつ ぬるより 速い）
function dots(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, r] of list) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, PI * 2);
  }
  ctx.fillStyle = color;
  ctx.fill();
}

// 点を まっすぐ つなぐ 形（こまかい 点の れつは まるめなくても なめらか。曲線より 速い）
function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

// ---------- からだの じく ----------

const A0 = 0.72; // こうらの むき（あたまが 左上、しっぽが 右下）
const CL = 78; // はなさき〜こうらの うしろの ふち
const ROLL = 0.13; // からだを 少し ころがす 角度
const HEAD = [-34, -22]; // はなさきの 場所
// こうらは かたいので まっすぐ、おなかは ふしごとに 曲がって しっぽが 右へ ながれる
const AXIS = (() => {
  const out = [[...HEAD, A0]];
  let [x, y] = HEAD;
  for (let s = 1; s <= 190; s++) {
    const u = Math.max(0, Math.min(1, (s - 74) / 62));
    const a = A0 - 0.86 * u * u * (3 - 2 * u);
    x += Math.cos(a);
    y += Math.sin(a);
    out.push([x, y, a]);
  }
  return out;
})();
// (s, v) → 紙の 上の 点。v = じくからの よこの ずれ（＋ が 右上がわ）
function at(s, v) {
  const c = Math.max(0, Math.min(188, s));
  const i = Math.floor(c);
  const f = c - i;
  const [x, y, a0] = AXIS[i];
  const [x1, y1, a1] = AXIS[i + 1];
  const a = a0 + (a1 - a0) * f;
  const e = s - c; // じくの 外（はなさきより 前）へも のばせる
  return [x + (x1 - x) * f + e * Math.cos(a) + v * Math.sin(a), y + (y1 - y) * f + e * Math.sin(a) - v * Math.cos(a)];
}
// あしと 触角は こうらに ついて いるので、おなかの 曲がりに つられない まっすぐな ものさしで 置く
const F0 = (list) => list.map(([s, v]) => [HEAD[0] + s * Math.cos(A0) + v * Math.sin(A0), HEAD[1] + s * Math.sin(A0) - v * Math.cos(A0)]);
const B = (list) => list.map((p) => (p.length > 2 ? [...at(p[0], p[1]), 1] : at(p[0], p[1])));

// こうらの はば（半分）。写真で はかった 比: はば = 長さの 0.44、目の ところ 0.27、つのの つけね 0.16
const HALF = [[0, 0], [2.5, 0.7], [6, 2.3], [10, 3.4], [15, 4.6], [17.4, 5.5], [18.6, 7.2], [19.6, 9], [21, 10.4], [25, 12.8], [31, 15], [37, 16.4], [42, 17], [46, 17.1], [54, 17.8], [62, 17.9], [70, 17.1], [75, 15.9], [78, 14.6]];
function half(s) {
  for (let i = 1; i < HALF.length; i++) {
    if (s <= HALF[i][0]) {
      const [a, va] = HALF[i - 1];
      const [b, vb] = HALF[i];
      const t = (s - a) / (b - a);
      return va + (vb - va) * t;
    }
  }
  return 14;
}
// (s, φ) → 紙の 上の 点。まえは φ = ±π/2 が ふち
const shell = (s, phi) => {
  const lim = Math.max(-PI / 2, Math.min(PI / 2, phi + ROLL * Math.cos(phi)));
  return at(s, half(s) * Math.sin(lim));
};

// せなかの まるみの ぬり。よこに 15〜20の すじに 分け、1すじ ずつ 光の あたりかたで 色を 決める
// （すじは となりの 下まで かさねて ぬるので すきまが 出ない）
function lathe(ctx, line, s0, s1, n, tone, stops) {
  const a = at(s0, 0);
  const b = at(s1, 0);
  for (let i = 0; i < n; i++) {
    const p0 = -PI / 2 + (PI * i) / n;
    const mid = p0 + PI / n / 2;
    ctx.fillStyle = lgrad(ctx, a[0], a[1], b[0], b[1], stops.map((s) => rgb(tone(s, mid))));
    // となりの すじへ 3わり かさねる（ぴったり ならべると つぎめに 白い 線が 出る）
    poly(ctx, [...line(p0), ...line(Math.min(PI / 2, p0 + (PI / n) * 1.3)).reverse()]);
    ctx.fill();
  }
}

// φ の むきの 明るさ（0〜1）と つや
function lightOn(phi, ang, tilt = 0) {
  const p = phi + ROLL * Math.cos(phi);
  const n = [Math.sin(ang) * Math.sin(p) - Math.cos(ang) * tilt, -Math.cos(ang) * Math.sin(p) - Math.sin(ang) * tilt, Math.cos(p)];
  const l = Math.hypot(...n);
  const d = Math.max(0, (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / l);
  return d;
}

// ---------- 色 ----------

const EDGE = '#3c0706';
const RED = [hex('#2c0405'), hex('#6d0b0a'), hex('#bd1a10'), hex('#e43e22'), hex('#f98a64')];
const ramp = (t) => {
  const x = Math.max(0, Math.min(0.999, t)) * (RED.length - 1);
  const i = Math.floor(x);
  return blend(RED[i], RED[i + 1], x - i);
};
const CLAW = ['#ee3a22', '#c61a11', '#430508'];
const LEG = ['#8c1a0e', '#d63e24', '#c22c18', '#a51f10', '#7a130a', '#4c0a07'];

// ---------- はさみの あし ----------

// 手の ひらの まわりの 形。x = つけね→さき、y = うちがわ（うごく 指の がわ）が ＋。長さ 75・はば 20
// （写真 05・06・16: はば は 長さの 0.20〜0.29。太らせると ロブスターの はさみに 見える）。指は 半分で、先が うちへ まがる
const PALM = [
  [0, 5.6], [-1.6, 0], [0, -5.2], [5, -7.8], [14, -9.7], [25, -10.4], [35, -9.6], [46, -7.6], [57, -4.9], [66, -1.2], [72, 3.4], [75.4, 8.6, 1],
  [70.8, 6.6], [64.6, 3.2], [58.8, 0.5], [54.6, -0.7], [52, 0.6], [49, -0.7], [43, -0.4], [39.4, 2.2], [37.6, 5.6], [35.4, 9.4], [27, 11], [16, 10.6], [6.6, 8.6],
];
// うごく 指（つけねが 0。長さ 39）
const FINGER = [
  [-2.6, -3.4], [3, -4.2], [9, -3.8], [11.6, -3.6], [14.4, -4.8], [17.4, -3.4], [24, -3.2], [31, -5], [36, -7.8], [39.6, -11.6, 1],
  [38.4, -6.4], [34, -1], [27, 2.4], [18, 4.3], [8, 4.8], [0, 4.2], [-3.4, 1],
];
// 手の ひらの うちがわの ふちの つぶ（いちれつに ならぶ 先の まるい いぼ。高さは ひらの はばの 0.06。とがらせると サメの はに 見える）
const PALMKNOB = [[5.6, 8.1, 1.1], [9.4, 9.3, 1.3], [13.4, 10.2, 1.4], [17.6, 10.7, 1.5], [21.9, 10.9, 1.45], [26.2, 10.9, 1.4], [30.2, 10.5, 1.25], [33.8, 9.8, 1.05]];

function clawArm(ctx, { root, elbow, wrist, tip, side, open, seed, size = 1 }) {
  const rnd = seeded(seed);
  // うで（長い ふし）。さきへ むかって 太く なり、うちがわに とげが ならぶ
  const sd = side;
  const arm = ribbon([root, [(root[0] + elbow[0]) / 2, (root[1] + elbow[1]) / 2], elbow], [9, 9.6, 11.6, 12.6, 11.6].map((v) => v * size), {
    side: -sd, teeth: [[0.4, 0.9], [0.52, 1], [0.64, 1.1], [0.76, 1.3], [0.88, 1.6]], outerTeeth: [[0.86, 1.3]],
  });
  carve(ctx, arm, CLAW, 8, EDGE, { steps: 5 });
  bumps(ctx, arm, [root, elbow], 7 * size, 20, rnd, 0.55, 0.25);
  // 手くびの みじかい ふし
  const wr = [elbow, wrist];
  const cx = (elbow[0] + wrist[0]) / 2;
  const cy = (elbow[1] + wrist[1]) / 2;
  const ux = (wrist[0] - elbow[0]) / Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]);
  const uy = (wrist[1] - elbow[1]) / Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]);
  const L = Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]);
  const put = (x, y, p) => [cx + ux * x - uy * sd * y, cy + uy * x + ux * sd * y, ...(p ? [1] : [])];
  const h = L / 2;
  // ふしと ふしの あいだの うすい かわ（すきまが 白く あかない ように 下に しく）
  disc(ctx, elbow[0] + ux * 1.6, elbow[1] + uy * 1.6, 5.2 * size, '#9c3420', EDGE, 0.45);
  const carpus = [put(-h - 0.6, 5), put(-h - 1.4, 0), put(-h, -5.4), put(-h * 0.4, -7.2), put(h * 0.4, -7.7), put(h + 1, -6), put(h + 2, 0), put(h + 1.2, 6),
    put(h * 0.75, 7.6), put(h * 0.56, 11.4, 1), put(h * 0.24, 8), put(-h * 0.14, 7.6), put(-h * 0.28, 8.9, 1), put(-h * 0.5, 7)];
  disc(ctx, wrist[0], wrist[1], 6 * size, '#9c3420', EDGE, 0.45);
  carve(ctx, carpus, CLAW, 9, EDGE, { steps: 5 });
  bumps(ctx, carpus, wr, 8, 15, rnd, 0.7, 0.05);

  // はさみ
  const tl = Math.hypot(tip[0] - wrist[0], tip[1] - wrist[1]);
  const vx = (tip[0] - wrist[0]) / tl;
  const vy = (tip[1] - wrist[1]) / tl;
  const k = tl / 74;
  const H = (x, y, p) => [wrist[0] + (vx * x - vy * sd * y) * k, wrist[1] + (vy * x + vx * sd * y) * k, ...(p ? [1] : [])];
  // うごく 指は つけねで ひらく。手の ひらの 下に さしこむ
  const co = Math.cos(open);
  const so = Math.sin(open);
  const F = (x, y, p) => H(36 + x * co - y * so, 7.6 + x * so + y * co, p);
  const finger = FINGER.map(([x, y, p]) => F(x, y, p));
  const palm = PALM.map(([x, y, p]) => H(x, y * 0.95, p));
  oval(ctx, ...H(36, 6), 4.4 * k, 4.4 * k, '#e08a50', EDGE, 0.5);
  carve(ctx, finger, CLAW, 6, EDGE, { steps: 5 });
  tipGlow(ctx, finger, F(40, -10), 15 * k);
  sheen(ctx, finger, [F(2, 1.4), F(12, 1.8), F(22, 0.8), F(31, -2)], 2.6 * k, 0.5);
  const fd = [];
  for (let i = 0; i < 9; i++) fd.push([1 + i * 2.6, 2.6 + Math.sin(i * 2.1) * 1.4, 0.75 - i * 0.03]);
  for (let i = 0; i < 6; i++) fd.push([18 + i * 2.6, -2 - i * 0.5, 0.55]);
  warts(ctx, fd.map(([x, y, r]) => [...F(x, y), r * k]));
  // かみあわせの つぶ（ゆびの うちがわに ならぶ 小さな は）
  warts(ctx, [3.5, 6.6, 9.6, 17.8, 21, 24.2, 27.4].map((x, i) => [...F(x, -3.7 + (x > 20 ? (20 - x) * 0.12 : 0)), (0.85 - i * 0.05) * k]), '#f07a3c', '#ffc08a');
  // ふちの つぶは 手の ひらより 先に 描き、つけねを ひらに うずめる
  for (const [x, y, r] of PALMKNOB) {
    const b = r * 0.92;
    const kb = [H(x - b, y - 1.6), H(x - b, y * 0.95 - 0.1), H(x - b * 0.42, y * 0.95 + r * 0.86), H(x + b * 0.42, y * 0.95 + r * 0.92), H(x + b, y * 0.95 - 0.1), H(x + b, y - 1.6)];
    shape(ctx, kb, '#d2281a', EDGE, 0.4);
    disc(ctx, ...H(x - 0.1, y * 0.95 + r * 0.42), r * 0.34 * k, '#ff7d62');
  }
  carve(ctx, palm, CLAW, 13, EDGE);
  // ひらの せなかは 黒っぽい 赤
  within(ctx, palm, () => {
    for (let i = 0; i < 2; i++) {
      const p = H(17 + i * 12, -1);
      const q = 17 * k;
      ctx.fillStyle = rgrad(ctx, p[0], p[1], q, ['rgba(44,4,12,0.34)', 'rgba(44,4,12,0.22)', 'rgba(44,4,12,0)']);
      ctx.fillRect(p[0] - q, p[1] - q, q * 2, q * 2);
    }
  });
  tipGlow(ctx, palm, H(75, 7), 17 * k);
  sheen(ctx, palm, [H(4, -4.2), H(16, -6), H(30, -6.4), H(46, -5), H(64, -0.8)], 3.7 * k, 0.6);
  // つぶつぶ: ひらに いちめん。あいだを ばらばらに し、指の ほうへ 小さく なる
  const ws = [];
  for (let row = 0; row < 8; row++) {
    for (let i = 0; i < 12; i++) {
      const x = 4.5 + i * 3.3 + (row % 2) * 1.6 + (rnd() - 0.5) * 2;
      const y = -9.4 + row * 2.75 + (rnd() - 0.5) * 1.7;
      const top = x < 14 ? -5.6 - x * 0.27 : -9.6 + Math.max(0, x - 34) * 0.25;
      const low = x < 14 ? 6 + x * 0.3 : 10.2 - Math.max(0, x - 33) * 1.8;
      if (y > low || y < top || rnd() < 0.1) continue;
      const mid = 1 - Math.abs(x - 20) / 30;
      ws.push([...H(x, y * 0.86), (0.36 + mid * 0.34 + rnd() * 0.42) * k]);
    }
  }
  for (let i = 0; i < 7; i++) ws.push([...H(45 + i * 3.4, -4.4 + i * 0.75 + (rnd() - 0.5) * 1.6), (0.5 - i * 0.035) * k]);
  warts(ctx, ws);
  warts(ctx, [[42.6, -1.6], [46, -1.8], [56.8, -1.2], [60, -0.5], [63.2, 0.8]].map(([x, y], i) => [...H(x, y), (0.85 - i * 0.07) * k]), '#f07a3c', '#ffc08a');
}

// 指の 先は あかるい 赤
function tipGlow(ctx, pts, [x, y], r) {
  within(ctx, pts, () => {
    ctx.fillStyle = rgrad(ctx, x, y, r, ['rgba(255,96,56,0.75)', 'rgba(255,80,50,0)']);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
}

// 赤い つぶ: 下に かげ、まんなかに あかるい 赤、左上に 小さな 光（もりあがって 見える）
function warts(ctx, list, base = '#e8301f', top = '#ff7d62') {
  dots(ctx, list.map(([x, y, r]) => [x + r * 0.25, y + r * 0.4, r * 1.15]), 'rgba(30,2,6,0.45)');
  dots(ctx, list, base);
  dots(ctx, list.map(([x, y, r]) => [x - r * 0.2, y - r * 0.26, r * 0.5]), top);
}
// ふしの せなかに つぶを ちらす（a→b の 線の まわり）
function bumps(ctx, pts, [a, b], w, n, rnd, r, from) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy);
  const list = [];
  for (let i = 0; i < n; i++) {
    const t = from + ((1 - from) * (i + 0.5)) / n;
    const v = ((i * 0.618) % 1 - 0.5) * w * 1.3 + (rnd() - 0.5);
    list.push([a[0] + dx * t - (dy / l) * v, a[1] + dy * t + (dx / l) * v, r * (0.7 + rnd() * 0.5)]);
  }
  within(ctx, pts, () => warts(ctx, list));
}

// ---------- あるく あし ----------

// joints = [つけね, ひざ, すねの はじまり, 足くび, さき]。pinch = 先が 小さな はさみ（前の 2対）
function walkLeg(ctx, joints, w, { pinch = false, tone = LEG, side = 1 } = {}) {
  const [a, b, c, d, e] = joints;
  const seg = (p, q, w0, w1, bow = 0) => {
    const nx = -(q[1] - p[1]);
    const ny = q[0] - p[0];
    const l = Math.hypot(nx, ny) || 1;
    return ribbon([p, [(p[0] + q[0]) / 2 + (nx / l) * bow, (p[1] + q[1]) / 2 + (ny / l) * bow], q], [w0, (w0 + w1) / 2 + 0.3, w1], { n: 14 });
  };
  // ほそい ふしは、よこぎる むきの グラデーション 1つで まるく 見せる（1本ずつ かげを かさねると 重い）
  const paint = (p, q, pts) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    let nx = (-(q[1] - p[1]) / l) * w * 0.52;
    let ny = ((q[0] - p[0]) / l) * w * 0.52;
    if (nx * LIGHT[0] + ny * LIGHT[1] < 0) [nx, ny] = [-nx, -ny]; // n は あかるい がわ
    const mx = (p[0] + q[0]) / 2;
    const my = (p[1] + q[1]) / 2;
    shape(ctx, pts, lgrad(ctx, mx + nx, my + ny, mx - nx, my - ny, tone), EDGE, 0.5);
  };
  const ux = (e[0] - d[0]) / Math.hypot(e[0] - d[0], e[1] - d[1]);
  const uy = (e[1] - d[1]) / Math.hypot(e[0] - d[0], e[1] - d[1]);
  if (pinch) {
    // 小さな はさみ: 2本の 指が 少し ひらく
    paint(d, e, ribbon([d, [d[0] + (e[0] - d[0]) * 0.5 - uy * 1.7 * side, d[1] + (e[1] - d[1]) * 0.5 + ux * 1.7 * side], [e[0] - uy * 0.9 * side, e[1] + ux * 0.9 * side]], [w * 0.5, w * 0.42, 0.5], { n: 12 }));
    paint(d, e, ribbon([d, [d[0] + (e[0] - d[0]) * 0.5 + uy * 1.1 * side, d[1] + (e[1] - d[1]) * 0.5 - ux * 1.1 * side], [e[0] + uy * 0.5 * side, e[1] - ux * 0.5 * side]], [w * 0.55, w * 0.4, 0.5], { n: 12 }));
  } else paint(d, e, seg(d, e, w * 0.55, 0.6, side * 0.8));
  paint(c, d, seg(c, d, w * 0.88, w * (pinch ? 0.86 : 0.56), 0));
  paint(a, b, seg(a, b, w * 1.2, w * 1, 0));
  paint(b, c, seg(b, c, w * 0.78, w * 1.02, side * 0.3));
  // かんせつの すきま（あかるい うすかわ）
  for (const [p, q] of [[b, a], [c, b], [d, c]]) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = (-(q[1] - p[1]) / l) * w * 0.34;
    const ny = ((q[0] - p[0]) / l) * w * 0.34;
    stroke(ctx, [[p[0] - nx, p[1] - ny], [p[0] + nx, p[1] + ny]], 'rgba(255,176,128,0.75)', 0.6);
  }
}

// 触角: 根もとは 太い ふし、先へ 細く なる むち。わの もようを こまかく
function feeler(ctx, path, w0, n = 60) {
  const p = resample(path, n);
  const thin = (v) => ribbon(path, [v, v * 0.75, v * 0.5, v * 0.28, v * 0.14], { n: 50 });
  poly(ctx, thin(w0));
  ctx.fillStyle = '#7a2012';
  ctx.fill();
  poly(ctx, thin(w0 * 0.55));
  ctx.fillStyle = '#d0603a';
  ctx.fill();
  // わの もよう: 1ふし おきに こい 点線を 1つの パスで
  ctx.beginPath();
  for (let i = 1; i < n * 0.45; i += 2) {
    ctx.moveTo(p[i][0], p[i][1]);
    ctx.lineTo((p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  }
  ctx.strokeStyle = 'rgba(110,26,16,0.6)';
  ctx.lineWidth = w0 * 0.42;
  ctx.lineCap = 'butt';
  ctx.stroke();
}

// ---------- アメリカザリガニ ----------

// 写真（大きな おす 4まい）で はかった 比: こうら（つの こみ）：おなか：おうぎ = 1：0.68：0.3、こうらの はば 0.44、
// はさみ（ひら＋指）の 長さ = こうらの 0.95、ひらの はば = はさみの 0.27、うごく 指 = はさみの 0.5、あるく あしの 太さ = こうらの 0.055（つけねだけ 0.065）、
// くびの みぞは はなさきから 0.65（せなか）〜0.45（わき）の ところ、目は 0.2 の ところ（直径 0.05）
const SEG = [[74, 82.5, 12.6], [80.5, 92.5, 13.6], [90, 102, 13.4], [99.5, 111.5, 12.8], [109, 120, 11.8], [117.5, 131, 10.2]];

function tailFan(ctx) {
  // おうぎは 5まい。外がわ → うちがわ → まんなかの 順に 重ねる。さきへ ひろがる 板が となりに かぶさり、
  // ふちが 1つの 弧に つながる（細い だ円を 離して おくと 花びらを はりつけた ように 見える）
  const plate = (ang, len, w, s0, v0, tone, o) => {
    const co = Math.cos(ang);
    const so = Math.sin(ang);
    const P = (x, y) => at(s0 + x * co - y * so, v0 + x * so + y * co);
    const pts = (o ? [[0, -0.17], [0.2, -0.31], [0.46, -0.45], [0.7, -0.52], [0.88, -0.46], [0.98, -0.24], [1, 0.04], [0.96, 0.32], [0.84, 0.5], [0.66, 0.51], [0.44, 0.42], [0.2, 0.28], [0, 0.17]]
      : [[0, -0.5], [0.3, -0.49], [0.62, -0.46], [0.86, -0.38], [0.98, -0.18], [1, 0.02], [0.98, 0.2], [0.86, 0.38], [0.62, 0.46], [0.3, 0.49], [0, 0.5]]).map(([x, y]) => P(x * len, y * w));
    // ふちの 毛（みじかい 毛が 先に ならぶ）
    const rnd = seeded(Math.round(200 + ang * 100));
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const t = -1.35 + (2.7 * i) / 64;
      const x = len * (0.5 + 0.485 * Math.cos(t));
      const y = w * 0.46 * Math.sin(t);
      const l = 1.9 + rnd() * 1.2;
      const lean = t * 0.75 + (rnd() - 0.5) * 0.3;
      const p = P(x, y);
      const q = P(x + l * Math.cos(lean), y + l * Math.sin(lean));
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
    }
    ctx.strokeStyle = 'rgba(150,58,36,0.75)';
    ctx.lineWidth = 0.22;
    ctx.stroke();
    const a = P(0, 0);
    const b = P(len, 0);
    carve(ctx, pts, tone, 5.5, EDGE, { dark: 0.36, steps: 5 });
    within(ctx, pts, () => {
      shape(ctx, pts, lgrad(ctx, ...a, ...b, ['rgba(40,3,8,0.55)', 'rgba(60,4,8,0.1)', 'rgba(255,110,70,0.12)', 'rgba(60,6,6,0.25)']), null);
      // まんなかの すじと、先へ ひろがる 細い すじ
      for (let i = -4; i <= 4; i++) if (i) stroke(ctx, [P(len * 0.62, i * w * 0.085), P(len * 0.99, i * w * 0.11)], 'rgba(60,4,4,0.32)', 0.28);
      if (o) {
        stroke(ctx, [P(0, 0), P(len * 0.4, -w * 0.03), P(len * 0.95, 0)], 'rgba(50,3,4,0.6)', 0.6);
        stroke(ctx, [P(0, -0.7), P(len * 0.4, -w * 0.03 - 0.7), P(len * 0.93, -0.7)], 'rgba(255,150,110,0.45)', 0.4);
      }
      if (o !== 1) {
        // よこの おれめ（しっぽの まんなかと 外がわの 板に ある）
        stroke(ctx, [P(len * 0.56, -w * 0.5), P(len * 0.6, 0), P(len * 0.56, w * 0.5)], 'rgba(50,3,4,0.6)', 0.55);
        stroke(ctx, [P(len * 0.59, -w * 0.5), P(len * 0.63, 0), P(len * 0.59, w * 0.5)], 'rgba(255,150,110,0.35)', 0.35);
      }
    });
  };
  const F = ['#d92c1a', '#ab160e', '#3a0406'];
  plate(-0.92, 28.5, 21, 123, -5, F, 2);
  plate(0.86, 28.5, 21, 123, 6, F, 2);
  plate(-0.42, 28, 18.5, 125, -3.6, F, 1);
  plate(0.4, 28, 18.5, 125, 4.4, F, 1);
  plate(0, 25.5, 14.5, 127, 0.8, ['#c6241a', '#8f110d', '#2a0305'], 0);
}

function abdomen(ctx) {
  for (let i = SEG.length - 1; i >= 0; i--) {
    const [s0, s1, W] = SEG[i];
    const ang = AXIS[Math.round((s0 + s1) / 2)][2];
    // よこの いた（ふしごとに うしろへ とがる）。せなかの 板より 先に 描いて つけねを かくす
    for (const sd of [-1, 1]) {
      const w = W * (sd < 0 ? 1 : 0.985);
      const lobe = B([[s0 + 1.4, sd * w * 0.7], [s0 + 1.6, sd * w * 0.98], [s0 + 4.4, sd * (w + 1.9)], [s1 - 1.6, sd * (w + 2.5)], [s1 + 2.4, sd * (w + 1.4), 1], [s1 + 0.6, sd * (w - 1.8)], [s1 - 1, sd * w * 0.7]]);
      carve(ctx, lobe, ['#e2452a', '#b91c12', '#4c0808'], 4.4, EDGE, { steps: 3, width: 0.6 });
    }
    const line = (phi) => {
      const p = Math.max(-PI / 2, Math.min(PI / 2, phi + ROLL * Math.cos(phi)));
      const out = [];
      for (let k = 0; k <= 6; k++) {
        const u = k / 6;
        const bow = 2.6 * Math.cos(p) - 1.2;
        // ふしの まんなかが いちばん 太い（まえと うしろで くびれる）
        const w = W * (0.955 + 0.045 * Math.sin(PI * Math.min(1, u * 1.1)));
        out.push(at(s0 + (s1 - s0) * u + bow, w * Math.sin(p)));
      }
      return out;
    };
    const tone = (u, phi) => {
      const tilt = (0.5 - u) * 0.9;
      const d = lightOn(phi, ang, tilt);
      const back = Math.exp(-((phi / 0.72) ** 2));
      let t = 0.05 + d * 0.72;
      if (u < 0.2) t *= 0.45; // まえの ふしの かげ
      let c = blend(ramp(t), blend(hex('#260406'), hex('#740c0b'), t), back * 0.82);
      if (u > 0.8) c = blend(c, hex('#d8402a'), 0.34 + 0.3 * d);
      return c;
    };
    lathe(ctx, line, s0, s1 + 1.2, 15, tone, [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1]);
    // つや: ふしの まるみに そって 横に ながい 光（まるい 光に すると 玉が ならんで 見える）
    const glow = (u, v0, v1, w, al) => sheen(ctx, null, [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const v = v0 + (v1 - v0) * t;
      return at(s0 + (s1 - s0) * u + 2.2 * Math.sqrt(1 - v * v) - 1, W * v);
    }), w, al);
    glow(0.42, -0.8, 0.1, 3.8, 0.36);
    glow(0.42, 0.3, 0.72, 2.4, 0.2);
    // うしろの ふちの 線
    const rim = [];
    for (let k = 0; k <= 12; k++) rim.push(line(-PI / 2 + (PI * k) / 12)[6]);
    stroke(ctx, rim, EDGE, 0.5);
  }
}

function carapace(ctx) {
  const line = (phi) => {
    const out = [];
    for (let k = 0; k <= 26; k++) {
      const s = (CL * k) / 26;
      const p = Math.max(-PI / 2, Math.min(PI / 2, phi + ROLL * Math.cos(phi)));
      // うしろの ふちは まんなかが 前へ へこむ
      out.push(at(s + (s > 60 ? ((s - 60) / 18) * 1.6 * (1 - Math.cos(p)) : 0), half(s) * Math.sin(p)));
    }
    return out;
  };
  const tone = (u, phi) => {
    const s = u * CL;
    const tilt = s < 26 ? 0.25 : s > 70 ? -0.55 * ((s - 70) / 8) : 0;
    const d = lightOn(phi, A0, tilt);
    // せなかは 黒っぽい 赤、わきは まっかに。つのの まんなかは くぼんで くらい
    const back = s < 17 ? Math.exp(-((phi / 0.5) ** 2)) * 0.8 : Math.exp(-((phi / 0.74) ** 2));
    const t = 0.04 + d * 0.72;
    return blend(ramp(t), blend(hex('#2b0406'), hex('#7a0d0c'), t), back * 0.82);
  };
  const stops = [];
  for (let i = 0; i <= 10; i++) stops.push(i / 10);
  const rim = [...line(-PI / 2), ...line(PI / 2).reverse()].map((p) => [p[0], p[1], 1]);
  lathe(ctx, line, 0, CL, 20, tone, stops);
  // ぬれた からの つや（くびの みぞの まえと うしろ）
  sheen(ctx, rim, [[20, 0.5], [27, 0.44], [34, 0.42], [41, 0.42], [47, 0.44]].map(([s, p]) => shell(s, p)), 4.6, 0.5);
  sheen(ctx, rim, [[52, 0.5], [58, 0.46], [65, 0.46], [71, 0.48], [77, 0.52]].map(([s, p]) => shell(s, p)), 5.4, 0.55);
  sheen(ctx, rim, [[24, -0.7], [33, -0.66], [41, -0.66]].map(([s, p]) => shell(s, p)), 3, 0.18);
  within(ctx, rim, () => {
    // くびの みぞ: わき（はなさきから 0.45）から うしろへ 深く まわり、せなかの まんなか（0.65）で いちばん うしろに なる
    const groove = (list, w, a) => {
      const dark = list.map(([s, p]) => shell(s, p));
      const lit = list.map(([s, p]) => shell(s + 1.3, p));
      for (let k = 1; k <= 4; k++) stroke(ctx, dark, `rgba(24,1,4,${a / 3.5})`, (w * k) / 2.5);
      stroke(ctx, lit, 'rgba(255,140,106,0.42)', 0.4);
    };
    groove([[34.6, -1.57], [37.4, -1.2], [42, -0.8], [47.6, -0.36], [50.8, 0], [47.6, 0.36], [42, 0.8], [37.4, 1.2], [34.6, 1.57]], 1.7, 0.9);
    // せなかの 2本の みぞ（まんなかで くっついて 1本に なり、前と うしろの はしだけ ひらく。アメリカザリガニの しるし）
    groove([[51.9, -0.21], [54, -0.09], [57.4, -0.012], [64, 0], [70.4, -0.012], [72.4, -0.1], [74.2, -0.24]], 1.1, 0.75);
    groove([[51.9, 0.21], [54, 0.09], [57.4, 0.012], [64, 0], [70.4, 0.012], [72.4, 0.1], [74.2, 0.24]], 1.1, 0.75);
    // はなさきの 2本の もりあがり（目の うしろまで つづく）
    for (const sd of [-1, 1]) {
      const r = [[3, sd * 0.9], [9, sd * 0.98], [15, sd * 0.95], [20, sd * 0.56], [26, sd * 0.46], [32, sd * 0.42]].map(([s, p]) => shell(s, p));
      // 太さを 先へ 細く する（同じ 太さの 線は はりつけた テープに 見える）
      const fine = resample(r, 14);
      for (let k = 0; k < 13; k++) {
        const w = Math.sin(PI * (0.12 + 0.86 * (k / 13))) * 0.9;
        const q = fine.slice(k, k + 2);
        stroke(ctx, q.map(([x, y]) => [x + 0.2, y + 0.45]), 'rgba(30,2,4,0.55)', w * 1.2, false);
        stroke(ctx, q, '#e2583c', w * 0.75, false);
      }
    }
    // こまかい つぶ: わきに 多く、せなかは 少ない。格子を ずらして おくと かたまりが できない
    const rnd = seeded(77);
    const g = [];
    for (let a = 0; a < 24; a++) {
      for (let b = 0; b < 25; b++) {
        const s = 23 + a * 2.3 + rnd() * 2.2;
        const p = -1.45 + b * 0.121 + (a % 2) * 0.06 + (rnd() - 0.5) * 0.09;
        const side = Math.abs(p);
        if (rnd() > (side < 0.22 ? 0.12 : side < 0.6 ? 0.42 : 0.86)) continue;
        g.push([...shell(s, p), 0.17 + rnd() * 0.24]);
      }
    }
    dots(ctx, g.map(([x, y, r]) => [x + 0.16, y + 0.24, r * 1.1]), 'rgba(20,0,2,0.55)');
    dots(ctx, g, '#ee7a58');
  });
  shape(ctx, rim, null, EDGE, 0.55);
  // うしろの ふちの うすい わ
  const back = [];
  for (let k = 0; k <= 14; k++) back.push(line(-1.5 + (3 * k) / 14)[25]);
  stroke(ctx, back, 'rgba(240,120,86,0.6)', 0.8);
  // くびの みぞの はしの とげ、はなさきの よこの とげ
  for (const sd of [-1, 1]) {
    const w = half(43);
    const v = sd * w;
    const sp = B([[44, v * 0.97], [42.4, v + sd * 0.2], [40, v + sd * 1.7, 1], [41, v * 0.97]]);
    shape(ctx, sp, '#e8452c', EDGE, 0.5);
    const tp = B([[7.8, sd * 2.4], [6, sd * 2.3], [3.6, sd * 2.7, 1], [5.6, sd * 1.7]]);
    shape(ctx, tp, '#e8553a', EDGE, 0.45);
  }
}

function face(ctx) {
  // 触角の つけねの 板（はなさきの 両がわ）と、目の えの くぼみ
  for (const sd of [-1, 1]) {
    const m = sd > 0 ? 0.9 : 0;
    const scale = B([[24, sd * 6], [23, sd * 11.4 + m], [17, sd * 12.4 + m], [9.6, sd * 11.6 + m], [3.6, sd * 9.4 + m, 1], [8, sd * 7 + m], [16, sd * 5]]);
    carve(ctx, scale, ['#dd4a2c', '#a81a10', '#430706'], 4, EDGE, { steps: 4, width: 0.6 });
    stroke(ctx, B([[21, sd * 9.4 + m], [13, sd * 10 + m], [5, sd * 9.3 + m]]), 'rgba(255,170,130,0.6)', 0.6);
    // 触角の 太い つけね
    const base = B([[25, sd * 9.6], [24.4, sd * 14.6 + m], [18, sd * 15.8 + m], [13.4, sd * 15.4 + m], [12.6, sd * 12.8 + m], [17.6, sd * 11 + m]]);
    carve(ctx, base, ['#e25230', '#b22014', '#480806'], 4, EDGE, { steps: 4, width: 0.6 });
  }
  // 小さな 触角（まんなかの 2対）
  const thin = [[[8, 2], [-4, 3.4], [-15, 7.4], [-26, 14]], [[8, 1], [-5, 0.8], [-18, 2], [-29, 6]], [[8, -1], [-5, -2.6], [-17, -6], [-27, -12]], [[8, -2], [-4, -5], [-13, -10], [-21, -17]]];
  for (const p of thin) feeler(ctx, B(p), 1.25, 26);
}

function eyes(ctx) {
  for (const sd of [-1, 1]) {
    const m = sd > 0 ? 0.7 : 0;
    const [x, y] = at(15.6, sd * 8.6 + m);
    const [sx, sy] = at(20.4, sd * 6.2 + m);
    stroke(ctx, [[sx, sy], [x, y]], EDGE, 4.6);
    stroke(ctx, [[sx, sy], [x, y]], '#c23a22', 3.4);
    disc(ctx, x, y, 2.5, rgrad(ctx, x - 0.9, y - 1.1, 3.4, ['#5a5660', '#1a171d', '#060507']), '#080406', 0.5);
    // 目は 黒い つやの 玉。下がわに 空と 地面の うすい てりかえし（光が 1点だけだと ビーズに 見える）
    stroke(ctx, [[x + 1.75, y - 0.1], [x + 1.25, y + 1.2], [x + 0.1, y + 1.75]], 'rgba(170,150,150,0.4)', 0.45);
    oval(ctx, x - 0.8, y - 0.95, 0.62, 0.4, 'rgba(255,255,255,0.85)', null, 1, -0.7);
  }
}

export const crayfish = {
  group: 'crab', level: 1, similar: ['riverCrab', 'waterBug', 'divingBeetle'],
  box: [-116, -118, 98, 82],
  draw(ctx) {
    // あるく あし 4対。うしろの あしから 描き、つけねは こうらの 下に かくす。右と 左で 1本ずつ 角度を かえる
    const L = (list, w, o) => walkLeg(ctx, F0(list), w, o);
    L([[63, 12], [72, 33], [77.4, 38], [91, 45], [98, 46.6]], 3.9, { side: 1 });
    L([[55, 13], [56, 37], [59.6, 43], [73, 55], [81, 58]], 4.1, { side: 1 });
    L([[46, 13], [38, 37], [38.6, 44], [47, 60], [53, 67]], 4.3, { side: 1, pinch: true });
    L([[37, 12], [23, 33], [21, 40], [23, 57], [27, 66]], 4.4, { side: 1, pinch: true });
    L([[63, -12], [76, -31], [82.4, -35.4], [98, -42], [106.6, -42.6]], 3.9, { side: -1 });
    L([[55, -13], [60, -37], [64, -43.4], [77, -55], [85, -58.4]], 4.1, { side: -1 });
    L([[46, -13], [44, -38], [46, -45], [56, -60], [63, -65.6]], 4.3, { side: -1, pinch: true });
    L([[37, -12], [30, -35], [31, -42], [39, -58], [46, -65]], 4.4, { side: -1, pinch: true });
    tailFan(ctx);
    abdomen(ctx);
    face(ctx);
    clawArm(ctx, { root: at(29, 9), elbow: at(16, 34), wrist: at(2, 43), tip: at(-62, 74), side: -1, open: 0.5, seed: 11 });
    clawArm(ctx, { root: at(29, -9), elbow: at(22, -35), wrist: at(9, -46), tip: at(-60, -58), side: 1, open: 0.3, seed: 23 });
    eyes(ctx);
    carapace(ctx);
    // 長い 触角は さいごに（はさみの うでの 上を とおる）
    feeler(ctx, F0([[15, 14.6], [6, 20], [2, 32], [10, 53], [30, 74], [57, 85], [88, 84]]), 2, 130);
    feeler(ctx, F0([[15, -14], [4, -17], [-12, -20], [-30, -18], [-50, -4], [-62, 18]]), 2, 100);
  },
};

export const SPECIES = { crayfish };
export const MARK_POINTS = {
  crayfish: [[40, 36, -1], [-7, -74, -1], [-32, -20.4, -1], [86, 40, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
