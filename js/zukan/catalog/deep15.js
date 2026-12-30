// catalog/deep15.js — しんかいの ずかん画（v0.59.0 の 描きなおし）: オオカミウオ。きまりは catalog/deep.js の 先頭。
// - この 魚の いかめしさは「皮」から 出る（11・15）: 岩の ような あたまの 皮が ひさしに なって 小さな 目の 上を かくし、
//   ぶあつい くちびるが 目より ずっと うしろまで たれ下がる。目は くぼみの 中で くらく、ふちから とび出さない
// - まゆ・目の 下の ふくろ・おでこの よこじわは 使わない（おじいさんや ゴリラの 顔に 見えた）。目の 上の ひだは、はなさきから えらまで つづく 1まいの 皮の ふち
// - でこぼこは 高さの 地図（relief）を 作り、左上の 光を 計算して ぬる。線の しわを かさねると ゴムの おめんに 見えた
// - 頭と からだは 1まいの 地図で つなぐ（べつべつに 描くと、つぎめで 切れて 見えた）
// - 地図は 小さい 紙（canvas）に 1回だけ ぬって、ひきのばして はる（よこの グラデーションを 何千本も 作ると、1かいめが 0.3びょう かかった）
// - 写真は 比と しわの むきを たしかめる ためだけに 使い、なぞって いない。リポジトリにも 入れない

import {
  PI, ell, shape, stroke, disc, within, vgrad, lgrad, rgrad, seeded, resample,
} from '../draw.js';

// ---------- 小さな 道具 ----------
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const css = (c, al = 1) => `rgba(${c.map((v) => Math.round(clamp(v, 0, 255))).join(',')},${al})`;
// 色 c を その場で 書きかえる（あたらしい 入れものを 何万こも 作ると、かたづけの 時間で 1かいめが おそく なった）
function blend(c, r, g, b, t) {
  c[0] += (r - c[0]) * t;
  c[1] += (g - c[1]) * t;
  c[2] += (b - c[2]) * t;
}
function dim(c, k) {
  c[0] *= k;
  c[1] *= k;
  c[2] *= k;
}
// 計算は 1かいめだけに して おぼえて おく（同じ 絵を 小さい 絵・影・詳細で なんども 描く）
const kept = {};
const once = (key, make) => (kept[key] ??= make());
// なめらかな でたらめ（-1〜1）。いつも 同じ 形
function noise(seed) {
  const rnd = seeded(seed);
  const T = new Float32Array(4096);
  for (let i = 0; i < 4096; i++) T[i] = rnd() * 2 - 1;
  return (x0, y0) => {
    // ます目を ななめに する（まっすぐだと、しわが たてよこの タイルに 見えた）
    const x = x0 * 0.8 - y0 * 0.6;
    const y = x0 * 0.6 + y0 * 0.8;
    const i = Math.floor(x);
    const j = Math.floor(y);
    let u = x - i;
    let v = y - j;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    const a = (i & 63) * 64;
    const b = ((i + 1) & 63) * 64;
    const c = j & 63;
    const d = (j + 1) & 63;
    return (T[a + c] * (1 - u) + T[b + c] * u) * (1 - v) + (T[a + d] * (1 - u) + T[b + d] * u) * v;
  };
}

// 光は 左上の 手前から（ほかの 絵と 同じ）。HALF は つやの むき
const LIGHT = [-0.5, -0.64, 0.58];
const HALF = (() => {
  const v = [LIGHT[0], LIGHT[1], LIGHT[2] + 1];
  const l = Math.hypot(...v);
  return v.map((q) => q / l);
})();
// はだの 色（くらい → あかるい）。ふつうの 光の 写真 14・15・05 の 赤みの ある こげちゃ。256だんに のばして おく
const TONE = (() => {
  const S = [[0, [10, 5, 6]], [0.16, [25, 11, 10]], [0.36, [52, 25, 20]], [0.58, [78, 43, 34]], [0.8, [114, 73, 57]], [1, [172, 132, 110]]];
  const t = new Float32Array(257 * 3);
  for (let i = 0, k = 0; i <= 256; i++) {
    if (i / 256 > S[k + 1][0]) k++;
    for (let e = 0; e < 3; e++) t[i * 3 + e] = mix(S[k][1][e], S[k + 1][1][e], (i / 256 - S[k][0]) / (S[k + 1][0] - S[k][0]));
  }
  return t;
})();

// 点の あいだを なめらかに per こに 分ける（resample は 長さを そろえる ぶん 重い。地図の 線は そろって いなくて よい）
function curve(pts, per) {
  const out = [];
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [pts[i ? i - 1 : 0], pts[i], pts[i + 1], pts[i + 2 > n ? n : i + 2]];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const u = 1 - t;
      const [wa, wb, wc, wd] = [-0.5 * t * u * u, 1 + t * t * (1.5 * t - 2.5), 1 + u * u * (1.5 * u - 2.5), -0.5 * u * t * t];
      out.push([a[0] * wa + b[0] * wb + c[0] * wc + d[0] * wd, a[1] * wa + b[1] * wb + c[1] * wc + d[1] * wd]);
    }
  }
  out.push(pts[n]);
  return out;
}
// 線 L の いちばん 近い ところ: [きょりの 2じょう, どちらがわか, はしから どれだけ（0〜1）]
const NEAR = [0, 0, 0]; // 何万回も よぶので、こたえの 入れものは 使いまわす
function nearLine(L, x, y) {
  let best = 1e9;
  let side = 0;
  let at = 0;
  const n = L.length - 1;
  for (let i = 0; i < n; i++) {
    const p = L[i];
    const e = L[i + 1];
    const ex = e[0] - p[0];
    const ey = e[1] - p[1];
    const px = x - p[0];
    const py = y - p[1];
    let t = (px * ex + py * ey) / (ex * ex + ey * ey || 1);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = px - ex * t;
    const dy = py - ey * t;
    const q = dx * dx + dy * dy;
    if (q < best) {
      best = q;
      side = ex * dy - ey * dx;
      at = (i + t) / n;
    }
  }
  NEAR[0] = best;
  NEAR[1] = side;
  NEAR[2] = at;
  return NEAR;
}

