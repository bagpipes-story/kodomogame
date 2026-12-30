// catalog/herp19.js — はちゅうるい・りょうせいるいの ずかん画（v0.59.0 で はじめから 描きなおした ナイルワニ）。きまりは catalog/herp.js の 先頭。
// まえの 絵は アリゲーターや カイマンと 同じ りんかく（まよこ・ひだり向き）で、色しか ちがわず、小さな トカゲに 見えた。
// そこで すがたを かえた: ななめ まえから 見て、あたまを もちあげて 口を あけ、からだは おくへ、しっぽは まがって もどって くる。
//
// 組み方: ななめ まえの 体を 紙の 上で じかに 決めると、つつの まるみと うろこの 列が ずれて ひらたく なるので、
// 体を 立体（はば・高さ・芯の 道）で 決め、カメラで 平らに うつす。うろこは 1まいずつ 小さな 面に して、光の あたりかたで 色を きめ、おくから じゅんに ぬる。
// 立体の 計算は 1回だけ（store）。絵を 描く ときは おぼえた 面を ぬるだけなので はやい。

import { PI, rgrad, seeded } from '../draw.js';

// ---------- 数の 道具 ----------
const D = PI / 180;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (v, a, b) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; // hypot は おそい（なんまん回も よぶ）
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mid = (...p) => {
  const m = [0, 0, 0];
  for (const q of p) for (let k = 0; k < 3; k++) m[k] += q[k] / p.length;
  return m;
};
const tone = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const mixP = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mixC = (a, b, t) => [0, 1, 2].map((k) => lerp(a[k], b[k], clamp(t)));

// [[場所, 値], …] を なめらかに つなぐ（表の 点を こえて ふくらまない つなぎ方）
function curve(tab) {
  const n = tab.length;
  const d = [];
  for (let i = 0; i < n - 1; i++) d.push((tab[i + 1][1] - tab[i][1]) / (tab[i + 1][0] - tab[i][0]));
  const m = tab.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  });
  return (x) => {
    if (x <= tab[0][0]) return tab[0][1];
    if (x >= tab[n - 1][0]) return tab[n - 1][1];
    let i = 0;
    while (x > tab[i + 1][0]) i++;
    const h = tab[i + 1][0] - tab[i][0];
    const t = (x - tab[i][0]) / h;
    const u = 1 - t;
    return tab[i][1] * (1 + 2 * t) * u * u + m[i] * h * t * u * u + tab[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u;
  };
}
const store = new Map();
const memo = (key, make) => {
  if (!store.has(key)) store.set(key, make());
  return store.get(key);
};

// ---------- ナイルワニの 立体（あたまの 長さ = 100） ----------
// x = 右、y = 上、z = 手前
const CAM = { elev: 20 * D, far: 700, scale: 0.36 };
const VIEW = [0, Math.sin(CAM.elev), Math.cos(CAM.elev)];
const SUN = unit([-0.5, 0.78, 0.42]);
const HALF = unit(add(SUN, VIEW));
// 面が こちらを むくか（カメラの 場所から はかる。どこでも 同じ むきで はかると、絵の はしの しっぽの 下が ぎざぎざに 欠けた）
const EYE = tone(VIEW, CAM.far);
const facing = (n, p) => {
  const v = [EYE[0] - p[0], EYE[1] - p[1], EYE[2] - p[2]];
  return dot(n, v) / Math.sqrt(dot(v, v));
};

function project([x, y, z]) {
  const v = y * Math.cos(CAM.elev) - z * Math.sin(CAM.elev);
  const d = z * Math.cos(CAM.elev) + y * Math.sin(CAM.elev);
  const k = (CAM.far / (CAM.far - d)) * CAM.scale;
  return [x * k, -v * k, d];
}

const C = {
  olive: [122, 116, 76], back: [86, 86, 60], leg: [106, 101, 66], black: [30, 28, 20], flank: [186, 168, 112], belly: [234, 224, 186],
  jaw: [214, 200, 146], lip: [226, 214, 166], flesh: [226, 178, 146], gum: [206, 140, 116], throat: [96, 44, 36], tongue: [222, 172, 136], tooth: [246, 240, 218],
};

