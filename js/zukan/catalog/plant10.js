// catalog/plant10.js — しょくぶつの ずかん画: ふしぎな しょくぶつ（v0.43.0 で 足した 5種）。部品は plant.js、作り方は plant8.js・plant9.js と 同じ。
// むしを とる（ハエトリソウ・ウツボカズラ）、せかいで いちばん 大きい 花（ラフレシア）、とげだらけの 玉（サボテン）、さわると うごく（オジギソウ）。
// 立体の むき（ひらいた わな・まるい 玉の すじ・じめんに ひろがる 花）が 見分けポイントに なる ものが 多いので、
// 点を 3つの 数（x = 右、y = 下、z = 手前）で 作ってから 紙に うつす。手で ならべると、うらと おもて・とおい ほうの つぶれが ずれて うそに 見えるため。
// 写真と 見くらべたのは ハエトリソウの わなの 内がわ（さわると とじる 毛の 色・太さ・つけね、すじの つながりかた）だけ。
// ほかの 4種と ハエトリソウの ぜんたいの 形は、写真の ある サイトに つながらなかったので、資料の 文（大きさ・数・色・つきかた）と 一般知識で 描いた。

import { PI, shape, stroke, within, rgrad, lgrad, seeded, ell, resample, trace, snake } from '../draw.js';
import { TAU, place, stalk, soilShadow } from './plant.js';

// ---------- この ファイルの 部品 ----------

// たくさんの 線を 1つの パスで 描く（1本ずつ stroke すると おそい）
function lines(ctx, segs, color, w) {
  ctx.beginPath();
  for (const s of segs) {
    ctx.moveTo(s[0][0], s[0][1]);
    for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// たくさんの 小さな 多角形を 1つの パスで ぬる（とげ・小さな は・まだら）。round = true で かどを まるく
function polys(ctx, list, fill, edge = null, w = 0.3, round = false) {
  if (!list.length) return;
  ctx.beginPath();
  for (const p of list) {
    if (round) trace(ctx, p, true);
    else {
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.closePath();
    }
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = w;
    ctx.lineJoin = round ? 'round' : 'bevel';
    ctx.stroke();
  }
}

const mix = (a, b, t) => a + (b - a) * t;
const mixPt = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
const along = (p, a, d) => [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d];

// 3つの 数の 点の けいさん
const add3 = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k];
const dot3 = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const cross3 = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const unit3 = (p) => {
  const l = Math.hypot(p[0], p[1], p[2]) || 1;
  return [p[0] / l, p[1] / l, p[2] / l];
};
const flat = (p) => [p[0], p[1]];

// 先へ ほそく なる とげ 1本（a = つけね、b = 先、w = つけねの 太さ、bow = そり）。線だと 先まで 同じ 太さで 針金に 見えるため、形で ぬる
function thorn(a, b, w, bow = 0) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  const m = [a[0] + dx * 0.55 + nx * bow, a[1] + dy * 0.55 + ny * bow];
  const h = w / 2;
  return [[a[0] + nx * h, a[1] + ny * h], [m[0] + nx * h * 0.62, m[1] + ny * h * 0.62], [b[0], b[1]], [m[0] - nx * h * 0.62, m[1] - ny * h * 0.62], [a[0] - nx * h, a[1] - ny * h]];
}

// 太さの ならびを なめらかに つなぎなおす（まっすぐ つなぐと、いちばん 広い ところや くびれに かどが 出る）
function ease(list, n = 40) {
  const at = (i) => list[Math.max(0, Math.min(list.length - 1, i))];
  return Array.from({ length: n }, (_, k) => {
    const x = (k / (n - 1)) * (list.length - 1);
    const i = Math.floor(x);
    const t = x - i;
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return Math.max(0, 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3));
  });
}

// 点の 外がわを かこむ 形（ふくらんだ ものの りんかく）
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const h = [];
    for (const c of list) {
      while (h.length > 1) {
        const [a, b] = [h[h.length - 2], h[h.length - 1]];
        if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(c);
    }
    return h.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}

// ---------- ハエトリソウ（ハエトリグサ） ----------
// ねもとの 1点から は が わに なって ひろがる 小さな 草。は 1まいは 2つの 部分: 先の ほうが 広い ひらたい みどりの え（つばさの ある えの は）と、
// ほそい くびを はさんで、その 先の むしを はさむ ところ。はさむ ところは まんなかの すじで つながった 半月形の 2まい（内がわが 赤い、ふちに ながい とげが 1れつ）。
// いちばん 大きな わなは、すじを ななめに して 2枚貝を ななめ上から のぞく むきに する（2まいの 大きさが ちがって 見え、うつわの ふかさが わかる）。
// 正面を むけて 左右 同じ 大きさに ひらくと、わった くだものや ちょうに、すじを よこに すると 口や 目に 見える。1まいの はばは すじの 長さの 8わり（ひろいと まるい 実に 見える）。
// 花の くきは 描かない（高さが はの 2〜3ばい あって、わなが 小さく なるため）。

// わなの むき。dir = すじの 紙の上の むき、lean = すじの 先が 手前へ たおれる 角度、roll = ひらいた 口が よこを むく 角度
function trapFrame(dir, lean, roll) {
  const A = [Math.cos(dir) * Math.cos(lean), Math.sin(dir) * Math.cos(lean), Math.sin(lean)];
  const N0 = unit3(add3([0, 0, 1], A, -A[2]));
  const B0 = cross3(A, N0);
  const N = add3(N0.map((v) => v * Math.cos(roll)), B0, Math.sin(roll));
  const B = add3(B0.map((v) => v * Math.cos(roll)), N0, -Math.sin(roll));
  return { A, N, B };
}

// わなの 面。at = すじの つけね（えの 先）、L = すじの 長さ、W = 1まいの はば、open = すじの ところの ひらき、
// curl = ふちへ 向かう そり（＋ = 外へ そる）。
// 返す: (s = どちらの 1まいか、u = すじの つけね→先、v = すじ→ふち) → 点
function trapFace(at, { A, N, B }, { L, W, open, curl }) {
  const O = [at[0], at[1], 0];
  // 1まいは じんぞうの 形: 上と 下の かたが すじの はしより 外へ まわりこむ → 2まいの あいだの 上と 下に くびれが できる
  // （くびれが ないと、1つの まるい 実を わった 切り口や、まぶたの ある 目に 見える）
  const hump = (u) => Math.max(0, Math.sin(PI * Math.min(1, Math.max(0, u))));
  const rad = (u) => W * hump(u) ** 0.6 * (1 + 0.05 * Math.sin(PI * u * 2));
  return (s, u, v) => {
    const r = rad(u);
    const is = (Math.cos(open) - Math.cos(open + curl * v)) / curl;
    const ic = (Math.sin(open + curl * v) - Math.sin(open)) / curl;
    let p = add3(O, A, L * (u + (u - 0.5) * 1.22 * v * (1 - (1 - hump(u)) ** 2)));
    p = add3(p, N, r * ic - L * 0.1 * Math.sin(PI * u));
    return add3(p, B, s * r * is);
  };
}

// ふちの とげ（はの ふちが そのまま のびた もの）。つけねは ふちの 内がわ（v = 0.95）から はじめ、あとで はの 面を 上に かさねて かくす
// （ふちの 上から はじめると、四角い 切り口が 見えて はりつけた ように なる）。lean(u) = 先の むき [すじの むき, 手前, 外]
function trapTeeth(S, s, { A, N, B }, { teeth, len, wide }, q, lean) {
  const list = [];
  for (let i = 0; i < teeth; i++) {
    // 2まいの とげは たがいちがい（とじた とき あいだに はいる）
    const u = 0.085 + ((i + (s > 0 ? 0.5 : 0)) / (teeth - 0.5)) * 0.83;
    const e = S(s, u, 1);
    const t = unit3(add3(e, S(s, u, 0.93), -1));
    const l = len * (0.7 + 0.34 * Math.sin(PI * u)) * (0.84 + q() * 0.3);
    const fan = (u - 0.5) * 1.1 + (q() - 0.5) * 0.16; // はしの とげは すこし 外へ ひらく
    const [k0, k1, k2] = lean;
    const m = add3(e, unit3(add3(add3(t, A, fan), B, -s * k2 * 0.5)), l * 0.5);
    const d = unit3(add3(add3(add3(t.map((v) => v * k0), A, fan), B, -s * k2), N, k1));
    const tip = add3(m, d, l * 0.55);
    const f0 = S(s, u - 0.02, 0.95);
    const f1 = S(s, u + 0.02, 0.95);
    const wx = (f1[0] - f0[0]) * wide;
    const wy = (f1[1] - f0[1]) * wide;
    list.push([flat(f0), [e[0] - wx * 1.35, e[1] - wy * 1.35], [m[0] - wx * 0.85, m[1] - wy * 0.85], flat(tip), [m[0] + wx * 0.85, m[1] + wy * 0.85], [e[0] + wx * 1.35, e[1] + wy * 1.35], flat(f1)]);
  }
  return list;
}

// すじ（ちょうつがい）。neck = えの はの まんなかの すじの 先の ほうの 点。えの すじから そのまま つづけて 太く し、わなの 先へ むかって ほそく する
// （えの 先と すじを べつべつに 描いて つきあわせると、つぎめに くらい こぶが 出て、ぼうの 先に わなを のせた ように 見える）
function trapRib(ctx, neck, pts, w, cols, edge, edgeW) {
  const rib = snake([...neck, ...pts], [0.42, 0.72, ...pts.map((_, i) => 1 - (0.7 * i) / (pts.length - 1))].map((k) => k * w), 26);
  const [a, b] = [rib.c[0], rib.c[25]];
  shape(ctx, rib.outline, lgrad(ctx, a[0], a[1], b[0], b[1], cols));
  // ふちの 線は わなの つけねから（えの 中の ぶんには ひかない。はしも とじない）
  const far = (p) => Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]);
  const k = rib.c.reduce((m, p, i) => (far(p) < far(rib.c[m]) ? i : m), 0);
  lines(ctx, [rib.up.slice(k + 1), rib.down.slice(k)], edge, edgeW);
}

// ひらいた わな 1つ。big = 手前の 大きな わな（さわる 毛や つぶまで 描く）、neck = trapRib と 同じ
function trap(ctx, at, frame, o) {
  const { W, teeth = 15, tooth = 0.34, seed = 1, big = false, neck } = o;
  const { N, B } = frame;
  const q = seeded(seed);
  const S = trapFace(at, frame, o);
  const sides = [-1, 1].map((s) => {
    const mid = S(s, 0.5, 0.6);
    let n = unit3(cross3(add3(S(s, 0.55, 0.6), S(s, 0.45, 0.6), -1), add3(S(s, 0.5, 0.72), S(s, 0.5, 0.48), -1)));
    if (dot3(n, add3(N, B, -s)) < 0) n = n.map((v) => -v);
    return { s, z: mid[2], inner: n[2] > 0, lit: n };
  }).sort((p, r) => p.z - r.z);

  for (const { s, inner, lit } of sides) {
    const rim = (v, n = 22) => Array.from({ length: n + 1 }, (_, i) => flat(S(s, 0.5 - 0.5 * Math.cos((i / n) * PI), v)));
    const hinge = Array.from({ length: 9 }, (_, i) => flat(S(s, 1 - i / 8, 0)));
    const out = [...rim(1).slice(0, -1), ...hinge];
    const h = flat(S(s, 0.5, 0));
    const e = flat(S(s, 0.5, 1));
    const bright = 0.5 + 0.5 * dot3(lit, unit3([-0.5, -0.7, 0.6])); // 光は 左上から
    const T = trapTeeth(S, s, frame, { teeth, len: W * tooth, wide: 0.3 }, q, [1, 0.24, 0.2]);
    polys(ctx, T, inner ? (bright > 0.62 ? '#c6d878' : '#a8c25c') : '#93b548', '#5f7f2c', big ? 0.35 : 0.3);
    if (!inner) {
      // 外がわ（みどり。内がわの 赤が うすく すける）
      shape(ctx, out, lgrad(ctx, h[0], h[1], e[0], e[1], bright > 0.5 ? ['#7ba642', '#a3c45c', '#bcd272'] : ['#5f8c36', '#82aa48', '#a2bf5a']), '#4c6e28', 0.4);
      within(ctx, out, () => {
        const veins = [];
        for (let i = 1; i < 14; i++) veins.push([0.02, 0.3, 0.6, 0.94].map((v) => flat(S(s, i / 14 + (i / 14 - 0.5) * 0.08 * v, v))));
        lines(ctx, veins, 'rgba(62,96,30,0.36)', 0.3);
        for (const [u, v, r, col] of [[0.5, 0.62, 0.6, '196,84,60'], [0.36, 0.5, 0.42, '255,255,236']]) {
          const [gx, gy] = flat(S(s, u, v));
          ctx.fillStyle = rgrad(ctx, gx, gy, W * r, [`rgba(${col},${bright > 0.5 ? 0.34 : 0.18})`, `rgba(${col},0)`]);
          ctx.fillRect(gx - W, gy - W, W * 2, W * 2);
        }
      });
      continue;
    }
    shape(ctx, out, lgrad(ctx, h[0], h[1], e[0], e[1], ['#9db850', '#b9cc66', '#c4d674']), '#56752a', big ? 0.5 : 0.4);
    // 内がわの 赤。くぼんだ うつわ なので、まんなかから すじへ いちばん こく、ふちの 手前だけ あかるい 赤 → きみどりに ぼける
    // （まんなかを あかるく すると、外へ ふくらんだ すいかの 切り口に 見える）
    const tones = bright > 0.55 ? ['#84162a', '#9e1e32', '#b62c3c', '#cc4048', '#dc6254'] : ['#5e0e1a', '#741422', '#8a1e2c', '#a42e38', '#be4a44'];
    within(ctx, out, () => {
      for (const [v, al] of big ? [[0.94, 0.1], [0.91, 0.16], [0.88, 0.22], [0.85, 0.28], [0.82, 0.36], [0.78, 0.5], [0.73, 1]] : [[0.92, 0.2], [0.87, 0.34], [0.81, 0.5], [0.75, 1]]) {
        ctx.globalAlpha = al;
        shape(ctx, [...rim(v, 14).slice(0, -1), ...hinge], lgrad(ctx, h[0], h[1], e[0], e[1], tones));
      }
      ctx.globalAlpha = 1;
      // くぼみの かげ（光は 左上から。うつわの 左上の ふちの かげが 内がわへ おちる）
      const [cx, cy] = flat(S(s, 0.56, 0.4));
      ctx.fillStyle = rgrad(ctx, cx, cy, W * 0.6, ['rgba(66,4,18,0.5)', 'rgba(66,4,18,0.3)', 'rgba(66,4,18,0)']);
      ctx.fillRect(cx - W, cy - W, W * 2, W * 2);
      // すじ（まんなかから ふちへ ならぶ ほそい 脈）と、みつの つぶ（こまかい 点）
      const veins = [];
      for (let i = 1; i < 12; i++) veins.push([0.05, 0.3, 0.55, 0.82].map((v) => flat(S(s, i / 12 + (i / 12 - 0.5) * 0.1 * v, v))));
      lines(ctx, veins, 'rgba(238,140,120,0.2)', big ? 0.45 : 0.3);
      if (big) {
        const g = [];
        for (let i = 0; i < 90; i++) {
          const p = flat(S(s, 0.08 + q() * 0.84, 0.06 + q() * 0.76));
          g.push([[p[0] - 0.3, p[1]], [p[0], p[1] - 0.3], [p[0] + 0.3, p[1]], [p[0], p[1] + 0.3]]);
        }
        polys(ctx, g, 'rgba(236,128,112,0.4)');
      }
      // すじの ちかくの かげ（2まいの あいだの くぼみ）
      for (const [k, al] of [[0.17, 0.26], [0.08, 0.42]]) {
        shape(ctx, [...Array.from({ length: 11 }, (_, i) => flat(S(s, i / 10, k * Math.sin((PI * i) / 10)))), ...hinge], `rgba(46,2,12,${al})`);
      }
    });
    if (big) {
      // さわると とじる しるしの け（1まいに 3本。まんなかに 三角に ならぶ）。糸の ように ほそく する（ふといと、とげや くだものの たねに 見える）。
      // すじを またがない ように、つけねを じぶんの はの まんなかに おき、上へ のばす
      const hairs = [[0.3, 0.44], [0.66, 0.46], [0.47, 0.7]].map(([u, v]) => {
        const b = flat(S(s, u, v));
        const l = 4.3 + q() * 0.9;
        return [b, [b[0] - s * 1.3, b[1] - l]];
      });
      // 写真では 黒っぽい 赤むらさきの、先が とがった 針で、つけねだけ すこし ふくらむ。あかるい 色の おなじ 太さの 線だと、きずや こめつぶに 見える
      polys(ctx, hairs.map(([b]) => ell(b[0], b[1], 0.95, 0.72, 10)), 'rgba(244,130,120,0.24)');
      polys(ctx, hairs.map(([b, t]) => thorn([b[0] - 0.2, b[1]], [t[0] - 0.1, t[1]], 0.4, s * 0.3)), 'rgba(255,190,176,0.42)');
      polys(ctx, hairs.map(([b, t]) => thorn(b, t, 0.42, s * 0.3)), '#26030d');
      polys(ctx, hairs.map(([b]) => ell(b[0], b[1], 0.4, 0.32, 8)), '#26030d');
    }
  }
  // まんなかの すじ（くらい われめの ままだと 口の すきまや コーヒー豆の すじに 見える）。
  // うちがわが 見える わなでは 先へ 赤く、せなかが 手前に くる わなでは みどりの まま せなかを はしる
  const hinge = [0, 0.25, 0.5, 0.75, 1].map((u) => flat(S(1, u, 0)));
  if (sides.every((e) => e.inner)) trapRib(ctx, neck, hinge, W * 0.075, ['#bfd79a', '#c8da8a', '#c0985c', '#b4624e', '#a8483e'], 'rgba(60,8,16,0.5)', 0.3);
  else trapRib(ctx, neck, hinge, W * 0.12, ['#bcd494', '#cfe09a', '#c0d680', '#a9c566'], '#4c6e28', 0.4);
}