// ---------- 高さの 地図 ----------
// s = ます目の 大きさ。dome（りんかくの 山）→ lump（こぶ）→ roll（はれた まき）→ fold（みぞ）→ worm（こまかい しわ）の じゅんに つみ、light で 明るさ、sheet で 色の 紙に する
// ますを まわる ところは 1だんずつの 小さな 関数に 分ける: 大きな 関数の 中の 長い くりかえしは、1かいめに はやく ならない
function relief([x0, y0, x1, y1], s) {
  const nx = Math.ceil((x1 - x0) / s) + 1;
  const ny = Math.ceil((y1 - y0) / s) + 1;
  const H = new Float32Array(nx * ny);
  const lip = new Float32Array(nx * ny); // くちびるの ところ（色を うすく する）
  const M = { x0, y0, x1, y1, s, nx, ny, H, lip, on: null };
  // 線 L から m より 近い かもしれない ますだけを まわる。1だんずつ、その 高さに かかる 線の はばに しぼる（ななめの ひだを 四角く まわると、ほとんどが むだに なった）
  const around = (L, m, fn) => {
    const n = L.length;
    let [t, u] = [1e9, -1e9];
    for (const p of L) {
      t = Math.min(t, p[1]);
      u = Math.max(u, p[1]);
    }
    const j1 = Math.min(ny - 1, Math.ceil((u + m - y0) / s));
    for (let j = Math.max(0, Math.floor((t - m - y0) / s)); j <= j1; j++) {
      const y = y0 + j * s;
      let [a, c] = [1e9, -1e9];
      for (let k = 0; k < n; k++) {
        const p = L[k];
        const q = L[k + 1 < n ? k + 1 : k];
        if (Math.min(p[1], q[1]) - m > y || Math.max(p[1], q[1]) + m < y) continue;
        a = Math.min(a, p[0], q[0]);
        c = Math.max(c, p[0], q[0]);
      }
      const i1 = Math.min(nx - 1, Math.ceil((c + m - x0) / s));
      for (let i = Math.max(0, Math.floor((a - m - x0) / s)); i <= i1; i++) {
        const q = j * nx + i;
        if (M.on[q]) fn(x0 + i * s, y, q);
      }
    }
  };
  M.index = (x, y) => clamp(Math.round((y - y0) / s), 0, ny - 1) * nx + clamp(Math.round((x - x0) / s), 0, nx - 1);
  // 形の うちがわの ます（m ＝ ふちの 外まで 広げる はば）。1だんずつ 線と まじわる ところを さがす
  M.fill = (pts, m = 0, into = new Uint8Array(nx * ny), to = 1) => {
    const P = curve([...pts, pts[0]], 3);
    for (const up of m ? [-m, 0, m] : [0]) {
      for (let j = 0; j < ny; j++) {
        const y = y0 + j * s + up;
        const X = [];
        for (let i = 0; i < P.length - 1; i++) if ((P[i][1] > y) !== (P[i + 1][1] > y)) X.push(P[i][0] + ((y - P[i][1]) * (P[i + 1][0] - P[i][0])) / (P[i + 1][1] - P[i][1]));
        X.sort((a, b) => a - b);
        for (let k = 0; k + 1 < X.length; k += 2) into.fill(to, j * nx + Math.max(0, Math.ceil((X[k] - m - x0) / s)), j * nx + Math.min(nx, Math.floor((X[k + 1] + m - x0) / s) + 1));
      }
    }
    return into;
  };
  // りんかくの うちがわを、ふちから R の はばで もり上がる 高さ h の 山に。なめらかなので 3ますおきに はかって あいだを うめる。
  // weigh(x, y) ＝ この 山を どれだけ つかうか（のこりは まえからの 高さ。頭から からだへ なめらかに かわる）
  M.dome = (pts, R, h, weigh) => {
    const P = curve([...pts, pts[0]], 2);
    const isIn = M.fill(pts);
    const [mx, my] = [Math.ceil(nx / 3) + 1, Math.ceil(ny / 3) + 1];
    const C = new Float32Array(mx * my);
    for (let j = 0; j < my; j++) {
      for (let i = 0; i < mx; i++) {
        const [a, b] = [i * 3, j * 3];
        // 形の 中と、その すぐ となりだけ はかる
        const [a0, a1, b0, b1] = [Math.max(0, a - 3), Math.min(nx - 1, a + 3), Math.max(0, b - 3), Math.min(ny - 1, b + 3)];
        if (!(M.on[b0 * nx + a0] || M.on[b0 * nx + a1] || M.on[b1 * nx + a0] || M.on[b1 * nx + a1]) || (weigh && !weigh(x0 + (a - 3) * s, y0 + b * s))) continue;
        const d = Math.sqrt(nearLine(P, x0 + a * s, y0 + b * s)[0]);
        C[j * mx + i] = a < nx && b < ny && isIn[b * nx + a] ? d : -d;
      }
    }
    const row = (j) => {
      const b = Math.floor(j / 3);
      const v = j / 3 - b;
      for (let i = 0; i < nx; i++) {
        const q = j * nx + i;
        if (!M.on[q]) continue;
        const w = weigh ? weigh(x0 + i * s, y0 + j * s) : 1;
        if (!w) continue;
        const a = Math.floor(i / 3);
        const u = i / 3 - a;
        const c = b * mx + a;
        const d = (C[c] * (1 - u) + C[c + 1] * u) * (1 - v) + (C[c + mx] * (1 - u) + C[c + mx + 1] * u) * v;
        const t = 1 - clamp(d / R);
        H[q] += (h * Math.sqrt(1 - t * t) - H[q]) * w;
      }
    };
    for (let j = 0; j < ny; j++) row(j);
  };
  // こぶ（h が マイナスなら くぼみ）。rot は 度
  M.lump = (cx, cy, rx, ry, rot, h) => {
    const [c, n] = [Math.cos((rot * PI) / 180), Math.sin((rot * PI) / 180)];
    around([[cx, cy]], Math.max(rx, ry), (x, y, q) => {
      const a = ((x - cx) * c + (y - cy) * n) / rx;
      const b = ((y - cy) * c - (x - cx) * n) / ry;
      const d = 1 - a * a - b * b;
      if (d > 0) H[q] += h * d * d;
    });
  };
  // はれた まき（くちびる）: まるい だんめんの 帯
  M.roll = (pts, w, h, red = 1) => {
    const L = curve(pts, 3);
    around(L, w, (x, y, q) => {
      const N = nearLine(L, x, y);
      const D = N[0] / (w * w);
      if (D >= 1) return;
      const k = Math.min(1, 0.3 + Math.min(N[2], 1 - N[2]) / 0.12) * Math.sqrt(1 - D);
      H[q] += h * k * (1 - D * D * 0.3);
      lip[q] = Math.max(lip[q], k * red); // red ＝ 色を どれだけ うすく するか
    });
  };
  // 皮の ひだ: みぞと、その りょうがわの もり上がり（a・b ＝ 進む むきの 左と 右）。a と b を 変えると、かぶさった ひだに なる
  M.fold = (pts, w, d, a = 0.5, b = 0.5) => {
    const L = curve(pts, pts.length > 2 ? 2 : 1);
    around(L, w * 3.4, (x, y, q) => {
      const N = nearLine(L, x, y);
      const D = Math.sqrt(N[0]) / w;
      if (D > 3.4) return;
      const k = smooth(0, 1, Math.min(1, N[2] / 0.25, (1 - N[2]) / 0.25));
      H[q] += d * k * (Math.exp(-((D - 1.7) ** 2) * 0.9) * (N[1] < 0 ? a : b) - Math.exp(-D * D * 1.4));
    });
  };
  // かぶさる 皮: 進む むきの 左がわが もり上がって、線の ところで がけに なる（目の 上の ひさし・えらぶた・ほおの たるみ）。wide ＝ もり上がりの ひろさ
  M.flap = (pts, w, d, wide = 1) => {
    const L = curve(pts, 3);
    around(L, w * Math.max(3, 3 * wide), (x, y, q) => {
      const N = nearLine(L, x, y);
      const D = Math.sqrt(N[0]) / w;
      const k = d * smooth(0, 1, Math.min(1, N[2] / 0.22, (1 - N[2]) / 0.22));
      const up = Math.exp(-0.64 * (D / wide) ** 2);
      const low = -0.4 * Math.exp(-D * D * 1.2);
      const e = smooth(-0.28, 0.28, N[1] < 0 ? D : -D); // がけの ところだけ すこし ならす（ならさないと、ますの 形の ぎざぎざが 出た）
      H[q] += k * (low + (up - low) * e);
    });
  };
  // むしの はった ような こまかい しわ ＋ ざらざら。warp(x, y, o) は o に [しわに そう むき, よこぎる むき, つよさ] を 入れる
  M.skin = (seed, h, warp, rough = 0.7) => {
    const [N, Q] = [noise(seed), noise(seed + 1)];
    const o = [0, 0, 0, 1];
    const row = (j) => {
      for (let i = 0; i < nx; i++) {
        const q = j * nx + i;
        if (!M.on[q]) continue;
        const x = x0 + i * s;
        const y = y0 + j * s;
        warp(x, y, o);
        const a = N(o[0] * 0.6 + 7, o[1] * 0.6 + 3) * 0.9; // うねらせる
        const g = 1 - Math.abs(N(o[0] + a, o[1] + a)) * 1.9;
        const f = 1 - Math.abs(Q(o[0] * 2.1 + a, o[1] * 2.3 - a)) * 1.7; // 大きな しわの あいだの こまかい しわ
        H[q] += o[3] * rough * Q(x * 0.3, y * 0.3) - o[2] * ((g > 0 ? h * g * g : 0) + (f > 0 ? h * 0.42 * f * f : 0));
      }
    };
    for (let j = 0; j < ny; j++) row(j);
  };
  // まわりの 高さの へいきん（まわりより ひくい ところを くらく する ため）。なめらかなので たて よこ 半分の あらさで 計算する
  const [hx2, hy2] = [Math.ceil(nx / 2), Math.ceil(ny / 2)];
  const half = () => {
    const A = new Float32Array(hx2 * hy2);
    for (let j = 0; j < hy2; j++) {
      for (let i = 0; i < hx2; i++) {
        const q = j * 2 * nx + i * 2;
        const a = i * 2 + 1 < nx ? 1 : 0;
        const b = j * 2 + 1 < ny ? nx : 0;
        A[j * hx2 + i] = (H[q] + H[q + a] + H[q + b] + H[q + a + b]) / 4;
      }
    }
    return A;
  };
  const blur = (small, r) => {
    const k = Math.max(1, Math.round(r / s / 2));
    let A = small;
    for (const [n1, n2, st, sp] of [[hy2, hx2, 1, hx2], [hx2, hy2, hx2, 1], [hy2, hx2, 1, hx2], [hx2, hy2, hx2, 1]]) {
      const B = new Float32Array(A.length);
      for (let q = 0; q < n1; q++) {
        let sum = 0;
        for (let i = -k; i <= k; i++) sum += A[q * sp + (i < 0 ? 0 : i) * st];
        for (let i = 0; i < n2; i++) {
          B[q * sp + i * st] = sum / (2 * k + 1);
          const a = i + k + 1;
          const b = i - k;
          sum += A[q * sp + (a < n2 ? a : n2 - 1) * st] - A[q * sp + (b > 0 ? b : 0) * st];
        }
      }
      A = B;
    }
    return A;
  };
  // 明るさ L（0〜1）と ぬれた つや S。くぼみは くらく する。shade = 足す かげ [cx, cy, rx, ry, つよさ]
  M.light = ({ steep = 1, shade = [], gloss = 0.4 }) => {
    const O = new Float32Array(nx * ny);
    const small = half();
    const [far, near] = [blur(small, 5), blur(small, 1.4)]; // ひろい くぼみと、しわの みぞ
    const hollow = (j) => {
      const v = j & 1 ? 0.25 : 0.75;
      for (let i = 1; i < nx - 2; i++) {
        const q = j * nx + i;
        if (!M.on[q]) continue;
        // 半分の あらさの ますの あいだを うめる（そのまま 読むと 2ますずつの 市松もようが 見えた）
        const u = i & 1 ? 0.25 : 0.75;
        const e = ((j - 1) >> 1) * hx2 + ((i - 1) >> 1);
        const a = (1 - u) * (1 - v);
        const b = u * (1 - v);
        const c = (1 - u) * v;
        const d = u * v;
        const f = H[q] - far[e] * a - far[e + 1] * b - far[e + hx2] * c - far[e + hx2 + 1] * d;
        const g = H[q] - near[e] * a - near[e + 1] * b - near[e + hx2] * c - near[e + hx2 + 1] * d;
        O[q] = Math.exp((f < 0 ? f * 0.09 : 0) + (g < 0 ? g * 0.2 : 0));
      }
    };
    for (let j = 1; j < ny - 2; j++) hollow(j);
    for (const [cx, cy, rx, ry, k] of shade) {
      around([[cx, cy]], Math.max(rx, ry), (x, y, q) => {
        const d = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
        if (d > 0) O[q] *= 1 - k * d ** 1.6;
      });
    }
    const [L, S] = [new Float32Array(nx * ny), new Float32Array(nx * ny)];
    const [lx, ly, lz] = LIGHT;
    const [hx, hy, hz] = HALF;
    const g = steep / (2 * s);
    const shine = (j) => {
      for (let i = 1; i < nx - 1; i++) {
        const q = j * nx + i;
        if (!M.on[q]) continue;
        const gx = (H[q + 1] - H[q - 1]) * g; // ふちの ますは 形の 外なので、となりが かならず ある
        const gy = (H[q + nx] - H[q - nx]) * g;
        const l = 1 / Math.sqrt(gx * gx + gy * gy + 1);
        const o = O[q];
        const h = (hz - gx * hx - gy * hy) * l;
        const a = (lz - gx * lx - gy * ly) * l * 0.86 + 0.14;
        const b = (gx * -0.8 - gy * 0.3) * l;
        // 0.08 は 右下からの よわい てりかえし（かげの 中の 形が 黒く つぶれない ように）
        L[q] = (0.13 + (a > 0 ? 0.84 * a * Math.sqrt(Math.sqrt(a)) : 0) + (b > 0 ? 0.08 * b : 0)) * o;
        if (h > 0.84) S[q] = gloss * h ** 26 * o * o;
      }
    };
    for (let j = 1; j < ny - 1; j++) shine(j);
    M.L = L;
    M.S = S;
  };
  // 地図を 色の 紙に。1ます ＝ 1つの 点。tint(色, x, y, 明るさ, 番号) = もよう
  M.sheet = (tint) => {
    const paper = Object.assign(document.createElement('canvas'), { width: nx, height: ny });
    const g = paper.getContext('2d');
    const D = g.createImageData(nx, ny);
    const one = [0, 0, 0];
    const [out, L, S, on] = [D.data, M.L, M.S, M.on];
    const row = (j) => {
      for (let q = j * nx; q < (j + 1) * nx; q++) {
        if (!on[q]) continue;
        const t = Math.round(clamp(L[q]) * 256) * 3;
        one[0] = TONE[t];
        one[1] = TONE[t + 1];
        one[2] = TONE[t + 2];
        const x = x0 + (q % nx) * s;
        const y = y0 + Math.floor(q / nx) * s;
        tint(one, x, y, L[q], q);
        if (S[q] > 0) blend(one, 226, 214, 214, S[q]);
        out[q * 4] = one[0];
        out[q * 4 + 1] = one[1];
        out[q * 4 + 2] = one[2];
        out[q * 4 + 3] = 255;
      }
    };
    for (let j = 0; j < ny; j++) row(j);
    g.putImageData(D, 0, 0);
    M.paper = paper;
    return M;
  };
  return M;
}
// 画面の ない ところ（しけん）では 紙が 作れないので、下ぬりだけ する
const canPaint = typeof document !== 'undefined';
// under ＝ 下ぬり（ふちの 点が すけても 白く ならない ように）
function paint(ctx, make, clipPts, under = '#2a110e') {
  if (under) shape(ctx, clipPts, under, null);
  if (!canPaint) return;
  const M = make();
  within(ctx, clipPts, () => {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(M.paper, M.x0 - M.s / 2, M.y0 - M.s / 2, M.nx * M.s, M.ny * M.s);
  });
}