function buildNile() {
  const faces = [];
  const rim = []; // 外がわの ふちに なる 面（よこを むいた 面だけで 足りる）
  const rnd = seeded(77);
  const spot = seeded(14); // しみの 場所だけの らんすう（うろこの 数を かえても、しみが うごかない）
  // 面を 1まい 足す。out = 外の むき（うらがえしを なおす ため）、two = うらからも 見える うすい もの
  function face(pts, col, { out = null, two = false, bias = 0, line = 0.3, amb = 0.4, shine = 0.16, n0 = null, base = false, bed = null, batch = false, rimAt = 0.4 } = {}) {
    let n = n0 ?? unit(cross(sub(pts[1], pts[0]), sub(pts[pts.length - 1], pts[0])));
    if (out && dot(n, out) < 0) n = n.map((v) => -v);
    const f = facing(n, pts[0]);
    if (f < -0.02) {
      if (!two) return;
      n = n.map((v) => -v);
    }
    const q = pts.map(project);
    const depth = q.reduce((t, p) => t + p[2], 0) / q.length + bias;
    // ふちへ むかう 面（|f| が 小さい）ほど くらく＝ まるみ
    const l = amb + (1 - amb) * clamp(dot(n, SUN) * 0.62 + 0.38) * (0.72 + 0.28 * clamp(Math.abs(f) * 1.6));
    const s = clamp(dot(n, HALF)) ** 14 * shine;
    const c = col.map((v, i) => clamp(v * l * [1.12, 1.08, 1.0][i] + s * 255, 0, 255));
    if ((base || bed) && f < rimAt) rim.push(bed ?? q);
    faces.push({ q, d: depth, c, line, bed, batch });
  }

  // うろこ 1まい。面 P(u, v) の u0〜u1・v0〜v1 に まるい かどの 板を のせる（四角の ますめの ままだと ブロックの おもちゃに 見えた）。
  // bed = みぞに なる 下じき
  const ROUND = [[0, 0.3], [0.3, 0], [0.84, 0.05], [1, 0.62], [0.7, 1], [0.12, 0.92]];
  function scale(P, u0, u1, v0, v1, col, { out, gap = 0.07, jit = 0.1, ...o }) {
    const p0 = P(u0, v0);
    if (facing(out, p0) < -0.55 * Math.sqrt(dot(out, out))) return; // まうらは はじめから 計算しない
    const q = [p0, P(u0, v1), P(u1, v1), P(u1, v0)];
    const n0 = unit(cross(sub(q[2], q[0]), sub(q[1], q[3])));
    const n = dot(n0, out) < 0 ? tone(n0, -1) : n0;
    const f = facing(n, q[0]);
    if (f < -0.03) {
      // うらがわへ まわりこむ うろこ: ふちの 線と 下じきだけに つかう（見える うろこの はしで 切ると、しっぽの 下の 線が だんに なった）
      if (f > -0.3) rim.push(q.map(project));
      return;
    }
    // 小さいので 4つの かどの あいだを まっすぐ わりふる（面を 計算しなおさない ぶん はやい）
    const pts = ROUND.map(([a, b]) => {
      const [x, y] = [lerp(gap, 1 - gap, a) + (rnd() - 0.5) * jit, lerp(gap, 1 - gap, b) + (rnd() - 0.5) * jit];
      return mixP(mixP(q[0], q[1], y), mixP(q[3], q[2], y), x);
    });
    // 下じきは すこし ひろげて となりと かさねる（ぴったりだと つぎめに 紙の 白が 細く すけた）
    const c = mid(...q);
    face(pts, col, { n0: n, line: 0, bed: q.map((p) => project(mixP(c, p, 1.09))), ...o });
  }

  // ---- 芯の 道（後頭 0 → しっぽの 先 640） ----
  const LEN = 640;
  const turn = curve(NILE.turn);
  const high = curve(NILE.high);
  const [fw, fu, fd] = [NILE.w, NILE.hu, NILE.hd].map(curve);
  const line = [];
  {
    let [x, z] = [0, 0];
    for (let u = -20; u <= LEN + 4; u += 1) {
      const a = turn(u) * D;
      line.push([x, 0, z]);
      x += Math.cos(a);
      z -= Math.sin(a);
    }
  }
  const P0 = line[20];
  const spine = (u) => {
    const v = clamp(u + 20, 0, line.length - 1.001);
    const i = Math.floor(v);
    const p = [0, 1, 2].map((k) => lerp(line[i][k], line[i + 1][k], v - i) - P0[k]);
    p[1] = high(u);
    return p;
  };
  const makeFrame = (u) => {
    const T = unit(sub(spine(u + 2), spine(u - 2)));
    const N = unit([-T[2], 0, T[0]]); // てまえの わき
    return { p: spine(u), T, N, U: cross(N, T) };
  };
  // 場所ごとの むきは 1ずつ 先に 計算して、あいだは わりふる（うろこ 1まいごとに 計算しなおすと おそい）
  const table = Array.from({ length: LEN + 32 }, (_, i) => makeFrame(i - 20));
  const frame = (u) => {
    const v = clamp(u + 20, 0, LEN + 30.99);
    const i = Math.floor(v);
    const [a, b] = [table[i], table[i + 1]];
    const t = v - i;
    return { p: mixP(a.p, b.p, t), T: mixP(a.T, b.T, t), N: mixP(a.N, b.N, t), U: mixP(a.U, b.U, t) };
  };
  // 体の 面の 上の 点。deg: 90 = せなか、0 = てまえの わき、180 = おくの わき、-90 = おなか。せなかは ひらたく（角ばった つつ）
  const body = (u, deg, h = 0) => {
    const { p, N, U } = frame(u);
    const [c, s] = [Math.cos(deg * D), Math.sin(deg * D)];
    const e = 0.86;
    const a = Math.sign(c) * Math.abs(c) ** e * (fw(u) + h);
    const b = Math.sign(s) * Math.abs(s) ** e * ((s > 0 ? fu(u) : fd(u)) + h);
    return add(add(p, N, a), U, b);
  };
  // 体の 色: せなかは こい オリーブ、わきは 黄色みの ある ブロンズ、おなかは クリーム。くろい まだらは せなかから わきへ。しっぽは おび
  // （まだらと おびは うろこの 色に しない。うろこ 1まいずつ 黒く すると、四角い モザイクに 見えた。あとから stain で うろこの 上に かさねる）
  const hide = (u, deg) => {
    const g = deg > 90 ? 180 - deg : deg;
    const c = mixC(mixC(C.back, C.flank, 1 - ease(g, 2, 46)), C.belly, 1 - ease(g, -48, -8));
    return mixC(c, C.jaw, 0.8 * (1 - ease(u, 6, 66)) * (1 - ease(g, -10, 34))); // のどと くびの 下は 顔の 下がわから つづく うすい 色
  };

  // くろい しみ: 面 P(a, b) の 上の ふぞろいな まるを 3まい かさねて、ふちを ぼかす。下の うろこの みぞは すけて 見える。
  // d は しみの 中で いちばん 手前の 点に あわせる（下の うろこより あと、その 手前に ある あしや くびより 先に ぬる ため）
  const stain = (P, a, b, ra, rb, { dark = 0.62, n = 11, lift = 1.5, rough = 0.42 } = {}) => {
    const wob = Array.from({ length: n }, () => 1 - rough / 2 + spot() * rough);
    for (const [k, al] of [[1.22, 0.3], [1, 0.4], [0.76, 0.42]]) {
      const pts = wob.map((w, i) => {
        const t = (i / n) * 2 * PI;
        return P(a + Math.cos(t) * ra * w * k, b + Math.sin(t) * rb * w * k);
      });
      const q = pts.map(project);
      faces.push({ q, d: Math.max(...q.map((p) => p[2])) + lift, c: C.black, alpha: al * dark, line: 0, solo: true });
    }
  };

  // ---- どうと しっぽ ----
  // よこの 列 1つずつ。せなかは 四角い 板（まんなかに 稜）、わきは 小さな まるい うろこ、おなかは なめらかな 四角
  // しっぽの くろい おび [場所, はば の 半分]。間も はばも ふぞろい
  const bands = [];
  for (let u = 282; u < 625; u += lerp(37, 22, ease(u, 290, 600)) + rnd() * 5) bands.push([u, lerp(8.5, 4, ease(u, 290, 600)) * (0.85 + rnd() * 0.3)]);
  const rows = [];
  for (let u = 20, i = 0; u < LEN - 2; i++) {
    const du = u < 60 ? 8.5 : u < 262 ? 12.2 : lerp(11.4, 5.6, ease(u, 262, 600));
    rows.push([u, Math.min(LEN, u + du), i]);
    u += du;
  }
  for (const [u0, u1, i] of rows) {
    const um = (u0 + u1) / 2;
    const out = (deg) => sub(body(um, deg), frame(um).p);
    const tail = um > 262;
    // わきと おなか。どうの わきは 1れつを 2つに 分けて はんぶんずつ ずらす（小さな まるい うろこ）
    const top = tail ? 66 : 44;
    const near = [];
    if (tail) for (let a = -119.2; a < top - 1; a += 18.52) near.push([a, a + 18.52, 1]);
    else {
      for (let a = -96; a < -44; a += 17.4) near.push([a, a + 17.4, 1]);
      for (let k = 0; k < 11; k++) near.push([lerp(-43.8, top, k / 11), lerp(-43.8, top, (k + 1) / 11), 2]);
    }
    for (const [a, b, half] of [...near, ...near.map(([a, b, h]) => [180 - b, 180 - a, h])]) {
      const g = (a + b) / 2;
      const o = out(g);
      for (let h = 0; h < half; h++) {
        const w = (b - a) * (half === 2 && (h + i * 2) % 2 ? 0.5 : 0);
        const [v0, v1] = [lerp(u0, u1, h / half), lerp(u0, u1, (h + 1) / half)];
        const c = tone(hide(um + (rnd() - 0.5) * 4, g), 0.95 + rnd() * 0.1);
        // ずらした 列でも、おなかがわの はしの うろこは のばして すきまを ふさぐ
        const [low, high1] = g > 90 ? [b, a] : [a, b]; // おなかがわ・せなかがわ
        const d = g > 90 ? -w : w;
        const [e0, e1] = [Math.abs(low - 90) > 133 && half === 2 ? low : low + d, Math.abs(high1 - 90) < 47 ? high1 : high1 + d];
        scale(body, v0, v1, Math.min(e0, e1), Math.max(e0, e1), c, { out: o, shine: 0.1, gap: half === 2 ? 0.05 : 0.035, rimAt: 0.24, amb: lerp(0.6, 0.4, ease(g > 90 ? 180 - g : g, -60, 0)) });
      }
    }
    // せなかの 板。くびは なめらかな 小さい うろこの 中に ひくい 板が 6まい（4まいと 2まい）だけ
    if (!tail) {
      const neck = um < 60;
      const n = neck ? 8 : 6;
      for (let j = 0; j < n; j++) {
        const [a, b] = [lerp(44, 136, j / n), lerp(44, 136, (j + 1) / n)];
        const g = (a + b) / 2;
        const c = tone(hide(um, g), 0.95 + rnd() * 0.1);
        const mids = Math.abs(j - 3.5); // まんなかからの 遠さ
        if (neck && !(um > 37 && um < 54 && mids < (um < 46 ? 2 : 1))) scale(body, u0, u1, a, b, c, { out: out(g), shine: 0.12, gap: 0.05 });
        else plate(u0, u1, a, b, neck ? 2.4 : 2.8, c);
      }
    } else {
      const c = mixC(hide(um, 90), C.black, 0.62 * Math.max(0, ...bands.map(([u, w]) => 1 - ease(Math.abs(um - u) / w, 0.6, 1.3))));
      const f = ease(um, 262, 300);
      const join = 1 - ease(um, 400, 432); // 2れつの いただきが 1れつに なる ところ
      const spread = lerp(0, lerp(26, 17, f), join);
      for (const [a, b] of [[66, 90 - spread], [90 - spread, 90 + spread], [90 + spread, 114]]) {
        if (b - a > 1) face([body(u0, a), body(u0, b), body(u1, b), body(u1, a)], c, { out: out((a + b) / 2), line: 0.35 });
      }
      const tall = join > 0.5 ? lerp(6, 15, ease(um, 262, 390)) : lerp(18, 2, ease(um, 440, 636));
      for (const s of join > 0.02 ? [1, -1] : [0]) crest(u0, u1, 90 + s * spread, tall * (0.92 + rnd() * 0.16), c, s);
    }
  }
  // まだら: わきの 上の ほうほど 多く 大きい（写真 16）。おなかの クリーム色には かからない
  for (let i = 0; i < 50; i++) {
    const g = 46 - 72 * spot() ** 1.15;
    const k = lerp(0.62, 1, ease(g, -26, 20));
    const u = 40 + ((i * 0.618) % 1) * 226;
    if (g < 0 && u > 58 && u < 116) continue; // まえあしの つけねに はんぶん かくれる しみは つけない
    stain(body, u, g, (3.4 + spot() * 5) * k, (6 + spot() * 7) * k, { dark: lerp(0.5, 0.85, ease(g, -26, 10)) });
  }
  // せなかの まだらは うすく（せなか ぜんたいは こい オリーブに そろえる）
  for (let i = 0; i < 9; i++) stain(body, 74 + i * 20 + spot() * 9, 58 + (i % 3) * 16 + spot() * 6, 4.5 + spot() * 4, 6 + spot() * 5, { dark: 0.5, lift: 4 });
  for (const [u, w] of bands) {
    // おびは 3つ〜4つの しみを たてに つないで、ふちを きれぎれに する
    for (let g = 78; g > -34; g -= 25 + spot() * 7) stain(body, u + (spot() - 0.5) * w * 0.7, g, w * lerp(0.62, 1.05, ease(g, -34, 30)) * (0.85 + spot() * 0.3), 17 + spot() * 4, { dark: lerp(0.6, 0.95, ease(g, -30, 20)) });
  }
  // せなかの 板 1まい: かどの まるい 平らな 板に、ひくくて まるい 稜。稜は どうの 高さの 3%ほど（写真 16・01）
  // （うしろを とがらせて 立てると、屋根の かわらや まつぼっくりに 見えた）
  function plate(u0, u1, a, b, h, c) {
    const P = (x, v, k = 0) => body(lerp(u0, u1, x), lerp(a, b, v), k * h);
    const o = sub(P(0.5, 0.5), frame((u0 + u1) / 2).p);
    const bed = [P(-0.05, -0.05), P(-0.05, 1.05), P(1.05, 1.05), P(1.05, -0.05)].map(project); // となりと すこし かさねる
    const keel = [P(0.04, 0.5, 0.3), P(0.24, 0.5, 0.66), P(0.48, 0.5, 0.94), P(0.72, 0.5, 1), P(0.89, 0.5, 0.75), P(0.97, 0.5, 0.3)];
    rim.push(keel.map(project));
    for (const v of [0, 1]) {
      const w = (x) => Math.abs(v - x);
      const n = unit(cross(sub(P(0.8, 0.5), P(0.2, 0.5)), sub(P(0.5, w(0.04)), P(0.5, 0.5, 1))));
      face([P(0.04, w(0.2)), ...keel, P(0.97, w(0.2)), P(0.86, w(0.05)), P(0.15, w(0.05))], c, { n0: dot(n, o) < 0 ? tone(n, -1) : n, bias: h * 0.2, line: 0, bed });
    }
    // 稜の てっぺんの ほそい ひかり
    face([keel[1], keel[2], keel[3], keel[4], P(0.7, 0.43, 0.9), P(0.46, 0.43, 0.9)], tone(c, 1.32), { n0: unit(o), bias: h * 0.2 + 0.4, line: 0 });
  }
  // しっぽの いただきの 三角の ひれ
  function crest(u0, u1, deg, h, c, side) {
    const w = (u1 - u0) * 0.1;
    const A = body(u0 + w, deg);
    const B = body(u1 + w * 0.5, deg);
    const { N, U, T } = frame((u0 + u1) / 2);
    const tip = add(add(body(u1, deg), U, h), T, h * 0.22);
    const front = add(body(lerp(u0, u1, 0.35), deg), U, h * 0.62);
    face([A, front, tip, B], c.map((v) => v * 0.94), { out: N, two: true, bias: 2.2 + (side > 0 ? 1.5 : 0), line: 0.5 });
  }

  // ---- つつ（あし・ゆび・歯）: 芯の 点 [x, y, z, 半径] ----
  function pipe(pts, { col, seg = 4, ring = 9, bias = 0, line = 0.3, amb = 0.4, shine = 0.1, flat = 1, scaly = false }) {
    const n = (pts.length - 1) * seg;
    const at = (t) => {
      const x = clamp(t) * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(x));
      const f = x - i;
      const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
      return [0, 1, 2, 3].map((k) => {
        const [m0, m1] = [(c[k] - a[k]) * 0.42, (d[k] - b[k]) * 0.42];
        const [t2, t3] = [f * f, f * f * f];
        return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + f) * m0 + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * m1;
      });
    };
    // 輪ごとの 場所と むきは 1回だけ 計算する（うろこの かどごとに 計算すると 4ばい かかった）
    const hoops = Array.from({ length: n * 2 + 1 }, (_, h) => {
      const i = h / 2;
      const p = at(i / n);
      const T = unit(sub(at((i + 0.4) / n), at((i - 0.4) / n)));
      const X = unit(cross(T, Math.abs(T[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]));
      return [p, X, cross(X, T)];
    });
    const P = (i, j) => {
      const [p, X, Y] = hoops[i * 2];
      const a = (j / ring) * 2 * PI;
      return add(add(p, X, Math.cos(a) * p[3]), Y, Math.sin(a) * p[3] * flat);
    };
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < ring; j++) {
        const j0 = j + (scaly && i % 2 ? 0.5 : 0);
        const m = P(i + 0.5, j0 + 0.5);
        const o = sub(m, hoops[i * 2 + 1][0]);
        const c = typeof col === 'function' ? col((i + 0.5) / n, m) : col;
        if (scaly) scale(P, i, i + 1, j0, j0 + 1, c, { out: o, bias, amb, shine });
        else face([P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], c, { out: o, bias, line, amb, shine, base: true });
      }
    }
  }

  // ---- あし ----
  // from を きめると、その 場所の むきの まま まっすぐ はかる（しっぽが まがる ところでも あしの むきが かわらない）
  const beside = (u, out, y, from = u) => {
    const { p, N, T } = frame(from);
    return [p[0] + N[0] * out + T[0] * (u - from), y, p[2] + N[2] * out + T[2] * (u - from)];
  };
  // あしは せなかに 近い こい オリーブ。おくの あしは 少し くらく（手前の あしと 見分ける）
  // つけねは わきの 色から はじめて、足へ むかって こく する（色が きゅうに かわると、あとから つけた あしに 見えた）
  const skinOf = (shade) => (t) => tone(mixC(C.flank, C.leg, ease(t, 0.02, 0.4) * 0.8 + 0.2), (0.93 + rnd() * 0.14) * shade);
  NILE.feet = NILE.legs.map(({ joints, from }) => {
    const [u, o, , r] = joints[3];
    const [x, y] = project(beside(u - 8, o, 0, from));
    return [x + 2, y, r * CAM.scale * 5.4];
  });
  for (const L of NILE.legs) {
    const skin = skinOf(L.shade ?? 1);
    const foot = () => skin(1);
    const J = L.joints.map(([u, out, y, r]) => [...beside(u, out, y, L.from), r]);
    pipe(J, { col: skin, seg: L.seg ?? 8, ring: L.ring ?? 13, bias: L.bias ?? 0, scaly: true });
    // 手くび・足くびの まがりかどを まるい かたまりで うめる（つつが 急に まがると すきまが あいた）
    const [ku, ko, ky, kr] = L.joints[2];
    const K = beside(ku, ko, ky, L.from);
    const F = beside(L.joints[3][0], L.joints[3][1], L.joints[3][2], L.from);
    pipe([[K[0], ky + kr * 0.9, K[2], kr * 0.5], [...K, kr * 0.95], [...mid(K, F), kr * 0.94], [...F, kr * 0.86], [...add(F, sub(F, K), 0.35), kr * 0.5]], { col: foot, seg: 2, ring: 12, bias: (L.bias ?? 0) + 1, scaly: true });
    const [bu, bo, by, br] = L.joints[L.joints.length - 1];
    const { T, N } = frame(L.from ?? bu);
    const w = beside(bu, bo, by, L.from);
    const s = Math.sign(bo);
    const fan = [];
    for (const [deg, len, claw = true] of L.toes) {
      // 0度 = 前（あたまの ほう）、プラス = 外がわへ ひらく
      const dir = add(T.map((v) => -v * Math.cos(deg * D)), N, s * Math.sin(deg * D));
      const a = add(w, dir, br * 0.3);
      const m = add(w, dir, br * 0.6 + len * 0.62);
      const e = add(w, dir, br * 0.6 + len * 1.22);
      const f = add(e, dir, 9.5);
      // ゆびは つけねが 太く、先が まるい（つめの ない そとがわの ゆびも、切り口に 見えない ように）
      const k = br / 10;
      pipe([[a[0], by, a[2], 4.6 * k], [m[0], by * 0.8 + 0.6, m[2], 3.6 * k], [e[0], 2.8, e[2], (claw ? 2.4 : 1.9) * k], ...(claw ? [] : [[...add(e, dir, 3.4).map((v, i) => (i === 1 ? 1.4 : v)), 0.4]])], { col: foot, seg: 3, ring: 7, bias: (L.bias ?? 0) + 1, scaly: true });
      fan.push([a, m, mid(m, e, e)]);
      if (claw) pipe([[e[0], 2.8, e[2], 1.7], [lerp(e[0], f[0], 0.55), 2.8, lerp(e[2], f[2], 0.55), 1.2], [f[0], 0.4, f[2], 0.15]], { col: [70, 60, 48], seg: 2, ring: 5, bias: (L.bias ?? 0) + 1.5, shine: 0.4 });
    }
    // うしろあしは ゆびの あいだに みずかき
    if (L.web) {
      for (let i = 0; i < fan.length - 1; i++) {
        const [[a0, m0, e0], [a1, m1, e1]] = [fan[i], fan[i + 1]];
        const low = (p) => [p[0], 3, p[2]];
        face([low(a0), low(m0), low(e0), low(mid(m0, m1, e0, e1)), low(e1), low(m1), low(a1)], tone(C.leg, 0.72 * (L.shade ?? 1)), { n0: [0, 1, 0], bias: (L.bias ?? 0) - 9, line: 0.3, base: true });
      }
    }
  }

  // 光を 計算しない 平らな 色の 形（目・はなの あな など、顔の 上に のせる もの）
  // keep = すきまを ふさぐ 下じき。ますめより ほそい すきまは しらべられないので、かくれて 見えても すてない
  const paint = (pts, c, bias = 0, keep = false) => {
    const q = pts.map(project);
    faces.push({ q, d: q.reduce((t, p) => t + p[2], 0) / q.length + bias, c, line: 0, solo: true, keep });
  };
  head({ face, scale, stain, frame, body, hide, paint, faces, rnd });
  return thin(faces, rim);
}