// とじた わな。ひらいた わなと 同じ 3つの 数の 点で 作る（むきだけ すこし よこから）。ふくらんだ 2まいが あわさり、ふちの とげが ゆびを くむ ように 交わる。
// あわせめの 真上から 見ると、とげが よこ 1れつの くしや まゆに、まよこから 見ると 手前の 1まいだけの 貝がらに 見えるので、
// 手前の 1まいの せなかと、あわせめの すきまと、むこうの 1まいの ふちが ぜんぶ 見える ななめに する。inside(点, 前か) = 中の ハエ
function shutTrap(ctx, at, frame, seed, neck, inside) {
  const q = seeded(seed);
  const { A, N, B } = frame;
  const O = [at[0], at[1], 0];
  const [L, W, D, GAP] = [30, 26, 9, 2.6]; // すじの 長さ・ふちまでの 高さ・ふくらみ・すきまの はんぶん
  const near = B[2] > 0 ? 1 : -1; // こちらがわの 1まい
  const hump = (u) => Math.max(0, Math.sin(PI * Math.min(1, Math.max(0, u))));
  const S = (s, u, v) => {
    const k = hump(0.05 + u * 0.9);
    let p = add3(O, A, L * (u + (u - 0.5) * 0.66 * Math.sin(v * PI * 0.62)));
    p = add3(p, N, W * k ** 0.6 * Math.sin((v * PI) / 2) ** 0.9 - L * 0.07 * hump(u));
    return add3(p, B, s * (D * k ** 0.7 * Math.sin(PI * v ** 0.9) ** 0.8 + GAP * hump(u) * v));
  };
  const n = 24;
  const rim = (s, v = 1) => Array.from({ length: n + 1 }, (_, i) => flat(S(s, i / n, v)));
  const [rimN, rimF] = [rim(near), rim(-near)];
  const [nearFace, farFace] = [near, -near].map((s) => {
    const g = [];
    for (let i = 0; i <= 14; i++) for (let j = 0; j <= 8; j++) g.push(flat(S(s, i / 14, j / 8)));
    return resample(hull(g), 26);
  });
  // とげ 1れつ。すこし 弓なりで、2れつは たがいちがいに、あいての ほうへ たおれて 交わる
  const teeth = (s) => Array.from({ length: 14 }, (_, i) => {
    const u = 0.07 + ((i + (s > 0 ? 0.5 : 0)) / 14) * 0.88;
    const e = S(s, u, 1);
    const l = 12.4 * (0.62 + 0.42 * hump(u)) * (0.86 + q() * 0.26);
    const fan = (u - 0.5) * 0.95 + (s === near ? 0.24 : -0.26) + (q() - 0.5) * 0.16;
    const m = add3(e, unit3(add3(add3(N, B, -s * 0.36), A, fan * 0.8)), l * 0.5);
    const tip = add3(m, unit3(add3(add3(N, B, -s * 1.1), A, fan * 1.1)), l * 0.56);
    const [f0, f1] = [flat(S(s, u - 0.026, 0.96)), flat(S(s, u + 0.026, 0.96))];
    const [wx, wy] = [(f1[0] - f0[0]) * 0.24, (f1[1] - f0[1]) * 0.24];
    return [f0, [e[0] - wx * 1.3, e[1] - wy * 1.3], [m[0] - wx * 0.85, m[1] - wy * 0.85], flat(tip), [m[0] + wx * 0.85, m[1] + wy * 0.85], [e[0] + wx * 1.3, e[1] + wy * 1.3], f1];
  });
  const [mid, foot] = [flat(S(near, 0.5, 1)), flat(S(near, 0.5, 0))];
  // はの そとがわ: 光 → みどり。内がわの 赤が ふちの ちかくに すけ、すじから ふちへ 脈が はしる
  const skin = (face, s, cols, blush) => {
    shape(ctx, face, lgrad(ctx, mid[0], mid[1], foot[0], foot[1], cols), '#4c6e28', 0.55);
    within(ctx, face, () => {
      for (const [w, a] of [[17, 0.06], [13.5, 0.07], [10, 0.08], [7, 0.09], [4.4, 0.1]]) stroke(ctx, rim(s), `rgba(206,84,62,${a * blush})`, w);
      const veins = [];
      for (let i = 1; i < 16; i++) veins.push([0.02, 0.18, 0.36, 0.54, 0.7, 0.85, 0.98].map((v) => flat(S(s, i / 16, v))));
      lines(ctx, veins, 'rgba(58,94,28,0.3)', 0.36);
      stroke(ctx, rim(s, 0.98), 'rgba(232,242,176,0.8)', 1.9); // とげの はえる ふちは すこし 厚くて あかるい
    });
  };
  skin(farFace, -near, ['#a8c663', '#8fb350', '#6c9640'], 0.8);
  // すきま（中は くらい 赤）。ここから ハエが じかに 見える
  const slit = [...rimN, ...rimF.slice().reverse()];
  shape(ctx, slit, '#5a161e');
  const [tn, tf] = [teeth(near), teeth(-near)];
  const paint = (list, fill) => polys(ctx, list, fill, '#56752a', 0.36, true);
  paint(tf.filter((_, i) => i % 2), '#a9c464');
  inside(S, near, false);
  skin(nearFace, near, ['#c0d77a', '#a4c660', '#7da646', '#5a8838'], 1);
  within(ctx, nearFace, () => {
    const [gx, gy] = flat(S(near, 0.62, 0.62));
    ctx.fillStyle = rgrad(ctx, gx, gy, 13, ['rgba(250,255,214,0.5)', 'rgba(250,255,214,0.22)', 'rgba(250,255,214,0)']); // ふくらんだ ところの 光
    ctx.fillRect(gx - 13, gy - 13, 26, 26);
    inside(S, near, true);
  });
  paint(tf.filter((_, i) => !(i % 2)), '#c2d67c');
  paint(tn, '#d3e28e');
  // せなかの すじ（えの はの すじの つづき）。ひとすじ あかるく して、貝がらでは なく「2つに おった は」に 見せる
  trapRib(ctx, neck, [0, 0.2, 0.45, 0.7, 0.92].map((u) => flat(S(near, u, 0.03))), 2.1, ['#bfd79a', '#cfe09a', '#c0d680', '#b4cd72'], '#4c6e28', 0.4);
}

// えの は（つけねは ほそく、先の ほうで いちばん 広く なり、わなの 手前で くびれて、みじかい ほそい くびに なる）。まんなかの すじで すこし おれて、かた方が くらい
function flyPetiole(ctx, spine, W, tone, seed) {
  const q = seeded(seed);
  const n = 40;
  const S = snake(spine, ease([0.28, 0.29, 0.36, 0.5, 0.68, 0.86, 0.98, 1, 0.86, 0.52, 0.2, 0.15, 0.15].map((k) => k * W)), n);
  const ph = q() * 6;
  const wob = (side, k) => side.map((p, i) => mixPt(p, S.c[i], 0.05 * Math.sin(i * 0.3 + ph + k)));
  const up = wob(S.up, 0);
  const down = wob(S.down, 2);
  const m = 24;
  shape(ctx, [...up, ...down.slice().reverse()], lgrad(ctx, up[m][0], up[m][1], down[m][0], down[m][1], tone));
  stroke(ctx, [...up.slice().reverse(), ...down], '#3f6626', 0.5); // 先は とじない（わなの すじへ つづく）
  // 光の あたらない はんぶん
  const darkSide = up[m][0] + up[m][1] > down[m][0] + down[m][1] ? up : down;
  shape(ctx, [...darkSide, ...S.c.slice().reverse()], 'rgba(34,74,26,0.2)');
  // よこの 脈は かすかに（つよく 描くと 木の はに 見える）。たての まんなかの すじだけ はっきり
  const veins = [];
  for (let i = 9; i < 30; i += 3) for (const e of [up, down]) veins.push([S.c[i], mixPt(S.c[i + 3], e[i + 3], 0.5), mixPt(S.c[i + 5], e[i + 5], 0.86)]);
  lines(ctx, veins, 'rgba(226,240,190,0.2)', 0.28);
  stroke(ctx, S.c, 'rgba(228,242,186,0.7)', 0.75);
  return [S.c[33], S.c[36]]; // わなの すじ（trapRib）の はじまり
}

// はさまれた ハエ。soft = true は、はを とおして 見える かげ（ふちを なんども ぼかす。くっきり 描くと はの 上に とまって いる ように 見える）、
// false は すきまから じかに 見える ところ。かげだけだと しみや たねに 見えるので、はね 2まいと あし 6本の ある「ハエの 形」を のこす。もがく すがたは 描かない
function caughtFly(ctx, x, y, ang, k, soft) {
  const P = (pts) => place(pts, x, y, ang, k);
  const wing = (sg) => P(place([[0, -0.7], [3, -2.6], [7.4, -3.7], [11.4, -2.6], [12.4, 0], [9.4, 1.9], [4, 1.5], [0, 0.7]], 1.4, sg * 1.6, PI - sg * 0.52, 1, sg));
  const abdomen = P([[0.6, -2.5], [-2.6, -3], [-6, -2.1], [-7.6, 0], [-6, 2.1], [-2.6, 3], [0.6, 2.5]]);
  const thorax = P([[4.6, 0], [4, -2.1], [1.8, -2.8], [-0.6, -2.3], [-1.2, 0], [-0.6, 2.3], [1.8, 2.8], [4, 2.1]]);
  const head = P([[7, 0], [6.7, -1.9], [5.4, -2.7], [4.3, -1.6], [4.1, 0], [4.3, 1.6], [5.4, 2.7], [6.7, 1.9]]);
  const legs = [];
  for (const sg of [-1, 1]) for (const l of [[[3.4, 2.2], [5.8, 4.2], [7.8, 4.4]], [[1.8, 2.7], [2.2, 5.4], [3.8, 7]], [[0.2, 2.3], [-1.8, 5.2], [-2.6, 7.4]]]) legs.push(P(l.map(([u, v]) => [u, v * sg])));
  if (!soft) {
    lines(ctx, legs, '#1c1a18', 0.7 * k);
    for (const p of [abdomen, thorax]) shape(ctx, p, '#26241f', '#0e0c0a', 0.4);
    for (const sg of [-1, 1]) shape(ctx, wing(sg), 'rgba(206,204,192,0.72)', '#3a352c', 0.34);
    shape(ctx, head, '#1c1a18', '#0e0c0a', 0.4);
    for (const sg of [-1, 1]) shape(ctx, P(ell(5.6, sg * 1.7, 1.1, 1, 10)), '#7c2a1e');
    return;
  }
  for (const [w, a] of [[1.5, 0.1], [0.7, 0.24]]) lines(ctx, legs, `rgba(38,44,18,${a})`, w);
  for (const sg of [-1, 1]) {
    for (const [w, a] of [[2.4, 0.05], [1.2, 0.08]]) shape(ctx, wing(sg), null, `rgba(48,56,24,${a})`, w);
    shape(ctx, wing(sg), 'rgba(48,56,24,0.34)', 'rgba(40,48,20,0.34)', 0.5);
  }
  for (const p of [abdomen, thorax, head]) {
    for (const [w, a] of [[3, 0.07], [1.7, 0.1], [0.8, 0.14]]) shape(ctx, p, null, `rgba(38,44,18,${a})`, w);
    shape(ctx, p, 'rgba(32,36,14,0.6)');
  }
}

// 1かぶ ぜんたい。shut = true で まんなかの 大きな わなだけ とじる（ほかは 1まいめと まったく 同じ）
function drawFlytrap(ctx, shut) {
  const G = 34;
  soilShadow(ctx, -44, 46, G + 4, 4);
  const far = ['#7da24c', '#5f8a3c', '#4a7432'];
  const near = ['#9cc05c', '#79a646', '#5a8a38'];
  const small = (neck, at, dir, lean, roll, L, seed, o = {}) => trap(ctx, at, trapFrame(dir, lean, roll), { L, W: L * 0.74, open: 0.5, curl: 0.6, teeth: 10, tooth: 0.42, seed, neck, ...o });
  // むこうの は
  small(flyPetiole(ctx, [[-2, G], [-15, 19], [-31, 9], [-46, 2]], 14, far, 1), [-46, 1], -2.45, 0.2, -0.5, 18.5, 21);
  small(flyPetiole(ctx, [[3, G], [18, 19], [32, 7], [46, -5]], 13, far, 2), [45.4, -4.6], -0.72, 0.1, 1.25, 20, 22, { open: 0.34, curl: 0.24 });
  // 左右へ ねる は
  small(flyPetiole(ctx, [[-3, G], [-19, 29], [-34, 28], [-50, 30]], 15, near, 3), [-50.3, 30], 2.86, 0.3, -0.3, 21, 23);
  small(flyPetiole(ctx, [[4, G], [21, 28], [38, 25], [54, 20]], 15, near, 4), [55, 20], -0.3, 0.25, -0.4, 19.5, 24);
  // 手前へ ねる は（手前へ むくので みじかく 見える。わなも 小さい）
  small(flyPetiole(ctx, [[-1, G - 1], [-9, 39], [-19, 43], [-28, 44]], 11, near, 5), [-28, 44], 2.7, 0.5, 0.2, 13, 25, { teeth: 8 });
  small(flyPetiole(ctx, [[2, G - 1], [11, 40], [22, 45], [32, 45]], 12, near, 6), [32, 45], 0.35, 0.4, 0.15, 14, 26, { teeth: 8 });
  // ねもとの わかい は（まだ わなの ない 小さな まるまった は。まん中の はの つけねを つつむ）
  const young = () => {
    for (const [pts, w] of [[[[2, G + 2.4], [5, 32], [8.4, 28.6], [10.6, 24.6]], 4], [[[-1, G + 2.4], [-3.6, 32], [-6.4, 28.4], [-8, 23.6]], 4.4], [[[0.4, G + 3], [1, 33.4], [0.4, 30], [1.4, 26.8]], 3.6]]) {
      const c = stalk(ctx, pts, [0.7 * w, w, 0.94 * w, 0.62 * w, 0.2 * w], ['#a9c968', '#6f9c42'], '#3f6626', 0.45, 14).c;
      stroke(ctx, c.slice(2, 12), 'rgba(228,242,186,0.75)', 0.55);
    }
  };
  // まんなかの は（立ちあがって、大きな わなを こちらへ むける）
  const neck = flyPetiole(ctx, [[0, G + 1], [-2.6, 22], [-2.6, 9], [3, -7]], 18, near, 7);
  young();
  if (shut) {
    shutTrap(ctx, [3, -7], trapFrame(-0.8, 0.35, 1.05), 31, neck, (S, s, soft) => {
      const [x, y] = flat(S(s, 0.5, 0.6));
      caughtFly(ctx, x, y, 2, 0.92, soft);
    });
  } else trap(ctx, [3, -7], trapFrame(-0.95, 0.15, 0.62), { L: 30, W: 25, teeth: 15, tooth: 0.44, seed: 30, big: true, neck, open: 0.74, curl: 0.58 });
}

