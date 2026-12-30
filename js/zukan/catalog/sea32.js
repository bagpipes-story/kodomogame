// catalog/sea32.js — うみの ずかん画（v0.59.0 で はじめから 描きなおした ラッコ）。きまりは catalog/sea.js の 先頭。
// まえの 絵は まんまるの あたまを よこから 見た ソーセージに くっつけた 形で、くびが なく、ぬいぐるみに 見えた。
// そこで あたまと おなじ 太さの くび・むね・おなか・しっぽを 1本の 芯の 上の つづいた 体に して、まよこの 水めんに うかべた（下の 4ぶんの1は 水の 中）。
// 毛は 体の むきに そった 細い すじ。ひとつずつの 明るさは あまり かえない（たばごとに 色を かえると、めいさい服や 木の かけらに 見えた）。
// しっぽの ほうから 先に 描くと、かわらの ように かさなって ぬれた 毛に 見える。

import { PI, trace, shape, stroke, disc, oval, within, lgrad, rgrad, seeded, resample, snake } from '../draw.js';

const D = PI / 180;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (v, a, b) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const mixC = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t)));
const tone = (c, k) => c.map((v) => v * k);
const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(clamp(v, 0, 255))).join(',')},${a})`;
const store = new Map();
const memo = (key, make) => {
  if (!store.has(key)) store.set(key, make());
  return store.get(key);
};

// 光は 左上の 手前から（x = 右、y = 下、z = 手前）
const SUN = [-0.42, -0.72, 0.55];

// ---------- 毛 ----------
// p から dir の むきへ のびる、先の とがった 細い 毛すじ
function tuft(p, dir, len, w, bend = 0) {
  const [c, s] = [Math.cos(dir), Math.sin(dir)];
  const at = (t, v) => [p[0] + c * len * t - s * (v * w + bend * len * t * t), p[1] + s * len * t + c * (v * w + bend * len * t * t)];
  return [at(-0.3, 0), at(0.2, -0.5), at(1, 0), at(0.2, 0.5)]; // 根もとも とがらせる（平らに 切ると 木の かけらに 見えた）
}
// 毛を じゅんばんに、近い ものは おなじ 色ごとに まとめて ぬる（1本ずつ ぬるより 3ばい はやい）
function bundle(list, group = 600) {
  const layers = [];
  for (let i = 0; i < list.length; i += group) {
    const bins = new Map();
    for (const [pts, c] of list.slice(i, i + group)) {
      // あかるさだけ だんに まるめ、いろあいは そのまま（色ごとに まるめると、毛が 緑や 赤に ちらついた）
      const g = Math.max(4, Math.round(c[1] / 9) * 9);
      const [r, bl] = [c[0], c[2]].map((v) => Math.round(v / (c[1] || 1) / 0.06) * 0.06 * g);
      const key = css([r, g, bl]);
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push(pts);
    }
    layers.push(...bins);
  }
  return layers;
}
function paintFur(ctx, layers) {
  for (const [color, list] of layers) {
    ctx.beginPath();
    for (const q of list) {
      ctx.moveTo(q[0][0], q[0][1]);
      for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]);
      ctx.closePath();
    }
    ctx.fillStyle = color;
    ctx.fill();
  }
}
// 1本ずつの 細い 線（ひげ）
function strands(ctx, list, color, w) {
  ctx.beginPath();
  for (const q of list) {
    ctx.moveTo(q[0][0], q[0][1]);
    for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// まるい つつの 体。nodes = 芯の 点 [x, y, 半径]。毛は 芯に そって ならべる（rows = 列の 数、cols = 1列の 数）
function furTube(nodes, { rows, cols, len, width, color, seed, spread = 0.3, side = 0.3, from = 0, to = 1 }) {
  const n = 80;
  const C = resample(nodes.map((p) => [p[0], p[1]]), n);
  // 太さは 芯の 長さに あわせて わりふる（点の 番号で わりふると、点の こんだ くびの ほうへ 太さが ずれた）
  let run = 0;
  const wide = nodes.map((p, i) => [(run += i ? Math.hypot(p[0] - nodes[i - 1][0], p[1] - nodes[i - 1][1]) : 0), p[2]]);
  const R = resample(wide, n).map((p) => p[1]);
  const N = C.map((_, i) => {
    const [a, b] = [C[Math.max(0, i - 1)], C[Math.min(n - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
  const rnd = seeded(seed);
  const list = [];
  for (let i = rows - 1; i >= 0; i--) {
    const row = [];
    for (let j = 0; j < cols; j++) {
      const s = clamp(lerp(from, to, (i + rnd()) / rows));
      const k = Math.min(n - 1, Math.round(s * (n - 1)));
      const th = lerp(-86, 86, (j + rnd()) / cols) * D; // -90 = 上の ふち、90 = 下の ふち
      const [v, z] = [Math.sin(th), Math.cos(th)];
      const [t, r] = [N[k], R[k]];
      const nn = [-t[1], t[0]]; // 下むきの よこ
      const p = [C[k][0] + nn[0] * v * r * 0.98, C[k][1] + nn[1] * v * r * 0.98];
      const lit = nn[0] * v * SUN[0] + nn[1] * v * SUN[1] + z * SUN[2];
      // ふちの 毛は みじかく ねかせる（長く 立てると りんかくが とげに 見えた）
      const L = len * (0.7 + rnd() * 0.6) * lerp(1, 0.6, Math.abs(v) ** 3);
      const dir = Math.atan2(t[1], t[0]) + v * side * lerp(1, 0.4, Math.abs(v) ** 3) + (rnd() - 0.5) * spread;
      row.push([tuft(p, dir, L, width * (0.7 + rnd() * 0.6), (rnd() - 0.5) * 0.2), color(s, v, lit, rnd(), rnd())]);
    }
    list.push(...row);
  }
  return { base: snake(nodes.map((p) => [p[0], p[1]]), resample(wide, 30).map((p) => p[1] * 1.94), 60), fur: bundle(list), C, R, N };
}

// ---------- ラッコ ----------
// 写真で はかった 比: あたまの はばは ぜんちょうの 4ぶんの1、しっぽは 5ぶんの1、うしろあしは 6ぶんの1、水から 出た どうの 厚みは 6ぶんの1（写真 04・08）。
// くびと むねは あたまと おなじ 厚み（写真 03・04・10）。からだの 厚みの 4ぶんの1は 水めんの 下。
// 顔（写真 16・10）: あたまは よこに ひらたい（はば 1.3 : 高さ 1）。はなの 黒い ところは はばの 4ぶんの1も あり、目は はなと 同じ 高さで 小さく（はばの 6%）、
// 左右に はなれる（はばの 半分）。耳は 目より 下の よこに、小さく ねて つく。
const FUR = {
  deep: [30, 20, 15], dark: [56, 39, 29], mid: [92, 67, 49], warm: [128, 97, 73], silver: [180, 160, 138], shine: [206, 192, 176],
  cream: [234, 217, 184], pale: [246, 236, 214], tan: [200, 170, 130], brow: [140, 108, 78],
};
// 光の 強さ → 毛の 色（かげ → こげちゃ → ちゃ → ぬれた 光）。r の ばらつきは 小さく
const coat = (lit, r, tones, vary = 0.2) => {
  const l = clamp(lit * 0.78 + 0.16 + (r - 0.5) * vary);
  const [a, b, c, d] = tones;
  return l < 0.35 ? mixC(a, b, l / 0.35) : l < 0.7 ? mixC(b, c, (l - 0.35) / 0.35) : mixC(c, d, (l - 0.7) / 0.3);
};

const SEA = 4; // 水めんの 高さ（まよこ）
// くびは 耳の うしろから はじめ、まるく ふくらんで かたへ つづく（耳の 下から はじめると かどと すきまが でき、あたまを のせた ように 見えた）
const BODY = [[-62, -36, 5], [-64, -30, 10.5], [-65, -23.5, 14.5], [-63.6, -16.6, 17], [-57, -10.8, 19.2], [-46, -9, 20], [-26, -7, 20.5], [0, -6, 20.5], [24, -5, 20], [42, -4.4, 19.6], [55, -2.6, 15], [64, -1, 9], [71, 0.4, 5]];
const TAIL = [[44, -5, 10], [54, -4, 11], [64, -2, 9.4], [78, 0.5, 8], [92, 2.5, 6], [103, 3.6, 3.6], [109, 4, 1.4]];

function buildOtter() {
  const body = furTube(BODY, {
    rows: 51, cols: 29, len: 7, width: 1.45, seed: 5,
    color: (s, v, lit, r, q) => {
      // のど（あごの すぐ 下）は 顔と おなじ しろっぽい 毛、むねは 銀いろがかって、おなかから しっぽは こい ちゃいろ（写真 04）
      const front = 1 - ease(s + (q - 0.5) * 0.06, 0.14, 0.46);
      const t = [mixC(FUR.deep, FUR.dark, front), mixC(FUR.dark, FUR.mid, front), mixC(FUR.mid, FUR.silver, front * 0.7), mixC(FUR.warm, FUR.shine, front * 0.8)];
      return coat(lit, r, t);
    },
  });
  const tail = furTube(TAIL, { rows: 30, cols: 14, len: 5, width: 1.1, seed: 9, side: 0.1, spread: 0.2, color: (s, v, lit, r) => coat(lit - 0.04, r, [mixC(FUR.deep, FUR.dark, 0.6), FUR.dark, FUR.mid, FUR.warm]) });
  // うで・もも: つけねは からだの 毛の 色、先へ こく なる
  const arm = (nodes, seed, k = 0, o = {}) => furTube(nodes, { rows: 22, cols: 15, len: 4.6, width: 1.1, seed, side: 0.2, to: 0.97, ...o, color: (s, v, lit, r) => coat(lit + k, r, [mixC(FUR.deep, FUR.dark, 0.5), FUR.dark, mixC(mixC(FUR.mid, FUR.silver, 0.4 * (o.pale ?? 1)), mixC(FUR.dark, FUR.mid, 0.6), ease(s, 0, 0.9)), mixC(mixC(FUR.warm, FUR.silver, 0.8 * (o.pale ?? 1)), FUR.mid, ease(s, 0, 0.9))]) });
  return {
    body, tail,
    near: arm([[-37, -8, 11], [-26, -3, 10.5], [-15, -5, 9], [-9, -12, 7], [-6, -19, 5.4]], 21),
    far: arm([[-34, -20, 11], [-27, -30, 9], [-20, -39, 7], [-13, -45, 5.4]], 22, -0.1),
    // てくびの 毛は 手の つけねに かぶせる（手が あとから つけた 箱に 見えない）
    farWrist: arm([[-20, -35.6, 6], [-14.6, -41.4, 5.6], [-10.6, -44.4, 5], [-7.6, -44, 4]], 25, -0.06, { pale: 0.3, rows: 9, cols: 11 }),
    thigh: arm([[53, 7, 11], [50, -1, 12.5], [44, -9, 11.5], [38, -14.4, 8.6], [34.5, -17.4, 5.6], [33, -18.8, 3]], 23, 0.06, { pale: 0.25, from: 0.04, rows: 26, cols: 20 }),
    farThigh: arm([[45, -8, 11], [45, -17, 10], [43, -25, 7.4], [41.5, -30, 6]], 24, -0.1, { pale: 0.1 }),
    throat: throatFur(),
    nearFoot: buildPaddle([33, -18.6], -150, 32, 9.8, 42),
    farFoot: buildPaddle([42, -28], -114, 28, 9, 41, 0.86),
    farPaw: buildPaw(-7.4, -43.4, 5.4, 4, 1.15, 0.9),
    nearPaw: buildPaw(-4, -23, 5.6, 4.2, -1.3),
    face: buildFace(),
    shine: shineHairs(body),
  };
}

// あごの 下から むねへ ながれる しろっぽい 毛。顔の 毛と むねの 毛を かさねて、あたまと くびの さかいを なくす
function throatFur() {
  const rnd = seeded(61);
  const list = [];
  for (let i = 0; i < 620; i++) {
    const f = 1 - i / 620; // 1 = あごから 遠い ほう（先に 描く）
    const a = lerp(14, 176, rnd()) * D;
    // 耳の 下（左）では あたまの すぐ そばだけに はやす（遠くまで ならべると 毛が からだの 外に うく）
    const g = f * lerp(1, 0.1, ease(a / D, 96, 150));
    const p = hp(Math.cos(a) * (HEAD.rx - 3 + g * 15), Math.sin(a) * (HEAD.ry - 3 + g * 13));
    const dir = lerp(a, 0.35, 0.45) + (rnd() - 0.5) * 0.5;
    const lit = 0.62 - Math.sin(a) * 0.3 + (rnd() - 0.5) * 0.16 - 0.26 * Math.exp(-((f - 0.12) ** 2) * 60);
    const c = lit < 0.5 ? mixC(FUR.brow, FUR.tan, lit * 2) : mixC(FUR.tan, FUR.cream, (lit - 0.5) * 2);
    if (rnd() > f * 0.85) list.push([tuft(p, dir, 4 + rnd() * 3, 1.2, (rnd() - 0.5) * 0.3), mixC(c, FUR.mid, ease(f + (rnd() - 0.5) * 0.2, 0.2, 1) * 0.75)]);
  }
  return bundle(list, 200);
}

// ところどころの ぬれて 光る 毛（上の ほうだけ）
function shineHairs(T) {
  const rnd = seeded(77);
  return Array.from({ length: 360 }, () => {
    const k = Math.floor((0.12 + rnd() * 0.82) * 79);
    const v = -0.85 + rnd() * 1.1;
    const [t, r] = [T.N[k], T.R[k]];
    const p = [T.C[k][0] - t[1] * v * r, T.C[k][1] + t[0] * v * r];
    const a = Math.atan2(t[1], t[0]) + v * 0.25 + (rnd() - 0.5) * 0.3;
    return tuft(p, a, 3.5 + rnd() * 4.5, 0.55, (rnd() - 0.5) * 0.3);
  });
}

// 顔の 座標: まんなか（0, 0）、右 = x、下 = y。かたむきと 場所は HEAD で かける
const HEAD = { x: -54, y: -31, rx: 21.5, ry: 16.4, tilt: -8 * D };
const hp = (x, y) => [HEAD.x + x * Math.cos(HEAD.tilt) - y * Math.sin(HEAD.tilt), HEAD.y + x * Math.sin(HEAD.tilt) + y * Math.cos(HEAD.tilt)];
const NOSE = [3.5, -1.5];
function headR(a) {
  // ひらたい あたま: 上は 平らで、ほおの 下が ふくらむ
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const k = 1 / Math.hypot(c / HEAD.rx, s / HEAD.ry);
  return k * (1 + 0.05 * Math.cos(2 * (a - 45 * D)) + 0.05 * Math.cos(2 * (a - 135 * D)) - 0.05 * ease(-s, 0.7, 1));
}
const EYES = [[-7.6, -4.2, 1.7, 1], [14, -4.8, 1.5, 0.8]];
function buildFace() {
  const rnd = seeded(31);
  const list = [];
  const rings = 30;
  for (let i = rings - 1; i >= 0; i--) {
    const m = Math.round(lerp(18, 92, i / (rings - 1)));
    for (let j = 0; j < m; j++) {
      const a = ((j + rnd() * 0.8) / m) * 2 * PI;
      const f = (i + rnd() * 0.9) / rings;
      const e = headR(a);
      const rim = [Math.cos(a) * e, Math.sin(a) * e];
      const p = mix(NOSE, rim, 0.08 + 0.89 * f);
      // ふくらみ: 頭の まるみに、はなの 両わきの ひげの ふくらみを 足す
      const [nx, ny] = [p[0] / HEAD.rx, p[1] / HEAD.ry];
      const z = Math.sqrt(clamp(1 - nx * nx - ny * ny, 0.02));
      const puff = [-3, 10].reduce((t, x) => {
        const [u, v] = [(p[0] - x) / 7.5, (p[1] - 4.8) / 5.6];
        return u * u + v * v < 1 ? (-u * 0.42 - v * 0.62) * 0.5 : t;
      }, 0);
      const lit = nx * SUN[0] + ny * SUN[1] + z * SUN[2] + puff;
      // 毛の むき: はなから 外へ ながれ、ふちでは くび（右下）の ほうへ ねる
      const out = Math.atan2(rim[1] - NOSE[1], rim[0] - NOSE[0]);
      const dir = out + (rnd() - 0.5) * 0.36 + (p[1] > 0 ? (p[0] < NOSE[0] ? -0.3 : 0.25) : 0);
      const r = rnd();
      const back = ease(-nx * 0.5 - ny * 0.85 + (r - 0.5) * 0.24, 0.46, 1.02); // ひたいから うしろほど ちゃいろ
      // 目の まわりは 少し くらい（写真 16・10）。まっしろだと ぬいぐるみに 見えた
      const mask = Math.max(...EYES.map(([x, y, , k]) => Math.exp(-(((p[0] - x) / (4.6 * k)) ** 2) - ((p[1] - y + 0.4) / 3.6) ** 2)));
      const l = clamp(lit * 0.74 + 0.15 + ease(p[1], 6, 12) * 0.12 + (r - 0.5) * 0.24);
      const light = l < 0.4 ? mixC(FUR.brow, FUR.tan, l / 0.4) : l < 0.75 ? mixC(FUR.tan, FUR.cream, (l - 0.4) / 0.35) : mixC(FUR.cream, FUR.pale, (l - 0.75) / 0.25);
      const c = mixC(light, coat(lit, r, [FUR.dark, FUR.mid, FUR.warm, FUR.silver]), back * 0.72);
      list.push([tuft(hp(...p), dir + HEAD.tilt, (f > 0.8 ? 2.6 : lerp(1.8, 3.6, f)) * (0.7 + rnd() * 0.6), lerp(0.75, 1.1, f), (rnd() - 0.5) * 0.3), mixC(c, FUR.mid, mask * 0.62)]);
    }
  }
  return bundle(list, 420);
}

// うしろあし: ひらたい 大きな ひれ。[bx, by] = 足くび、deg = 先の むき、L = いちばん 長い ゆびまで、W = 先の はばの 半分。
// いちばん 外の ゆび（上の ふち）が うちの ゆびの 1.4ばい 長く、先の ふちは ななめ。みずかきは ゆびの 先まで はり、毛も 先まで はえる（写真 04・11）。
// ゆびの あいだを 切れこませたり、つめを 外へ つき出したり すると、人の 手や てぶくろに 見えた。先は あさい なみに して、ゆびは うっすら すじだけで 見せる
function buildPaddle([bx, by], deg, L, W, seed, k = 1) {
  const [c, s] = [Math.cos(deg * D), Math.sin(deg * D)];
  const sg = c < 0 ? 1 : -1; // 上の ふちを v = -1 に する
  const at = (u, v) => [bx + u * c + v * s * sg, by + u * s - v * c * sg];
  const half = curveW;
  const reach = (v) => L * lerp(1, 0.7, (v + 1) / 2); // v = -1（外の ゆび）が いちばん 長い
  const mid0 = (u) => -W * 0.16 * (u / L) ** 2; // 外の ゆびの ほうへ すこし そる
  const edge = (u, v) => at(u, mid0(u) + v * half(u / L) * W);
  const toes = [-0.86, -0.46, -0.04, 0.38, 0.78];
  const out = [edge(-5, -1), edge(L * 0.3, -1), edge(L * 0.6, -1), edge(L * 0.84, -1)];
  const tips = [];
  toes.forEach((v, i) => {
    const r = reach(v);
    out.push(edge(reach(v - 0.11) - 0.2, v - 0.11), edge(reach(v + 0.11) - 0.2, v + 0.11));
    tips.push([edge(r - 1.9, v), edge(r - 0.7, v)]);
    if (i < 4) out.push(edge((r + reach(toes[i + 1])) / 2 - 0.9, (v + toes[i + 1]) / 2));
  });
  out.push(edge(L * 0.52, 1), edge(L * 0.28, 1), edge(-5, 1));
  const rnd = seeded(seed);
  const list = [];
  for (let i = 25; i >= 0; i--) {
    for (let j = 0; j < 26; j++) {
      const v = -0.98 + ((j + rnd()) / 26) * 1.96;
      const u = lerp(-4, reach(v) - 2.4, (i + rnd()) / 26);
      const f = clamp(u / L);
      const near = Math.min(...toes.map((t) => Math.abs(v - t))); // 0 = ゆびの 上、0.2 = みずかきの まんなか
      const l = 0.44 + 0.14 * (1 - ease(f, 0.02, 0.45)) - v * 0.2 + (0.1 - near) * 0.9 * ease(f, 0.3, 0.8) - 0.1 * ease(f, 0.6, 1) + (rnd() - 0.5) * 0.14;
      const col = l < 0.4 ? mixC(FUR.deep, FUR.dark, l / 0.4) : mixC(FUR.dark, FUR.warm, (l - 0.4) / 0.6);
      const [p, q] = [edge(u, v), edge(u + 3 + rnd() * 1.6, v + (rnd() - 0.5) * 0.12)];
      list.push([tuft(p, Math.atan2(q[1] - p[1], q[0] - p[0]), Math.hypot(q[0] - p[0], q[1] - p[1]), 1.05), tone(col, k)]);
    }
  }
  return { out, fur: bundle(list), tips, bones: toes.flatMap((v) => [1.5, 0.7].map((w) => snake([edge(L * 0.3, v * 0.8), edge(L * 0.5, v * 0.95), edge(reach(v) - 2.4, v)], [0.05, w, w, 0.3], 8).outline)), top: out.slice(0, 5) };
}
// ひれの はば（足くび → 先）
const curveW = (t) => lerp(0.56, 1.1, ease(t, 0.05, 0.95));
function paddle(ctx, { out, fur, tips, bones, top }) {
  shape(ctx, out, css(FUR.dark), '#1a100a', 0.9);
  within(ctx, out, () => {
    paintFur(ctx, fur);
    // ゆびの ほね: みずかきの 下で うっすら もり上がる
    for (const b of bones) shape(ctx, b, 'rgba(170,138,108,0.13)', null);
    stroke(ctx, top, 'rgba(190,166,140,0.28)', 1.6);
  });
  // つめは 小さく、ふちの 中に おさめる
  for (const [p, q] of tips) stroke(ctx, [p, q], '#0f0906', 0.75);
}

// アサリに にた 二枚貝。(x, y) = まんなか、r = 大きさ、rot = ちょうつがいの むき
function clam(ctx, x, y, r, rot) {
  const at = (a, k) => {
    const [u, v] = [Math.cos(a) * r * 1.16 * k, Math.sin(a) * r * 0.92 * k + r * 0.1 * k];
    return [x + u * Math.cos(rot) - v * Math.sin(rot), y + u * Math.sin(rot) + v * Math.cos(rot)];
  };
  const beak = [x + Math.sin(rot) * r * 0.86, y - Math.cos(rot) * r * 0.86];
  const out = Array.from({ length: 26 }, (_, i) => at((i / 26) * 2 * PI - PI / 2, 1));
  out[0] = [...beak, 1];
  shape(ctx, out, rgrad(ctx, x - r * 0.4, y - r * 0.4, r * 1.9, ['#fbf1dc', '#e2c9a0', '#a8845a']), '#5c4128', 0.7);
  within(ctx, out, () => {
    // ふくらみに そった わ（成長の すじ）と、ちょうつがいからの 細い すじ
    for (let k = 1; k <= 8; k++) {
      const f = k / 8.6;
      const ring = Array.from({ length: 17 }, (_, i) => mix(beak, at(lerp(-0.35, PI + 0.35, i / 16), 1), f ** 0.85));
      stroke(ctx, ring, k % 3 ? 'rgba(122,86,50,0.4)' : 'rgba(96,62,34,0.62)', k % 3 ? 0.4 : 0.75);
    }
    for (let i = 1; i < 12; i++) stroke(ctx, [mix(beak, at((i / 12) * PI, 1), 0.3), at((i / 12) * PI, 1)], 'rgba(130,96,60,0.26)', 0.35);
  });
}

// まえあし: ひらたい ミトン。ゆびは みじかく くっついて、先に あさい きれこみ、小さな つめ（写真 07・15）。
// (x, y) = 手の ひらの まんなか、dir = 先の むき、a・b = 長さと はばの 半分
function buildPaw(x, y, a, b, dir, k = 1) {
  const [c, s] = [Math.cos(dir), Math.sin(dir)];
  const P = (u, v) => [x + u * a * c - v * b * s, y + u * a * s + v * b * c];
  const toes = [[-0.76, 0.72], [-0.38, 0.94], [0.02, 1], [0.42, 0.93], [0.78, 0.7]];
  const edge = [P(-1, -0.74), P(-0.3, -0.98), P(0.3, -1.02)];
  toes.forEach(([v, u], i) => {
    edge.push(P(u - 0.14, v - 0.17), P(u, v), P(u - 0.14, v + 0.17));
    if (i < 4) edge.push(P((u + toes[i + 1][1]) / 2 - 0.24, (v + toes[i + 1][0]) / 2));
  });
  edge.push(P(0.3, 1.02), P(-0.3, 0.98), P(-1, 0.74));
  const rnd = seeded(Math.round(x * 7 + 300));
  const list = [];
  for (let i = 14; i >= 0; i--) {
    for (let j = 0; j < 13; j++) {
      const [u, v] = [-1.2 + (i + rnd()) * 0.135, -1 + (j + rnd()) * 0.154];
      const [px, py] = [u * c - v * s, u * s + v * c];
      const lit = 0.34 - px * 0.16 - py * 0.24 + (rnd() - 0.5) * 0.14;
      list.push([tuft(P(u, v), dir + (rnd() - 0.5) * 0.4, 2 + rnd(), 0.8), tone(coat(lit, 0.5, [FUR.deep, FUR.dark, FUR.mid, FUR.warm]), k)]);
    }
  }
  const gaps = toes.slice(0, 4).map(([v], i) => [P(0.28, ((v + toes[i + 1][0]) / 2) * 0.94), P(0.8, (v + toes[i + 1][0]) / 2)]);
  return { edge, fur: bundle(list), gaps, claws: toes.map(([v, u]) => [P(u - 0.04, v), P(u + 0.12, v * 0.98)]), base: css(tone(FUR.dark, k)) };
}
function paw(ctx, { edge, fur, gaps, claws, base }) {
  shape(ctx, edge, base, null);
  within(ctx, edge, () => {
    paintFur(ctx, fur);
    for (const w of [1.1, 0.5]) strands(ctx, gaps, 'rgba(10,6,4,0.36)', w);
  });
  // つけねの ふちは うでの 毛に まぜる ため、線は 手の 先の ほうだけ
  stroke(ctx, edge.slice(1, -1), 'rgba(22,13,8,0.9)', 0.6);
  strands(ctx, claws, '#b7a68c', 0.5);
}

function face(ctx) {
  // 口と はなの まわりの ふくらみ（ひげの はえる ところ）
  const F = (list) => list.map((p) => hp(p[0], p[1]));
  for (const [x, y, r] of [[-2, 4.8, 7], [9, 4.4, 6.4]]) {
    const [cx, cy] = hp(x, y);
    ctx.fillStyle = rgrad(ctx, cx - 1, cy - 1.6, r, ['rgba(255,250,236,0.5)', 'rgba(255,248,232,0.24)', 'rgba(255,248,232,0)']);
    ctx.fillRect(cx - r - 2, cy - r - 2, r * 2 + 4, r * 2 + 4);
  }
  // はなすじから 口: みじかい「人」の 字。口の はしは 上げない（わらわせると ぬいぐるみに なる）
  stroke(ctx, F([[3.7, 2.4], [3.8, 5.6]]), '#3a261a', 0.8);
  stroke(ctx, F([[-2.6, 8.4], [-0.8, 8.2], [1.6, 7.4], [3.8, 5.9], [5.8, 7.2], [7.8, 7.8], [9.4, 7.8]]), '#3a261a', 0.75);
  shape(ctx, F([[1.2, 7.8], [3.8, 6.4], [6.2, 7.5], [4, 8.9]]), '#4e2c22', null);
  // はな: 大きな 黒い 三角の かわ。あなは よこの 下
  const nose = F([[-1.4, -4.4], [0.8, -6], [3.6, -6.5], [6.2, -6], [8, -4.4], [8.2, -2.4], [6.8, 0], [5, 1.6], [3.6, 3], [2.2, 1.7], [0.2, 0.1], [-1.5, -2.2]]);
  const n0 = hp(1.6, -4.6);
  shape(ctx, nose, rgrad(ctx, n0[0], n0[1], 10, ['#5e544f', '#2e2724', '#120d0c']), '#0d0908', 0.5);
  for (const [x, y, s] of [[0.7, -1.4, -1], [6.4, -1.6, 1]]) shape(ctx, F([[x - 1.2 * s, y - 0.8], [x + 0.6 * s, y - 0.9], [x + 1.1 * s, y + 0.3], [x - 0.1 * s, y + 0.5]]), '#050303', null);
  stroke(ctx, F([[0.8, -5], [3.2, -5.6], [5.4, -5.2]]), 'rgba(255,255,255,0.22)', 0.7);
  // 目: 小さく くらい。上の まぶたが すこし かぶさる（まんまるに 見ひらくと おもちゃの 目に 見えた）
  for (const [x, y, r, k] of EYES) {
    const [ex, ey] = hp(x, y);
    for (let i = 1; i <= 5; i++) oval(ctx, ex, ey, (r + i * 0.34) * k, r * 0.9 + i * 0.26, 'rgba(70,44,26,0.12)', null, 0, HEAD.tilt);
    oval(ctx, ex, ey, r * k, r * 0.86, '#170e09', '#21140c', 0.4, HEAD.tilt);
    disc(ctx, ex - r * 0.3 * k, ey - r * 0.28, r * 0.2, 'rgba(255,255,255,0.85)');
    stroke(ctx, [hp(x - 2.5 * k, y + 0.1), hp(x - 1.2 * k, y - 1.15), hp(x + 0.6 * k, y - 1.35), hp(x + 2.4 * k, y - 0.3)], 'rgba(54,34,22,0.85)', 0.8);
  }
}

// 耳: 小さく まるめた 葉の ような 耳。目より 下の よこに ねて つき、つけねは 毛に うもれる
function ear(ctx, x, y, r, dir) {
  const [cx, cy] = hp(x, y);
  const a = dir + HEAD.tilt;
  const P = (u, v) => [cx + (u * Math.cos(a) - v * Math.sin(a)) * r, cy + (u * Math.sin(a) + v * Math.cos(a)) * r];
  shape(ctx, [P(-0.9, -0.6), P(0.1, -0.9), P(0.95, -0.5), P(1.15, 0.1), P(0.6, 0.6), P(-0.9, 0.6)], rgrad(ctx, cx, cy, r * 1.5, [css(FUR.mid), css(FUR.dark)]), '#22160e', 0.55);
  shape(ctx, [P(-0.6, -0.25), P(0.2, -0.45), P(0.72, -0.1), P(0.3, 0.25), P(-0.6, 0.3)], 'rgba(18,10,6,0.72)', null);
}

function whiskers(ctx) {
  const rnd = seeded(12);
  const mk = (sx) => Array.from({ length: 11 }, (_, i) => {
    const y = 2.6 + (i % 4) * 1.5 + rnd() * 0.6;
    const x0 = sx < 0 ? -2.6 - (i % 3) * 1.8 : 8.6 + (i % 3) * 1.6;
    const l = 9 + rnd() * 8;
    const a = lerp(14, 72, (i % 4) / 3 * 0.7 + rnd() * 0.3) * D;
    const e = [x0 + sx * Math.cos(a) * l, y + Math.sin(a) * l];
    const m = [x0 + sx * Math.cos(a * 0.6) * l * 0.5, y + Math.sin(a * 0.6) * l * 0.42];
    return resample([hp(x0, y), hp(...m), hp(...e)], 8);
  });
  const all = [...mk(-1), ...mk(1)];
  strands(ctx, all, 'rgba(110,86,62,0.6)', 0.45);
  strands(ctx, all.map((l) => l.map(([x, y]) => [x - 0.14, y - 0.2])), 'rgba(255,252,242,0.92)', 0.3);
}

// 水めん: まよこの 1本。からだの 下の ふちに そって 引くと、ラッコが 坂を すべって いる ように 見えた
const sea = (x) => SEA + Math.sin(x * 0.21) * 0.35 + Math.sin(x * 0.083 + 1) * 0.35;
const surface = (x0, x1) => Array.from({ length: 48 }, (_, i) => {
  const x = lerp(x0, x1, i / 47);
  return [x, sea(x)];
});
// 水の 中の からだ: 青く すけて、下ほど うすく きえる。まわりの 水も ほんの すこしだけ ぬる
function under(ctx, O) {
  const top = surface(-80, 114);
  shape(ctx, [...top, [92, SEA + 7], [60, SEA + 13], [10, SEA + 15.5], [-40, SEA + 14.5], [-68, SEA + 8]], lgrad(ctx, 0, SEA, 0, SEA + 16, ['rgba(120,176,204,0.2)', 'rgba(120,176,204,0)']), null);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(114, 20);
  ctx.lineTo(-80, 20);
  for (const [x, y] of top) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.clip();
  const deep = lgrad(ctx, 0, SEA, 0, SEA + 12, ['rgba(86,112,126,0.86)', 'rgba(128,162,180,0.6)', 'rgba(158,196,214,0.32)']);
  // どうと しっぽは 1つの 道で ぬる（べつべつに ぬると、かさなりが こく なって 切れ目に 見えた）
  ctx.beginPath();
  trace(ctx, O.tail.base.outline);
  trace(ctx, O.body.base.outline);
  ctx.fillStyle = deep;
  ctx.fill();
  ctx.restore();
}
// さざなみ: くび・わき・しっぽで からだに ふれる 細い 線
function ripples(ctx) {
  for (const [x0, x1, dy, w, a] of [[-82, -58, 0, 0.9, 0.85], [-60, -14, 0.2, 0.8, 0.8], [-20, 34, 0, 0.9, 0.85], [28, 72, 0.2, 0.8, 0.8], [66, 115, 0, 0.9, 0.85], [-74, -50, 4.6, 0.6, 0.5], [-6, 26, 9, 0.6, 0.45], [70, 98, 5, 0.6, 0.5]]) {
    const L = surface(x0, x1).filter((_, i) => i % 4 === 0 || i === 47).map(([x, y]) => [x, y + dy]);
    shape(ctx, snake(L, [0.08, w, w * 1.2, w, 0.08], 30).outline, `rgba(92,146,176,${a})`, null);
  }
}

export const otter = {
  group: 'seal', level: 1, similar: ['seal', 'sealion', 'penguin'],
  box: [-84, -58.5, 116, 21],
  draw(ctx) {
    const O = memo('otter', buildOtter);
    // bare = つけねの 下じきを 描かない（うで・もも は つけねの 毛が からだの 毛に まざって つづく）
    const part = (T, fill, bare = false) => {
      const { up, down, outline } = T.base;
      const cut = Math.round(up.length * 0.4);
      shape(ctx, bare ? [...up.slice(cut), ...down.slice(cut).reverse()] : outline, fill, null);
      paintFur(ctx, T.fur);
    };
    under(ctx, O);
    // 水めんより 上だけに 描く
    const above = () => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-84, -60);
      for (const [x, y] of surface(-84, 116)) ctx.lineTo(x, y);
      ctx.lineTo(116, -60);
      ctx.closePath();
      ctx.clip();
    };
    above();
    part(O.tail, css(mixC(FUR.dark, FUR.mid, 0.3)));
    paddle(ctx, O.farFoot);
    part(O.farThigh, css(FUR.dark));
    part(O.far, css(FUR.dark));
    part(O.body, lgrad(ctx, 0, -26, 0, 14, [css(FUR.mid), css(FUR.dark), css(FUR.deep)]));
    paintFur(ctx, [['rgba(206,186,162,0.3)', O.shine]]);
    paddle(ctx, O.nearFoot);
    part(O.thigh, css(mixC(FUR.dark, FUR.mid, 0.12)));
    ctx.restore();
    paintFur(ctx, O.throat);
    clam(ctx, -3, -32, 9.4, 0.3);
    paw(ctx, O.farPaw);
    paintFur(ctx, O.farWrist.fur);
    above();
    part(O.near, css(FUR.dark), true);
    ctx.restore();
    paw(ctx, O.nearPaw);
    ear(ctx, -20.6, 1.6, 3.4, 2.75);
    ear(ctx, 20.6, 0.4, 3, 0.35);
    shape(ctx, Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * 2 * PI;
      return hp(Math.cos(a) * headR(a) * 0.96, Math.sin(a) * headR(a) * 0.96);
    }), css(FUR.tan), null);
    paintFur(ctx, O.face);
    face(ctx);
    whiskers(ctx);
    ripples(ctx);
  },
};

export const SPECIES = { otter };
export const MARK_POINTS = { otter: [[8, 4.4, 1], [2, -35, 1], [34.5, -44, 1], [-61, -40, -1]] };
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