// 手前の 面に すっかり かくれる 面と、体の 内がわの ふちは はじめに すてる（ぬる 数が へって はやい）。
// 紙を 細かい ますめに 分け、手前の 面から じゅんに「うまった ます」の しるしを つけて しらべる
function thin(faces, rim) {
  const [X, Y, W, H, G] = [-37, -55, 330, 130, 2];
  const full = new Uint8Array(W * H);
  // 形を かこむ ますめの はし。ふとらせる 数 m だけ 外まで 見る
  const range = (q, m) => {
    let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
    for (const p of q) {
      if (p[0] < x0) x0 = p[0];
      if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[1] > y1) y1 = p[1];
    }
    return [Math.floor((x0 - X) * G) - m, Math.floor((y0 - Y) * G) - m, Math.floor((x1 - X) * G) + m, Math.floor((y1 - Y) * G) + m];
  };
  const covered = (q, m) => {
    const [x0, y0, x1, y1] = range(q, m);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!full[y * W + x]) return false;
    return true;
  };
  const mark = (q) => {
    const [x0, y0, x1, y1] = range(q, 0);
    for (let y = y0; y <= y1; y++) {
      const py = (y + 0.5) / G + Y;
      for (let x = x0; x <= x1; x++) {
        const px = (x + 0.5) / G + X;
        let inside = false;
        for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
          const [a, b] = [q[i], q[j]];
          if (a[1] > py !== b[1] > py && px < ((b[0] - a[0]) * (py - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
        }
        if (inside) full[y * W + x] = 1;
      }
    }
  };
  faces.sort((a, b) => b.d - a.d);
  const seen = faces.filter((f) => {
    if (!f.keep && covered(f.bed ?? f.q, 1)) return false;
    if (!f.alpha) mark(f.bed ?? f.q);
    return true;
  });
  const edge = rim.filter((q) => !covered(q, 1)).sort((a, b) => a[0][0] - b[0][0]);
  return { rim: Array.from({ length: Math.ceil(edge.length / 40) }, (_, i) => edge.slice(i * 40, i * 40 + 40)), layers: bundle(seen.reverse()) };
}

// おくから じゅんに ならんだ 面の うち、おくゆきの 近い ものは おなじ 色ごとに 1つに まとめる（1まいずつ ぬるより 3ばい はやい）
function bundle(faces) {
  const layers = [];
  const put = (bins, q, c, line, solo, alpha) => {
    if (alpha) {
      bins.set(`${c}|${solo}`, { fill: `rgba(${c.join(',')},${alpha.toFixed(3)})`, edge: null, list: [q] });
      return;
    }
    const key = solo ? `${c}|${solo}` : `${c}`; // 目・歯の ように じゅんばんが だいじな ものは まとめない
    if (!bins.has(key)) bins.set(key, { fill: `rgb(${c.join(',')})`, edge: line ? `rgb(${tone(c, 1 - line).map(Math.round).join(',')})` : null, list: [] });
    bins.get(key).list.push(q);
  };
  // 色は あかるさだけ だんに まるめる（赤・緑・青を べつべつに まるめると、うろこが 赤や 緑に ちらついた）
  const near = (c, k) => {
    const g = Math.max(k / 2, Math.round(c[1] / k) * k);
    const [r, b] = [c[0], c[2]].map((v) => Math.round(v / (c[1] || 1) / 0.04) * 0.04 * g);
    return [r, g, b].map((v) => Math.min(255, Math.round(v)));
  };
  for (let i = 0; i < faces.length; i += 170) {
    const [beds, tops] = [new Map(), new Map()];
    for (const f of faces.slice(i, i + 170)) {
      if (f.bed) put(beds, f.bed, near(tone(f.c, 0.74), 10), 0);
      put(tops, f.q, near(f.c, 9), f.line, ((f.line && !f.batch) || f.solo) && f.d, f.alpha);
    }
    layers.push(...beds.values(), ...tops.values());
  }
  return layers;
}

// ---------- あたま ----------
// s = はなさき 0 〜 後頭 100。上あごと 下あごを べつの 立体に して、あごの ちょうつがい（s = 92）で ひらく
const HEAD = {
  joint: 92, up: 33, down: -5, yaw: -9,
  wl: curve([[0, 0], [1, 5.4], [3, 9.4], [7, 12.6], [11, 13.4], [17, 12.2], [25, 14.8], [33, 17], [44, 17.2], [56, 20.4], [70, 25.5], [82, 30], [92, 32], [99, 33], [106, 33]]),
  hl: curve([[0, 1], [4, -1], [9, -2.4], [17, 1.8], [25, -0.6], [33, -3.8], [44, 0.6], [55, -2.2], [68, 1.4], [80, 3.4], [92, 3], [100, 0]]),
  ht: curve([[0, 4], [2, 8.2], [6, 11.8], [11, 12.4], [18, 13], [30, 15.4], [42, 18], [52, 20.4], [61, 23], [68, 25], [78, 26.5], [95, 27], [101, 24], [106, 10]]),
  // 目の ところは りょうがわの ふちが 高く もりあがる（ずがいの 板の かど）
  ws: curve([[0, 0], [3, 5.6], [10, 8.2], [17, 7.6], [33, 10], [50, 11.4], [61, 12.4], [68, 13], [78, 15], [95, 16], [101, 14], [106, 6]]),
  hs: curve([[0, 3.4], [3, 7.6], [8, 10.6], [15, 11.2], [33, 14], [50, 18.6], [60, 23], [66, 28], [75, 28], [82, 27], [95, 27], [101, 22], [106, 9]]),
  wc: curve([[0, 0], [3, 8.6], [10, 12.8], [17, 11.8], [33, 16.2], [56, 19], [70, 24], [82, 28], [92, 31], [100, 32], [106, 31]]),
  hc: curve([[0, 2.4], [5, 4.4], [33, 4.4], [56, 7], [70, 11], [82, 13], [98, 11], [106, 5]]),
  // 下あご
  dw: curve([[0, 0], [1, 4.8], [4, 9.2], [9, 11.8], [17, 13.4], [25, 13.4], [40, 15.4], [56, 19], [70, 24], [82, 28.6], [92, 32], [99, 34], [106, 34]]),
  dl: curve([[0, 0], [6, 1.4], [15, 2], [26, -0.6], [38, 1.2], [50, -0.6], [64, 1.6], [80, 2.4], [100, 0]]),
  dd: curve([[0, 2.4], [2, 6], [8, 9], [25, 10], [45, 12.4], [62, 16], [80, 20], [92, 23], [100, 26], [106, 28]]),
};

function head({ face, scale, stain, frame, body, hide, paint, faces, rnd }) {
  const H = HEAD;
  const F0 = frame(0);
  // あたまの 前の むき（くびより すこし 見る人の ほうへ まわす）
  const base = Math.atan2(-F0.T[2], F0.T[0]) + H.yaw * D;
  const back = [Math.cos(base), 0, -Math.sin(base)];
  const side = [Math.sin(base), 0, Math.cos(base)];
  const J = add(F0.p, [back[0] * NILE.jaw[0], NILE.jaw[1], back[2] * NILE.jaw[0]]);
  const place = (pitch) => {
    const [c, n] = [Math.cos(pitch * D), Math.sin(pitch * D)];
    return (s, x, y) => {
      const f = H.joint - s; // ちょうつがいから 前へ
      const fwd = f * c - y * n;
      const upw = f * n + y * c;
      return add(add(J, back, -fwd), [side[0] * x, upw, side[2] * x]);
    };
  };
  const U = place(H.up);
  const L = place(H.down);
  // あごの うしろは くびの 面へ なめらかに つなぐ（上下の あごを べつべつに おわらせると、つぎめに うろこの かけらが つきでた）。
  // deg = くびの まわりの 場所（90 = せなか）。せなかがわほど おくまで のびる
  const joinAt = (s, deg) => lerp(20, 34, clamp(deg / 90)) - (106 - s);
  const join = (p, s, deg, sg) => {
    const t = ease(s, deg < 0 ? 84 + deg / 8 : 88, 104);
    return t ? mixP(p, body(joinAt(s, deg), sg > 0 ? deg : 180 - deg), t) : p;
  };
  // 上あごの 横断面: くちびる → ほお → 目の ふち → まんなか（v = 0〜1）
  const upper = (s, v, sg = 1) => {
    const K = [[H.wl(s), H.hl(s)], [H.wc(s), H.hc(s)], [H.ws(s), H.hs(s)], [0, H.ht(s)]];
    const x = v * 3;
    const i = Math.min(2, Math.floor(x));
    const f = x - i;
    const g = f * f * (3 - 2 * f);
    const m = lerp(f, g, 0.35);
    return join(U(s, sg * lerp(K[i][0], K[i + 1][0], m), lerp(K[i][1], K[i + 1][1], i === 1 ? f ** 0.8 : m)), s, v * 90, sg);
  };
  const lower = (s, v, sg = 1) => {
    const a = v * 90 * D;
    return join(L(s, sg * H.dw(s) * Math.cos(a) ** 0.7, H.dl(s) - (H.dl(s) + H.dd(s)) * Math.sin(a) ** 0.85), s, -v * 90, sg);
  };
  const axisU = (s) => U(s, 0, H.ht(s) * 0.4);
  const axisL = (s) => L(s, 0, -H.dd(s) * 0.4);
  // 顔の 色: くちびるは クリーム（うしろは くびの 色へ）、上は こい オリーブに 小さな くろい まだら
  const topC = (s, v, g) => {
    let c = mixC(mixC(C.lip, C.flank, ease(s, 70, 92)), C.olive, ease(v, 0.08, 0.42));
    c = mixC(c, C.back, ease(v, 0.5, 0.95) * 0.8);
    c = mixC(c, hide(joinAt(s, v * 90), v * 90), ease(s, 82, 104));
    return tone(c, 0.95 + rnd() * 0.1);
  };
  const lowC = (s, v) => tone(mixC(mixC(mixC(C.lip, C.jaw, ease(v, 0.05, 0.5) * 0.6), C.flank, 0.1 + 0.6 * ease(s, 72, 100)), hide(joinAt(s, 0), -v * 90), ease(s, 82, 104)), 0.97 + rnd() * 0.1);
  // はだ: ほねに はりついた ふぞろいな 板。はなさきは 細かく、ほおへ むかって 大きい（写真 02）
  let row = 0;
  for (let s = 0; s < 105.9; row++) {
    let s1 = s + (s < 8 ? 2 : lerp(3.1, 5, ease(s, 10, 90)));
    if (s1 > 103.5) s1 = 106; // さいごに ほそい 列が のこると、くびに たての すじが 出た
    const m = (s + s1) / 2;
    for (const g of [1, -1]) {
      const o = (P, ax) => sub(P(m, 0.5, g), ax(m));
      const Pu = (a, b) => upper(a, clamp(b), g);
      const Pl = (a, b) => lower(a, clamp(b), g);
      scale(Pu, s, s1, 0, 0.12, topC(m, 0.04, g), { out: sub(upper(m, 0.06, g), axisU(m)), shine: 0.14, jit: 0.05 });
      const n = 6;
      for (let j = 0; j <= n; j++) {
        const [v0, v1] = [j + (row % 2 ? -0.5 : 0), j + (row % 2 ? 0.5 : 1)].map((q) => 0.12 + (0.88 * clamp(q, 0, n)) / n);
        if (v1 - v0 < 0.02) continue;
        const vm = (v0 + v1) / 2;
        scale(Pu, s, s1, v0, v1, topC(m, vm, g), { out: sub(upper(m, vm, g), axisU(m)), shine: 0.16, jit: 0.18, gap: 0.05 });
        const [w0, w1] = [v0, v1].map((q) => (q - 0.12) / 0.88);
        scale(Pl, s, s1, w0, w1, lowC(m, (w0 + w1) / 2), { out: sub(lower(m, (w0 + w1) / 2, g), axisL(m)), shine: 0.08, jit: 0.18, gap: 0.04 });
      }
    }
    s = s1;
  }
  for (let i = 0; i < 26; i++) {
    const v = 0.34 + rnd() * 0.5;
    const s = 18 + ((i * 0.618) % 1) * 78;
    if (Math.hypot(s - 68.4, (v - 0.5) * 40) > 10) stain((a, b) => upper(a, clamp(b), 1), s, v, 1.4 + rnd() * 1.8, 0.05 + rnd() * 0.05, { dark: 0.62, n: 9, lift: 0.6 });
  }
  // 口の 中: 上は うすい 肉いろの 天じょう、下は 舌。おくほど くらい
  const S = Array.from({ length: 23 }, (_, i) => i * 4);
  for (let i = 0; i < S.length - 1; i++) {
    const [a, b] = [S[i], S[i + 1]];
    const m = (a + b) / 2;
    const deep = ease(m, 40, 88);
    for (const g of [1, -1]) {
      for (let j = 0; j < 5; j++) {
        const [x0, x1] = [1 - j / 5, 1 - (j + 1) / 5];
        const roof = (s, x) => U(s, g * x * (H.wl(s) - 0.7), H.hl(s) + 0.2 + (1 - x * x) * 3.4);
        const floor = (s, x) => L(s, g * x * (H.dw(s) - 0.8 - 8 * ease(s, 82, 88)), H.dl(s) - 0.4 - (1 - x * x) * 2.6 + (x < 0.7 && s > 20 ? 2 * ease(s, 20, 30) : 0));
        const col = mixC(j ? C.flesh : C.gum, C.throat, deep * 0.75);
        const col2 = mixC(j ? C.tongue : C.gum, C.throat, deep * 0.6);
        face([roof(a, x0), roof(a, x1), roof(b, x1), roof(b, x0)], col, { out: sub(L(m, 0, 0), U(m, 0, 0)), line: 0.02, batch: true, amb: 0.62, shine: 0.05 });
        face([floor(a, x0), floor(a, x1), floor(b, x1), floor(b, x0)], col2, { out: [0, 1, 0], line: 0.02, batch: true, amb: 0.55, shine: 0.1 });
      }
    }
  }
  // あごの つけねと くびの つぎめの 下に、はだの 色を しく（うろこの すきまから 紙の 白が 見えた）
  const under = Array.from({ length: 9 }, (_, i) => lerp(70, -66, i / 8));
  paint([...under.map((deg) => body(1, deg, -2.5)), ...under.reverse().map((deg) => body(32, deg, -2.5))], [112, 100, 66], -10, true);
  paint([upper(83, 0.15), upper(98, 0.15), lower(98, 0.15), lower(83, 0.15)], [112, 100, 66], -14, true);
  // 口の おく（のど）と、口の かどの 皮（上下の あごを つなぐ ひだ）
  for (const g of [1, -1]) {
    // t = 上の くちびる 0 〜 下の くちびる 1。まんなかほど おくへ ひっこむ（「く」の 字の 口の かど）
    const web = (s, t) => {
      const k = lerp(s, 100, Math.sin(t * PI) * 0.3 * (1 - ease(s, 74, 100)));
      const [p, q] = [upper(k, 0, g), lower(k, 0, g)];
      return add([0, 1, 2].map((n) => lerp(p[n], q[n], t)), side, g * (Math.sin(t * PI) * 3 * ease(s, 78, 92) - 0.8));
    };
    // まえの はしは なめらかな ももいろの ひだ、そこから うしろは ほおと おなじ 大きさの うろこ（写真 02。細かい うろこを つめこむと あみに 見えた）
    const T = Array.from({ length: 9 }, (_, i) => i / 8);
    const cs = [71, 73.5, 76, 78.5];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) face([web(cs[i], T[j]), web(cs[i], T[j + 1]), web(cs[i + 1], T[j + 1]), web(cs[i + 1], T[j])], mixC(C.gum, C.flesh, i / 2), { out: tone(side, g), line: 0.02, batch: true, amb: 0.55, shine: 0.06 });
    if (g > 0) paint([...T.map((t) => web(71, t)), ...T.map((t) => web(71.7, 1 - t))], [104, 52, 38], 1.5);
    for (let a = 78.5; a < 100; a += 4.4) {
      const n = Math.max(1, Math.round(Math.hypot(...sub(web(a + 2, 0), web(a + 2, 1))) / 5.5));
      for (let j = 0; j < n; j++) scale(web, a, a + 4.4, j / n, (j + 1) / n, tone(mixC(C.flesh, mixC(C.jaw, C.flank, 0.5), ease(a, 74, 84)), 0.95 + rnd() * 0.1), { out: tone(side, g), amb: 0.42, shine: 0.06, gap: 0.05 });
    }
    const wall = (x, t) => {
      const [p, q] = [U(86, g * x * (H.wl(86) - 2), H.hl(86)), L(86, g * x * (H.dw(86) - 2), H.dl(86))];
      return [0, 1, 2].map((n) => lerp(p[n], q[n], t));
    };
    for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) face([wall(j / 4, k / 4), wall((j + 1) / 4, k / 4), wall((j + 1) / 4, (k + 1) / 4), wall(j / 4, (k + 1) / 4)], mixC(C.throat, C.flesh, 0.15 + (j / 4) * 0.4), { two: true, line: 0, amb: 0.7 });
  }
  // 歯: [場所, 長さ]。大きさは ばらばら（上は 9〜10ばんめ、下は 4ばんめが いちばん 大きい）
  const tooth = (P, W, HL, s, len, dirY, g, lean) => {
    const w = W(s) - 1;
    const [a, m, e] = [
      P(s, g * w, HL(s) - dirY * 0.8),
      P(s - lean * 0.5, g * (w + len * 0.14), HL(s) + dirY * len * 0.55),
      P(s + lean * 0.5, g * (w + len * 0.08), HL(s) + dirY * len),
    ];
    // 1本ずつ 紙の 上の とがった 形に する（小さな 面を ならべると、あみの かごに 見えた）
    const [A, M, E] = [a, m, e].map(project);
    const k = CAM.scale * (0.85 + len * 0.2);
    const l = Math.hypot(E[0] - A[0], E[1] - A[1]) || 1;
    const [nx, ny] = [-(E[1] - A[1]) / l, (E[0] - A[0]) / l];
    const at = (p, r) => [p[0] + nx * r * k, p[1] + ny * r * k];
    const inner = g < 0 ? 0.86 : 1;
    const lay = (q, c, i) => faces.push({ q, d: A[2] + 3 + i, c: tone(c, inner), line: 0, solo: true });
    lay([at(A, 1.32), at(M, 1), at(E, 0.22), at(E, -0.22), at(M, -1), at(A, -1.32)], [92, 78, 48], 0);
    lay([at(A, 1), at(M, 0.74), at(E, 0.05), at(M, -0.74), at(A, -1)], C.tooth, 0.2);
    const sh = nx > 0 ? 1 : -1; // 右がわが かげ
    lay([at(A, sh), at(M, sh * 0.74), E, at(M, sh * 0.2), at(A, sh * 0.25)], [204, 190, 150], 0.4);
  };
  for (const g of [1, -1]) {
    for (const [s, l] of [[1.8, 2.8], [4.6, 3.6], [8.6, 5.6], [12.6, 4], [20.6, 2.6], [25, 3.6], [30.6, 6.2], [36.2, 4.6], [42.4, 2.8], [47.8, 3.6], [53.8, 3.8], [59.6, 3], [65, 2.4]]) tooth(U, H.wl, H.hl, s, l * (0.94 + rnd() * 0.12), -1, g, 1);
    for (const [s, l] of [[1.8, 4.4], [6, 2.8], [10, 3], [15.6, 7.8], [21.6, 2.8], [27, 3.2], [33.6, 3], [39.8, 4.6], [45, 5], [50.6, 3.8], [56.6, 3], [62.4, 2.6]]) tooth(L, H.dw, H.dl, s, l * (0.94 + rnd() * 0.12), 1, g, 1);
  }
  // 目: 高い ところに あり、上の ほねの ひさしが かぶさる。たてに 細い ひとみ。まわりは うろこの まぶた
  const eye = (g) => {
    const [s0, v0] = [68.4, 0.5];
    const o = unit(sub(upper(s0, v0, g), axisU(s0)));
    if (dot(o, VIEW) < 0.1) return;
    // a = 前(-)〜うしろ(+)、b = 上(+)。まるく もりあがらせる
    const E = (a, b, h = 0) => add(add(upper(s0 + a, v0, g), sub(upper(s0, v0 + 0.1, g), upper(s0, v0 - 0.1, g)), b / 9), o, 0.6 + h);
    const ring = (rx, ry, h, up = 1, n = 18) => Array.from({ length: n }, (_, i) => {
      const t = (i / n) * 2 * PI;
      const y = Math.sin(t);
      return E(Math.cos(t) * rx, y * ry * (y > 0 ? up : 1), h);
    });
    paint(ring(5.8, 3.8, 0), [84, 78, 48], 3);
    paint(ring(5, 3.1, 0.5), [128, 118, 74], 4);
    paint(ring(4.2, 2.4, 0.9, 0.7), [24, 20, 12], 5);
    paint(ring(3.7, 2, 1, 0.62), [128, 112, 50], 6);
    paint(ring(2.8, 1.15, 1, 0.7), [162, 144, 70], 6.5);
    paint(ring(0.7, 2.1, 1.1, 0.62), [10, 8, 6], 7);
    // 上の ひさし: 前へ さがる こい かげと、その 上の 光る ふち
    paint([E(-6.2, -0.4, 1.2), E(-3.4, 1.3, 1.4), E(0.6, 2.1, 1.4), E(4, 1.9, 1.3), E(6.4, 0.2, 1.2), E(4.4, 3, 1.2), E(0.6, 3.9, 1.2), E(-3.8, 2.9, 1.2)], [30, 26, 15], 8);
    paint([E(-6, 1, 1.4), E(-3.6, 3, 1.4), E(0.6, 4, 1.4), E(4.6, 3.2, 1.4), E(3.8, 4.6, 1.4), E(0.4, 5.4, 1.4), E(-4, 4.3, 1.4)], [156, 144, 92], 8.2);
    paint([E(-2, 0.9, 1.3), E(-1.4, 1.1, 1.3), E(-1.1, 0.5, 1.3), E(-1.7, 0.3, 1.3)], [255, 255, 250], 9);
  };
  eye(1);
  eye(-1);
  // はなの あな: 先の もりあがりの 上の 三日月（見える がわだけ）
  const N = (da, dv) => add(upper(6.4 + da, 0.74 + dv, 1), [0, 1, 0], 0.25);
  paint([N(-2.2, 0), N(-0.8, 0.09), N(1.2, 0.09), N(2.5, 0), N(1.2, -0.04), N(-0.8, -0.04)], [20, 16, 10], 4);
}