const venusFlytrap = {
  group: 'droseraceae', level: 2, similar: ['pitcherPlant', 'sensitivePlant'],
  box: [-81, -57, 83, 60],
  draw: (ctx) => drawFlytrap(ctx, false),
};

// ---------- ウツボカズラ ----------
// つるの 植物。はの まんなかの すじが 先から のびて つる（まきひげ）に なり、ぶらさがって J の 字に まがり、ふくろの「そこ」に つながる。
// ここを まちがえると（ふたや 口から ぶらさげると）うその 絵に なるので、は → つる → そこ の 1本の 線が ひと目で 見える ように、
// 大きな はを ふくろの 上に アーチに かけ、つるを ふくろの すぐ 外がわに とおす（つるを 大きく まわすと、かごや かばんの もち手に 見える）。
// ふくろは 下の ほうに つく まるい かたち（Nepenthes rafflesiana の 下の ふくろ）: きみどりに あかむらさきの まだら、まえに 毛の ある 2本の ひれ、
// 口は ななめで うしろが 高く、しまの ある つやつやの ふち。ふたは 口の うしろに 1まい、いつも あいて いる

// は（かわの ように かたい おび形。すじの 両がわで 明るさが ちがう）
function strapLeaf(ctx, spine, W, tone, { gloss = 0.3 } = {}) {
  const n = 44;
  const S = snake(spine, [0.2, 0.3, 0.62, 0.88, 1, 0.98, 0.86, 0.6, 0.12].map((k) => k * W), n);
  const m = n >> 1;
  const upLit = S.up[m][0] + S.up[m][1] * 1.4 <= S.down[m][0] + S.down[m][1] * 1.4;
  const [lit, dim] = upLit ? [S.up, S.down] : [S.down, S.up];
  shape(ctx, S.outline, lgrad(ctx, lit[m][0], lit[m][1], dim[m][0], dim[m][1], tone), '#2f5a2a', 0.5);
  within(ctx, S.outline, () => {
    shape(ctx, [...dim, ...S.c.slice().reverse()], 'rgba(20,60,30,0.2)');
    // つや（光の あたる はんぶんの まんなかに ながい 光）
    const g0 = lit.slice(7, 36).map((p, i) => mixPt(S.c[i + 7], p, 0.72));
    const g1 = lit.slice(7, 36).map((p, i) => mixPt(S.c[i + 7], p, 0.3 + 0.2 * Math.abs(i - 14) / 14));
    shape(ctx, [...g0, ...g1.reverse()], `rgba(236,250,216,${gloss})`);
    // たての ほそい 脈（ふちと ならんで はしる）と、よこの こまかい 脈
    const v = [];
    for (const e of [S.up, S.down]) {
      v.push(e.slice(4, 41).map((p, i) => mixPt(S.c[i + 4], p, 0.62)));
      for (let i = 5; i < 38; i += 2) v.push([S.c[i], mixPt(S.c[i + 2], e[i + 2], 0.62)]);
    }
    lines(ctx, v, 'rgba(28,72,34,0.2)', 0.35);
  });
  stroke(ctx, S.c.slice(0, 42), 'rgba(40,84,36,0.55)', 2);
  stroke(ctx, S.c.slice(0, 43), '#b8d07a', 1.3);
  return S;
}

// ふくろの 2つの むき。どちらも そこを (0, 0) に した 紙の 上の 点（高さ 90 くらい）。同じ 形を 大きさだけ かえて 2つ ならべると はんこに 見えるので、むきから かえる。
//   L・R = 体の 左と 右の 線（そこ → 口）、ring(a, k, drop) = 口の わ（a = 角度、k = 大きさ。1 で ふちの まんなか くらい）、wings = ひれ [体の よこの 位置, 出る むき]、
//   lid(u, v) = ふたの 点（u = つけね→先、v = よこ）、lidTone = ふたの 色の うつり [はじめ, おわり, 色]、
//   roll・hang = ふちの 外への まき・下への まきこみ、hole = あなの 大きさ、shine = ふちの つや [角度 はじめ, おわり, 太さ, こさ]
const FRONT = (() => {
  const B = snake([[0, 0], [4.6, -7.4], [9.8, -20], [12.8, -34], [13.4, -49], [12.6, -62]], ease([4.8, 9.6, 22, 34, 40.2, 40.6, 37, 32.4, 28.4, 25.6, 24.6], 60), 60);
  // しんの まがりと はばの 山が かさなる ところに かどが 出るので、となりの 点と ならして たまごの まるみに する
  const soft = (e) => e.map((p, i) => { const k = Math.min(9, i, 59 - i); let [x, y] = [0, 0]; for (let j = -k; j <= k; j++) { x += e[i + j][0]; y += e[i + j][1]; } return [x / (2 * k + 1), y / (2 * k + 1)]; });
  const M = [13, -64];
  const neck = [15.6, -90];
  return {
    L: soft(B.up), R: soft(B.down), wings: [[-0.4, -1], [0.13, 1]], hole: 0.76,
    // たまごの 形の あな。うしろ（上）が 高く、いちばん うしろだけ ほそく つきあがって ふたの くびに なる
    // （両がわを まっすぐ 上へ すぼめると、三角の 口を あけた 生き物の 顔に 見える）
    ring: (a, k, drop = 0) => {
      const b = Math.max(0, -Math.sin(a));
      return [M[0] + Math.cos(a) * 14.4 * k * (1 - 0.1 * b * b) + 2.4 * b * b, M[1] + Math.sin(a) * mix(9.6, 18.6, 1 - (1 - b) ** 2) * k - (k > 1 ? 5 * b ** 16 : 0) + drop];
    },
    roll: (a) => 1.1 + 0.05 * Math.max(0, Math.sin(a)),
    hang: (a) => 2.4 * Math.max(0, Math.sin(a)), // 前の ふちは 下へ まきこむ
    // まるみの ある ひし形の は 1まい。こちらに 見えるのは うらがわ。すこし 右へ かたむける（まっすぐ 上に のせると ぼうしに 見える）
    lid: (u, v) => {
      const [w, h] = [v * 14.6 * Math.sin(PI * Math.min(1, 0.05 + u * 0.95) ** 0.86) ** 0.86, u * 20.6];
      return [neck[0] + 0.6 + w * 0.97 + h * 0.24 + 1.2 * u * u, neck[1] + 4 - h * 0.97 + w * 0.24 - 1.6 * Math.abs(v) * u];
    },
    lidTone: [[6, -92], [31, -102], ['#c2d274', '#a4ba50', '#7d9640']],
    shine: [[2.7, 3.8, 1.9, 0.3], [2.85, 3.6, 0.9, 0.5], [0.75, 1.9, 1.7, 0.28], [1, 1.7, 0.8, 0.45]],
  };
})();
// よこ（左むき）: 口は せまい ななめの わ、ふたは 小さな やねの ように よこから、ひれは 前（左）の 1まいだけ
const SIDE = (() => {
  const L = resample([[-2.4, 0], [-5.4, -7], [-10.6, -17], [-14.4, -28], [-15, -39], [-13, -49], [-9.6, -58]], 60);
  const R = resample([[2.4, 0], [6.4, -5], [12.4, -13], [16.6, -24], [17.4, -36], [15.6, -48], [13.6, -60], [13.4, -72]], 60);
  const M = [2.4, -67];
  const [ex, ey] = [12.4, -11.6]; // わの ながい むき（前の ふち → うしろの くび）
  return {
    L, R, wings: [[-0.86, -1]], hole: 0.66,
    ring: (a, k, drop = 0) => {
      const c = Math.cos(a);
      const t = Math.sin(a) * 8.6 * k * (1 - 0.42 * Math.max(0, c) ** 2);
      return [M[0] + ex * c * (0.12 + 0.88 * k) + t * 0.62 + (c > 0 ? 1.6 * c ** 4 : 0), M[1] + ey * c * (0.12 + 0.88 * k) + t * 0.76 - (c > 0 ? 7.5 * c ** 4 : 0) + drop];
    },
    roll: (a) => 1.16 + 0.1 * Math.max(0, Math.sin(a)),
    hang: (a) => 1.6 * Math.max(0, Math.sin(a)),
    // うしろの くびから 前（左）へ、口の 上に かぶさる。v = −1 が 上の ふち、1 が 手前の ふち
    lid: (u, v) => { const w = v * 8.6 * Math.sin(PI * Math.min(1, 0.08 + u * 0.92)) ** 0.75; return [17 - u * 33 - w * 0.4, -86 - 21 * Math.sin(PI * u * 0.6) + w * 0.9]; },
    lidTone: [[6, -116], [-4, -94], ['#c8d678', '#a4ba50', '#6f8a34']],
    shine: [[0.7, 2.3, 1.8, 0.3], [1, 2, 0.8, 0.5]],
  };
})();

// ふくろ 1つ。base = そこ（つるの つながる ところ）、s = 大きさ、spots = まだらの 数、edge・joint = つながる つるの 線の 色と 地の 色
function pitcherBag(ctx, base, s, view, seed, spots, edge, joint) {
  const q = seeded(seed);
  const { L, R, ring } = view;
  const T = (p) => [base[0] + p[0] * s, base[1] + p[1] * s];
  const TT = (pts) => pts.map(T);
  // 体の 上の 点: i = そこ→口（0〜59）、v = 左(-1)〜右(+1)。まるい 筒なので、はしほど つまって 見える
  const at = (i, v) => {
    const k = Math.max(0, Math.min(59, Math.round(i)));
    return mixPt(L[k], R[k], 0.5 + 0.5 * Math.sin((v * PI) / 2));
  };
  const loop = (k, drop, n = 40) => Array.from({ length: n }, (_, i) => ring((i / n) * TAU, k, drop));

  // ---- ふた（口の うしろの くびから 1まい）
  const side = (v) => Array.from({ length: 13 }, (_, i) => view.lid(i / 12, v));
  const lid = TT([...side(-1), ...side(1).reverse()]);
  const [l0, l1, lt] = view.lidTone;
  shape(ctx, lid, lgrad(ctx, ...T(l0), ...T(l1), lt), '#4a5e22', 0.5);
  within(ctx, lid, () => {
    const list = [];
    for (let i = 0; i < 26; i++) {
      const c = T(view.lid(0.1 + q() * 0.84, (q() * 2 - 1) * 0.9));
      list.push(blot(c[0], c[1], (0.7 + q() * 1.5) * s, 1.2, q() * PI, q));
    }
    polys(ctx, list, 'rgba(122,30,58,0.78)', null, 0, true);
    lines(ctx, [-0.55, 0.55].map((v) => [0.03, 0.2, 0.4, 0.6, 0.8, 0.95].map((u) => T(view.lid(u, v)))), 'rgba(70,92,34,0.55)', 0.45 * s);
    stroke(ctx, [0.02, 0.35, 0.7, 0.97].map((u) => T(view.lid(u, 0))), 'rgba(70,92,34,0.7)', 1.5 * s);
    stroke(ctx, [0.02, 0.35, 0.7, 0.97].map((u) => T(view.lid(u, 0))), '#cfdc8c', 0.8 * s);
  });

  // ---- ふくろの 体（上の はしは ふちの わの 中まで のばして かくす。ふちの 外から はじめると、かどが 小さな こぶに 見える）
  const thin = (e) => e.filter((_, i) => i % 7 === 0 || i === 59); // 点を まびいて なめらかに（こまかい 点の ままだと 角ばる）
  const [left, right] = [thin(L), thin(R)];
  const body = TT([...left, ring(PI / 2, 0.5), ...right.slice().reverse()]);
  const leftX = Math.min(...body.map((p) => p[0]));
  const rightX = Math.max(...body.map((p) => p[0]));
  shape(ctx, body, lgrad(ctx, leftX, 0, rightX, 0, ['#c2cf74', '#d8de94', '#b8c65e', '#93a848', '#6e8638']));
  within(ctx, body, () => {
    // まだら（あかむらさき。ふくろに そって たてに ながく、大きさ・形・間かくを ふぞろいに。まるい 点を ならべると カエルの 皮に 見える）
    const big = [];
    const halo = [];
    for (let i = 0; i < spots; i++) {
      const v = (q() * 2 - 1) * 0.97;
      const k = 5 + q() * 53;
      const [x, y] = T(at(k, v));
      const r = (q() < 0.24 ? 2 + q() * 1.8 : 0.6 + q() * 1.4) * s * Math.min(1, 0.4 + k / 22);
      const sq = 0.35 + 0.65 * Math.cos((v * PI) / 2); // はしの まだらは よこに つぶれて 見える
      const p = blot(0, 0, r * 0.86, 1.95, PI / 2 + (q() - 0.5) * 0.5, q).map(([px, py]) => [x + px * sq, y + py]);
      big.push(p);
      halo.push(p.map(([px, py]) => [x + (px - x) * 1.4, y + (py - y) * 1.35]));
    }
    polys(ctx, halo, 'rgba(146,58,84,0.16)', null, 0, true);
    polys(ctx, big, '#7e2144', null, 0, true);
    // まるみ: 右と 下の かげ、右の ふちの 照りかえし
    ctx.fillStyle = lgrad(ctx, leftX, 0, rightX, 0, ['rgba(40,44,10,0.2)', 'rgba(40,44,10,0)', 'rgba(40,44,10,0)', 'rgba(40,40,10,0.22)', 'rgba(36,34,10,0.48)', 'rgba(60,60,20,0.24)']);
    const [, y0] = T([0, -80]);
    ctx.fillRect(leftX - 2, y0, rightX - leftX + 4, 84 * s);
    // そこは つると 同じ みどりから はじまる（つなぎめで 色を きらない）
    const [tx, ty] = T([0, 0]);
    ctx.fillStyle = rgrad(ctx, tx, ty, 17 * s, [`rgba(${joint},1)`, `rgba(${joint},0.8)`, `rgba(${joint},0)`]);
    ctx.fillRect(tx - 18 * s, ty - 18 * s, 36 * s, 36 * s);
    // 口の ふちの すぐ 下の かげ
    shape(ctx, TT([...Array.from({ length: 13 }, (_, i) => ring((i / 12) * PI, 1.02, 1)), ...Array.from({ length: 13 }, (_, i) => ring(PI - (i / 12) * PI, 1.0, 7))]), 'rgba(50,34,20,0.32)');
    // つや（左の かたから たてに ながく）
    for (const [w, a, k0, k1] of [[9, 0.06, 15, 46], [7.6, 0.06, 17, 45], [6.2, 0.07, 18, 44], [4.8, 0.08, 20, 42], [3.4, 0.1, 22, 40], [2, 0.16, 25, 38]]) {
      stroke(ctx, TT([0, 1, 2, 3].map((i) => at(mix(k0, k1, i / 3), -0.3))), `rgba(255,255,236,${a})`, w * s);
    }
  });
  // 体の ふちの 線は つるの 線の つづき（同じ 太さ・同じ 色から はじめて、上へ いくほど きみどりに）
  const [ex, ey] = T([0, 0]);
  const [fx, fy] = T([4, -20]);
  const line = lgrad(ctx, ex, ey, fx, fy, [edge, '#4a5e22']);
  for (const e of [left, right]) stroke(ctx, TT(e), line, 0.5);

  // ---- まえの ひれ（口の 下から そこまで。ふちに 毛の ような ふさ）
  for (const [v0, out] of view.wings) {
    const inner = [];
    const outer = [];
    const fringe = [];
    for (let k = 6; k <= 57; k += 2) {
      const f = Math.max(0, Math.sin((PI * (k - 6)) / 51)) ** 0.5;
      const a = at(k, v0 * (0.55 + 0.45 * Math.min(1, k / 26)));
      const b = [a[0] + out * (0.4 + (view === SIDE ? 2.6 : 1.5) * f), a[1] + 0.5];
      inner.push(a);
      outer.push(b);
      if (k > 8) for (let j = 0; j < 2; j++) {
        const l = (2.4 + q() * 2.4) * (0.3 + f * 0.7);
        const p = [b[0], b[1] + j];
        fringe.push(thorn(T(p), T([p[0] + out * l, p[1] + 0.7 + q() * 1.5]), 0.62 * s));
      }
    }
    polys(ctx, fringe, '#8a4a4c');
    shape(ctx, TT([...inner, ...outer.slice().reverse()]), out < 0 ? '#c9d47e' : '#8ea246', '#56692a', 0.35);
    stroke(ctx, TT(outer), '#8e3a50', 0.7 * s);
  }

  // ---- 口。おくの かべ（上が きみどり → 下が くらい だけ。まだらは うすくても 1つも 置かない: 2つ ならぶと 目や はなの あなに 見える）
  const hole = TT(loop(view.hole, 0.6));
  const ys = hole.map((p) => p[1]);
  const [h0, h1] = [Math.min(...ys), Math.max(...ys)];
  const mx = T(ring(0, 0))[0];
  // 下の 3ぶんの1は はっきり くらく（ふくろの そこまで ふかい ことが わかる ように）
  shape(ctx, hole, lgrad(ctx, mx, h0, mx, h1, ['#ccd68c', '#bfc979', '#a7ad5e', '#777538', '#423b1d', '#2a2410']), null);
  within(ctx, hole, () => {
    // ふちが おくの かべへ おとす かげは、光の くる 左上だけに 三日月に つける（あなの 形と、右下へ ずらした あなの 形の、かさならない ところを ぬる。かさねて ぼかす）。
    // ふちの まわり ぜんぶを くらくすると、へこみでは なく つるっと した たまごが つまって いる ように 見える
    ctx.fillStyle = 'rgba(38,28,12,0.115)';
    for (const d of [0.7, 1.2, 1.7, 2.3, 2.9, 3.6, 4.4]) {
      ctx.beginPath();
      trace(ctx, hole, true);
      trace(ctx, hole.map(([x, y]) => [x + d * s, y + d * 0.8 * s]), true);
      ctx.fill('evenodd');
    }
  });
  for (let i = 0; i < 14; i++) q(); // しまの ならびを とばした まだらの ぶん ずらさない（きみどりが かたよらない ならびを のこす）
  // ふち: 外へ まいた ふとい わ。すじ（ひだ）が こまかく ならび、きみどりの 地に 赤い しま。いちばん つやが ある
  // （赤い 地に すると、くちびるに 見える）
  const n = 64;
  const Ro = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return ring(a, view.roll(a), view.hang(a)); });
  const Ri = Array.from({ length: n }, (_, i) => ring((i / n) * TAU, view.hole, 0.6));
  // （ふちの 内がわの こまかい 歯は 描かない。小さくても、歯の ある 口に 見える）
  ctx.beginPath();
  trace(ctx, TT(Ro), true);
  trace(ctx, TT(Ri), true);
  const [cx, cy] = T(ring(PI / 2, 0));
  ctx.fillStyle = lgrad(ctx, cx - 15 * s, cy - 6 * s, cx + 15 * s, cy + 6 * s, ['#e2e69a', '#c9cf74', '#a5b050', '#7d8a38']);
  ctx.fill('evenodd');
  const stripe = [];
  const ribs = [];
  let red = true;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const mid = (p, r) => { const m = mixPt(p, r, 0.5); return [m[0], m[1] - 0.8]; };
    red = q() < (red ? 0.62 : 0.5); // しまの はばを ふぞろいに
    if (red) stripe.push(TT([Ri[i], mid(Ri[i], Ro[i]), Ro[i], Ro[j], mid(Ri[j], Ro[j]), Ri[j]]));
    ribs.push(TT([Ri[i], mid(Ri[i], Ro[i]), Ro[i]]));
  }
  polys(ctx, stripe, lgrad(ctx, cx - 15 * s, cy - 6 * s, cx + 15 * s, cy + 6 * s, ['#c8455c', '#aa2c48', '#8a2040', '#6c1a32']));
  lines(ctx, ribs, 'rgba(70,24,24,0.4)', 0.36 * s);
  // つや: わに そって ながく うつる 光（みじかい 線を ならべると 歯に 見える）
  for (const [a0, a1, w, al] of view.shine) {
    const g = Array.from({ length: 13 }, (_, i) => {
      const a = mix(a0, a1, i / 12);
      const m = mixPt(ring(a, view.hole, 0.6), ring(a, view.roll(a), view.hang(a)), 0.42);
      return T([m[0], m[1] - 0.8]);
    });
    stroke(ctx, g, `rgba(255,240,232,${al})`, w * s);
  }
  shape(ctx, TT(Ro), null, '#54121f', 0.5);
  shape(ctx, TT(Ri), null, '#3e101a', 0.5);
}