// ---------- はだの うすい もよう（07: うねる みじかい すじの あみ。こい ところと うすい ところが ある） ----------
const NET = [noise(41), noise(42), noise(31)];
const netTint = (c, x, y, l, k = 0.72) => {
  const line = 1 - Math.abs(NET[0](x * 0.62 + 30, y * 0.62 + 30)) * 1.7;
  if (line < 0.62) return;
  const p = smooth(0.62, 0.92, line) * smooth(-0.35, 0.5, NET[1](x * 0.11, y * 0.11) + 0.5 * NET[2](x * 0.5, y * 0.5));
  blend(c, 230 * l + 28, 166 * l + 16, 116 * l + 10, p * k);
};
// くっきりした つぶ。その ばしょの 明るさで 4つの 色に 分けて、1色ずつ まとめて ぬる（かげの 中で 光ると ごみに 見えた）。
// むきは しわに そろえる（15: ひだに そって のびる すじ）
const FLECK = ['rgba(136,84,58,0.4)', 'rgba(180,124,88,0.5)', 'rgba(210,158,118,0.58)', 'rgba(234,198,162,0.64)'];
function flecks(ctx, key, list) {
  if (!canPaint) return;
  const G = once(key, () => {
    const g = FLECK.map(() => []);
    const rnd = seeded(77);
    for (const [M, n, ok] of list()) {
      for (let i = 0; i < n; i++) {
        const [x, y] = [M.x0 + rnd() * (M.x1 - M.x0), M.y0 + rnd() * (M.y1 - M.y0)];
        const [k, turn, r, w] = [rnd(), rnd() - 0.5, 0.14 + 0.24 * rnd() ** 2, 1.1 + rnd() * 1.2];
        const q = M.index(x, y);
        const l = M.L[q];
        if (l < 0.1 || !ok[q] || NET[2](x * 0.13, y * 0.13) + 0.45 < k * 0.95) continue;
        const a = Math.atan2(M.H[q + 1] - M.H[q - 1], M.H[q - M.nx] - M.H[q + M.nx]) + turn * 1.6;
        const [c, s] = [Math.cos(a) * r, Math.sin(a) * r];
        const [b, d] = [w * (0.8 + 0.5 * k), 0.7 + 0.4 * k];
        // 5つの 角の ひしゃげた つぶ
        g[Math.min(3, Math.floor(l * 5.4))].push(x + c * b * 1.2, y + s * b * 1.2, x + c * 0.4 - s * d, y + s * 0.4 + c * d, x - c * 0.6 - s * 0.8, y - s * 0.6 + c * 0.8, x - c * b, y - s * b, x + s * d, y - c * d);
      }
    }
    return g;
  });
  G.forEach((L, i) => {
    ctx.beginPath();
    for (let k = 0; k < L.length; k += 10) {
      ctx.moveTo(L[k], L[k + 1]);
      for (let i = 2; i < 10; i += 2) ctx.lineTo(L[k + i], L[k + i + 1]);
    }
    ctx.fillStyle = FLECK[i];
    ctx.fill();
  });
}