// ナイルワニの 数（あたまの 長さ = 100）。写真で はかった 比: あたま 1・くびから こし 2.3〜2.6・しっぽ 3。どうの 高さは あたまの 0.75、
// おなかと 地面の すきまは どうの 高さの 0.2〜0.3（写真 16 の あるく すがた。まえの 0.7 は トカゲの 立ち方だった）。
// 5メートルの 大きな ワニに 見せる ため、くびは あたまの うしろと おなじ 太さ、こしは かたより 高く、しっぽの つけねは どうの 4ぶんの3の 太さに する。
// しっぽは 体の はんぶんほどの 長さに して、先を 手前へ ゆるく まげる（みじかく 切れた しっぽに 見えた ため。はこの はばは 変えない）。
// 歯は 上あごの 長さの 3〜6%（写真 02）。つめは まえも うしろも うちがわの 3本だけ
const NILE = {
  turn: [[-20, 20], [20, 28], [80, 42], [170, 45], [250, 40], [300, 25], [350, -4], [400, -42], [460, -72], [520, -94], [580, -118], [644, -140]],
  high: [[-20, 86], [0, 84], [40, 71], [90, 58], [170, 60], [250, 70], [300, 70], [360, 55], [430, 28], [500, 12], [580, 5], [640, 3]],
  w: [[-20, 8], [-10, 17], [0, 28], [10, 33], [30, 36], [60, 42], [90, 49], [130, 56], [180, 59], [220, 54], [255, 45], [275, 40], [310, 35], [370, 26], [430, 18], [500, 11], [570, 5.4], [620, 2.2], [640, 0.5]],
  hu: [[-20, 7], [-10, 16], [4, 26], [45, 28], [90, 31], [170, 34], [230, 33], [270, 30], [330, 26], [400, 19.5], [480, 12.5], [560, 6], [620, 2.4], [640, 0.6]],
  hd: [[-20, 7], [0, 14], [12, 26], [26, 33], [45, 35], [90, 41], [170, 45], [230, 41], [270, 35], [330, 25], [400, 19], [480, 11], [560, 5.4], [620, 2.6], [640, 0.8]],
  jaw: [6, 2],
  legs: [
    { bias: 9, joints: [[84, 24, 52, 19], [106, 52, 35, 16], [86, 62, 13, 11.5], [68, 64, 6, 10]], toes: [[-40, 18], [-15, 23], [8, 25], [32, 22, false], [58, 17, false]] },
    { shade: 0.8, joints: [[80, -14, 48, 20], [84, -52, 34, 15], [54, -58, 13, 11], [38, -60, 6, 9]], toes: [[-40, 18], [-15, 23], [8, 25], [32, 22, false], [58, 17, false]] },
    { seg: 10, ring: 17, joints: [[250, 16, 60, 28], [208, 52, 44, 20], [226, 60, 19, 12.5], [196, 64, 6, 10.5]], toes: [[-28, 29], [-7, 36], [13, 37], [34, 31, false]], web: true },
    { shade: 0.74, from: 262, bias: -70, joints: [[262, -12, 62, 24], [344, 56, 52, 18], [334, 84, 22, 12], [324, 72, 6, 10]], toes: [[-28, 25], [-7, 31], [13, 32], [34, 27, false]], web: true },
  ],
};