// これから ふくらむ 小さな ふくろ（ふたは まだ とじた まま。はの 先 → つる → ふくろの じゅんに そだつ ことが わかる ように、1つ そえる）
function youngBag(ctx, [x, y]) {
  const S = snake([[x, y], [x + 1.8, y - 5.6], [x + 3.8, y - 12], [x + 4, y - 18.4]], ease([2.3, 4.6, 7.4, 8.4, 8, 7.2, 6.4], 20), 20);
  const [a, b, c] = [S.up[10], S.down[10], S.c[19]];
  // 口を ふさぐ ふた（ななめの 切り口に ぴったり のる。体と 同じ みどりに する。べつの 色だと びんの せんに 見える）
  const lid = [[S.up[18][0] - 0.8, S.up[18][1] + 0.6], [c[0] - 3.6, c[1] - 1.8], [c[0] + 0.4, c[1] - 4], [c[0] + 4.4, c[1] - 4.6], [S.down[18][0] + 1.2, S.down[18][1] - 1.6], [c[0] + 0.6, c[1] + 1]];
  shape(ctx, S.outline, lgrad(ctx, a[0], a[1], b[0], b[1], ['#c6d67e', '#d8e29a', '#a8bc58', '#7f9840']), '#4a5e22', 0.45);
  within(ctx, S.outline, () => {
    const q = seeded(9);
    polys(ctx, Array.from({ length: 15 }, () => blot(mix(a[0], b[0], q()), y - 4 - q() * 14, 0.4 + q() * 0.6, 1.9, PI / 2, q)), 'rgba(140,50,72,0.6)');
    stroke(ctx, S.c.slice(3, 17).map(([u, v]) => [u - 1.8, v]), 'rgba(255,255,236,0.42)', 1.1);
    stroke(ctx, lid.slice(4).concat([lid[0]]).map(([u, v]) => [u, v + 0.9]), 'rgba(120,34,56,0.75)', 1.1); // これから 口の ふちに なる ところは 赤い
  });
  shape(ctx, lid, lgrad(ctx, c[0] - 4, c[1] - 2, c[0] + 4, c[1], ['#c8d884', '#a2b856', '#7c943e']), '#4a5e22', 0.45);
}

// まだら 1つ（かどの まるい ふぞろいな 形。r = 大きさ、long = たて長さ）
function blot(x, y, r, long, a, q) {
  const n = 7;
  const p = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU;
    const k = r * (0.72 + q() * 0.5);
    p.push([Math.cos(t) * k * long, Math.sin(t) * k]);
  }
  return place(p, x, y, a);
}

const pitcherPlant = {
  group: 'pitcher', level: 2, similar: ['venusFlytrap', 'rafflesia', 'calabash', 'balloonVine'],
  box: [-60, -77, 90, 70],
  draw(ctx) {
    const near = ['#8dba58', '#639a42', '#417a36'];
    const far = ['#5f9444', '#4a7d3a', '#386a32'];
    const vine = ['#a8c46a', '#648c3e'];
    const edge = '#2f5a2a';
    // むこうの は（下の ふし。左へ のびて、先は みじかい つる。ふくろは まだ できて いない）
    const L3 = strapLeaf(ctx, [[56, 42], [45, 29], [32, 26], [19, 35]], 13, far, { gloss: 0.14 });
    stalk(ctx, [L3.c[42], [13.4, 44], [11.6, 55], [16, 64.6], [23.2, 64.2], [25.4, 57.8]], [1.5, 1.3, 1.3, 1.5, 1.9, 2.3], vine, edge, 0.4, 26);
    youngBag(ctx, [25.3, 58.4]);
    // 右の は と 小さい ほうの ふくろ（よこむき）。つるは ふくろの 下を まわって、前（左）から そこへ つながる
    strapLeaf(ctx, [[26, -44], [41, -61], [60, -61], [75, -45]], 14.5, near, {});
    stalk(ctx, [[75, -46], [82.6, -28], [85.4, 0], [83, 23], [75, 35], [67.6, 33], [67, 24]], [1.7, 1.6, 1.6, 1.7, 2, 2.6, 2.98], vine, edge, 0.4, 40);
    pitcherBag(ctx, [67.1, 24.4], 0.62, SIDE, 52, 60, edge, '118,155,74');
    // 大きな は（つるの ふしから 左へ アーチに のびる）
    strapLeaf(ctx, [[42, 2], [28, -28], [3, -53], [-25, -62], [-50, -46]], 18.5, near, {});
    // つる（先に まだ まいて いる 小さな は。下は 切り口）
    strapLeaf(ctx, [[23, -56], [21, -63], [16, -70], [9, -73]], 5, near, { gloss: 0.1 });
    const V = stalk(ctx, [[61, 66], [56, 40], [45, 10], [36, -20], [27, -46], [22, -60]], [5.6, 5.4, 5, 4.4, 3.6, 2.4], vine, edge, 0.5, 40);
    shape(ctx, ell(V.c[0][0] + 0.2, V.c[0][1] + 0.4, 2.8, 1.3, 12, -0.2), '#dfe6b4', edge, 0.4);
    // 大きな はの 先 → つる → ふくろの そこ（つなぎめの 太さと むきを ふくろに そろえる）
    stalk(ctx, [[-49, -47], [-54, -36], [-55, -16], [-51.6, 8], [-52.6, 32], [-53, 50], [-46.4, 62], [-37, 62], [-32, 52.4]], [2, 1.9, 1.9, 2, 2.2, 3, 4.1], vine, edge, 0.5, 44);
    pitcherBag(ctx, [-32, 53], 0.92, FRONT, 51, 104, edge, '164,192,102');
  },
};

// ---------- ラフレシア ----------
// 絵は ラフレシア・アルノルディイ（ずかんでは「ラフレシア」だけに する。こどもは この 名前で おぼえて いるため）。
// じめんに じかに さく 花を ななめ上（45度 くらい）から 見る。真上からだと 皿や じゅうたんの もように、横からだと きのこに 見えるため、
// 5まいの 花びらの てまえを 長く・むこうを つぶして、じめんに ねて いる ことを 見せる。
// 花びらは 肉あつで 下へ そり、ところどころ ふちが まきかえる。しろっぽい いぼは 大きさも 形も ふぞろい（同じ 丸を ならべると おもちゃの 水玉に なる）。
// まんなかは もり上がった わ と 大きな まるい あな。あなの 中の 平らな 台に、先の まるい とげが 立つ

const RAF = { cx: -18, cy: 4, R: 67, sq: 0.72, up: 0.68 };
// じめんの 面の 点（r = 中心からの きょり、a = むき、z = 高さ）→ 紙
const rafP = (r, a, z = 0) => [RAF.cx + Math.cos(a) * r, RAF.cy + Math.sin(a) * r * RAF.sq - z * RAF.up];