// ---------- ひれ ----------
// つけねの 線 base と 先の 線 tip の あいだに すじを 1本ずつ 線で 描く（あらい 地図で 描くと、すじが 階だんに 見えた）。
// すじは つけねから 先まで きれめが なく、先で 2つに 分かれる。先は すじの あいだで へこむ。round = 両はしの すじを みじかく、tone(0〜1) = 明るさ
function finShape(key, base, tip, { rays, round = 0, bow = 0, tone = () => 1 }) {
  return once(key, () => {
    const n = rays * 4 + 1;
    const A = resample(base, n);
    const E = resample(tip, n).map(([x, y], i) => {
      const end = round * (1 - Math.sqrt(1 - (1 - Math.min(1, Math.min(i, n - 1 - i) / (0.24 * n))) ** 2));
      const k = 0.05 * (1 - Math.abs(Math.cos((i / 4) * PI))) + 0.022 * Math.sin(i * 0.9) + 0.02 * Math.sin(i * 0.31 + 2) + end;
      return [x + (A[i][0] - x) * k, y + (A[i][1] - y) * k];
    });
    // u ＝ ひれの はしから、w ＝ つけねから 先まで。bow ＝ すじの まがり
    const at = (u, w) => {
      const i = clamp(u, 0, 1) * (n - 1);
      const a = Math.min(n - 2, Math.floor(i));
      const f = i - a;
      const [px, py] = [mix(A[a][0], A[a + 1][0], f), mix(A[a][1], A[a + 1][1], f)];
      const [ex, ey] = [mix(E[a][0], E[a + 1][0], f), mix(E[a][1], E[a + 1][1], f)];
      const b = bow * 4 * w * (1 - w);
      return [mix(px, ex, w) - (ey - py) * b, mix(py, ey, w) + (ex - px) * b];
    };
    const corner = (L) => L.map((p, i) => (i && i < L.length - 1 ? p : [p[0], p[1], 1]));
    // u0〜u1 の ほそい 帯（つけねの はば k0 → 先の はば k1）
    const blade = (u, d0, d1, w0, w1) => {
      const W = bow ? [w0, mix(w0, w1, 0.35), mix(w0, w1, 0.7), w1] : [w0, w1]; // まっすぐな すじは 4つの 角だけで たりる
      const e = W.length - 1;
      return [...W.map((w, i) => at(u - mix(d0, d1, i / e), w)), ...W.map((w, i) => at(u + mix(d0, d1, i / e), w)).reverse()];
    };
    const g = 1 / rays;
    const R = new Map(); // 明るさ → すじ（1本ずつ ぬると、くりかえし 描く ときに おそい）
    for (let k = 0; k <= rays; k++) {
      const u = clamp(k * g, 0.12 * g, 1 - 0.12 * g);
      const t = Math.round(tone(k / rays) * 12) / 12;
      if (!R.has(t)) R.set(t, []);
      R.get(t).push({ ray: blade(u, 0.3 * g, 0.36 * g, 0, 0.99), lit: blade(u - 0.13 * g, 0.07 * g, 0.09 * g, 0.04, 0.92), slit: blade(u + 0.05 * g, 0.004 * g, 0.05 * g, 0.66, 1) });
    }
    // からだと 同じ うすい つぶ（07・05）: すじに そって みじかく ならぶ
    const rnd = seeded(rays);
    const spots = Array.from({ length: rays * 5 }, () => {
      const [k, w, l, d] = [Math.floor(rnd() * rays) + rnd() * 0.5, 0.06 + rnd() * 0.84, 0.01 + rnd() * 0.035, (0.05 + rnd() * 0.12) * g];
      return [at(k * g - d, w), at(k * g, w + l), at(k * g + d, w + l * 0.4), at(k * g + d * 0.4, w - l)];
    });
    const K = Array.from({ length: rays * 2 + 1 }, (_, i) => i / (rays * 2));
    const strip = (w0, w1) => [...K.map((u) => at(u, w0)), ...K.map((u) => at(u, w1)).reverse()];
    return { R, spots, pts: [...corner(A.filter((_, i) => i % 4 === 0)), ...corner(E).reverse()], edge: [A[0], ...corner(E), A[n - 1]], foot: [0.1, 0.22].map((w) => strip(0, w)), rim: [0.72, 0.82, 0.92].map((w) => strip(w, 1)) };
  });
}
const poly = (ctx, list, fill) => {
  ctx.beginPath();
  for (const pts of list) {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.fillStyle = fill;
  ctx.fill();
};
function fin(ctx, F) {
  shape(ctx, F.pts, '#260f0d', null);
  within(ctx, F.pts, () => {
    for (const [t, L] of F.R) {
      poly(ctx, L.map((r) => r.ray), css([84 * t, 44 * t, 35 * t]));
      poly(ctx, L.map((r) => r.lit), css([146 * t, 94 * t, 74 * t], 0.7));
      poly(ctx, L.map((r) => r.slit), 'rgba(24,9,8,0.7)');
    }
    poly(ctx, F.spots, 'rgba(206,152,116,0.38)');
    // つけねは からだの かげ、先は うすくて くらい
    for (const p of F.foot) poly(ctx, [p], 'rgba(20,8,7,0.3)');
    for (const p of F.rim) poly(ctx, [p], 'rgba(20,8,8,0.15)');
  });
  stroke(ctx, F.edge, 'rgba(24,9,8,0.9)', 0.6);
}

// ---------- 顔の 部品 ----------
const EDGE = 'rgba(20,9,8,0.92)';

// 顔の 皮を つみ上げる: こぶ → くちびる → ひだ → かぶさる 皮 → こまかい しわ
function flesh(M, D) {
  for (const v of D.lumps) M.lump(...v);
  for (const v of D.rolls) M.roll(...v);
  // 目の 玉は くぼみの 中に ある。下の まぶたの ふちだけ 少し もり上げる
  for (const { x, y, r, sq } of D.eyes) M.lump(x, y, r * 2.1 * sq, r * 1.9, 0, -r * 1.1);
  for (const { x, y, r, sq } of D.eyes) M.roll([0, 1, 2, 3, 4, 5].map((i) => [x + Math.cos(i * 0.72 - 0.25) * r * 1.3 * sq, y + Math.sin(i * 0.72 - 0.25) * r * 1.26]), r * 0.42, r * 0.5, 0);
  for (const v of D.folds) M.fold(...v);
  for (const v of D.scars) M.roll(v, 0.95, 0.7, 1.7); // 古い きず（15・13: 岩や えものの とげで できる）。皮の 色が うすく なって もり上がる
  // くちびるの 切れこみ: かたい 貝や 岩で すれて ささくれる（11・大西洋の 02・03）。はばも ふかさも ふぞろいに
  const rnd = seeded(5);
  for (const [pts, w] of D.rolls) {
    const L = resample(pts, 60);
    for (let i = 2 + rnd() * 2; i < 58; i += 1.8 + rnd() ** 2 * 5) {
      const [a, b] = [L[Math.floor(i) - 1], L[Math.floor(i) + 1]];
      const l = (Math.hypot(b[0] - a[0], b[1] - a[1]) / w) * (1.4 + rnd());
      const [dx, dy] = [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
      const [x, y, t] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (rnd() - 0.5) * 0.9];
      M.fold([[x - dx - dy * t, y - dy + dx * t], [x + dx, y + dy]], 0.6 + rnd() * 0.4, 0.9 + rnd() * 1.7);
    }
  }
  for (const v of D.flaps) M.flap(...v);
  M.skin(...D.skin);
  M.light(D.light);
}
// 皮の 色: 赤ちゃと はいいろが 大きく まざり、くちびるは すこし うすい（07）
const HUE = noise(9);
function hide(M, c, x, y, l, q, k) {
  const g = smooth(-0.55, 0.6, HUE(x * 0.06 + 3, y * 0.06 + 8));
  blend(c, 116 * l + 13, 98 * l + 12, 90 * l + 12, g * 0.55);
  if (M.lip[q] > 0) blend(c, 184 * l + 20, 122 * l + 13, 100 * l + 11, M.lip[q] * 0.42);
  netTint(c, x, y, l, k);
}

// 前の きば 1本: [つけね x, y, 先 x, y, はば, まがり]。太い 円すいで 先は すこし すりへる（13・大西洋の 02・06）。つけねは 歯ぐきに うまる
function tusk(ctx, [x, y, tx, ty, w, bend = 0]) {
  const l = Math.hypot(tx - x, ty - y);
  const [ux, uy] = [(tx - x) / l, (ty - y) / l];
  const at = (u, v) => {
    const b = v * w + bend * u * u;
    return [x + ux * u * l - uy * b, y + uy * u * l + ux * b];
  };
  const pts = [at(-0.12, -0.5), at(0.2, -0.52), at(0.55, -0.4), at(0.84, -0.22), at(0.98, -0.08), at(1, 0.06), at(0.9, 0.2), at(0.6, 0.4), at(0.2, 0.52), at(-0.12, 0.5)];
  const flip = uy > 0; // 光は いつも 左から
  shape(ctx, pts, lgrad(ctx, ...at(0.4, flip ? 0.5 : -0.5), ...at(0.4, flip ? -0.6 : 0.6), ['#f0e4c6', '#dcc89e', '#b99a6c', '#755534']), 'rgba(34,15,9,0.9)', 0.45);
  shape(ctx, pts, lgrad(ctx, ...at(0, 0), ...at(0.75, 0), ['rgba(78,36,22,0.9)', 'rgba(132,86,44,0.45)', 'rgba(160,120,70,0)']));
  // 歯ぐきの もり上がり: きばの つけねを 半分 つつむ（なにも ないと、きばが 口に はりつけた ように 見えた）
  const gum = [at(-0.24, -0.82), at(0.08, -0.74), at(0.2, -0.36), at(0.12, 0), at(0.2, 0.36), at(0.08, 0.74), at(-0.24, 0.82)];
  shape(ctx, gum, lgrad(ctx, ...at(0, -0.8), ...at(0, 0.8), flip ? ['rgba(56,24,19,0.9)', '#5c2d25', 'rgba(98,52,43,0.9)'] : ['rgba(98,52,43,0.9)', '#5c2d25', 'rgba(56,24,19,0.9)']), 'rgba(26,9,7,0.4)', 0.3);
}
// おくの くだく 歯の れつ { to ＝ 歯ぐきの ある むき [x, y], at: [[x, y, はば, 高さ], …] }。くらい 口の 中なので くすませる。
// 歯だけを ならべると、口の 中に 小石が ころがって いる ように 見えた。うしろに つながった 歯ぐきの 土手を しき、つけねも 歯ぐきで つつむ（大西洋の 11・12: 骨の 上に すきまなく ならぶ）
function molars(ctx, { to: [dx, dy], at }) {
  // 歯ぐきの むきへ 高さの far ばい、れつの むきへ はばの along ばい ずらした 点
  const on = ([x, y, w, h], far, along = 0) => [x + dx * h * far - dy * w * along, y + dy * h * far + dx * w * along];
  const [a, z] = [at[0], at[at.length - 1]];
  const e = (z[0] - a[0]) * -dy + (z[1] - a[1]) * dx < 0 ? -1 : 1; // れつが どちらへ すすむか
  // 1まいの 土手。near(歯) ＝ 口の おくがわの ふち
  const band = (near) => [on(a, 1.5, -0.6 * e), on(a, 0.5, -0.95 * e), ...at.flatMap(near), on(z, 0.5, 0.95 * e), on(z, 1.5, 0.6 * e)];
  shape(ctx, band((t) => [on(t, -0.42, -0.3 * e), on(t, -0.42, 0.3 * e)]), lgrad(ctx, ...on(a, -0.5), ...on(a, 1), ['#3a1814', '#5a2b24', '#6a342b']), 'rgba(18,6,5,0.75)', 0.6);
  for (const [x, y, w, h] of at) shape(ctx, ell(x, y, w / 2, h / 2, 12), rgrad(ctx, x - w * 0.14, y - h * 0.2, w * 0.68, ['#bda27c', '#947153', '#4a2d23']), 'rgba(20,8,6,0.85)', 0.5);
  // つけねの 4ぶんの 1を つつむ ふち: 歯の あいだで すこし 入りこむ
  shape(ctx, band((t) => [on(t, 0.17, -0.5 * e), on(t, 0.32), on(t, 0.17, 0.5 * e)]), lgrad(ctx, ...on(a, 0.1), ...on(a, 1.2), ['#6e382e', '#5c2d25', '#4a211b']), 'rgba(26,9,7,0.6)', 0.4);
}

// 口の 形は mouth ＋ gap（gap ＝ 前が あいて、むこうの 白い 紙が 見える ところの ふち）。
// 口: 中（くらい 赤茶）→ 歯ぐき → おくの 歯 → くちびるの かげ → 前の きば。nu = mouth の 点の うち 上くちびるの 数（左の はし → 右の はし）
function mouth(ctx, D) {
  const hole = [...D.mouth, ...(D.gap ?? [])];
  shape(ctx, hole, D.inner(ctx), null);
  within(ctx, hole, () => {
    D.inside?.(ctx);
    for (const g of D.gums) {
      const y = g.map((p) => p[1]);
      shape(ctx, g, vgrad(ctx, Math.min(...y), Math.max(...y), ['#6a342a', '#50271f', '#341612']), 'rgba(22,8,6,0.6)', 0.6);
    }
    for (const t of D.back) molars(ctx, t);
    for (let i = 1; i <= 6; i++) shape(ctx, hole, null, 'rgba(10,3,3,0.13)', i * 1.4);
  });
  stroke(ctx, D.mouth.slice(0, D.nu), 'rgba(16,6,5,0.75)', 0.7);
  stroke(ctx, D.mouth.slice(D.nu - 1), 'rgba(16,6,5,0.75)', 0.6);
  // きばは くちびるの うらから 生える: 生えた がわの くちびるの むこうは かくし、先は むかいの くちびるに かぶさって よい（かみあわない きば）
  const up = D.mouth.slice(0, D.nu);
  const lo = D.mouth.slice(D.nu - 1);
  const [l, r] = [up[0], up[up.length - 1]];
  const tips = D.teeth.map((t) => t[3]);
  const [y0, y1, x0] = [Math.min(...tips) - 2, Math.max(...tips, r[1]) + 2, l[0] - 8];
  within(ctx, [...up, [r[0], y1, 1], [x0, y1, 1], [x0, l[1], 1]], () => {
    for (const t of D.teeth) if (t[3] > t[1]) tusk(ctx, t);
  });
  within(ctx, [...lo, [x0, lo[lo.length - 1][1], 1], [x0, y0, 1], [r[0] + 1, y0, 1]], () => {
    for (const t of D.teeth) if (t[3] < t[1]) tusk(ctx, t);
  });
}

// 目 { x, y, r, sq ＝ よこの つぶれ, lid ＝ かぶさる 皮の ふちの 線, look }: くぼみの 中の くらい 玉。上は 皮の ひさしに かくれる。
// ほとんどが 黒い ひとみで、白目は ない（ひとみの まわりを ひろく あかるく すると、人の 目に 見えた）。光は ぬれた にぶい てりを ひとつだけ
function eye(ctx, { x, y, r, sq, lid, look }) {
  const ball = ell(x, y, r * sq, r, 20);
  const [px, py] = [x + look[0], y + look[1]];
  within(ctx, [...lid, [lid[lid.length - 1][0], y + r * 3, 1], [lid[0][0], y + r * 3, 1]].map((p, i) => (i && i < lid.length - 1 ? p : [p[0], p[1], 1])), () => {
    shape(ctx, ell(x, y + r * 0.06, r * 1.2 * sq, r * 1.18, 20), 'rgba(10,4,4,0.7)');
    shape(ctx, ball, rgrad(ctx, px, py, r * 1.2, ['#060506', '#070606', '#1d1511', '#3a2c21', '#241911', '#0d0807']), '#080404', r * 0.12);
    shape(ctx, ell(px, py, r * 0.72 * sq, r * 0.74, 18), rgrad(ctx, px + r * 0.08, py + r * 0.34, r * 0.8, ['#191f22', '#0d1012', '#040405']));
    shape(ctx, ball, vgrad(ctx, y - r, y + r, ['rgba(5,2,2,0.95)', 'rgba(5,2,2,0.85)', 'rgba(5,2,2,0.3)', 'rgba(5,2,2,0)', 'rgba(4,2,2,0.35)'])); // 皮の ひさしの かげ
    shape(ctx, ell(px - r * 0.24 * sq, py + r * 0.04, r * 0.16 * sq, r * 0.08, 10, -0.5), 'rgba(190,198,200,0.55)');
    stroke(ctx, [0.6, 1, 1.4, 1.8, 2.2].map((a) => [x + Math.cos(a) * r * 1.04 * sq, y + Math.sin(a) * r * 1.04]), 'rgba(150,104,86,0.32)', r * 0.08); // ぬれた 下まぶた
  });
  // ひさしの ふちの かげ: まんなかが 太く、両はしは きえる（同じ 太さの 線だと、まゆ毛に 見えた）
  const e = lid.length - 1;
  shape(ctx, [[...lid[0], 1], ...lid.slice(1, e), [...lid[e], 1], ...lid.slice(1, e).reverse().map(([a, b]) => [a, b + r * 0.24])], 'rgba(7,3,3,0.92)');
}
// 目と あなの 上には つぶを のせない（あなの 上の つぶは ごみに 見えた）
function bare(M, D) {
  for (const { x, y, r } of D.eyes) M.fill(ell(x, y, r * 1.3, r * 1.3, 12), 0, M.ok, 0);
  for (const [x, y, r] of D.pits) M.fill(ell(x, y, r * 2 + 0.6, r * 2 + 0.6, 8), 0, M.ok, 0);
}
// はなの あなと、顔に ならぶ 小さな あな（感じる あな）: 下の ふちだけ 光る
function pits(ctx, list) {
  for (const [x, y, r] of list) {
    disc(ctx, x + 0.25, y + 0.35, r * 1.35, 'rgba(170,122,98,0.5)');
    disc(ctx, x, y, r, 'rgba(10,4,4,0.92)');
  }
}
// ---------- からだの つつ ----------
// S ＝ 芯 [x, y, 半径]（頭 → 尾）。P 芯・T 進む むき・R 半径を 同じ 長さの きざみで
function tube(S, n) {
  const P = resample(S, n);
  const D = [0];
  for (let i = 1; i < S.length; i++) D.push(D[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const W = curve(S.map((p, i) => [D[i], p[2]]), 6); // 太さも なめらかに（まっすぐ つなぐと、せなかが かくかく した）
  const R = P.map((_, i) => {
    const at = (D[D.length - 1] * i) / (n - 1);
    let j = 1;
    while (j < W.length - 1 && W[j][0] < at) j++;
    return mix(W[j - 1][1], W[j][1], clamp((at - W[j - 1][0]) / (W[j][0] - W[j - 1][0])));
  });
  const T = P.map((_, i) => {
    const [a, b] = [P[Math.max(0, i - 1)], P[Math.min(n - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
  // 進む むきの 左（k = 1）と 右（k = -1）の ふち
  const side = (k) => P.map(([x, y], i) => [x + T[i][1] * R[i] * k, y - T[i][0] * R[i] * k]).filter((_, i) => i % 2 === 0 || i === n - 1);
  const [L, Q] = [side(1), side(-1)];
  P.forEach((p, i) => { p[2] = 1 / (R[i] * R[i]); });
  // i ばんめ（あいだも）の [x, y, 半径, むき x, むき y]
  const mid = (i, out = []) => {
    const a = clamp(Math.floor(i), 0, n - 2);
    const f = clamp(i - a);
    const [p, q] = [P[a], P[a + 1]];
    out[0] = p[0] + (q[0] - p[0]) * f;
    out[1] = p[1] + (q[1] - p[1]) * f;
    out[2] = R[a] + (R[a + 1] - R[a]) * f;
    out[3] = T[a][0] + (T[a + 1][0] - T[a][0]) * f;
    out[4] = T[a][1] + (T[a + 1][1] - T[a][1]) * f;
    return out;
  };
  // t = 0（頭）〜1（尾）、v = 1（左の ふち）〜-1（右の ふち）
  const at = (t, v) => {
    const [x, y, r, tx, ty] = mid(t * (n - 1));
    return [x + ty * r * v, y - tx * r * v, r];
  };
  return { P, R, T, n, at, mid, step: D[D.length - 1] / (n - 1), L, Q };
}
// 地図 M に つつの 高さを 入れる。M.U ＝ 頭から どれだけ（0〜1）、M.V ＝ せなか 1 〜 はら -1
function roundBody(M, B, from = -1e9) {
  M.U = new Float32Array(M.H.length);
  M.V = new Float32Array(M.H.length);
  const C = [0, 0, 0, 0, 0];
  const row = (j) => {
    for (let i = 0; i < M.nx; i++) {
      const q = j * M.nx + i;
      const x = M.x0 + i * M.s;
      if (!M.on[q] || x < from) continue;
      const y = M.y0 + j * M.s;
      let b = 1e9;
      let k = 0;
      for (let e = 0; e < B.n; e += 3) { // 2つ とばしで たりる（この あと こまかく よせる）
        const p = B.P[e];
        const d = ((x - p[0]) * (x - p[0]) + (y - p[1]) * (y - p[1])) * p[2];
        if (d < b) {
          b = d;
          k = e;
        }
      }
      // きざみの あいだも なめらかに: 芯に おろした 足の 位置を 2回 よせる（しないと、だんが たての しまに 見えた）
      let at = k + ((x - B.P[k][0]) * B.T[k][0] + (y - B.P[k][1]) * B.T[k][1]) / B.step;
      let c = B.mid(at, C);
      at += ((x - c[0]) * c[3] + (y - c[1]) * c[4]) / B.step;
      c = B.mid(at, C);
      const v = ((x - c[0]) * c[4] - (y - c[1]) * c[3]) / c[2];
      M.U[q] = at / (B.n - 1);
      M.V[q] = v;
      M.H[q] = c[2] * Math.sqrt(Math.max(0, 1 - v * v)) * 0.9;
    }
  };
  for (let j = 0; j < M.ny; j++) row(j);
}
// うすい まだら [t, v, 長さ, はば]: べたっと ぬらず、皮の あみもようが そこだけ こく・うすい 色に なる（11・05。べたぬりは シールに 見えた）
const PATCH = [noise(8), noise(12)];
function blotch(M, c, x, y, l, q, blots, k) {
  let p = 0;
  for (let i = 0; i < blots.length; i++) {
    const b = blots[i];
    const e = (M.U[q] - b[0]) / b[2];
    const f = (M.V[q] - b[1]) / b[3];
    const d = e * e + f * f;
    if (d < 4) p = Math.max(p, 1 - Math.sqrt(d) / 2);
  }
  if (p <= 0) return;
  p = smooth(0.18, 0.75, p + 0.3 * PATCH[0](x * 0.24, y * 0.24) + 0.16 * PATCH[1](x * 0.7, y * 0.7));
  const grain = 0.5 + 0.5 * smooth(-0.35, 0.3, PATCH[1](x * 1.05, y * 1.05) + 0.4 * PATCH[0](x * 0.45, y * 0.45));
  blend(c, 208 * l + 30, 156 * l + 22, 120 * l + 17, p * grain * k);
}
// ---------- オオカミウオ ----------
// 参考: 11・15・13（あたまの 皮の ひさし・ひだの むき・あいた 口）、07（色・あみもよう・目）、05・11（まだら）、12・14（からだの 長さ・ひれ）、大西洋の なかま 04・07・13（ひれで 立つ すがた。色は 使わない）。
// はかった 比（よこから: 11・12・13、ななめ前: 07）: 頭（えらぶたの ふちまで）の 高さ ÷ 長さ 0.89〜1.0、目の さしわたし 0.09〜0.12、目の 高さは 上から 0.28〜0.33、
//   口の かどは 目より 頭の 0.3 うしろ、胸びれ 0.7（大きな うちわ）、せびれは うなじから 尾の すぐ 前まで
// この 絵: 高さ 1.0（口を あけた ぶん）・目 0.09・目の 高さ 0.31・口の かど 0.33 うしろ・胸びれ 0.6。近くから 見た ななめ前なので、頭が 長さの 4ぶんの 1（本物は 5ぶんの 1）
const HEAD = {
  // うなじ → はなさき → 口 → 下あご → のど（ここから からだの はらへ つづく）
  edge: [[8, -31.4], [-5, -36.8], [-17, -42.4], [-27, -43.8], [-37, -47.6], [-49, -48], [-58, -46.4], [-66, -45.4], [-74.6, -40], [-80.6, -37], [-86.4, -29.6], [-90.4, -25.6], [-93.4, -17.4], [-97, -11.4], [-99.4, -2.6], [-100.6, 5.4], [-97.4, 10.4, 1], [-88.6, 12.4], [-84.6, 17.6], [-88, 23], [-99, 22.6, 1], [-102.6, 25], [-104.6, 29.4], [-103, 38.4], [-95.6, 46], [-83, 50.6], [-65, 52.4], [-46, 51.6], [-28, 49], [-12, 46.4], [2, 45]],
  dome: [34, 27],
  lumps: [
    [-30, 14, 26, 32, 14, 11], // かむ きんにくで ふくらんだ ほお
    [-44, -38, 34, 13, 4, 7], [-70, -34, 16, 11, 30, 5], // 岩の ような あたま
    [-90, -14, 13, 16, 24, 6], // はなさき
    [-82, 42, 24, 11, 4, 8], // つき出た 下あご
    [-50, 45, 22, 8, -4, 4],
    [-52, -6, 14, 9, 30, 4], // 目の うしろ
  ],
  rolls: [
    [[[-101, 3], [-92, -1.6], [-82, -3.4], [-71, -2.8], [-61, 1.4], [-51, 8.6], [-42, 18], [-35, 29], [-31, 42]], 6.8, 7.4],
    [[[-103, 29], [-93, 32], [-81, 32.6], [-69, 33.6], [-57, 36.6], [-46, 40], [-38, 42]], 6.4, 6.6],
  ],
  folds: [
    [[[-99, -5], [-88, -10], [-76, -10.8], [-64, -7.6], [-52, 0], [-41, 10], [-32, 23], [-26.6, 38], [-27, 48]], 1.7, 5, 0.2, 0.5], // 上くちびるの うわべり
    [[[-102, 37], [-90, 40], [-76, 39.4], [-62, 41], [-48, 45], [-34, 47]], 1.7, 4.6, 0.3, 0.4], // 下くちびるの したべり
    // 目の うしろから 口の かどへ ひろがる ひだ（11・15）
    [[[-60, -14], [-48, -8], [-36, 4], [-26, 18], [-20, 34]], 1.4, 3],
    [[[-58, -17], [-44, -13], [-30, -3], [-18, 12], [-12, 28]], 1.5, 3.4],
    [[[-62, -11], [-54, -5], [-45, 3], [-37, 13]], 1.1, 2.2],
    [[[-52, -20], [-36, -18], [-22, -11], [-10, 2]], 1.4, 3],
    [[[-34, 38], [-22, 44], [-10, 40]], 1.6, 2.4],
    // あたまの 皮の うねり
    [[[-72, -42], [-60, -36], [-44, -34], [-28, -36], [-12, -35]], 1.5, 2.8, 0.6, 0.3],
    [[[-78, -34], [-66, -30], [-52, -29.4], [-38, -31]], 1.3, 2.4, 0.3, 0.6],
    [[[-52, -46], [-38, -42], [-22, -41]], 1.3, 2],
    [[[-91, -18], [-84, -25], [-76, -36]], 1.2, 1.8],
  ],
  flaps: [
    [[[-94, -9], [-86, -13.4], [-78, -16.6], [-70, -19], [-61, -21], [-50, -22.6], [-37, -23], [-23, -24.4], [-9, -28]], 2.1, 6, 1.5], // 目の 上に かぶさる ひさし: はなさきから えらまで 1まい。前ほど ひくいので にらんで 見える
    [[[-24, 50], [-13, 40], [-5.4, 26], [-2.6, 9], [-3.6, -8], [-8, -22], [-15, -33]], 2.6, 7, 1.4], // えらぶたの ふち
  ],
  skin: [21, 1.5, (x, y, o) => {
    o[3] = 1;
    const cheek = smooth(-66, -48, x) * smooth(-27, -20, y);
    if (x > 6) { // からだ
      o[0] = x * 0.3 + 60;
      o[1] = y * 0.42 + 60;
      o[2] = 0.3;
      o[3] = 0.4;
    } else if (cheek > 0.5) { // ほお: 口の かどを まわる しわ
      o[0] = Math.atan2(y - 28, x + 80) * 3.4 + 9;
      o[1] = Math.hypot(x + 80, y - 28) * 0.25;
      o[2] = 0.35 + (cheek - 0.5) * 1.1;
    } else { // はなさきと あたま: ちりめん
      o[0] = x * 0.3 + y * 0.1 + 40;
      o[1] = y * 0.4 - x * 0.06 + 40;
      o[2] = 0.35 + (0.5 - cheek) * 1.3;
    }
  }],
  light: { steep: 1, gloss: 0.5, shade: [[-69, -18, 12, 8, 0.6], [-50, 55, 60, 13, 0.55], [2, 14, 11, 38, 0.5], [30, 48, 40, 16, 0.5]] },
  nu: 13,
  gap: [[-88.6, 23], [-84.6, 17.6], [-88.6, 12.4]],
  mouth: [[-98, 9.4], [-93, 6], [-88, 5.4], [-82, 3.2], [-76, 3.8], [-70, 3.2], [-64, 5.8], [-58, 8.6], [-52, 13.4], [-47, 18], [-42.4, 24], [-38.4, 31], [-36, 39], [-41, 37.6], [-47, 34.6], [-53, 33], [-60, 30], [-67, 28.8], [-74, 26.8], [-81, 27.2], [-88, 25.6], [-94, 25.8], [-102, 23.4]],
  gums: [[[-104, 0], [-97, 10], [-88, 9], [-78, 7.4], [-68, 8.6], [-60, 13], [-53, 19.4], [-46.6, 26], [-40.6, 34], [-34, 26], [-60, -4]], [[-106, 34], [-100, 21], [-89, 21.6], [-78, 22], [-66, 23.6], [-54, 27.6], [-42, 33], [-42, 42]]],
  inner: (ctx) => lgrad(ctx, -96, 14, -42, 26, ['#4a201a', '#2c100e', '#140706', '#0c0404']),
  teeth: [[-93, 4.4, -96, 14.6, 5, 0.4], [-87, 4, -87.6, 10, 3.6], [-80.6, 2.6, -80.4, 17.4, 5.6, 0.3], [-74, 3, -73.4, 9.6, 3.8], [-67.6, 3.8, -64.4, 15.6, 5, -0.4], [-60.6, 7.2, -58.6, 14, 4],
    [-98, 25.6, -103.4, 12.6, 5.4, 0.6], [-91.4, 26.4, -92.4, 17.4, 4], [-84.6, 27.2, -86, 12.8, 5.6, -0.3], [-77.4, 27.6, -76.6, 19.4, 4], [-71, 28, -69.4, 15, 5, 0.4]],
  back: [
    { to: [0.72, -0.7], at: [[-57.4, 15.2, 4.8, 4.4], [-53.4, 19, 5.4, 5], [-49.2, 23.4, 5.4, 5], [-45.4, 28, 4.8, 4.6]] }, // 上あご
    { to: [-0.3, 0.95], at: [[-62, 27, 5.8, 4.8], [-56.2, 28.8, 6.2, 5.2], [-50.2, 31, 6, 5], [-44.8, 33.4, 5, 4.2]] }, // 下あご
  ],
  eyes: [{ x: -69, y: -17, r: 4.7, sq: 0.98, look: [-0.8, 0.6], lid: [[-77, -16], [-73.4, -17.8], [-69, -19], [-64.6, -20], [-61, -20.8]] }],
  pits: [[-87, -13.6, 1.2], [-79, -9.6, 0.7], [-84, -11, 0.55], [-72, -9, 0.65], [-64.6, -8.4, 0.6], [-90, -8.6, 0.6]],
  scars: [[[-47, -4], [-42, -7.6], [-36, -9]], [[-45, 1], [-38, -0.4], [-30, 0.6]], [[-21, 18], [-16, 14], [-13, 8]], [[-60, -40], [-53, -38], [-48, -33.6]], [[-86, 41], [-80, 43.4], [-75, 43]]],
};

// 頭の うしろから 海の そこに そって のび、右で ゆったり 上へ まがり、しっぽの 先で もう いちど 右へ かえる（11・10・大西洋の 08・13）。
// えらから うしろは 頭 3つぶん（12: 4つぶん）: まえは 2つに たりず、「ふとくて ながい からだ」に 見えなかった。
// 上へ まわして 頭の ほうへ 折りかえすと、まがりかどで せびれが つぶれ、影も かたまりに なったので、さいごまで かさならない 形に した
const BODY = [[-16, 3, 40], [8, 7.6, 36], [36, 16, 33], [66, 23, 30.4], [96, 23, 27.4], [122, 12, 24.2], [141, -8, 20.8], [153, -34, 17.4], [162, -61, 14.2], [174, -86, 11.2], [192, -104, 8.4], [214, -111, 5.6]];
const body = () => once('body', () => tube(BODY, 88));
const whole = () => once('whole', () => {
  const B = body();
  const past = (L) => L.filter((p) => p[0] > 8);
  return [...HEAD.edge, ...past(B.Q), ...past(B.L).reverse()];
});
// せなかから わきに ならぶ うすい まだら（11・05: 7つから 9つ、ふぞろいな 四角）。しっぽへ いくほど 小さい
const BLOTS = [[0.14, 0.52, 0.021, 0.24], [0.225, 0.56, 0.022, 0.26], [0.31, 0.52, 0.021, 0.28], [0.4, 0.5, 0.021, 0.28], [0.49, 0.48, 0.02, 0.3], [0.58, 0.46, 0.019, 0.3], [0.67, 0.44, 0.018, 0.32], [0.755, 0.4, 0.016, 0.34], [0.835, 0.36, 0.014, 0.34], [0.905, 0.3, 0.012, 0.34], [0.185, -0.02, 0.021, 0.2], [0.275, -0.06, 0.022, 0.2], [0.365, -0.12, 0.021, 0.22], [0.46, -0.16, 0.02, 0.2], [0.55, -0.18, 0.018, 0.2]];
const wholeMap = () => once('wholeMap', () => {
  const [B, W] = [body(), whole()];
  const M = relief([-106, -120, 218, 58], 0.9);
  M.on = M.fill(W, 1.4);
  roundBody(M, B, -8);
  const R = [...HEAD.edge.slice(0, -2), [60, 47], [60, -34]];
  M.dome(R, ...HEAD.dome, (x) => 1 - smooth(-8, 20, x));
  flesh(M, HEAD);
  M.ok = M.fill(HEAD.mouth, 0.4, M.fill(W), 0);
  bare(M, HEAD);
  return M.sheet((c, x, y, l, q) => {
    hide(M, c, x, y, l, q, 0.62);
    if (x > -8) {
      dim(c, 1 - 0.36 * smooth(-4, 14, x) - 0.16 * smooth(0.45, 1, M.U[q])); // おくほど くらい
      blotch(M, c, x, y, l, q, BLOTS, 0.9 * smooth(2, 14, x));
    }
  });
});
// せなかと はらの ひれ: ふちに そって 尾の すぐ 前まで。すじは うしろへ なびく
function sail(key, B, { t0, t1, side, v, high, lean, rays, tone }) {
  return once(key, () => {
    const L = Array.from({ length: 41 }, (_, i) => {
      const k = i / 40;
      const [x, y, r, tx, ty] = B.mid(mix(t0, t1, k) * (B.n - 1));
      const h = high(k);
      // 線の まよこと ま上の あいだへ 立てる（まよこだけに すると、へこんだ まがりめで すじが かたまった）
      const [ux, uy] = [ty * side * 0.4, -tx * side * 0.4 - side * 0.6];
      const u = Math.hypot(ux, uy);
      const [nx, ny] = [ux / u + tx * lean, uy / u + ty * lean];
      return [[x + ty * r * v * side, y - tx * r * v * side], [x + ty * r * v * side + nx * h, y - tx * r * v * side + ny * h]];
    });
    return finShape(`${key}Fin`, L.map((q) => q[0]), L.map((q) => q[1]), { rays, tone });
  });
}
// せびれは えらぶたの すぐ うしろの うなじから、なだらかに 立ち上がる（12・01）
const dorsal = () => sail('dorsal', body(), { t0: 0.02, t1: 0.968, side: 1, v: 0.88, lean: 0.42, rays: 92, tone: (k) => 0.86 - 0.22 * k, high: (k) => mix(23, 9, smooth(0.3, 1, k)) * smooth(-0.05, 0.13, k) * Math.min(1, (1 - k) * 6 + 0.12) });
const anal = () => sail('anal', body(), { t0: 0.4, t1: 0.968, side: -1, v: 0.84, lean: 0.5, rays: 46, tone: () => 0.62, high: (k) => mix(13, 7, k) * smooth(-0.03, 0.2, k) * Math.min(1, (1 - k) * 6 + 0.12) });
const NEAR_FIN = [[[6, 24], [11, 27], [13, 33], [10, 40], [5, 45]], [[43, 17], [56, 26], [64, 40], [65, 55], [58, 69], [46, 78.6], [32, 83], [17, 82]]];
// むこうの 胸びれ: 手前の ひれの すぐ うしろに かさなり、はらの 下から 前の はしだけ 見える（12・13）。あごの 下に はなすと、あごから 足が 生えて 見えた
const FAR_FIN = [[[12, 42], [2, 43], [-9, 43]], [[14, 74], [2, 79], [-11, 78], [-22, 71.6], [-29, 61]]];
// 尾びれ: からだの はしの はばから そのまま 小さく ひらく（12・06）
const TAIL_FIN = [[[206, -115.4], [210, -114.2], [211.4, -111], [211, -108], [207.6, -105.4]], [[223, -123.6], [230.4, -121.4], [234.6, -115.6], [235.4, -108.6], [232, -102.4], [225, -99.6]]];

// 胸びれ・尾びれの つけねの にく: からだの 色で ぼかして、ひれを からだから 生やす。k ＝ 明るさ
function fleshyRoot(ctx, x, y, rx, ry, k = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx / ry, 1);
  ctx.fillStyle = rgrad(ctx, 0, 0, ry, [[54, 30, 25, 0.98], [49, 26, 22, 0.9], [42, 21, 17, 0.55], [38, 17, 14, 0]].map(([a, b, c, al]) => css([a * k, b * k, c * k], al)));
  ctx.fillRect(-ry, -ry, ry * 2, ry * 2);
  ctx.restore();
}

export const wolffish = {
  group: 'wolffish', level: 2, similar: ['blobfish', 'giantSlickhead', 'hagfish'],
  box: [-107, -130, 236, 86],
  draw(ctx) {
    const W = whole();
    fin(ctx, finShape('farFin', ...FAR_FIN, { rays: 13, round: 0.45, tone: () => 0.5 }));
    fin(ctx, anal());
    fin(ctx, dorsal());
    paint(ctx, wholeMap, W);
    stroke(ctx, [...W, W[0]], EDGE, 0.75);
    fin(ctx, finShape('tail', ...TAIL_FIN, { rays: 12, round: 0.5, tone: () => 0.7 }));
    fleshyRoot(ctx, 209, -110.6, 8, 6.4, 0.7);
    mouth(ctx, HEAD);
    pits(ctx, HEAD.pits);
    HEAD.eyes.forEach((e) => eye(ctx, e));
    fin(ctx, finShape('nearFin', ...NEAR_FIN, { rays: 20, round: 0.45, bow: 0.05, tone: (k) => 0.98 - 0.3 * k }));
    fleshyRoot(ctx, 11, 35, 14, 15);
    flecks(ctx, 'flecks', () => {
      const M = wholeMap();
      M.fill([[20, 22], ...NEAR_FIN[1], [10, 60]], 0, M.ok, 0);
      return [[M, 9000, M.ok]];
    });
  },
};

export const SPECIES = { wolffish };
export const MARK_POINTS = {
  wolffish: [[-34, -40, -1], [104, 34, 1], [153, -81, -1], [153, -46, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめ: 1まいめの 魚が、口を あけて こちらを むいた ところ。ななめ前・すこし 下から（むきと 口は 大西洋の なかま 02・03・06、皮と 色は この 種の 11・15・07）。
// まっ正面に すると 目と 目の あいだが 人の はなに 見えたので、まんなかの 線を 左へ よせる。目の 上の ひさしは、まゆの ように とちゅうで きらず えらまで つづける。
// むこう（左）の 目は 頭の まるみに 半分 かくれて ほそい
const FACE = {
  edge: [[44, -50], [31, -54.8], [20, -55.9], [8, -58.6], [-6, -58.9], [-17, -58.1], [-28, -57.9], [-41, -54.1], [-50, -52.1], [-57, -47.6], [-65, -43.6], [-71, -37.5], [-76.6, -32.4], [-77, -21.6], [-80, -11], [-84.4, 0], [-88, 14], [-89, 28], [-85.6, 42], [-76, 53], [-61, 61.6], [-42, 66], [-20, 67], [2, 65.6], [24, 62], [42, 56.6], [56, 50]],
  dome: [44, 34],
  lumps: [
    [-75, 8, 14, 30, 8, 9], [16, 12, 27, 36, -14, 13], // かむ きんにく
    [-46, -26, 20, 26, -4, 13], // もり上がった はなすじ
    [-34, -46.6, 36, 17, -10, 8], [16, -45.3, 32, 14, 6, 8], // 岩の ような あたま
    [-40, 54, 42, 13, 0, 9], [-54, 46, 13, 8, 0, 3], [-16, 48, 14, 8, 0, 3], // 下あご
    [-80, 34, 8, 13, 8, 6], [30, 40, 11, 14, -12, 8], // 口の かどの たるみ
  ],
  rolls: [
    [[[-82, 38], [-77.6, 20], [-69.6, 5], [-57.6, -5.6], [-42, -10.4], [-25, -8.8], [-8, 0], [8, 13], [20, 28], [26, 46]], 8.2, 9],
    [[[-82, 43], [-72, 45], [-60, 43], [-48, 41.4], [-36, 41.8], [-22, 41.4], [-6, 43.4], [12, 46.4], [28, 47]], 8.4, 9],
  ],
  folds: [
    [[[-87.6, 36], [-83.6, 16], [-76, 1], [-66, -9]], 2, 5, 0.6, 0.2], // 上くちびるの うわべり
    [[[-14, -14], [-5, -10.4], [4, -4], [18, 10], [30, 27], [36, 49]], 2, 5.6, 0.2, 0.6],
    [[[-84, 53], [-68, 54], [-52, 52], [-36, 53], [-18, 52.4], [4, 54.6], [26, 57]], 2, 5, 0.4, 0.4],
    // 目の うしろから 口の かどへ ひろがる ひだ
    [[[9, -20], [21, -12], [32, 1], [39, 17], [41, 36]], 1.6, 3.4], [[[13, -25], [28, -19], [40, -6], [48, 11], [50, 30]], 1.6, 3.4], [[[4, -15], [13, -8], [22, 2], [29, 15]], 1.3, 2.4], [[[24, -28], [36, -24], [47, -13], [54, 2]], 1.5, 2.6],
    [[[-74, -15], [-79, -3], [-84, 12]], 1.4, 2.6],
    [[[-83, 48], [-71, 57], [-55, 62.6]], 1.6, 2.6], [[[30, 53], [15, 59], [-4, 62.4]], 1.6, 2.6], [[[-52, 60], [-32, 63], [-8, 60.6]], 1.6, 2],
    // あたまの 皮の うねり（11: うしろへ ながれる）
    [[[-24, -35.8], [-6, -38.5], [14, -40.5], [32, -39.8], [48, -35.8]], 1.5, 3, 0.6, 0.3], [[[-36, -42.6], [-18, -46], [2, -48], [22, -48.3], [38, -46]], 1.5, 2.6, 0.6, 0.3], [[[-55, -33], [-61, -38.5], [-60, -45.3]], 1.4, 2.2], [[[-42, -51.4], [-24, -54.1], [-4, -54.4]], 1.4, 1.8],
  ],
  flaps: [
    [[[-81, -33], [-73, -32.4], [-65.6, -29], [-59.6, -24], [-56, -19]], 2.1, 6, 1.4], // むこうの 目に かぶさる ひさし
    [[[-28, -18.6], [-21, -21.4], [-12, -24.6], [0, -28.6], [14, -31.8], [28, -32.6], [42, -30], [53, -24], [61, -14]], 2.4, 7.6, 1.7], // 手前の 目に かぶさる ひさし
    [[[30, 62], [46, 47], [56, 29], [61, 8], [60, -10], [55, -26], [46, -37.8]], 2.8, 8, 1.5], // えらぶたの ふち
  ],
  skin: [51, 1.6, (x, y, o) => {
    const near = smooth(24, 42, Math.abs(x + 36) * 0.9 + Math.max(0, y) * 0.4) * smooth(-34, -22, y) + smooth(42, 50, y);
    o[3] = 1;
    if (near > 0.5) { // ほおと あご: 口を まわる
      o[0] = Math.atan2(x + 36, y - 22) * 5 + 40;
      o[1] = Math.hypot(x + 36, y - 22) * 0.25;
    } else { // はなすじと あたま: ちりめん
      o[0] = x * 0.3 + y * 0.1 + 70;
      o[1] = y * 0.38 - x * 0.06 + 70;
    }
    o[2] = (0.35 + Math.min(1, Math.abs(near - 0.5) * 1.3)) * (1 - 0.6 * smooth(56, 68, x));
  }],
  light: { steep: 1, gloss: 0.5, shade: [[-66, -23, 10, 8, 0.6], [0, -23, 15, 10, 0.6], [-30, 68, 66, 17, 0.6], [66, 10, 14, 48, 0.55], [70, 34, 40, 30, 0.5]] },
  nu: 16,
  mouth: [[-79, 42], [-75.6, 28], [-70, 17], [-63, 7.6], [-56, 3], [-49, -2], [-42, -2.6], [-35, -4.4], [-27, -1.6], [-19, 0.4], [-11, 6.4], [-3, 11], [5, 19], [12, 27], [18, 36], [22, 47],
    [14, 44], [6, 43.6], [-2, 40], [-10, 40], [-18, 36.6], [-26, 37], [-34, 34.6], [-42, 36.6], [-50, 35], [-57, 38.6], [-65, 38], [-72, 41]],
  gums: [[[-78, 38], [-71, 24], [-62, 14.6], [-51, 8], [-38, 5.4], [-24, 8], [-10, 16], [3, 26], [16, 40], [24, -10], [-82, -10]], [[-78, 48], [-68, 36], [-55, 30.6], [-41, 28.4], [-26, 28.8], [-11, 31.6], [4, 36.6], [20, 48]]],
  inner: (ctx) => rgrad(ctx, -37, 19, 48, ['#040101', '#080303', '#180807', '#3a1914', '#5e2f25']),
  inside: lining,
  teeth: [
    [-60, 5, -65.4, 19.6, 7.2, 0.7], [-52.6, 1.6, -54, 9.6, 4.8, 0.2], [-45.6, -1.2, -45.4, 16.6, 7.4, -0.4], [-37.6, -2.6, -37.2, 5.6, 4.6], [-29.6, -0.6, -28.4, 14, 6.6, -0.3], [-14, 5.6, -8.4, 19.4, 7, -0.8], [-22.2, 2, -20.8, 10.4, 4.6], // 小さい 歯は あとから（となりの 歯ぐきに 半分 かくれた）
    [-62, 38.4, -69.4, 22.4, 7.4, 0.8], [-53.4, 37, -55, 27, 5, 0.3], [-46, 35.6, -47.6, 19.4, 7, 0.3], [-38, 36, -37.4, 28.6, 4.8], [-30.4, 36, -28.6, 20.4, 6.8, -0.4], [-22.4, 38, -21.8, 29, 4.8], [-14, 38.6, -7.6, 22, 7.2, 0.7],
  ],
  back: [
    { to: [0, -1], at: [[-44.4, 10.4, 5.4, 4.8], [-38.4, 11, 6, 5.4], [-32, 11.2, 5.6, 5]] }, // 上あごの まんなか
    { to: [0.75, -0.66], at: [[-11.6, 16.4, 5.8, 5.2], [-6.4, 20.6, 6.2, 5.6], [-1.2, 25.4, 6.4, 5.8], [3.4, 30.6, 5.8, 5.4]] }, // 上あごの 左右
    { to: [-0.8, -0.6], at: [[-69, 21.6, 5, 5], [-64.6, 16.6, 5, 5]] },
    { to: [0.25, 0.97], at: [[-20, 29.4, 5.6, 4.8], [-14.2, 30.8, 6.4, 5.4], [-7.8, 32.8, 7, 6], [-0.8, 35.8, 7.4, 6.4], [6.2, 39.4, 7.2, 6]] }, // 下の おくば: 手前の れつと むこうの れつ
    { to: [-0.3, 0.95], at: [[-55.6, 29.6, 5, 4.2], [-60.8, 31.6, 6, 5], [-66.8, 35, 6.4, 5.4]] },
  ],
  eyes: [
    { x: -66.4, y: -25, r: 5.6, sq: 0.58, look: [-0.4, 0.8], lid: [[-73, -32], [-69, -30.2], [-65.6, -28], [-62, -25.2], [-59, -22.8]] },
    { x: -1, y: -24.4, r: 6.6, sq: 0.96, look: [-1, 1], lid: [[-12, -23.6], [-7, -25.4], [-1, -27.4], [5, -28.8], [11, -30]] },
  ],
  pits: [[-51, -23, 1], [-20, -13.6, 1.1], [-12, -11.4, 0.7], [-4, -7.6, 0.8], [5, -2, 0.7], [-58, -14, 0.7], [-64, -8, 0.7], [-41, -28, 0.6], [-30, -26, 0.7], [16, -34.4, 0.7], [27, -35.1, 0.7]],
  scars: [[[13, -4], [21, -9.6], [30, -13]], [[21, 12], [29, 9], [38, 9.6]], [[-47, -49.4], [-41, -46.6], [-36, -41.9]], [[-47, 58], [-39, 55.6], [-31, 55]], [[-81, 9], [-78, 2], [-74, -3]]],
};
// 口の 中の 皮: 上あごの うすい ももいろの 土手（大西洋の 02・03。ないと、まんなかの おくばが くらやみに ういて 見えた）と、
// 口の かどの 内がわの ひだ（上あごから 下あごへ はる 皮。大西洋の 03）
function lining(ctx) {
  shape(ctx, [[-60, 2], [-59, 13], [-52, 15], [-45, 15.6], [-38, 16.2], [-31, 15.8], [-24, 15.4], [-17, 16.6], [-12, 14], [-20, 0]], vgrad(ctx, 3, 16.6, ['#8a4c42', '#75392f', '#47201b']), 'rgba(18,6,5,0.7)', 0.8);
  for (const [a, b, w] of [[-74, -72, 1.6], [-70, -68, 1.2], [17, 14, 1.7], [12, 9.6, 1.3], [7, 5.4, 1]]) {
    const m = (a + b) / 2 + Math.sign(a + 30) * 1.6;
    stroke(ctx, [[a, 28], [m, 34], [b, 43]], 'rgba(16,6,5,0.6)', w);
    stroke(ctx, [[a - 1, 28], [m - 1, 34], [b - 1, 43]], 'rgba(160,96,78,0.4)', w * 0.7);
  }
}
const FACE_FINS = [
  [[[-68, 58], [-77, 48], [-82, 37], [-82, 26]], [[-74, 72], [-86, 71], [-96, 64.6], [-103.6, 54], [-107, 41], [-106, 28], [-100, 18], [-91, 12]]],
  [[[50, 18], [55, 30], [52, 44], [42, 56]], [[78, -8], [92, -5], [103, 4], [109.6, 17], [110.4, 32], [105, 48], [93, 61], [77, 69], [59, 71]]],
];
// 顔の うしろの からだ: 右へ ふくらんで から おくへ まわり、しっぽの 先まで だんだん 細く 小さく なる（07・大西洋の 07）。
// すぐ 上で 切ると、大きな 頭に しっぽだけ つけた ように 見えた
const BACK = [[24, 6, 54], [50, -2, 47], [78, -5, 40.6], [106, -11, 34], [129, -25, 27.4], [141, -44, 21.6], [142, -63, 16.8], [137, -80, 12.8], [135, -95, 9.4], [140, -107, 6.6], [151, -115, 3.9]];
const back = () => once('back', () => tube(BACK, 61));
const turned = () => once('turned', () => {
  const past = (L) => L.filter((p) => p[0] > 50);
  return [...FACE.edge, ...past(back().Q), ...past(back().L).reverse()];
});
const BACK_BLOTS = [[0.33, 0.46, 0.03, 0.2], [0.42, 0.44, 0.03, 0.24], [0.51, 0.42, 0.028, 0.28], [0.6, 0.4, 0.025, 0.3], [0.68, 0.38, 0.022, 0.32], [0.755, 0.34, 0.019, 0.34], [0.825, 0.3, 0.016, 0.34], [0.89, 0.26, 0.013, 0.34], [0.38, -0.1, 0.028, 0.18], [0.47, -0.14, 0.026, 0.2], [0.56, -0.16, 0.024, 0.2]];
const turnedMap = () => once('turnedMap', () => {
  const W = turned();
  const M = relief([-90, -122, 165, 69], 0.9);
  M.on = M.fill(W, 1.4);
  M.fill([[72, 20], [90, 4], [104, 20], [104, 44], [80, 62], [60, 62]], 0, M.on, 0); // 胸びれの うらは 計算しない
  roundBody(M, back(), 40);
  const R = [...FACE.edge, [120, 50], [120, -60]];
  M.dome(R, ...FACE.dome, (x) => 1 - smooth(48, 72, x));
  flesh(M, FACE);
  M.ok = M.fill(FACE.mouth, 0.4, M.fill(W), 0);
  M.fill([[56, 18], ...FACE_FINS[1][1], [44, 58]], 0, M.ok, 0);
  bare(M, FACE);
  return M.sheet((c, x, y, l, q) => {
    hide(M, c, x, y, l, q, 0.6);
    if (x > 50) {
      dim(c, 1 - 0.42 * smooth(52, 68, x));
      blotch(M, c, x, y, l, q, BACK_BLOTS, 0.85 * smooth(60, 70, x));
    }
  });
});

wolffish.alt = {
  box: [-109, -129, 171, 74],
  draw(ctx) {
    const W = turned();
    fin(ctx, sail('faceAnal', back(), { t0: 0.3, t1: 0.965, side: -1, v: 0.86, lean: 0.4, rays: 44, tone: () => 0.5, high: (k) => mix(12, 5, k) * Math.min(1, (1 - k) * 6 + 0.12) }));
    fin(ctx, sail('faceDorsal', back(), { t0: 0.02, t1: 0.965, side: 1, v: 0.86, lean: 0.3, rays: 66, tone: (k) => 0.75 - 0.2 * k, high: (k) => mix(24, 6, k) * smooth(0, 0.22, k) * Math.min(1, (1 - k) * 6 + 0.12) }));
    fin(ctx, finShape('faceFar', ...FACE_FINS[0], { rays: 17, round: 0.5, bow: -0.05, tone: () => 0.75 }));
    paint(ctx, turnedMap, W);
    stroke(ctx, [...W, W[0]], EDGE, 0.8);
    fin(ctx, finShape('faceTail', [[147.4, -117.6], [149.4, -116.2], [150.8, -114.4], [151.6, -112.4], [151.8, -110.6]], [[157.4, -125.4], [163, -125], [167, -121.6], [168.4, -115.4], [166, -109.6], [160, -106.6]], { rays: 9, round: 0.5, tone: () => 0.55 }));
    fleshyRoot(ctx, 148.6, -113.2, 5.2, 4.6, 0.6);
    mouth(ctx, FACE);
    pits(ctx, FACE.pits);
    FACE.eyes.forEach((e) => eye(ctx, e));
    fin(ctx, finShape('faceNear', ...FACE_FINS[1], { rays: 19, round: 0.5, bow: 0.05, tone: (k) => 0.9 - 0.25 * k }));
    fleshyRoot(ctx, 54, 37, 14, 20, 0.8);
    flecks(ctx, 'faceFlecks', () => [[turnedMap(), 8400, turnedMap().ok]]);
  },
  marks: [[0, -30, -49, -1]],
};