export const nileCrocodile = {
  group: 'crocodylid', level: 1, similar: ['americanAlligator', 'spectacledCaiman'],
  box: [-35, -53, 125, 8],
  draw(ctx) {
    const { rim, layers } = memo('nile', buildNile);
    const path = (list) => {
      ctx.beginPath();
      for (const q of list) {
        ctx.moveTo(q[0][0], q[0][1]);
        for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]);
        ctx.closePath();
      }
    };
    // じめんの かげ: 足の うらの まわりだけ うすく（ひろい かげは 影絵の クイズで あしと くっつく）
    for (const [x, y, r] of NILE.feet) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.26);
      ctx.fillStyle = rgrad(ctx, 0, 0, r, ['rgba(60,48,30,0.17)', 'rgba(60,48,30,0.1)', 'rgba(60,48,30,0)']);
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
    // からだ ぜんぶの 外がわだけに 出る こい ふち（先に 引いて、上から 面で かくす）。
    // 1つの 大きな 道に まとめると かえって おそいので、すこしずつ 分ける
    ctx.strokeStyle = '#16140b';
    ctx.fillStyle = '#3a3420';
    ctx.lineWidth = 0.8;
    ctx.lineJoin = 'bevel';
    for (const part of rim) {
      path(part);
      ctx.stroke();
      ctx.fill();
    }
    ctx.lineWidth = 0.22;
    for (const { fill, edge, list } of layers) {
      path(list);
      ctx.fillStyle = fill;
      ctx.fill();
      if (edge) {
        ctx.strokeStyle = edge;
        ctx.stroke();
      }
    }
  },
};

export const SPECIES = { nileCrocodile };
export const MARK_POINTS = { nileCrocodile: [[-13.6, -43], [-23.5, -26.5, -1], [52, -32.6]] };
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