// 花びら 1まい。a = むき、lift = 先の もち上がり（むこうの 花びらは すこし 立つ）、curls = まきかえる ふち [はじめ, おわり（ふちの 点の 番号 0〜23）, ふかさ]
function rafLobe(ctx, a, len, wide, lift, tone, seed, curls = []) {
  const q = seeded(seed);
  const R = RAF.R;
  const P = (x, y) => {
    // x = 中心からの きょり（R = 1）、y = よこ（はんぶんの はば = 1）
    const h = 0.44 * wide * R;
    const z = 11 * Math.sin(Math.min(1, Math.max(0, (x - 0.2) / 0.75)) * PI) ** 0.8 - 7 * Math.abs(y) ** 2.4 * Math.max(0, x - 0.3) + lift * Math.max(0, x - 0.45) ** 1.5 * 26;
    const rx = x * R * (x > 0.45 ? 1 + (len - 1) * ((x - 0.45) / 0.55) : 1);
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [RAF.cx + rx * c - y * h * s, RAF.cy + (rx * s + y * h * c) * RAF.sq - Math.max(0, z) * RAF.up];
  };
  // りんかく（[きょり, よこ]）。ふちは ゆるく なみうつ
  const half = [[0.3, 0.5], [0.42, 0.72], [0.54, 0.88], [0.66, 0.97], [0.77, 0.94], [0.865, 0.79], [0.94, 0.54], [0.985, 0.27]];
  const ph = q() * 6;
  // 点を ふやしてから なみを つける（少ない 点を じかに ずらすと かどが 出て、なみを 大きく すると ちぎれた 肉に 見える。なみが ないと ざぶとんに 見える）
  const rim = resample([...half.map(([x, y]) => [x, -y]), [1, 0], ...half.map(([x, y]) => [x, y]).reverse()], 24).map(([x, y], i) => {
    const w = 0.026 * Math.sin(i * 0.8 + ph) + 0.01 * Math.sin(i * 1.4 + ph * 2);
    return [0.42 + (x - 0.42) * (1 + w), y * (1 + w)];
  });
  const top = rim.map(([x, y]) => P(x, y));
  const near = curls.flatMap(([i0, i1]) => top.slice(i0 + 1, i1));
  // となりの 花びらへ おとす かげ
  shape(ctx, top.map(([x, y]) => [x + 1.6, y + 3.6]), 'rgba(40,6,2,0.16)');
  // うすい 厚み（ふちの 下がわ。厚く きりたつと、きった ソーセージや 肉に 見えるので、下へ まるまる ふちに する）
  shape(ctx, top.map(([x, y], i) => [x, y + 0.9 + 0.5 * Math.sin(i * 0.7 + ph)]), '#7e2c1a', '#4a160e', 0.4);
  const [b0, b1] = [P(0.36, 0), P(0.99, 0)];
  shape(ctx, top, lgrad(ctx, b0[0], b0[1], b1[0], b1[1], tone), 'rgba(74,22,14,0.75)', 0.45);
  within(ctx, top, () => {
    // 光は 左上から: 右下がわの ふちを くらく、左上がわを あかるく
    const [m0, m1] = [bboxMid(top, -1), bboxMid(top, 1)];
    ctx.fillStyle = lgrad(ctx, m0[0], m0[1], m1[0], m1[1], ['rgba(255,186,140,0.26)', 'rgba(255,186,140,0.04)', 'rgba(60,10,6,0)', 'rgba(60,10,6,0.3)']);
    ctx.fillRect(m0[0] - 6, m0[1] - 6, m1[0] - m0[0] + 12, m1[1] - m0[1] + 12);
    // ふちへ むかって 下へ まるまる（肉あつの 面）
    for (const [w, al] of [[7.4, 0.12], [3.4, 0.16]]) shape(ctx, top, null, `rgba(84,18,8,${al})`, w);
    // 皮の むら（こい ところ）と、いちめんの こまかい つぶ（ざらざらの 皮。つるっと した 赤に 白い かたまりだと 肉や ソーセージに 見える）、つけねから 先への あさい しわ
    const mott = Array.from({ length: 6 }, () => [...P(0.4 + q() * 0.58, (q() * 2 - 1) * 0.95), 1.6 + q() * 2.6, 1.5, q() * PI, q() * TAU, q() * TAU]);
    polys(ctx, mott.map((m) => puddle(m, 1.1, 16)), 'rgba(84,24,10,0.075)');
    const [grain, pits] = [[], []];
    for (let i = 0; i < 12; i++) {
      const [x, y] = P(0.4 + q() * 0.59, (q() * 2 - 1) * 0.97);
      const r = 0.24 + q() * 0.42;
      grain.push(ell(x, y, r * 0.95, r * 0.8, 6));
      pits.push(ell(x + r * 0.3, y + r * 0.45, r, r * 0.85, 6));
    }
    polys(ctx, pits, 'rgba(72,16,6,0.24)');
    polys(ctx, grain, 'rgba(228,146,108,0.5)');
    // あさい ひだ（つけねから ふちへ ひろがる）。すこし うねらせ、はばの ちがう 帯を かさねて ぼかし、ふちの 手前で ほそく なって きえる
    // （まっすぐな くらい 線と あかるい 線の 2本ぐみに すると、かわの ぬいめに 見える）
    const folds = Array.from({ length: 6 }, (_, i) => [-0.76 + i * 0.3 + (q() - 0.5) * 0.12, 0.4 + q() * 0.08, 0.32 + 0.09 * Math.sin(i * 2.1), q() * TAU]);
    for (const [w, al] of [[0.075, 0.07], [0.036, 0.1]]) {
      polys(ctx, folds.map(([y, x0, l, p]) => {
        const edge = (sg) => [0, 0.16, 0.34, 0.52, 0.7, 0.86].map((t) => P(x0 + t * l, y * (0.8 + t * 0.26) + 0.034 * Math.sin(t * 5 + p) + sg * w * Math.sin(PI * (0.16 + t * 0.84)) ** 0.8));
        return [...edge(-1), P(x0 + l, y * 1.06 + 0.034 * Math.sin(5 + p)), ...edge(1).reverse()];
      }), `rgba(72,16,8,${al})`);
    }
  });
  // いぼ（すこし もり上がった しろっぽい まだら）。アルノルディイは 大きい まだらが 多く、小さい つぶは あいだに 少しだけ（検索表の 見分けかた）。
  // 1まいに 4つは、となりどうしが くっついて ながれた ふぞろいな 形に する（1つずつ はなれた 丸だけだと、小石や アーモンドを まいた ように 見える）。
  // ふちで 切れない ように、ぜんぶ 花びらの 中に おさめる（ふちで 切れた 白い かたまりは、サラミの あぶらに 見える）
  const warts = []; // 花びらの 外へ 出ないので、切りぬかずに かさねる（切りぬくと おそい）
  for (let tries = 0; tries < 200 && warts.length < 24; tries++) {
    const x = 0.43 + q() * 0.5;
    const j = half.findIndex((e) => e[0] > x);
    const y = (q() * 2 - 1) * (mix(half[j - 1][1], half[j][1], (x - half[j - 1][0]) / (half[j][0] - half[j - 1][0])) - 0.13);
    const [px, py] = P(x, y);
    if (near.some(([ex, ey]) => Math.hypot(ex - px, ey - py) < 7.5)) continue; // まきかえる ところに 半分 かくれない ように
    const flow = warts.length < 4; // ながれた まだらは 先に 場所を とる
    const r = (flow ? 3 + q() * 0.8 : warts.length > 18 ? 0.6 + q() * 0.6 : 1.4 + q() * 1.4) * (1.12 - 0.42 * Math.abs(y));
    if (flow && Math.abs(y) > 0.6) continue;
    if (warts.some(([wx, wy, wr]) => Math.hypot(wx - px, (wy - py) * 1.25) < (wr + r) * (flow ? 1.7 : 1.2))) continue;
    warts.push([px, py, r, flow ? 3 + (warts.length % 2) : 1]);
  }
  rafWarts(ctx, warts, a + PI / 2, q);
  // ところどころ ふちが くるりと まきかえって、うすい 色の うらが のぞく（平らな いただと 肉や クッキーに 見え、まきかえると 花びらに 見える）
  for (const [i0, i1, k] of curls) {
    const mid = P(0.5, 0);
    const edge = top.slice(i0, i1 + 1);
    const fold = edge.map((p, i) => mixPt(p, mid, k * Math.sin((PI * i) / (i1 - i0)) ** 0.8 * (1 + 0.12 * Math.sin(i * 1.7 + ph))));
    const [e, f] = [edge[edge.length >> 1], fold[fold.length >> 1]];
    for (const [w, al] of [[3.4, 0.1], [2, 0.16]]) stroke(ctx, fold.map(([x, y]) => [mix(x, mid[0], 0.03), mix(y, mid[1], 0.03)]), `rgba(60,10,4,${al})`, w);
    shape(ctx, [...edge, ...fold.slice().reverse()], lgrad(ctx, e[0], e[1], f[0], f[1], ['#963c24', '#bc6242', '#d48a66']), 'rgba(84,24,14,0.7)', 0.35);
  }
}
// ふぞろいな 丸 1つ [x, y, 大きさ, たて長さ, むき, ゆがみ 2つ, でっぱり [むき, 長さ, 細さ] の 列] を k ばいに した 形（点が 少ないと かどが 出て 石に 見える）
function puddle([x, y, r, long, a, p1, p2, horns = []], k, n = 14) {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * TAU;
    const grow = horns.reduce((sum, [h, l, w]) => sum + l * Math.exp(w * (Math.cos(t - h) - 1)), 0);
    const rr = r * k * (1 + 0.15 * Math.sin(2 * t + p1) + 0.09 * Math.sin(3 * t + p2) + grow);
    const [u, v] = [Math.cos(t) * rr * long, Math.sin(t) * rr * 0.86];
    return [x + u * c - v * s, y + (u * s + v * c) * 0.8];
  });
}
// となりと くっついて ながれた まだら 1つ: 大きな 丸 1つから、小さな でっぱりが 1つか 2つ ちがう 長さで 出る 形（1本の 線で かこむ）。
// にた 大きさの 丸を 3つ 4つ かさねると、丸の あいだの くびれが のこって、クローバーの はや ねこの 足あとに 見える。
// ぎゃくに でっぱりを みじかく ふとくすると、つるっと した アーモンドに 見える
function meltWart(x, y, r, n, an, side, q) {
  const u = Array.from({ length: n * 6 }, () => q()); // つかう 数より 多く 引く（ほかの いぼの ならびを かえない）
  const horns = [[side * (0.35 + u[0] * 0.7), 0.85 + u[1] * 0.45, 3.6 + u[2] * 2.4]];
  if (n > 2) horns.push([PI + side * (u[3] - 0.65) * 1.7, 0.36 + u[4] * 0.45, 4 + u[5] * 3]);
  if (n > 3) horns.push([-side * (1 + u[6] * 0.8), 0.2 + u[7] * 0.24, 6]);
  const back = r * 0.2;
  return [x - Math.cos(an) * back, y - Math.sin(an) * back * 0.8, r * (0.68 + u[8] * 0.14), 1.02 + u[9] * 0.2, an, u[10] * TAU, u[11] * TAU, horns];
}
// しろっぽい いぼ [x, y, 大きさ, くっつく 数]。a = ながい むき（花びらでは よこむき）。皮から ひくく もり上がった まだらに 見える ように、
// うすい かげ → すそ（皮の 色へ ぼける） → 地 → 左上の よわい 光を かさねる。光と かげを つよく すると、小石を のせた ように 見える。
// くっつく いぼ（くっつく 数が 2つ いじょう）は meltWart で 1まいの まだらに する
function rafWarts(ctx, list, a, q) {
  const all = list.map(([x, y, r, n = 1]) => {
    const an = a + (q() - 0.5) * 1.1;
    const side = q() < 0.5 ? 1 : -1;
    if (n > 1) return meltWart(x, y, r, n, an, side, q);
    return [x, y, r, 1.04 + q() * 0.42, an, q() * TAU, q() * TAU];
  });
  // 形は 1つに つき 1回だけ 計算し、かさねる ときは 大きさ k と ずらし d だけ かえる（16の 点を まっすぐ つなぐ。なめらかに つなぐのと 見た目は 同じで、ずっと はやい）
  const big = all.filter((w) => w[2] > 1.2).map((w) => ({ w, p: puddle(w, 1, w[7] ? 24 : 16) }));
  const small = all.filter((w) => w[2] <= 1.2).map((w) => ({ w, p: puddle(w, 1, 8) })); // 小さい いぼは 点と かさねを へらす（見えない ため）
  const half = (p) => p.filter((_, i) => i % 2); // うすい かげと 光は 点を はんぶんに
  const paint = (l, k, d, col, cut = (p) => p) => polys(ctx, l.map(({ w: [x, y, r, , , , , horns], p }) => {
    const kk = horns && k > 1 ? 1 + (k - 1) * 0.6 : k; // 大きい まだらは すその はばを ふやさない（ひろいと、のせた 石に 見える）
    return cut(p).map(([u, v]) => [x + (u - x) * kk + r * d, y + (v - y) * kk + r * d * 1.2]);
  }), col);
  paint(big, 1.14, 0.1, 'rgba(66,14,6,0.2)', half);
  paint(big, 1.22, 0, 'rgba(204,120,90,0.36)');
  paint(big, 1.08, 0, 'rgba(200,118,88,0.7)');
  paint(small, 1, 0, '#cc8f70');
  paint(big, 0.94, -0.02, '#d09a7e');
  paint(big, 0.7, -0.06, '#d9ab90');
  paint(big.filter((e) => !e.w[7]), 0.36, -0.16, 'rgba(250,232,214,0.24)', half); // くっついた まだらは 平らなので 光らせない
}

// 形の はこの 左上（k = −1）か 右下（k = 1）
function bboxMid(pts, k) {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return k < 0 ? [Math.min(...xs), Math.min(...ys)] : [Math.max(...xs), Math.max(...ys)];
}

// つぼみ（キャベツの ように、はばの ひろい かわが 下から かさなって まるく つつむ）。まるい 玉に すじを 引くと ボールに 見えるので、
// 玉は 描かずに、まるい 面に そった かわを 1まいずつ おく → 手前の 順に かさねる。先は すこし 外へ ひらいて、りんかくを ふぞろいに やぶる。
// さかいめは 線では なく、下の かわへ おちる かげで 見せる
function rafBud(ctx, x, y, r, seed) {
  const q = seeded(seed);
  const [ct, st] = [Math.cos(0.5), Math.sin(0.5)]; // 上から 見おろす 角度
  // az = よこの むき（0 = 手前）、el = 高さの 角度、f = 外への ひらき
  const P = (az, el, f = 0) => {
    const [Y, d] = [Math.sin(el) * 0.94, Math.cos(el)];
    return [x + r * (1 + f) * d * Math.sin(az), y - r * (1 + f) * (Y * ct - d * Math.cos(az) * st)];
  };
  // [むき, 先の 高さ, はばの はんぶん, 先の ひらき, 色（先 → つけね）]
  const wraps = [
    [0.1, 1.62, 1.3, 0.05, ['#c0643e', '#a5472a', '#6c2412'], 1], [-0.75, 1.5, 0.95, 0.04, ['#c26440', '#a84a2c', '#6c2412'], 1], [0.85, 1.4, 0.95, 0.05, ['#ae5230', '#8c381e', '#5a1e10'], 1], [0.02, 1.14, 0.9, 0.03, ['#c66a44', '#a94b2c', '#6c2412'], 1],
    [-1.2, 0.62, 0.8, 0.15, ['#b05a3e', '#823a26', '#4c1e14']], [1.2, 0.5, 0.8, 0.15, ['#94482f', '#6a2e1e', '#3e180f']],
    [-0.42, 0.24, 0.86, 0.1, ['#a6563c', '#763624', '#451c12']], [0.42, -0.06, 0.86, 0.07, ['#8c4630', '#602c1e', '#3a1810']],
  ];
  shape(ctx, ell(x + r * 0.04, y + r * 0.8, r * 0.46, r * 0.18, 16), '#2a120c'); // じめんに つく そこ
  wraps.forEach(([az, top, wide, flare, col, red], n) => {
    const ph = q() * 6;
    const at = (t, v) => {
      const el = mix(-1.05, top, t);
      const w = wide * Math.max(0, 1 - Math.abs(t * 1.02 - 0.4) ** 3.2 / 0.24) ** 0.5;
      const a = Math.max(-1.62, Math.min(1.62, az + v * w));
      return P(a, el + 0.05 * Math.sin(v * 4 + ph), flare * t ** 3 + 0.02 * Math.sin(t * 7 + ph + v));
    };
    const ts = [0, 0.18, 0.38, 0.56, 0.72, 0.85, 0.94];
    const p = [...ts.map((t) => at(t, -1)), at(1, -0.12), at(1.02, 0.1), ...ts.map((t) => at(t, 1)).reverse()];
    // 下の かわへ おとす やわらかい かげ（おくの 3まいは 下が 紙なので つけない）
    // つぼみの まるみの 中だけに おとす（そとへ 出ると、紙に はい色の しみが のこる）
    if (n > 2) within(ctx, ell(x, y, r * 0.97, r * 0.93, 24), () => {
      shape(ctx, p.map(([px, py]) => [mix(px, x, 0.07), py - 0.9]), 'rgba(26,6,2,0.32)');
    });
    const [tip, foot] = [at(1, 0), at(0.1, 0)];
    shape(ctx, p, lgrad(ctx, tip[0], tip[1], foot[0], foot[1], col), 'rgba(48,16,10,0.6)', 0.35);
    // たての あさい すじと、先の 下の 光（どちらも かわの 内がわに おさまるので、切りぬかない。切りぬくと おそい）
    lines(ctx, [-0.7, -0.35, 0, 0.35, 0.7].map((v) => [0.12, 0.4, 0.7, 0.93].map((t) => at(t, v))), 'rgba(40,12,8,0.24)', 0.32);
    stroke(ctx, [-0.4, -0.2, 0, 0.2, 0.4].map((v) => at(0.82 - 0.3 * v * v, v)), 'rgba(240,176,146,0.15)', 1.1);
    // 中から のぞく 花びらには、ひらいた 花と 同じ いぼ（同じ 花の つぼみだと わかる ように）
    if (red) rafWarts(ctx, Array.from({ length: 5 }, (__, i) => [...at(0.5 + (i % 3) * 0.16 + q() * 0.06, -0.56 + i * 0.28), 0.55 + q() * 0.7]), az * 0.5, q);
  });
  // ぜんたいの まるみ（左上の 光・右下の かげ）
  shape(ctx, ell(x - r * 0.3, y - r * 0.34, r * 0.56, r * 0.5, 16), rgrad(ctx, x - r * 0.34, y - r * 0.4, r * 0.56, ['rgba(255,206,172,0.28)', 'rgba(255,206,172,0)']));
}

const rafflesia = {
  group: 'rafflesia', level: 2, similar: ['hibiscus', 'pitcherPlant', 'titanArum'],
  box: [-87, -54, 53, 62],
  draw(ctx) {
    const { cx, cy, R } = RAF;
    // うすい かげ（花の 下だけ。広く しくと、ゲームの かげで 花の 形が きえる）
    shape(ctx, ell(cx + 2, cy + 12, R * 0.78, R * 0.5, 30), 'rgba(70,58,44,0.13)');
    shape(ctx, ell(43, 57.6, 11, 2.2, 20), 'rgba(70,58,44,0.13)');
    // ようぶんを もらう つる（ブドウの なかまの 木の ような ねの つる。じめんを はって 花の 下を とおり、両がわに すこし 出る。花の くきに 見えない ように、ひくく ほそく）
    // つぼみは つるの ふくらんだ こぶから 生える（つるの よこに はなして おくと、まつぼっくりや クリが ころがって いる ように 見える）
    const vine = stalk(ctx, [[-78, 44], [-66, 47.5], [-50, 47], [-20, 50], [8, 48.5], [24, 52.5], [34, 56], [41, 57], [48, 56.6], [55, 56.4]], [1.2, 2.6, 2.2, 3.2, 2.8, 2.9, 3.3, 2.8, 3.2, 3.6, 5, 5.4, 3.6, 2], ['#a08260', '#62482f'], '#3c2a1a', 0.4, 44);
    lines(ctx, [0.3, 0.62].map((f) => vine.up.map((p, i) => mixPt(p, vine.down[i], f + 0.08 * Math.sin(i)))), 'rgba(50,32,18,0.4)', 0.35);

    // 花びら 5まい（むこう → 手前。長さ・はば・色を 1まいずつ かえる）
    const t1 = ['#7c2213', '#ba4629', '#d0623b', '#b84a2a'];
    const t2 = ['#741e10', '#b04026', '#c65a36', '#a84026'];
    const at = 1.72;
    const lobes = [
      [at + TAU * 0.6, 0.98, 1.03, 1, t1, 71, [[9, 16, 0.13]]],
      [at + TAU * 0.4, 1.03, 0.98, 1, t1, 72, [[5, 12, 0.15]]],
      [at + TAU * 0.8, 1.02, 1, 0.25, t2, 73, [[13, 19, 0.12]]],
      [at + TAU * 0.2, 0.99, 1.04, 0.2, t1, 74, [[8, 14, 0.14]]],
      [at, 1.08, 1.04, 0, t2, 75, [[14, 20, 0.13]]],
    ];
    for (const l of lobes) rafLobe(ctx, ...l);
    // つぼみは 花の すぐ となりの じめんに（花びらより 手前なので あとから）
    rafBud(ctx, 41.4, 45.8, 11.4, 61);

    // まんなかの もり上がった わ（外の すその 低い ところ → いただき → あなの ふち）。
    // だんめんの かたむきで 光の あたる がわが 入れかわる: 外の 坂は 左上が あかるく、あなへ 下りる 坂は 右下が あかるい
    const prof = [[0.445, 5, 1], [0.434, 7.8, 0.96], [0.41, 11.6, 0.8], [0.38, 14.6, 0.52], [0.346, 16.4, 0.24], [0.314, 16.9, -0.06], [0.29, 16.5, -0.38], [0.27, 15.5, -0.75]];
    const loop = (r, z, n = 30, seed = 0) => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU;
      return rafP(r * R * (1 + 0.016 * Math.sin(a * 2 + 1 + seed) + 0.009 * Math.sin(a * 5 + 2)), a, z); // ゆるい ゆがみだけ（こまかい なみは 点の 数が たりず 六角形に 見える）
    });
    shape(ctx, loop(0.47, 4).map(([x, y]) => [x + 1.2, y + 2]), 'rgba(50,8,4,0.32)');
    prof.forEach(([r, z, k], i) => {
      const p = loop(r, z);
      const c = (v) => `rgb(${Math.round(160 + v * 52)},${Math.round(60 + v * 40)},${Math.round(36 + v * 26)})`;
      const [a0, a1] = [rafP(r * R, 3.9, z), rafP(r * R, 0.76, z)];
      shape(ctx, p, lgrad(ctx, a0[0], a0[1], a1[0], a1[1], [c(0.28 + k * 0.72), c(0.3), c(0.2 - k * 0.95)]), i === 0 ? '#4a140c' : null, 0.5);
    });
    // わの 皮の むらと しわ、小さめの いぼ（ふちの ちかくに ふぞろい）
    const q = seeded(77);
    const zOf = (r) => { let i = 0; while (i < prof.length - 2 && prof[i + 1][0] > r) i++; return mix(prof[i][1], prof[i + 1][1], (prof[i][0] - r) / (prof[i][0] - prof[i + 1][0])); };
    const mott = [];
    const folds = [];
    for (let i = 0; i < 56; i++) {
      const [a, r] = [q() * TAU, mix(0.28, 0.44, q())];
      const [x, y] = rafP(r * R, a, zOf(r));
      if (i % 2) mott.push(puddle([x, y, 0.6 + q() * 1.1, 1.5, q() * PI, q() * TAU, q() * TAU], 1, 12));
      else {
        const [e0, e1] = [0, 1].map((t) => { const rr = Math.min(0.442, r + t * 0.055); return rafP(rr * R, a + 0.03 * t, zOf(rr)); });
        folds.push(thorn(e0, e1, 0.7, (q() - 0.5) * 0.8));
      }
    }
    polys(ctx, mott, 'rgba(86,20,12,0.15)');
    polys(ctx, folds, 'rgba(80,18,10,0.2)');
    const w1 = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + (q() - 0.5) * 0.28;
      const r = i % 3 ? mix(0.35, 0.425, q()) : mix(0.3, 0.34, q());
      const [x, y] = rafP(r * R, a, zOf(r));
      w1.push([x, y, 0.8 + q() * 1.5, i % 6 === 1 ? 2 : 1]);
    }
    rafWarts(ctx, w1, 0, q);

    // あなの 中: むこうの かべ（しろっぽい まど の 列）→ くらい そこ → 平らな 台と とげ
    const hole = loop(0.25, 14.6);
    const [, hy0] = rafP(0.25 * R, -PI / 2, 14.6);
    const [, hy1] = rafP(0.25 * R, PI / 2, 14.6);
    shape(ctx, hole, lgrad(ctx, 0, hy0, 0, hy1, ['#7a3020', '#54190f', '#2c0906', '#1c0504']), '#34100a', 0.7);
    within(ctx, hole, () => {
      const win = [];
      for (const [r, z, n, s] of [[0.29, 11, 9, 1.25], [0.3, 7, 11, 0.95]]) {
        for (let i = 0; i < n; i++) {
          const a = PI + ((i + 0.5 * (s < 1.2 ? 1 : 0)) / (n - 1)) * PI;
          const [x, y] = rafP(r * R, a, z);
          win.push(blot(x + (q() - 0.5) * 1.6, y + (q() - 0.5), s * (0.5 + q() * 0.7), 1.3, 0, q));
        }
      }
      polys(ctx, win, 'rgba(226,160,130,0.42)', null, 0, true);
      // 台
      const dz = 3.5;
      const disk = loop(0.235, dz);
      const [d0, d1] = [rafP(0.235 * R, 3.9, dz), rafP(0.235 * R, 0.76, dz)];
      shape(ctx, disk, lgrad(ctx, d0[0], d0[1], d1[0], d1[1], ['#c0603e', '#9a4228', '#6e2616']), '#3c0f08', 0.5);
      // とげ（先の まるい 円すい。むこうから 手前へ。3つの わに ばらつかせて ならべる）
      const sp = [[0, 0]];
      for (const [n, r] of [[6, 0.08], [12, 0.145], [17, 0.205]]) for (let i = 0; i < n; i++) sp.push([(i / n) * TAU + r * 9 + (q() - 0.5) * 0.24, r + (q() - 0.5) * 0.014]);
      const pts = sp.map(([a, r]) => ({ b: rafP(r * R, a, dz), h: 3.4 + q() * 1.5, l: (q() - 0.5) * 0.9, w: 1 + q() * 0.35 })).sort((m, n) => m.b[1] - n.b[1]);
      // むこうから 6れつに 分けて まとめて ぬる（1本ずつ 色の うつりを 作ると おそい。同じ れつの とげは ほとんど かさならない）
      const row = Math.ceil(pts.length / 6);
      for (let i = 0; i < pts.length; i += row) {
        const g = pts.slice(i, i + row);
        const y1 = g[g.length - 1].b[1];
        polys(ctx, g.map(({ b: [x, y], h, l, w }) => [[x - w, y + 0.4], [x - w * 0.78 + l * 0.5, y - h * 0.55], [x - w * 0.6 + l, y - h + 0.3], [x + l, y - h - 0.4], [x + w * 0.6 + l, y - h + 0.3], [x + w * 0.78 + l * 0.5, y - h * 0.55], [x + w, y + 0.4]]),
          lgrad(ctx, 0, g[0].b[1] - 4.6, 0, y1, ['#eebd98', '#c87450', '#7e301c']), '#4a140a', 0.3, true);
      }
      // 手前の ふちが おとす かげ
      ctx.fillStyle = lgrad(ctx, 0, hy1 - 7, 0, hy1, ['rgba(20,2,0,0)', 'rgba(20,2,0,0.5)']);
      ctx.fillRect(cx - R * 0.3, hy1 - 7, R * 0.6, 8);
      stroke(ctx, hole, 'rgba(20,2,0,0.35)', 2.4);
    });
    // あなの 手前の ふちの うすい 光（厚みの ある ふち）
    stroke(ctx, Array.from({ length: 15 }, (_, i) => rafP(0.262 * R, 0.35 + (i / 14) * 2.4, 15.6)), 'rgba(246,178,144,0.5)', 0.9);
  },
};

// ---------- サボテン（キンシャチ） ----------
// まるい 玉の くきに、たての すじ（でっぱり）が 30本ちかく はしる。とげは すじの いただきに ならぶ ふさ から だけ 出る（みぞには ない）。
// すじは 玉の まるみに そって まがり、はしへ いくほど つまって 見える（まっすぐ 同じ はばだと すいかの もようや まりに 見える）。
// てっぺんは 毛の クッション（クリームいろ）で、その ふちから つりがねの 形の きいろい 花が わに なって 立ちあがる。
// クリの いがや ウニ・ハリネズミと まちがえない ように、とげは すじの いただきに つめて ならべて 金の おびに し、あいだに みどりの はだと みぞを はっきり のこす。はだは あかるい きみどり
// （こい みどりに くらい みぞだと すいか、毛だけの 白い てっぺんだと ケーキや 花かんむりの あたまに 見える）。花は 玉の 上へ はみ出させて、かげにも 出す。
// 花の わと 毛の クッションは てっぺんに 小さく まとめる（ひろい わだと、あたまに のせた 花かんむりや はりさしに 見える）

const CAC = { cx: 0, cy: 4, R: 46, H: 41, n: 26, el: 0.5 };
// 玉の 面の 点。lon = よこの 角度（0 = 手前）、th = てっぺんからの 角度、dip = みぞの ふかさ（0 = すじの いただき、1 = みぞの そこ）、out = 面から 外へ
function cacP(lon, th, dip = 0, out = 0) {
  const { cx, cy, R, H, el } = CAC;
  const s = Math.sin(th);
  const r = R * Math.abs(s) ** 0.88 * (1 - 0.13 * dip) + out * s;
  const Y = H * Math.cos(th) * (1 - 0.05 * dip) - 4 * Math.exp(-((th / 0.34) ** 2)) + out * Math.cos(th);
  const X = r * Math.sin(lon);
  const Z = r * Math.cos(lon);
  return [cx + X, cy - Y * Math.cos(el) + Z * Math.sin(el), Z * Math.cos(el) + Y * Math.sin(el)];
}

// 花 1つ（つりがねの 形の おわん。ほそく とがった つやの ある 花びらが 3重）。[x, y] = 毛に うまる つけね、R = 口の はんけい、H = 高さ、
// face = 口が こちらを むく 角度（0 = まよこから、1.5 = 真上から）、side = 紙の 上の かたむき、open = ひらきぐあい（1 = さいた 花、0.4 = まだ とじかけ）。
// 正面を むいた 平たい 花を ならべると キクや シールに 見えるので、おわんの 外がわを 見せ、中が 見えるのは むこうの 花だけに する
function cactusBloom(ctx, x, y, { R, H, face, side, open = 1, seed }) {
  const q = seeded(seed);
  const [cf, sf] = [Math.cos(face), Math.sin(face)];
  const [cs, ss] = [Math.cos(side), Math.sin(side)];
  // (a = まわりの 角度、t = つけね 0 → 先 1、k = 花びらの 重なり) → 紙の 点と 手前の ぐあい
  const P = (a, t, rr, hh) => {
    const rad = R * rr * (0.26 + 0.74 * open * t ** 1.5 + 0.3 * (1 - open) * Math.sin(PI * t));
    const up = H * hh * t * (1 - 0.12 * open * t * t);
    const [u, v] = [Math.cos(a) * rad, Math.sin(a) * rad];
    const [px, py] = [u, v * sf - up * cf];
    return [x + px * cs - py * ss, y + px * ss + py * cs];
  };
  const petal = (a, w, rr, hh) => {
    const b = a + (q() - 0.5) * 0.12;
    const side1 = [[0, 0.8], [0.35, 1], [0.66, 0.9], [0.86, 0.5]].map(([t, k]) => [t, w * k]);
    return [...side1.map(([t, k]) => P(b - k, t, rr, hh)), P(b, 1.04, rr, hh), ...side1.map(([t, k]) => P(b + k, t, rr, hh)).reverse()];
  };
  // 花びらの わ: [枚数, はば, 大きさ, 高さ, 回し]。sin(a) > 0 が 手前（外がわが 見える）、< 0 が むこう（内がわが 見える）
  const ring = (n, w, rr, hh, rot) => Array.from({ length: n }, (_, i) => {
    const a = rot + ((i + 0.5) / n) * TAU;
    return { back: Math.sin(a) < 0.05, order: Math.sin(a), p: petal(a, w * (0.85 + q() * 0.3), rr * (0.94 + q() * 0.12), hh * (0.92 + q() * 0.14)) };
  });
  const paint = (list, fills, edge) => fills.forEach((f, g) => polys(ctx, list.filter((_, i) => i % fills.length === g).map((e) => e.p), f, edge, 0.24));
  const [foot, lip] = [[x, y], P(0, 1, 0, 1)];
  const outer = ring(10, 0.36, 1, 0.92, 0.1);
  const mid = ring(11, 0.33, 0.94, 1, 0.34);
  // むこうの 花びら（内がわ。あかるい レモンいろ）
  const inside = lgrad(ctx, foot[0], foot[1], lip[0], lip[1], ['#c9a412', '#f0d41c', '#fdf06a']);
  paint(outer.filter((e) => e.back), ['#ecd02a'], 'rgba(150,118,10,0.55)');
  paint(mid.filter((e) => e.back), [inside, '#fbe956'], 'rgba(150,118,10,0.55)');
  // おしべ（ほそい うすい きいろの 糸の たば。花の まんなかに 立つ）
  if (face > 0.6 && open > 0.7) {
    const c = P(0, 0.42, 0, 1);
    shape(ctx, ell(c[0], c[1] + 0.2, R * 0.42, R * 0.42 * sf, 14, side), 'rgba(150,104,10,0.6)');
    const threads = [];
    const tips = [];
    for (let i = 0; i < 18; i++) {
      const [a, d] = [q() * TAU, Math.sqrt(q()) * 0.62];
      const [b, e] = [P(a, 0.3, d * 0.5, 1), P(a, 0.74, d * 0.62, 1)];
      threads.push([b, e]);
      tips.push(ell(e[0], e[1], 0.32, 0.28, 5));
    }
    lines(ctx, threads, '#e8cf52', 0.24);
    polys(ctx, tips, '#fff6b8');
  }
  // 手前の 花びら（外がわ）: 内の わ → 外の わ → いちばん 外の みじかい がく（先と つけねが ちゃいろっぽい）
  const front = (list) => list.filter((e) => !e.back).sort((m, n) => n.order - m.order).reverse();
  const [g0, g1] = [foot, P(PI / 2, 1, 1, 1)];
  const skin = (cols) => lgrad(ctx, g0[0], g0[1], g1[0], g1[1], cols);
  paint(front(mid), [skin(['#a8871a', '#ecca20', '#fdf06e']), skin(['#a8871a', '#e2bd18', '#f8e650'])], 'rgba(140,106,10,0.6)');
  paint(front(outer), [skin(['#94761a', '#dcb71c', '#f6e04a']), skin(['#8c6c18', '#d2a918', '#efd53c'])], 'rgba(132,98,10,0.65)');
  const sepal = ring(9, 0.33, 0.74, 0.62, 0.2);
  paint(front(sepal), [skin(['#7c5c1c', '#bc9226', '#b07a2a', '#926028'])], 'rgba(92,62,14,0.6)');
}

const barrelCactus = {
  group: 'cactus', level: 1, similar: ['chestnut', 'pineapple', 'dragonFruit', 'aloe', 'marimo'],
  box: [-56, -53, 56, 54],
  draw(ctx) {
    const { n, cx, cy, R } = CAC;
    const q = seeded(91);
    soilShadow(ctx, -40, 42, cy + 40, 4.4);
    const step = TAU / n;
    const light = unit3([-0.52, -0.6, 0.62]);
    const ribs = Array.from({ length: n }, (_, k) => (k + 0.5) * step - PI).sort((a, b) => Math.cos(a) - Math.cos(b)); // むこう → 手前
    const ths = Array.from({ length: 10 }, (_, i) => 0.16 + (i / 9) * 2.3);
    // みぞと いただきの 線は、こちらに 見える すじの ぶんを ためて まとめて ひく（1本ずつだと おそい）
    const valleys = [];
    const crests = [];
    // 面の 明るさ: すじの 左の 面と 右の 面で 光の あたりかたが ちがう
    const lit = (l0, l1, d0, d1, th) => {
      const m = cross3(add3(cacP(l1, th, d1), cacP(l0, th, d0), -1), add3(cacP(l0, th + 0.06, d0), cacP(l0, th - 0.06, d0), -1));
      let u = unit3(m);
      const out = add3(cacP((l0 + l1) / 2, th, 0.5, 4), cacP((l0 + l1) / 2, th, 0.5), -1);
      if (dot3(u, out) < 0) u = u.map((v) => -v);
      return Math.max(0, Math.min(1, 0.2 + 0.86 * dot3(u, light)));
    };
    shape(ctx, ell(cx, cy + 30, 27, 12.5, 24), '#16341e'); // そこ（すじの すきまから 白い 紙が 見えない ように）
    const green = (b) => `rgb(${Math.round(mix(58, 172, b))},${Math.round(mix(104, 204, b))},${Math.round(mix(46, 98, b))})`;
    // 下地（むこうがわの すじは てっぺんの すぐ うしろが わずかに 見える だけ なので、1本ずつ 描かずに 色だけ しく）
    const hull = [];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU;
      hull.push([cx + Math.cos(a) * R * 0.99, cy + (Math.sin(a) > 0 ? 42.2 : 39.6) * Math.sin(a)]);
    }
    shape(ctx, hull, '#4a8440');
    for (const lon of ribs) {
      if (Math.cos(lon) < -0.13) continue;
      const wob = (th) => 0.05 * step * Math.sin(th * 3 + lon * 5); // すじは すこし ゆれる
      const crest = ths.map((th) => cacP(lon + wob(th), th));
      const vl = ths.map((th) => cacP(lon - step / 2 + wob(th), th, 1));
      const vr = ths.map((th) => cacP(lon + step / 2 + wob(th), th, 1));
      for (const [e, sg] of [[vl, -1], [vr, 1]]) {
        // 下へ まわりこむ ところは かげの 色で おわらせる（あかるい ままだと、とげの あいだに やぶれた 紙の ような かけらが 見える）
        const tone = [0.5, 1.05, 1.6].map((th) => green(lit(lon, lon + (sg * step) / 2, 0, 1, th)));
        polys(ctx, [[...crest.map(flat), ...e.map(flat).reverse()]], lgrad(ctx, crest[2][0], crest[2][1], crest[9][0], crest[9][1], [...tone, '#28572c', '#1c4426']));
      }
      if (Math.cos(lon - step / 2) > 0.12) valleys.push(vl);
      if (Math.cos(lon) > 0.05) crests.push(crest.slice(0, 7));
    }
    // みぞ（ふかい ところほど くらい。帯を かさねて ぼかす）
    for (const [w, al] of [[2.6, 0.2], [0.9, 0.6]]) lines(ctx, valleys, `rgba(22,58,26,${al})`, w);
    lines(ctx, crests, 'rgba(214,232,156,0.5)', 0.8);
    // 玉 ぜんたいの まるみ（右下を くらく）
    shape(ctx, hull, rgrad(ctx, cx - R * 0.35, cy - R * 0.4, R * 1.5, ['rgba(255,255,220,0.16)', 'rgba(20,40,20,0)', 'rgba(14,36,20,0.24)', 'rgba(10,28,16,0.56)']));

    // とげの ふさ（すじの いただきだけ）。となりの すじとは たがいちがいの 高さ。1本ずつ 長さ・むき・そりを かえる。
    // すじ 1本ごとに まとめて ぬる（ぜんぶを 1つの パスに すると、かさなりの 計算が ふえて かえって おそい）
    const wool = []; // とげの つけねの 毛（さいごに まとめて）
    for (const lon of ribs) {
      const [dark, mid, pale, rim] = [[], [], [], []];
      const idx = Math.round((lon + PI) / step);
      const facing = Math.cos(lon);
      const nr = facing > 0.32 ? 6 : 3; // はしの すじは かさなって 見えるので すくなく
      for (let j = 0; j < 15; j++) {
        const th = 0.42 + (j + (idx % 2) * 0.5) * 0.138 + (q() - 0.5) * 0.02;
        if (th > 2.2) continue;
        const wl = lon + 0.05 * step * Math.sin(th * 3 + lon * 5);
        const p = cacP(wl, th);
        const o = add3(cacP(wl, th, 0, 1), p, -1); // 外むき
        if (o[2] < -0.12) continue; // むこうがわ
        const east = unit3(add3(cacP(wl + 0.06, th), cacP(wl - 0.06, th), -1));
        const south = unit3(add3(cacP(wl, th + 0.05), cacP(wl, th - 0.05), -1));
        const crown = Math.min(1, Math.max(0, (th - 0.4) / 0.42)); // 花の そば = 0
        const grow = 0.5 + 0.5 * crown; // てっぺんの わかい とげは みじかい
        if (o[2] > 0.1) wool.push(ell(p[0], p[1], 0.75, 0.62 * (0.5 + 0.5 * o[2]), 6));
        const spine = (ang, tangent, normal, len, w, rimmed) => {
          const v = add3(add3(o.map((c) => c * normal), east, Math.cos(ang) * tangent), south, Math.sin(ang) * tangent);
          const L = len * grow * (0.82 + q() * 0.36);
          const tip = [p[0] + v[0] * L, p[1] + v[1] * L + 0.05 * L];
          const bow = (q() - 0.5) * 0.9;
          // ふちどりは 線を ひかずに、ひとまわり 太い こい とげを 下に しく（千本ちかい とげの ふちを ひくと おそい）
          if (rimmed) rim.push(thorn(flat(p), [tip[0] + v[0] * 0.3, tip[1] + v[1] * 0.3], w + 0.42, bow));
          return rimmed === null ? [[p[0] - v[1] * 0.5, p[1] + v[0] * 0.5], tip, [p[0] + v[1] * 0.5, p[1] - v[0] * 0.5]] : thorn(flat(p), tip, w, bow); // かげの とげは 三角で たりる
        };
        const r0 = q() * TAU;
        for (let i = 0; i < nr; i++) {
          const a = r0 + (i / nr) * TAU + (q() - 0.5) * 0.4;
          // 下むきの とげは かげに なる。花の そばの とげは こがねちゃいろに しずめて、花の レモンいろを 目だたせる
          const low = Math.sin(a) > 0.2 || i % 3 === 0 || crown < 0.5;
          (low ? dark : mid).push(spine(a, 0.9, 0.36, 7.2, 1, low ? null : false));
        }
        for (let i = 0; i < (nr > 5 ? 3 : 1); i++) (crown < 0.5 ? mid : pale).push(spine(0.9 + i * 2.1 + q(), 0.5, 0.9, 8.6, 1.1, facing > 0.1));
      }
      polys(ctx, dark, '#b98a2c');
      polys(ctx, rim, '#7c5a18');
      polys(ctx, mid, '#e2b53c');
      polys(ctx, pale, '#f7dc7c');
    }
    polys(ctx, wool, '#f0e2b2');

    // てっぺんの 毛の クッション: ふちの 線を ひかずに、まんなかから 外へ ねる みじかい 毛を たくさん かさねる（つるっと した 円ばんだと ごはんの おわんに 見える）
    const tuft = (count, r0, r1, col, w, len) => {
      const list = [];
      for (let i = 0; i < count; i++) {
        const a = q() * TAU;
        const f = Math.sqrt(mix(r0 * r0, r1 * r1, q()));
        const [bx, by] = cacP(a, 0.245 * f);
        const out = len * (0.7 + q() * 0.6);
        const turn = a + (q() - 0.5) * 1.3;
        const y0 = by - 1.8 * (1 - f * f);
        list.push(thorn([bx, y0], [bx + Math.sin(turn) * out, y0 + Math.cos(turn) * out * 0.5 - 0.3], w, (q() - 0.5) * 0.9));
      }
      polys(ctx, list, col);
    };
    const bloom = (list) => { for (const [lon, th, o] of list) { const [x, y] = cacP(lon, th); cactusBloom(ctx, x, y, { ...o, side: Math.sin(lon) * (o.lean ?? 0.42) }); } };
    const under = (f) => Array.from({ length: 24 }, (_, i) => cacP((i / 24) * TAU, 0.26 * f * (1 + 0.05 * Math.sin(i * 2.6)))).map(flat);
    shape(ctx, under(1.02), '#a88c50');
    tuft(56, 0.9, 1.34, '#b0925a', 0.8, 3.4);
    bloom([[PI + 0.56, 0.29, { R: 6.8, H: 13.4, face: 0.72, seed: 1 }], [PI - 0.46, 0.285, { R: 7, H: 14.4, face: 0.76, seed: 2 }]]);
    shape(ctx, under(0.94), rgrad(ctx, cx - 3, cy - 37, 16, ['#f0dfa0', '#dfc678', '#c2a04c']));
    tuft(50, 0.2, 1.1, '#c09a48', 0.6, 2.6);
    tuft(70, 0, 1.12, '#ead592', 0.5, 2.6);
    tuft(70, 0, 1.02, '#f9eec4', 0.46, 2.4);
    // わかい とげの 先が 毛の ふちから すこし 出る
    // （毛だけの 白い まるだと、クリームの ケーキや、花かんむりを のせた あたまに 見える。わかい こがねの とげが まんなかから 立って、とげの 玉の つづきに なる）
    for (const [count, r, len, col] of [[22, 0.21, 4.8, '#c8962e'], [18, 0.15, 5, '#e6ba46'], [11, 0.08, 4.8, '#f3d273']]) {
      polys(ctx, Array.from({ length: count }, (_, i) => {
        const a = ((i + q() * 0.8) / count) * TAU;
        const [bx, by] = cacP(a, r * (0.8 + q() * 0.4));
        const l = len * (0.7 + q() * 0.6);
        return thorn([bx, by], [bx + Math.sin(a + (q() - 0.5) * 0.7) * l * 0.75, by + Math.cos(a) * l * 0.3 - l * 0.72], 0.85, (q() - 0.5) * 0.8);
      }), col, 'rgba(110,74,20,0.55)', 0.16);
    }
    bloom([
      [PI + 1.42, 0.33, { R: 6.2, H: 11.6, face: 0.5, seed: 3 }], [PI - 1.36, 0.33, { R: 5.4, H: 11.4, face: 0.44, open: 0.42, seed: 4 }],
      [-0.98, 0.35, { R: 6, H: 8.6, face: 0.5, seed: 5 }], [1.04, 0.35, { R: 6.2, H: 8.8, face: 0.56, seed: 6 }],
      [-0.08, 0.37, { R: 6.4, H: 7.8, face: 0.64, lean: 0.3, seed: 8 }],
    ]);
  },
};

// ---------- オジギソウ ----------
// は 1まいは「え 1本 ＋ その 先の 1点から 指の ように ひろがる 4本の はね」。はね 1本ごとに ほそい 小さな はが 2れつ（むかいあって 13対 くらい）。
// レンゲソウ・カラスノエンドウの「1本の はね」と まちがえない ように、4本が 1点から 出る ところを ひらけた 場所に 見せる。
// 花は 花びらでは なく、ほそい おしべが 何十本も あつまった まるい ふさ。くきの 先には つかず、はの つけねの わきから えで 立つ
// （ふとい くきの 先に ふさを のせると、バラの くきに ポンポンを つけた ように 見える）。くきは 草なので ほそく みどりで、ねもとだけ 赤い。
// 2本とも じめんから じかに 出す（ちゃいろの 1本が とちゅうで 分かれると、ネムノキの ような 小さな 木に 見える）。とげは 小さく。
// 2まいめは くき・花・とげを 1まいめと まったく 同じに し、はの えの むきと 小さな はの たたみ方だけを かえる（ちがいが ひと目で わかる ように）。
// ひらいた は・とじかけの は・とじて たれた はを 1まいずつ 見せて、じゅんに とじて いく ところに する

// 小さな は 1まい（ほそながい だ円。つけねは かたよって つき、先は まるい）
const leaflet = (l, w) => [[0, -w * 0.12], [l * 0.2, -w * 0.44], [l * 0.55, -w * 0.52], [l * 0.86, -w * 0.4], [l, -w * 0.06], [l * 0.95, w * 0.26], [l * 0.7, w * 0.46], [l * 0.3, w * 0.4], [0, w * 0.14]];

// はね 1本を 1つずつ しあげる（かさなった うしろの はねの すじが 前へ すけない ように）。P = はの 面の 点 → 紙、dir = 紙の 上の はの むき、a = 面の 中の むき、fold = 0（ひらく）〜1（とじる）
function mimosaFinger(ctx, P, dir, a, len, bend, n, fold, cols, q) {
  const [nx, ny] = [-Math.sin(a), Math.cos(a)];
  const c = resample([0, 0.5, 1].map((t) => [Math.cos(a) * len * t + nx * bend * len * t * t, Math.sin(a) * len * t + ny * bend * len * t * t]), 30);
  const at = (t) => { const k = Math.min(28.99, Math.max(0, t * 29)); const j = Math.floor(k); return mixPt(c[j], c[j + 1], k - j); };
  if (fold > 0.8) {
    // とじた はは 2れつが うえで あわさって、よこから 見ると じくの かたがわに ほそい はが ななめに ならぶ（先は はなれて、のこぎりの 歯の ように 出る）。
    // じくの 両がわに 同じ ように かさねると、ヒノキの えだや あみひもに 見える
    const sg = Math.sin(dir + a + PI / 2) < 0 ? 1 : -1; // うえを むく がわ
    const rows = [[], [], []];
    for (let i = n - 1; i >= 0; i--) {
      const f = i / (n - 1);
      const t = mix(0.12, 0.96, f);
      const [p, e] = [at(t), at(Math.min(1, t + 0.04))];
      const d = Math.atan2(e[1] - p[1], e[0] - p[0]);
      const l = (len / 28) * 5.8 * (0.34 + 0.66 * Math.sin(PI * Math.min(1, f * 0.76 + 0.14)) ** 0.75) * (0.92 + q() * 0.16);
      const a0 = 0.5 - f * 0.12 + (q() - 0.5) * 0.08;
      rows[0].push(P(place(leaflet(l, 1.5), p[0], p[1], d + sg * (a0 + 0.17), 1, sg))); // むこうの れつ（すこし ずれて のぞく）
      rows[1 + (i % 2)].push(P(place(leaflet(l, 1.6), p[0], p[1], d + sg * a0, 1, sg)));
    }
    polys(ctx, rows[0], cols.back, cols.edge, 0.22, true);
    // 先の ほうから つけねへ かさねる（1まいおきに 色を かえて、1まいずつの はに 見せる）
    for (let k = 0; k < n; k += 2) for (const r of [2, 1]) if (rows[r][k / 2]) polys(ctx, [rows[r][k / 2]], cols.fill[r], cols.edge, 0.22, true);
    // じくは ほそく みどりに（わらいろの ふとい じくだと、ムギの ほや ほうきに 見える）
    stroke(ctx, P([0, 0.2, 0.5, 0.8, 0.95].map(at)), '#5d7a34', 0.8);
    stroke(ctx, P([0, 0.2, 0.5, 0.8, 0.95].map(at)), cols.axis, 0.5);
    return;
  }
  stroke(ctx, P([0, 0.2, 0.5, 0.8, 0.98].map(at)), cols.axis, 0.9);
  const tones = [[], [], []];
  const mids = [];
  for (let i = n - 1; i >= 0; i--) {
    const f = i / (n - 1);
    const t = mix(0.14, 0.97, f); // つけねの 1わり 4ぶは はだかの じく（4本が 1点から 出る ところを 見せる）
    const p = at(t);
    const e = at(Math.min(1, t + 0.04));
    const d = Math.atan2(e[1] - p[1], e[0] - p[0]);
    // つけねと 先は みじかく、まんなかが いちばん 長い
    const l0 = (len / 28) * 6.1 * (0.26 + 0.74 * Math.sin(PI * Math.min(1, f * 0.76 + 0.12)) ** 0.75) * (0.92 + q() * 0.16);
    for (const sg of [-1, 1]) {
      // ひらく = じくから よこへ、とじる = じくに そって 前へ ねる（やねの かわらの ように かさなる）
      const spread = mix(1.3 - f * 0.36, 0.2, fold) + (q() - 0.5) * mix(0.16, 0.1, fold);
      const l = l0 * mix(1, 1.04, fold);
      const w = mix(1.72, 1.4, fold) * (0.9 + q() * 0.2);
      const pts = place(leaflet(l, w), p[0], p[1], d + sg * spread, 1, sg);
      const lit = Math.sin(dir + a) * sg > -0.2 === Math.cos(dir + a) < 0 ? 1 : 0; // 上を むく れつが あかるい
      tones[q() < 0.25 ? 2 : lit].push(P(pts));
      mids.push(P([along(p, d + sg * spread, l * mix(0.1, 0.62, fold)), along(p, d + sg * spread, l * mix(0.8, 0.9, fold))]));
    }
  }
  tones.forEach((l, i) => polys(ctx, l, cols.fill[i], cols.edge, 0.2, true));
  lines(ctx, mids, 'rgba(232,246,204,0.42)', 0.22);
  stroke(ctx, P([0, 0.2, 0.5, 0.8, 0.95].map(at)), cols.rib, 0.5);
}

// はの え・花の え。はしの 線を とじない（くきの 上で とじると、まるい 切り口が 出て のりで はった ように 見える）。
// つけねは くきと 同じ 色（skin）から はじめて、先へ いくほど オリーブいろに
function mimosaStalk(ctx, pts, widths, skin, n) {
  const S = snake(pts, widths, n);
  const [a, b] = [S.c[0], S.c[n - 1]];
  shape(ctx, S.outline, lgrad(ctx, a[0], a[1], b[0], b[1], [skin, '#9da254', '#98994c']));
  const low = S.up[n >> 1][1] > S.down[n >> 1][1] ? S.up : S.down; // 下がわの かげ
  shape(ctx, [...low, ...S.c.slice().reverse()], 'rgba(60,50,14,0.24)');
  lines(ctx, [S.up, S.down], '#5c5a2c', 0.28);
  return S;
}

// は 1まい。node = くきの ふし（くきの しんの 点。くきより 先に 描いて、つけねを くきの うしろへ かくす）、to = えの 先（4本の はねの つけね）、dir = はの むき、sq = はの 面の かたむき（1 = 正面、小さいほど つぶれる）、
// fan = はねの [ひらき, 長さ, 対の 数]。fold = とじぐあい
function mimosaLeaf(ctx, node, { to, dir, sag = 2, sq = 1, fan, seed, skin = '#88ac56', thick = 1, far = false }, fold = 0) {
  const q = seeded(seed);
  const m = [mix(node[0], to[0], 0.45), mix(node[1], to[1], 0.45) - sag];
  // えの つけねは すこし ふくらむ（ここが まがって おじぎする）
  mimosaStalk(ctx, [node, mixPt(node, m, 0.3), m, to], ease([1.7, 2.3, 2, 1.15, 0.95, 0.9, 0.85, 0.85, 1].map((w) => w * thick), 22), skin, 22);
  const P = (pts) => place(pts.map(([x, y]) => [x, y * sq]), to[0], to[1], dir);
  // とじると うらがわが 見える: すこし しろっぽい みどり。くらくは しない（くらいと べつの 草の マツや ヒノキの えだに 見える）
  const cols = fold > 0.8
    ? { fill: ['#5f9e4c', '#7dba60', '#95cb78'], back: '#4f8c42', edge: 'rgba(44,96,40,0.75)', rib: '#c2cf80', axis: '#a9c46a' }
    : { fill: far ? ['#55984a', '#65a852', '#72b45c'] : ['#60a64e', '#74b85a', '#84c566'], edge: 'rgba(48,108,44,0.7)', rib: '#c0d184', axis: '#7d963e' };
  for (const [rel, len, n] of fan) mimosaFinger(ctx, P, dir, rel * mix(1, 0.29, fold), len, rel * mix(0.1, 0.02, fold), n, fold, cols, q);
  shape(ctx, ell(to[0], to[1], 0.95, 0.8, 8, dir), '#9c9a52', '#5c5a2c', 0.2);
}

// 花: ほそい おしべの まるい ふさ。まん中ほど こく、外ほど うすい。りんかくは 毛の 長さが ふぞろいで やわらかい（丸い 玉に 線を 引かない）
function mimosaFlower(ctx, x, y, R, seed) {
  const q = seeded(seed);
  const burst = (n, r0, r1, jag) => {
    const p = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (q() - 0.5) * 0.06;
      const o = r1 * (0.9 + q() * 0.16);
      p.push([x + Math.cos(a) * o, y + Math.sin(a) * o]);
      const b = a + PI / n;
      p.push([x + Math.cos(b) * r0 * (1 - jag * q()), y + Math.sin(b) * r0 * (1 - jag * q())]);
    }
    return p;
  };
  polys(ctx, [burst(64, R * 0.72, R * 1.02, 0.12)], 'rgba(238,170,216,0.72)');
  polys(ctx, [burst(52, R * 0.62, R * 0.9, 0.12)], '#e79ad0');
  polys(ctx, [burst(44, R * 0.42, R * 0.66, 0.2)], '#d678ba');
  polys(ctx, [burst(30, R * 0.2, R * 0.42, 0.2)], '#c15ea4');
  // おしべの 糸（むきを 半球に ちらす: まんなかの ものは こちらを むいて みじかく 見える）
  const tones = [[], [], []];
  const tips = [];
  for (let i = 0; i < 230; i++) {
    const a = q() * TAU;
    const el = Math.sqrt(q());
    const o = R * (0.2 + 0.84 * el) * (0.94 + q() * 0.12);
    const s = o * (0.25 + 0.3 * el);
    const b = [x + Math.cos(a) * o, y + Math.sin(a) * o + R * 0.03 * el];
    const s0 = [x + Math.cos(a + 0.05) * s, y + Math.sin(a + 0.05) * s];
    const lit = 0.5 - 0.5 * Math.sin(a + 0.6);
    tones[lit * 0.6 + q() * 0.6 > 0.75 ? 2 : q() < 0.4 ? 0 : 1].push(thorn(s0, b, 0.36, (q() - 0.5) * 0.4));
    if (i % 3 === 0) tips.push([b[0], b[1], 0.17 + q() * 0.08]);
  }
  polys(ctx, tones[0], '#cc66ae');
  polys(ctx, tones[1], '#ee9fd6');
  polys(ctx, tones[2], '#fbd3ee');
  polys(ctx, tips.map(([u, v, r]) => ell(u, v, r, r, 5)), '#fff6e4', 'rgba(190,110,150,0.4)', 0.1);
}

function drawMimosa(ctx, touched) {
  const G = 53;
  soilShadow(ctx, -16, 20, G + 1.4, 2.4);
  const f = touched ? 1 : 0;
  // 4本の はね（[ひらき, 長さ, 対の 数]）。長さも ひらきも 1本ずつ すこし ちがう。外がわの 2本は すこし みじかい
  const fan = (k, n, j = 0) => [[-1.2, 24.6 * k, n - 1], [1.16, (25.4 - j) * k, n - 1], [-0.38, (28.6 - j) * k, n], [0.42, 27.8 * k, n]];
  const young = [[-0.95, 10.4, 7], [0.95, 9.6, 7], [-0.3, 13, 8], [0.34, 12.2, 8]];
  // ふし = [くきの 点、ひらいた はの えの 先と むき、さわった ときの えの 先と むき、とじぐあい]。とじると えの つけねで 下へ おれて、はが たれる。
  // さわった 絵にも、まだ ひらいた は（左上。1まいめと まったく 同じ）と とじかけの は（右下）を のこす。
  // ぜんぶ とじると、水の たりない 草や マメの さやの たばに 見えて、「はが とじた」ことが この 絵だけでは わからない
  const leaves = [
    { node: [-7.7, -13], up: [[-33, -19.4], PI + 0.05], down: [[-33, -19.4], PI + 0.05, 0], sq: 0.96, fan: fan(1, 13), seed: 102, far: true },
    { node: [27, -8], up: [[46, -13], 0.04], down: [[45.4, 0.6], 1.02, 1], sq: 0.94, fan: fan(1, 13, 1.4), seed: 104, far: true },
    { node: [-3.2, 23], up: [[-26, 33], PI - 0.15], down: [[-17.6, 37], 2.62, 1], sq: 0.84, fan: fan(1.04, 14, 1), seed: 103, skin: '#a0924f' },
    { node: [13.6, 21], up: [[34, 31], 0.13], down: [[32.4, 33], 0.46, 0.55], sq: 0.84, fan: fan(1, 13), seed: 101, skin: '#9a9a52' },
  ];
  const put = (l) => {
    const [to, dir, fold = 0] = touched ? l.down : l.up;
    mimosaLeaf(ctx, l.node, { to, dir, sq: l.sq, fan: l.fan, seed: l.seed, far: l.far, skin: l.skin, sag: fold > 0.8 ? -1.2 : 2 }, fold);
  };
  // はは ぜんぶ くきより 先に 描く（えの つけねが くきの うしろから 出る）
  leaves.forEach(put);
  // くきの 先の わかい は（右だけ 2まいめで とじる）
  mimosaLeaf(ctx, [-8.4, -37], { to: [-3.8, -43.4], dir: -0.72, sq: 0.95, fan: young, seed: 105, sag: 0.4, thick: 0.62 });
  mimosaLeaf(ctx, [33.2, -29], { to: touched ? [38, -32] : [35.8, -36], dir: touched ? 0.5 : -0.98, sq: 0.95, fan: young.map(([r, l, n]) => [r, l * 0.92, n]), seed: 106, sag: 0.4, thick: 0.62 }, f);

  // くき（ねもとから 2本 出る。ふしごとに すこし おれて、上へ いくほど ほそい）
  const grow = (pts, w, n) => {
    const S = snake(pts, ease(w, n), n);
    const [a, b] = [S.c[0], S.c[n - 1]];
    shape(ctx, S.outline, lgrad(ctx, a[0], a[1], b[0], b[1], ['#a86650', '#a58652', '#93a656', '#86ae56', '#82b45a']), lgrad(ctx, a[0], a[1], b[0], b[1], ['#6a3428', '#66592c', '#55702e', '#4c7030']), 0.3);
    shape(ctx, [...S.down, ...S.c.slice().reverse()], 'rgba(60,30,14,0.2)'); // 右がわの かげ
    return S;
  };
  const right = grow([[2.4, G + 0.8], [4.6, 42], [8, 31], [13.6, 21], [20, 8], [27, -8], [29.6, -19], [33.4, -30]], [2, 1.9, 1.75, 1.7, 1.6, 1.5, 1.3, 1.1, 0.8], 54);
  const main = grow([[0.6, G + 1], [-1.4, 40], [-3.2, 23], [-4.4, 9], [-7.4, -5], [-8, -17], [-10.6, -28], [-8.4, -38]], [2.2, 2.1, 1.9, 1.75, 1.55, 1.4, 1.2, 0.8], 60);
  // 毛と とげ（とげは ほそく 小さく、先が 下へ まがる。ふしの そばに 1〜2本と、あいだに ところどころ。はばを そろえて ならべると バラに 見える）
  const q = seeded(111);
  const fuzz = [];
  const prick = [];
  for (const [S, at] of [[main, [[7, 0, 1.1], [11, 1, 1], [21, 0, 0.8], [29, 1, 1.25], [38, 0, 0.75], [52, 0, 0.65]]], [right, [[8, 0, 0.8], [18, 1, 0.9], [27, 0, 0.7], [35, 1, 0.75]]]]) {
    const outOf = (e, i) => Math.atan2(e[i][1] - S.c[i][1], e[i][0] - S.c[i][0]);
    for (let i = 2; i < S.c.length - 2; i++) for (const e of [S.up, S.down]) if (q() < 0.7) fuzz.push([e[i], along(e[i], outOf(e, i) + (q() - 0.5) * 0.8, 0.4 + q() * 0.6)]);
    for (const [i, side, k] of at) {
      const e = side ? S.up : S.down;
      const out = outOf(e, i);
      const down = Math.atan2(S.c[i - 1][1] - S.c[i][1], S.c[i - 1][0] - S.c[i][0]);
      const l = 2.4 * k;
      const pt = (o, d) => along(along(e[i], out, o * l), down, d * l);
      prick.push([pt(-0.14, -0.2), pt(0.46, 0), pt(1.1, 0.4), pt(0.46, 0.2), pt(-0.14, 0.2)]);
    }
  }
  lines(ctx, fuzz, 'rgba(120,90,50,0.45)', 0.16);
  polys(ctx, prick, '#c9825c', '#6a3420', 0.24, true);

  // 花の えは はの つけねの わき（えと くきの あいだの 上がわ）から 出る。まんなかの 花は、わきから くきの 前を こえて 反対がわへ のびる。まわりに はを かさねない。
  // 花の 大きさは はね 1本の 長さの はんぶん くらい（大きすぎると ネムノキの 花に 見える）
  const flowers = [
    [[[-8.8, -14.8], [-13.4, -24], [-19.6, -43]], '#88ac56', 7.2, 123],
    [[[-8.7, -15.2], [-5.6, -18.8], [4.6, -26.4]], '#88ac56', 6.2, 121],
    [[[28, -8.6], [27.6, -16.4], [21.4, -34.4]], '#86ae56', 6.9, 122],
    [[[14.8, 20], [13.6, 11.6], [8.6, 1.6]], '#93a656', 0, 0],
  ];
  for (const [pts, skin, R, seed] of flowers) {
    const S = mimosaStalk(ctx, pts, [1.25, 1, 0.9, 0.85], skin, 14);
    lines(ctx, S.c.slice(3, 11).map((p, i) => [p, along(p, (i % 2 ? 0 : PI) + (q() - 0.5), 1.1)]), 'rgba(120,90,50,0.5)', 0.16);
    if (R) mimosaFlower(ctx, ...pts[2], R, seed);
  }
  // たくよう（はの つけねの 両わきの、小さな とがった は）。えの つけねと 花の えの つけねを おおう
  for (const l of leaves) {
    const to = (touched ? l.down : l.up)[0];
    const sg = Math.sign(to[0] - l.node[0]);
    const base = Math.atan2(to[1] - l.node[1], to[0] - l.node[0]);
    for (const [turn, len] of [[-0.85, 3.6], [0.42, 3]]) {
      const [x, y] = [l.node[0] + sg * 0.55, l.node[1] + turn * 0.9];
      const a = base + sg * turn;
      shape(ctx, place([[0, -0.5], [len * 0.35, -0.52], [len, 0], [len * 0.35, 0.44], [0, 0.45]].map((p, i) => (i === 2 ? [...p, 1] : p)), x, y, a), '#b3b766', '#5c5a2c', 0.2);
    }
  }
  // これから ひらく つぼみ（きみどりと うすい ピンクの つぶが あつまった 小さな 玉）。くさの 花が つぎつぎに 上がって くる ところ
  const bud = [8.6, 1.6];
  shape(ctx, ell(bud[0] - 1.6, bud[1] - 1.9, 3.3, 2.9, 14, 0.8), '#8d9a4e', '#6c7a3a', 0.2);
  const beads = [];
  for (let i = 0; i < 30; i++) {
    const [a, d] = [i * 2.4, Math.sqrt(i / 30)];
    beads.push(ell(bud[0] - 1.6 + Math.cos(a) * d * 2.9, bud[1] - 1.9 + Math.sin(a) * d * 2.6, 0.78 - d * 0.16, 0.66 - d * 0.12, 6, a));
  }
  beads.reverse().forEach((b, i) => polys(ctx, [b], ['#bcc878', '#d2aaa6', '#a9bb64', '#d8b8a6'][i % 4], 'rgba(90,96,44,0.5)', 0.12, true));
  // これから ひらく め
  for (const [x, y, a] of [[-8.8, -38, -2], [33.2, -30, -1.9]]) shape(ctx, place(leaflet(5, 2), x, y, a), '#8fbf66', 'rgba(60,110,44,0.8)', 0.24);
}

const sensitivePlant = {
  group: 'wonderLegume', level: 2, similar: ['milkVetch', 'vetch', 'whiteClover'],
  box: [-62, -57, 75, 57],
  draw: (ctx) => drawMimosa(ctx, false),
};

export const SPECIES = {
  venusFlytrap, pitcherPlant, rafflesia, barrelCactus, sensitivePlant,
};
export const MARK_POINTS = {
  venusFlytrap: [[8, -39], [-11.4, -38.4], [-4, -26], [-26, 11]],
  pitcherPlant: [[69, 6], [-13, -33], [-27.5, 36.5], [-31, -4.5]],
  rafflesia: [[32, 13], [-64.2, 2.1], [-8, -9, 1], [-36, 51.5]],
  barrelCactus: [[-29, 17], [39.4, -5.4], [17, 16], [-15.8, -28.6]],
  sensitivePlant: [[-19.6, -47], [46, -13], [-42, 37.6], [-9.6, 10.5]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
venusFlytrap.alt = { box: venusFlytrap.box, draw: (ctx) => drawFlytrap(ctx, true), marks: [[1, -13, -30]] };
// はこは 1まいめと 同じ（同じ 大きさ・同じ 場所に 出て、うごいた はだけが ちがって 見える）
sensitivePlant.alt = { box: sensitivePlant.box, draw: (ctx) => drawMimosa(ctx, true), marks: [[2, 57, 10]] };
