// catalog/fresh11.js — たんすいの ずかん画（v0.50.0 で 足す 分 その1: ランチュウ・デメキン・ディスカス・ベタ・ソードテール）
// なかま（GROUPS）と タブ（ORDERS）は fresh.js。描く 部品は うみの sea.js（fish・fin・eye）。
// きまり（fresh2.js〜fresh10.js と 同じ）: 真横・左むき、ひれを ひろげ、口は とじる。りんかくは 種類ごとに せなかと おなかの 点を 手で 決める（ほかの 種類の 色ちがいに しない）。
// 5種とも まず かげ（シルエット）で 分かれる ように した:
//   ランチュウ＝なにも はえて いない まるい せなか・でこぼこの あたま・みじかい おびれ／
//   デメキン＝かおの 前へ とびでる 2つの 目・たかい せびれ・たれさがる 長い おびれ／
//   ディスカス＝まるい 円ばん（ひくい ひれが ぐるりと ふちどる）・小さい おびれ／
//   ベタ＝ほそい からだに はなれた 3まいの 大きな ひれ・のどの 下の 2本の リボン／
//   ソードテール＝ほそい からだ・まるい おびれの 下から まっすぐ のびる 1本の つるぎ
// もと（組み方だけ）: ランチュウ・デメキン＝キンギョ（fresh5.js）、ディスカス＝エンゼルフィッシュ（fresh6.js）、ベタ・ソードテール＝グッピー（fresh6.js）。
// 比率は 文の 資料（品評会の きまり・飼育の 資料・分類の 記さい）から 決めた。写真の サイトは この 作業の ときに 開けなかったので、写真とは 見くらべて いない。

import { PI, ell, shape, stroke, disc, oval, within, trace, vgrad, hgrad, lgrad, rgrad, seeded, resample, ribbon } from '../draw.js';
import { mirrorY, fin, eye, fish, volume } from './sea.js';

// ---------- 部品（この ファイルだけ。handBody・scaleNet は fresh10.js と 同じ 作り） ----------

// 手で 決めた りんかく。top = 口先 → おの つけね（せなか）、bot = おの つけね → あご（おなか）、gill = えらぶたの うしろの ふち
function handBody(T) {
  const g = T.gill;
  const head = [...T.top.filter(([x]) => x < g[0][0]), ...g, ...T.bot.filter(([x]) => x < g[g.length - 1][0])];
  return { body: [...T.top, ...T.bot], head };
}

// うろこ（2だんの 弧）。r と a で あみの めの つながり方を 決める（みじかい 弧だけだと かっこ「 ) 」が ならんで 見える）
function scaleNet(ctx, clip, { size = 3, r = 0.68, a = 1.28, color, light, box, width = 0.45 }) {
  const [x0, y0, x1, y1] = box;
  const pass = (dx, rr, da, style, w) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = w;
    ctx.beginPath();
    let row = 0;
    for (let y = y0; y <= y1; y += size * 0.78) {
      for (let x = x0 + (row % 2 ? size / 2 : 0); x <= x1; x += size) {
        ctx.moveTo(x + dx + rr * Math.cos(-da), y + rr * Math.sin(-da));
        ctx.arc(x + dx, y, rr, -da, da);
      }
      row++;
    }
    ctx.stroke();
  };
  within(ctx, clip, () => {
    if (light) pass(-size * 0.2, size * r * 0.9, a * 0.74, light, width * 1.5);
    pass(0, size * r, a, color, width);
  });
}

// 同じ 色・同じ 太さの 線を 1回で まとめて 引く（1本ずつ 引くより ずっと はやい。ひれの すじや もようは 数が 多い）
function lines(ctx, list, color, width) {
  ctx.beginPath();
  for (const l of list) trace(ctx, l, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// 先が 細く なる 線を まとめて ぬる。list = [[点の ならび, 太さ, はじめの 細り(0〜1。省くと 1), おわりの 細り], …]、extra = まわりに 足す ふち
// （同じ 太さで 丸い はしの 線を ならべると、はりがねの きれはしを はりつけた ように 見えた）
function tapers(ctx, list, color, extra = 0) {
  ctx.beginPath();
  for (const [l, w, a = 1, b = 1] of list) {
    const n = l.length - 1;
    const [L, R] = [[], []];
    l.forEach(([x, y], i) => {
      const [p, q] = [l[Math.max(0, i - 1)], l[Math.min(n, i + 1)]];
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const t = i / n;
      const k = Math.min(1, a ? 1 - a + (a * t) / 0.22 : 1, b ? 1 - b + (b * (1 - t)) / 0.22 : 1);
      const h = (w * k + extra) / 2;
      L.push([x - ((q[1] - p[1]) / d) * h, y + ((q[0] - p[0]) / d) * h]);
      R.push([x + ((q[1] - p[1]) / d) * h, y - ((q[0] - p[0]) / d) * h]);
    });
    trace(ctx, [...L, ...R.reverse()], true);
  }
  ctx.fillStyle = color;
  ctx.fill();
}

// 長い ひれ（デメキン・ベタの おびれ など）の 面。まわりの 4本の 線（base = つけね、tip = ふち、front・back = 前と うしろの ふち。
// front・back は つけね→ふち）から、中の 点を at(u, t) で 出す（u = 前→うしろ、t = つけね→ふち）。
// すじを まっすぐな 線で 引くと、たれさがる ひれが かたい うちわに 見えるので、すじも ふちと いっしょに まがる ように する
function sail({ base, tip, front, back }) {
  const N = 25;
  const [B, T, F, K] = [base, tip, front, back].map((l) => resample(l, N));
  const on = (L, v) => {
    const x = Math.max(0, Math.min(1, v)) * (N - 1);
    const i = Math.min(N - 2, Math.floor(x));
    return [L[i][0] + (L[i + 1][0] - L[i][0]) * (x - i), L[i][1] + (L[i + 1][1] - L[i][1]) * (x - i)];
  };
  return (u, t) => {
    const [b, p, f, k] = [on(B, u), on(T, u), on(F, t), on(K, t)];
    return [0, 1].map((i) => (1 - u) * f[i] + u * k[i] + (1 - t) * b[i] + t * p[i]
      - ((1 - u) * (1 - t) * B[0][i] + u * (1 - t) * B[N - 1][i] + (1 - u) * t * T[0][i] + u * t * T[N - 1][i]));
  };
}

// 長い ひれを 描く。wave = ふちの なみの 大きさ、waves = なみの 数、folds = ひだ [[u, はば, こさ], …]（つけねで 細く ふちで ひろい かげと、となりの 光）、
// stops = つけね→ふちの 色。返り値は りんかく（中に もようを 足す ため）
function veil(ctx, S, { stops, edge, ray, light = 'rgba(255,255,255,0.12)', n = 16, wave = 1.4, waves = 5, seed = 1, folds = [], width = 0.6 }) {
  const at = sail(S);
  const r = seeded(seed);
  const ph = r() * 6;
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push(i > 9 ? at(0.012, 0.985) : i ? at(0, i / 10) : [...at(0, 0), 1]); // つけねの 両はしは 角（まるく つなぐと からだの 外へ とげの ように はみだす）
  // ふちの なみは ゆるく、大きさを ふぞろいに（同じ なみを ならべると レースの かざりに、こまかい なみは やぶれた ひれに 見えた）
  const M = 40;
  for (let i = 3; i < M - 2; i++) {
    const u = i / M;
    const k = wave * (Math.sin(u * waves * PI * 1.3 + ph) * 0.65 + Math.sin(u * waves * PI * 2.1 + ph * 2) * 0.35) * Math.sin(u * PI) ** 1.3;
    const [e, i1] = [at(u, 1), at(u, 0.95)];
    const d = Math.hypot(e[0] - i1[0], e[1] - i1[1]) || 1;
    pts.push(e.map((v, j) => v + ((v - i1[j]) / d) * k * 0.62));
  }
  for (let i = 10; i >= 0; i--) pts.push(i > 9 ? at(0.988, 0.985) : i ? at(1, i / 10) : [...at(1, 0), 1]);
  const c = at(0.5, 0);
  const far = Math.max(...pts.map(([x, y]) => Math.hypot(x - c[0], y - c[1])));
  shape(ctx, pts, rgrad(ctx, c[0], c[1], far, stops), null);
  const line = (u, t0 = 0, t1 = 1) => {
    const l = [];
    for (let i = 0; i <= 8; i++) l.push(at(u, t0 + ((t1 - t0) * i) / 8));
    return l;
  };
  within(ctx, pts, () => {
    const span = Math.hypot(at(1, 1)[0] - at(0, 1)[0], at(1, 1)[1] - at(0, 1)[1]) || 1;
    const wedge = (u, du, t0) => [...line(u - du, t0, 1.05), ...line(u + du, t0 + 0.1, 1.05).reverse()];
    for (const [u, w, a] of folds) {
      const du = w / span / 2;
      for (const k of [1, 0.55]) shape(ctx, wedge(u, du * k, 0.02), `rgba(0,0,0,${a})`, null);
      shape(ctx, wedge(u + du * 1.3, du * 0.4, 0.06), light, null);
    }
    const stems = [];
    const tips = [];
    for (let i = 0; i <= n; i++) {
      const u = Math.min(0.995, Math.max(0.005, (i + (i % n ? (r() - 0.5) * 0.3 : 0)) / n));
      stems.push(line(u, 0, 0.6));
      // やわらかい すじは 先で 2つに 分かれる
      for (const d of [-0.2, 0.2]) tips.push([at(u, 0.6), at(u + (d * 0.6) / n, 0.8), at(u + d / n, 1)]);
    }
    lines(ctx, stems, ray, 0.55);
    lines(ctx, tips, ray, 0.38);
  });
  shape(ctx, pts, null, edge, width);
  return pts;
}

// おの つけねと おびれの さかいを とかす: さかいを またぐ 形 pts に、x0→x1 で うかんで きえる 色を かさね、すじを とおす
// （からだの はしの 線が そのまま 見えると、おびれを はりつけた・さしこんだ ように 見えた）
function melt(ctx, pts, x0, x1, rgb, rays, ray) {
  within(ctx, pts, () => {
    ctx.fillStyle = hgrad(ctx, x0, x1, [0, 0.6, 1, 1, 0.55, 0].map((a) => `rgba(${rgb},${a})`));
    ctx.fillRect(x0, -60, x1 - x0, 120);
  });
  tapers(ctx, rays.map((l) => [l, 0.6]), ray);
}

// ---------- ランチュウ ----------
// 15〜20cm。キンギョの ひんしゅ。まず かげだけで 分かる 形を 決め、そのあとで 光・うろこ・色を のせた（あたまと からだを べつの 部品に すると、
// おめんを かぶった コイに 見えた ため、りんかくは 1本、うろこも こぶも その 中で とけて つながる）。
//   ・せなか: なにも はえて いない 1つの 弧。まんなかの すこし うしろから 急に 下がり、おの つけねは 太いまま 下を むく
//   ・あたま: はなの さきは ひらたく、ほおも あごも はった 四角い かお。こぶは あたまの 上が いちばん 高く、くびで 消える
//   ・おびれ: 下を むいた つけねから 上へ はねる 短い 2まい 1くみ
// 比率: からだの 高さ ÷ 口先から おの つけね = 0.55、おびれ ÷ 同じ 長さ = 0.27、あたま（口先から えらぶたの うしろ） ÷ 同じ 長さ = 0.33
const RAN = (() => {
  const r = seeded(77);
  const mix = (a, b, t) => a + (b - a) * t;
  // りんかくの もと。口の みぞ → はなさき → あたま → せなか → おの つけね ／ つけねの 下 → おなか → あご
  const top0 = [[-52.6, 5.4], [-53.8, 4.8], [-54.5, 3.2], [-54.4, 1], [-54.2, -1.6], [-53.8, -5], [-52.8, -10], [-50.4, -15.8], [-45.6, -20.8], [-39, -23.8], [-32, -24.8], [-25, -25], [-17, -26], [-8, -27.2], [1, -27.5], [10, -26.4], [18, -23.8], [25, -19.8], [31.6, -14.6], [37, -8.8], [41.6, -4], [46, -1.4]];
  const bot0 = [[41.6, 18.2], [35.6, 19.6], [28.6, 22.4], [20, 24.8], [10, 26], [-1, 26.2], [-12, 25.7], [-22, 24.4], [-31, 22.4], [-39, 20.2], [-45, 17.4], [-49.6, 13.8], [-52.2, 10.4], [-53.3, 8.2], [-53.3, 6.6]];
  const outer = [];
  // こぶの でこぼこを りんかくに たす。はばも 高さも ふぞろい（同じ 山を ならべると レースの ふちに 見える）
  const lump = (L, amp) => {
    const n = 240;
    const P = resample(L, n);
    let [next, w, h, s0, s] = [0, 1, 0, 0, 0];
    // なめらかな せなか・おなかは 点を まばらに（りんかくの 点が 多いと、切りぬきに 時間が かかる）
    return P.map((p, i) => {
      if (i) s += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
      const k0 = amp(p[0], p[1]);
      if (s >= next) {
        [s0, w, h] = [next, 2.4 + r() ** 1.6 * 6.4, r() < 0.2 ? 0.12 : 0.4 + r() * 0.6];
        next = s0 + w;
        if (k0 > 0.2) outer.push([s0 + w / 2, w, k0, L]);
      }
      const [a, b] = [P[Math.max(0, i - 1)], P[Math.min(n - 1, i + 1)]];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      for (const o of outer) if (o[3] === L && !o[4] && s >= o[0]) o[4] = [p[0] - ((b[1] - a[1]) / d) * o[1] * 0.3, p[1] + ((b[0] - a[0]) / d) * o[1] * 0.3];
      const k = Math.sin((PI * (s - s0)) / w) ** 0.9 * h * Math.min(1, w / 5) * k0;
      return [p[0] + ((b[1] - a[1]) / d) * k, p[1] - ((b[0] - a[0]) / d) * k, k0];
    }).filter(([x, , k0], i) => i % (k0 > 0.05 || x < -46 ? 2 : x > 36 ? 4 : 8) === 0 || i === n - 1).map(([x, y], i, l) => (x > 0 && (i === 0 || i === l.length - 1) ? [x, y, 1] : [x, y])); // おの つけねの はしは 角（まるく つなぐと からだの 外へ ふくらむ）
  };
  const top = lump(top0, (x, y) => (y > -2 ? 0 : x < -52 ? 0.5 : x < -32 ? 1.6 : Math.max(0, 1.6 * (1 - (x + 32) / 11))));
  const bot = lump(bot0, (x) => (x > -28 || x < -50.6 ? 0 : 1.35 * Math.min(1, (-28 - x) / 6)));

  // うろこの あみ: せなかの 線と おなかの 線の あいだを、からだの まるみに そって わける（ふちに 近い 列ほど つまる＝まるい からだに 見える）。
  // 1まいの 大きさは その 場所の からだの 高さで 決まり、おの つけねへ むかって 小さく なる
  const T = resample(top0.filter(([x, y]) => x > -32 && y < 3), 90);
  const B = resample([[-31, 22.4], ...bot0.filter(([x]) => x > -30).reverse()], 90);
  const at = (u, v) => {
    const i = Math.max(0, Math.min(88.999, u * 89));
    const [j, f] = [Math.floor(i), i % 1];
    const w = mix(v, 0.5 - 0.5 * Math.cos(PI * v), 0.55);
    const [a, b] = [T, B].map((Q) => [mix(Q[j][0], Q[j + 1][0], f), mix(Q[j][1], Q[j + 1][1], f)]);
    return [mix(a[0], b[0], w) + (1 - (2 * w - 1) ** 2) * mix(5, 0.6, u), mix(a[1], b[1], w)];
  };
  const M = 11;
  const scales = [];
  for (let u = 0, c = 0; u < 0.985; c++) {
    const H = at(u, 1)[1] - at(u, 0)[1];
    for (let k = 0; k <= M; k++) {
      const v = (k + (c % 2 ? 0.5 : 0)) / M;
      if (v > 1) continue;
      const [p, q, n0, n1] = [at(u, v), at(Math.min(1, u + 0.03), v), at(u, Math.max(0, v - 0.5 / M)), at(u, Math.min(1, v + 0.5 / M))];
      const h = Math.max(0.9, Math.hypot(n1[0] - n0[0], n1[1] - n0[1]) * (v < 0.04 || v > 0.96 ? 1 : 0.5) + 0.12);
      scales.push({ x: p[0], y: p[1], h, len: H * 0.081, rot: Math.atan2(q[1] - p[1], q[0] - p[0]), u, v, a: r(), b: r(), row: k });
    }
    u += (H * 0.052) / 74;
  }
  scales.reverse(); // うしろから 前へ（前の うろこが うしろの うろこに かさなる）

  // こぶの つぶ。Z = その 場所の こぶの つよさ（あたまの 上・ほおと えらぶた・口の わき の 3つの 山）。つぶの 大きさも こさも Z で 決めるので、
  // くびと かたでは 小さく うすく なって、うろこの あいだへ 消える（ふちの 線で 切ると かぶりものに 見えた）
  const hill = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) * 1.1);
  const Z = (x, y) => Math.min(1, 1.25 * hill(x, y, -39, -18, 15, 8.4) + 1.1 * hill(x, y, -34, 9.6, 10, 9.4) + 0.95 * hill(x, y, -51, -1.6, 4.6, 4.4) + 0.8 * hill(x, y, -47, 12, 5, 3.6) + 0.42 * hill(x, y, -28, -5, 6, 9) + 0.34 * hill(x, y, -44, -8, 8, 4) + 0.36 * hill(x, y, -20, -17, 9, 9));
  // からだの 外に つぶを つくらない
  const inside = (x, y, m) => {
    let hit = false;
    const P = [...top, ...bot];
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) hit = !hit;
    return hit && !P.some(([a, b]) => Math.hypot(a - x, b - y) < m);
  };
  // 大きい ふくらみを 先に おき、すきまを 小さい もので うめる（同じ 大きさの 玉を ならべると、イクラや ラズベリーに 見えた）
  const grains = [];
  for (const [, w, k, , p] of outer) if (p && w > 2.6) grains.push([p[0], p[1], Math.min(2.7, w * 0.5), Math.min(1, k)]);
  for (const [n, q0, q1, min] of [[700, 2.3, 3.4, 0.62], [1300, 1.5, 2.3, 0.3], [700, 0.9, 1.4, 0.13]]) {
    for (let i = 0; i < n; i++) {
      const [x, y] = [-55 + r() * 46, -26 + r() * 50];
      const z = Z(x, y);
      const q = mix(q0, q1, r()) * (x < -46.5 ? 0.72 : 1);
      if (z < min || !inside(x, y, q * 0.6) || Math.hypot((x + 43.4) / 1.05, y + 1.8) < 3.6 + q * 0.8 || (x < -48.4 && y > 1.6 && y < 9.6)) continue;
      if (grains.some(([a, b, c]) => Math.hypot(a - x, b - y) < (q + c) * (z > 0.5 ? 0.64 : 0.74))) continue;
      grains.push([x, y, q, z]);
    }
  }
  return { top, bot, body: [...top, ...bot], scales, grains: grains.map(([x, y, q, z]) => ({ x, y, q, z, k: r(), e: 0.68 + r() * 0.3, rot: r() * PI })) };
})();
// せなか → おなかの 色（v = 0〜1）。さかいは うろこ 1まいごとに ずらして つかう
const RAN_TONE = [[0, 176, 34, 8], [0.14, 206, 48, 12], [0.32, 228, 76, 24], [0.48, 240, 104, 42], [0.6, 247, 142, 82], [0.69, 252, 198, 164], [0.78, 255, 236, 224], [0.88, 255, 248, 242], [1, 250, 234, 226]];
const ranTone = (v, k = 1, a = 1) => {
  const t = Math.max(0, Math.min(1, v));
  const i = Math.max(1, RAN_TONE.findIndex(([p]) => p >= t));
  const [p, q] = [RAN_TONE[i - 1], RAN_TONE[i]];
  const f = (t - p[0]) / (q[0] - p[0]);
  return `rgba(${[1, 2, 3].map((j) => Math.round(Math.min(255, (p[j] + (q[j] - p[j]) * f) * k))).join(',')},${a})`;
};
// うろこと こぶの 色は 1回だけ 計算して おく。edge = からだの ふちに かかる もの（ここだけ 切りぬきの 中で ぬる。ぜんぶを 切りぬくと 時間が 2ばい かかった）
const RAN_PAINT = (() => {
  const out = { scales: [], rims: [[], [], [], [], [], [], [], []], glints: [], pores: [], folds: [[], []], grains: [] };
  for (const s of RAN.scales) {
    if (Math.hypot(s.x + 50, s.y + 1) < (s.y > -8 ? 29.6 : 27)) continue; // えらぶたの 上には うろこが ない
    const fade = Math.min(1, (1 - s.u) / 0.09);
    // 赤と 白の さかい: うろこ 1まいごとの ゆれ ＋ 大きな うねり。おの つけねは 下まで 赤く して おびれへ つなぐ
    // （はらびれ・しりびれの つけねの まわりにも 赤い うろこを ちらす。ひれだけ 赤いと、おなかの 下へ さしこんだ ように 見えた）
    const near = (x, y, r1) => Math.max(0, 1 - Math.hypot(s.x - x, (s.y - y) * 1.5) / r1);
    // おの つけねでは どの 列も おびれの 赤に そろう
    const root = Math.max(0, (s.u - 0.8) / 0.2) ** 1.3;
    const t = root * 0.31 + (1 - root) * (s.v + (s.a - 0.5) * (s.v < 0.46 ? 0.05 : 0.17) + 0.05 * Math.sin(s.u * 9 + 0.6) + 0.035 * Math.sin(s.u * 23) + 0.2 * near(12, 10, 9) + 0.14 * near(-9, 9, 6) - 0.13 * near(0, 14, 9) - 0.42 * Math.max(0, (s.u - 0.72) / 0.28) ** 1.4 - 0.42 * near(-2, 27, 11) - 0.3 * near(31, 21, 10));
    const [c, d] = [Math.cos(s.rot), Math.sin(s.rot)];
    const [x, y, L, H] = [s.x - c * s.len * 0.35, s.y - d * s.len * 0.35, s.len, s.h * 1.16];
    // からだの まるみの 光は うろこの 明るさで だす（上に 白い 帯を ひくと、ビニールの ように 光った）
    const sun = Math.exp(-(((s.v - 0.27) / 0.15) ** 2)) * Math.min(1, s.u / 0.3);
    const k = ((s.v > 0.46 ? 1 : 0.97) + s.b * 0.04 + sun * 0.09) * (1 - 0.08 * Math.max(0, 1 - s.v / 0.13) * (1 - root)) * (1 - 0.05 * Math.max(0, (s.v - 0.88) / 0.12));
    // 金ぞくの つや: うろこの うしろよりに ぼけた 光。つよさは 1まいずつ まちまち
    const lit = Math.min(1, sun * (0.42 + s.a * s.b * 0.8) + 0.12 * s.b) * fade;
    const S = { x, y, L, H, rot: s.rot, edge: s.v < 0.1 || s.v > 0.9 };
    if (lit > 0.2) {
      S.line = [x - c * L * 0.2, y - d * L * 0.2, x + c * L, y + d * L];
      S.stops = [[0, ranTone(t - 0.04, k * 0.86)], [0.78, ranTone(t + 0.05 + lit * 0.15 * (t < 0.6 ? 1 : 0.4), k * (1 + lit * 0.1))], [1, ranTone(t + 0.02, k * 0.96)]];
    } else S.color = ranTone(t + 0.01, k * (1 - 0.02 * fade));
    out.scales.push(S);
    // ふちの 弧は まん中が 太く 両はしが きえる 細い 三日月（同じ 太さの 線だと となりの うろこへ かぎの ように はみだした）。まっすぐな 線で つなぐ（ずっと はやい）
    const arc = (off, w, k = 1) => [...[-1.02, -0.62, -0.21, 0.21, 0.62, 1.02].map((a) => [a, 1]), ...[0.62, 0.21, -0.21, -0.62].map((a) => [a, -1])].map(([a, m]) => {
      const h = off + (Math.abs(a) > 1 ? 0 : (m * w * (1 - 0.3 * Math.abs(a))) / 2);
      const [p, q] = [L * Math.cos(a * k) + h, H * Math.sin(a * k)];
      return [x + c * p - d * q, y + d * p + c * q];
    });
    if (fade > 0.3) out.rims[S.edge ? (s.v < 0.5 ? 4 : 5) : t > 0.68 ? 2 : fade < 0.75 ? 1 : 0].push(arc(0, 0.38));
    if (!S.edge && s.u < 0.74 && s.v < 0.66 && t < 0.68) out.rims[3].push(arc(0.4, 1));
    // 側線（からだの まんなかに ならぶ 小さな あなの すじ）
    if (s.row === 5 && s.v < 0.47 && s.u > 0.06 && s.u < 0.95) out.pores.push([[x + c * L * 0.34, y + d * L * 0.34], [x + c * L * 0.8, y + d * L * 0.8]]);
    const on = (p, q) => [x + c * p * L - d * q * H, y + d * p * L + c * q * H];
    if (!S.edge && fade === 1) {
      // うろこの うすい ふち（すきとおった はし）と、ほうしゃの すじ
      if (t < 0.7) out.rims[6].push(arc(-0.34, 0.4, 0.7));
      if (s.u < 0.66 && t < 0.66) for (const a of [-0.5, 0, 0.5]) out.rims[7].push([on(0.34, a * 0.4), on(0.8, a)]);
    }
    // ぬれた つや: せなかの 肩に そって、うろこ 1まいずつの 短い 光が とぎれとぎれに ならぶ（つづけて 引くと ビニールに 見えた）
    const wet = Math.exp(-(((s.v - 0.2) / 0.1) ** 2)) * Math.min(1, s.u / 0.12) * Math.min(1, (0.95 - s.u) / 0.2) * Math.max(0, 0.62 + 0.5 * Math.sin(s.u * 19 + 1) + (s.b - 0.5) * 0.9);
    if (wet > 0.3) out.glints.push([[-0.62, -0.4, -0.15, 0.1, 0.3].map((q) => on(0.84 - q * q * 0.5, q)), Math.min(1, wet) * L * 0.24]);
  }
  for (const { x, y, q, z, k, e, rot } of RAN.grains) {
    const up = Math.max(0, Math.min(1, (y + 24) / 46));
    const col = [243 + 9 * up + k * 3, 98 + 48 * up + k * 22, 52 + 46 * up + k * 20].map(Math.round).join(',');
    out.grains.push({
      x: x - q * 0.1, y: y - q * 0.14, q: q * 1.12, e, rot, edge: RAN.body.some(([a, b]) => Math.hypot(a - x, b - y) < q * 1.5),
      stops: [0.92, 0.8, 0.5, 0.16, 0].map((a) => `rgba(${col},${a * Math.min(1, 0.25 + z * 0.75)})`),
    });
    // かげは 下がわの ひだだけ。ぐるりと まわすと 1つ1つが べつの 玉に 見えた
    const [c, d, a0] = [Math.cos(rot), Math.sin(rot), 0.95 + (k - 0.5) * 0.9];
    const wide = 0.75 + k * 0.5;
    const [w, L, R] = [q * 0.17 * Math.min(1, 0.4 + z), [], []];
    for (let i = 0; i < 7; i++) {
      const t = i / 3 - 1;
      const a = a0 + t * wide;
      const h = w * Math.sqrt(1 - t * t);
      for (const [l, m] of [[L, q * 0.97 + h], [R, q * 0.97 - h]]) {
        const [p, n] = [m * Math.cos(a - rot), m * e * Math.sin(a - rot)];
        l.push([x + c * p - d * n, y + d * p + c * n]);
      }
    }
    if (!out.grains[out.grains.length - 1].edge) out.folds[z > 0.62 ? 0 : 1].push([...L, ...R.reverse()]);
  }
  return out;
})();
// やわらかい ひれ: すじと すじの あいだを 1まいずつ ぬる。つけねの 赤が どこまで のびるかを すじごとに 変えるので、白い ふちが すじに そって ふぞろいに ぼける
// （ふちを 同じ はばで 白く ぬると、リボンや シールに 見えた）。形の 計算は 1回だけ（描く たびに 計算すると、ひれ 7まいで 時間の 半分を つかった）
function ranFinShape(S, { n, seed, white = 0.6, dim = 1, folds = [] }) {
  const sheet = sail(S);
  // ふちの ゆるい なみは 面の ほうに 入れて おく（すじも ひだも 同じ ふちで 止まるので、切りぬきが いらない＝はやい）
  const at = (u, t) => sheet(u, t * (1 - 0.012 * (1 + Math.sin(u * 41 + seed)) * Math.min(1, u * 12, (1 - u) * 12)));
  const r = seeded(seed);
  const side = (u) => [0, 1, 2, 3, 4].map((i) => at(u, i / 4));
  const corner = (p, i) => (i === 0 || i === 4 ? [...p, 1] : p);
  // むこうがわも 赤みを のこす（ぜんぶ 同じだけ くらくすると 白い ふちが よごれた 灰色に なる）
  const c = (a, b, d) => `rgb(${Math.round(a * (0.7 + dim * 0.3))},${Math.round(b * dim)},${Math.round(d * (dim - (dim < 1 ? 0.04 : 0)))})`;
  const F = {
    at, near: dim === 1, back: dim === 1 ? 'rgba(252,206,180,0.4)' : c(248, 196, 168), strips: [], rays: [], glow: [], tips: [], dark: [], light: [],
    pts: [...side(0).map((p, i) => (i ? p : [...p, 1])), ...Array.from({ length: 23 }, (_, i) => at((i + 1) / 24, 1)), ...side(1).reverse().map((p, i) => (i < 4 ? p : [...p, 1]))],
  };
  const [m0, m1] = [at(0.5, 0), at(0.5, 1)];
  F.dir = m1.map((v, i) => (v - m0[i]) / Math.hypot(m1[0] - m0[0], m1[1] - m0[1]));
  let w = white;
  // すじの あいだは ふぞろいに（同じ はばだと うちわの 骨に 見えた）
  const U = Array.from({ length: n + 1 }, (_, i) => (i % n ? (i + (r() - 0.5) * 0.5) / n : i / n));
  for (let i = 0; i < n; i++) {
    const [u0, u1] = [U[i], Math.min(1, U[i + 1] + 0.1 / n)];
    w = white + (w - white) * 0.4 + (r() - 0.5) * 0.24;
    const e = Math.max(0.2, Math.min(0.86, w));
    F.strips.push({
      line: [...at((u0 + u1) / 2, 0), ...at((u0 + u1) / 2, 1)],
      pts: [...side(u0).map(corner), at((u0 + u1) / 2, 1), ...side(u1).map(corner).reverse()],
      stops: [[0, c(214, 62, 20)], [e * 0.55, c(228, 80, 30)], [e, c(247, 150, 104)], [Math.min(0.97, e + 0.2), dim === 1 ? 'rgba(255,238,226,0.9)' : c(255, 238, 226)], [1, dim === 1 ? 'rgba(255,250,246,0.66)' : c(255, 246, 240)]],
    });
    if (!i) continue;
    // すじは つけねで 太く 先で 細い
    const ray = (o) => [...[0, 0.17, 0.34, 0.51, 0.68, 0.85].map((t) => [t, 1]), ...[0.68, 0.51, 0.34, 0.17, 0].map((t) => [t, -1])].map(([t, m]) => {
      const [x, y] = at(u0, t);
      const w = 0.27 * m * (1 - t) ** 0.6;
      return [x - F.dir[1] * w + o, y + F.dir[0] * w + o];
    });
    F.rays.push(ray(0));
    F.glow.push(ray(0.36));
    const s = 0.46 + r() * 0.18;
    for (const d of [-0.26, 0.26]) {
      F.tips.push([at(u0, s), at(u0 + (d * 0.6) / n, s + 0.18), at(u0 + d / n, 0.985)]);
      F.tips.push([at(u0 + (d * 0.72) / n, s + 0.26), at(u0 + (d * 0.5) / n, 0.985)]);
    }
  }
  // ひだ: つけねで 細く ふちで ひろい、やわらかい かげと 光
  for (const [u, w0, a] of folds) for (const m of [1, 0.6]) {
    const wedge = (a, b) => [...[0.12, 0.42, 0.7].map((t) => at(u + a * t, t)), ...[0, 0.33, 0.67, 1].map((k, i) => [...at(u + a + (b - a) * k, 0.985), i % 3 ? 0 : 1]), ...[0.7, 0.42, 0.12].map((t) => at(u + b * t, t))];
    F.dark.push([wedge(-w0 * m, w0 * m), `rgba(150,60,40,${a / 2})`]);
    F.light.push([wedge(w0 * (1.6 - m * 0.5), w0 * (1.6 + m * 0.5)), 'rgba(255,240,226,0.14)']);
  }
  return F;
}
// 小さい 形を まとめて まっすぐな 線で（この 大きさでは まるく 見え、まがった 線より ずっと はやい）。width が あれば 線、なければ ぬる。
// batch まいずつに わけるのは、1まいずつでも ぜんぶ いちどでも おそい ため
function ranPolys(ctx, list, color, width = 0, batch = 18) {
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'butt';
  for (let i = 0; i < list.length; i += batch) {
    ctx.beginPath();
    for (const l of list.slice(i, i + batch)) l.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (width) ctx.stroke();
    else ctx.fill();
  }
}
function ranFin(ctx, F) {
  shape(ctx, F.pts, F.back, null);
  for (const { line, pts, stops } of F.strips) {
    const g = ctx.createLinearGradient(...line);
    for (const [t, col] of stops) g.addColorStop(t, col);
    ranPolys(ctx, [pts], g);
  }
  for (const [pts, col] of [...F.dark, ...F.light]) shape(ctx, pts, col, null);
  if (F.near) ranPolys(ctx, F.glow, 'rgba(255,214,180,0.28)');
  ranPolys(ctx, F.rays, 'rgba(150,44,14,0.32)');
  ranPolys(ctx, F.tips, 'rgba(170,70,36,0.28)', 0.22, 60);
  // つけねは 線で とじない（からだから 生えて いる）
  stroke(ctx, F.pts, F.near ? 'rgba(168,84,56,0.75)' : 'rgba(150,80,60,0.6)', 0.3);
}
const RAN_FINS = {
  // むこうがわの ひれ（こい めに して おくに 見せる）
  farTail: ranFinShape({ base: [[43.4, -2], [43, 14]], front: [[43.4, -2], [47, -8.4], [51.4, -17], [57, -24.4]], back: [[43, 14], [51, 17], [58, 19], [65, 18]], tip: [[57, -24.4], [61.4, -26.4], [65, -24.4], [67, -18.6], [66, -11.6], [63.4, -4.6], [67, 1], [69.2, 7], [68.6, 13], [65, 18]] }, { n: 9, seed: 5, dim: 0.88, white: 0.62 }),
  farAnal: ranFinShape({ base: [[31, 20], [39, 17]], front: [[31, 20], [35, 26], [40.6, 30.6]], back: [[39, 17], [42.6, 21], [44.6, 25.4]], tip: [[40.6, 30.6], [44, 29], [44.6, 25.4]] }, { n: 4, seed: 9, dim: 0.86, white: 0.5 }),
  farPelvic: ranFinShape({ base: [[-1.6, 25], [7.4, 24]], front: [[-1.6, 25], [2.4, 30], [8, 34.6]], back: [[7.4, 24], [11.4, 27], [13.4, 31]], tip: [[8, 34.6], [12.4, 34], [13.4, 31]] }, { n: 4, seed: 13, dim: 0.86, white: 0.46 }),
  // 手前の しりびれ・はらびれ
  anal: ranFinShape({ base: [[26, 21.6], [37.6, 17.6]], front: [[26, 21.6], [30, 28], [36, 33.6]], back: [[37.6, 17.6], [40.6, 23], [42, 28.6]], tip: [[36, 33.6], [40.4, 32.8], [42, 28.6]] }, { n: 8, seed: 21, white: 0.52 }),
  pelvic: ranFinShape({ base: [[-7.6, 24.6], [4.4, 24.4]], front: [[-7.6, 24.6], [-5, 31.6], [0, 38.4]], back: [[4.4, 24.4], [8, 29], [9.4, 34.6]], tip: [[0, 38.4], [4.4, 38.8], [8, 37.4], [9.4, 34.6]] }, { n: 9, seed: 25, white: 0.5 }),
  // 手前の おびれ: 太い つけねの 高さ いっぱいから 生え、上の はしは 上へ はね、下の はしは 前へ まわりこむ。
  // 切れこみから むこうがわの 半分が のぞくので、2まい 1くみだと 分かる
  tail: ranFinShape({ base: [[42.4, -2.6], [42.6, 8], [38, 18]], front: [[42.4, -2.6], [45.8, -3], [49.6, -6.8], [55, -13.4], [61, -18]], back: [[38, 18], [43.6, 19.6], [49.4, 23.4], [55, 25]], tip: [[61, -18], [64.8, -17.6], [66.8, -12.6], [65.6, -6], [61.6, 0.6], [65.4, 5.4], [67, 11.6], [65.2, 18.6], [60.8, 23.6], [55, 25]] }, { n: 18, seed: 31, white: 0.6, folds: [[0.2, 0.07, 0.14], [0.47, 0.06, 0.22], [0.76, 0.08, 0.13]] }),
  pectoral: ranFinShape({ base: [[-20.6, 13], [-20.4, 16.2]], front: [[-20.6, 13], [-14, 11.4], [-6.6, 13.8]], back: [[-20.4, 16.2], [-16.8, 20.8], [-10.6, 24.4]], tip: [[-6.6, 13.8], [-3.6, 17.2], [-4.4, 22], [-10.6, 24.4]] }, { n: 9, seed: 41, white: 0.56 }),
};
// りんかくと おの つけねの すじも 1回だけ 計算して おく
const RAN_EDGE = (() => {
  // はらびれ・しりびれの つけねでは 線が 細く 消える（つづけて ひくと、ひれを 下から さしこんだ ように 見えた）
  const low = RAN.bot.filter(([x]) => x < 39.4);
  const run = (a, b) => resample(low.filter(([x]) => x >= a && x <= b), 40);
  return {
    low: [[run(4, 30), 0.42], [run(-60, -4), 0.42, 1, 0], [[low[0], [38, 18.9], [36, 19.5], [33.6, 20.4]], 0.4, 0]],
    back: [low[low.length - 1], ...RAN.top.filter(([x]) => x < 42.6)],
    root: Array.from({ length: 15 }, (_, i) => [[0.05, 0.16, 0.27, 0.38, 0.5].map((t) => RAN_FINS.tail.at((i + 1.1) / 17, t + (i % 3) * 0.035)), 0.5]),
  };
})();
const ranchu = {
  group: 'carp', level: 2, similar: ['telescopeGoldfish', 'koi', 'pearlscale', 'bubbleEye'],
  box: [-56, -29, 71, 40],
  draw(ctx) {
    const { body, top, bot } = RAN;
    const { scales, rims, glints, pores, folds, grains } = RAN_PAINT;
    for (const k of ['farTail', 'farAnal', 'farPelvic', 'anal', 'pelvic', 'tail']) ranFin(ctx, RAN_FINS[k]);
    const T = RAN_FINS.tail;
    // おの つけね → おびれ: うろこの 列が 消えて、すじに かわる
    // （からだの 中と おびれの 中を 同じ ぼかしで ぬる。1つの 形で またぐと、りんかくの 外へ はみだした）
    const root = () => {
      ctx.fillStyle = hgrad(ctx, 37, 54, [0, 0.14, 0.5, 0.72, 0.4, 0].map((a) => `rgba(222,72,26,${a})`));
      ctx.fillRect(37, -20, 17, 46);
    };
    within(ctx, T.pts, root);

    // --- からだ
    const base = vgrad(ctx, -27, 27, [0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.74, 0.86, 1].map((v) => ranTone(v)));
    shape(ctx, body, base, null);
    const scale = (S) => {
      ctx.beginPath();
      ctx.ellipse(S.x, S.y, S.L, S.H, S.rot, 0, PI * 2);
      if (S.stops) {
        const g = ctx.createLinearGradient(...S.line);
        for (const [t, col] of S.stops) g.addColorStop(t, col);
        ctx.fillStyle = g;
      } else ctx.fillStyle = S.color;
      ctx.fill();
    };
    within(ctx, body, () => {
      ctx.fillStyle = hgrad(ctx, 29, 40, ['rgba(222,72,26,0)', 'rgba(222,72,26,0.6)', 'rgb(222,72,26)']); // おの つけねは おなか がわも 赤く
      ctx.fillRect(29, -20, 20, 46);
      for (const S of scales) if (S.edge) scale(S);
    });
    for (const S of scales) if (!S.edge) scale(S);
    // うろこの ふち: うしろの うろこへ おちる 広い かげ → 細い 線
    ranPolys(ctx, rims[3], 'rgba(126,22,0,0.13)');
    ranPolys(ctx, rims[7], 'rgba(120,20,0,0.13)', 0.2);
    ranPolys(ctx, rims[6], 'rgba(255,226,196,0.3)');
    ranPolys(ctx, rims[0], 'rgba(126,22,0,0.46)');
    ranPolys(ctx, rims[1], 'rgba(126,22,0,0.26)');
    ranPolys(ctx, rims[2], 'rgba(196,130,104,0.36)');
    ranPolys(ctx, pores, 'rgba(110,20,0,0.2)', 0.36);
    tapers(ctx, glints, 'rgba(255,238,218,0.44)', 0.08);
    const soft = (l, w, a) => { for (let i = 1; i <= 3; i++) stroke(ctx, l, `rgba(130,16,0,${a / 3})`, (w * i) / 3); };
    const grain = ({ x, y, q, e, rot, stops }) => {
      ctx.beginPath();
      ctx.ellipse(x, y, q, q * e, rot, 0, PI * 2);
      ctx.fillStyle = rgrad(ctx, x - q * 0.25, y - q * 0.3, q, stops, x, y);
      ctx.fill();
    };
    // （からだの 形の 切りぬきは おそいので、ふちに かかる ものは なるべく 1回に まとめる）
    within(ctx, body, () => {
      ranPolys(ctx, rims[4], 'rgba(110,16,0,0.38)');
      ranPolys(ctx, rims[5], 'rgba(196,130,104,0.26)');
      // --- あたまの ひふ（うろこの ない 面）。うしろの はしは うすく なって うろこへ とける
      // （えらぶたの まるい 線に そって 消えるように、丸い ぼかしで ぬる）
      // 広い ぼかしは 円で ぬると はこの 外まで はみだす ので、からだの ある はんいだけを 四角で ぬる
      const wash = (x, y, q, col, stops) => {
        const [x0, y0] = [Math.max(-56, x - q), Math.max(-28, y - q)];
        ctx.fillStyle = rgrad(ctx, x, y, q, stops.map((a) => `rgba(${col},${a})`));
        ctx.fillRect(x0, y0, x + q - x0, Math.min(28, y + q) - y0);
      };
      wash(-50, -1, 38, '224,72,27', [1, 1, 1, 1, 1, 1, 1, 1, 0.82, 0.16, 0]);
      wash(-36, -30, 26, '190,36,10', [0.75, 0.66, 0.42, 0.16, 0]);
      wash(-40, 26, 19, '244,132,84', [0.8, 0.6, 0.3, 0.1, 0]);
      // こぶの みぞの 色（明るい ところは こぶの 1つ1つで だす）
      for (const [x, y, q] of [[-40, -17, 15], [-34, 9.6, 13], [-48, 12, 6]]) wash(x, y, q, '196,42,12', [0.55, 0.5, 0.3, 0]);
      // 3つの こぶの 山の 大きな まるみ（山の あいだは くぼむ）
      for (const [x, y, q, col] of [[-43, -20, 10, '246,112,60'], [-38, 5, 8, '248,128,74']]) wash(x, y, q, col, [0.45, 0.25, 0]);
      soft([[-51, -7.4], [-46, -8.6], [-40, -8.2], [-33, -6.4], [-27, -6.8], [-22, -10]], 7, 0.36);
      soft([[-39, 0.6], [-34, 0.6], [-29, -1.6]], 6, 0.24);
      soft([[-48.4, 5.8], [-45.6, 7.6], [-43.6, 11.6], [-43, 17]], 4.4, 0.34);
      for (const G of grains) if (G.edge) grain(G);
    });
    // こぶ: 先に ひだの かげ、その 上に ふちの ない 明るさ。となりの 明るさが かげを ところどころ 消すので、くっつきあった 肉に 見える。つやは つけない
    // （かげの 形は まっすぐな 線で。まるい 線で 切りぬきの 中に 引くと 4ばい かかった）
    folds.forEach((list, i) => {
      if (!i) ranPolys(ctx, list, 'rgba(140,16,2,0.2)', 0.8, 24);
      ranPolys(ctx, list, `rgba(140,16,2,${i ? 0.3 : 0.4})`, 0, 24);
    });
    for (const G of grains) if (!G.edge) grain(G);
    within(ctx, body, () => {
      // えらぶたの うしろの ふち: 上は 線に ならず、下で だけ かげが つよまる
      const gill = [[-20.6, -9], [-18.4, -2], [-18.8, 6], [-21.4, 13.6], [-26, 20.4]];
      soft(gill.map(([x, y]) => [x + 1.1, y + 0.2]), 4, 0.42);
      const plate = resample(gill, 14);
      tapers(ctx, [[plate, 0.62]], 'rgba(110,14,0,0.5)');
      tapers(ctx, [[plate.slice(1, 12).map(([x, y]) => [x - 0.75, y]), 0.6]], 'rgba(255,176,128,0.55)');
      // ふちの かげ（つけねの はしには つけない。つけると おびれとの さかいに 線が 出る）
      for (const [w, a] of [[8, 0.05], [4.4, 0.07], [2, 0.08]]) stroke(ctx, top, `rgba(90,10,0,${a})`, w);
      for (const [w, a] of [[9, 0.05], [5.6, 0.06], [2.6, 0.08]]) stroke(ctx, bot, `rgba(176,96,76,${a})`, w);
      root();
    });
    tapers(ctx, RAN_EDGE.root, 'rgba(140,34,8,0.34)');

    // --- りんかく（つけねの はしは ひかない＝おびれと 1つに つながる）
    const ink = vgrad(ctx, -27, 27, ['#7e1c08', '#8c2810', '#a0482c', '#b4745a', '#c09684']);
    tapers(ctx, RAN_EDGE.low, ink);
    stroke(ctx, RAN_EDGE.back, ink, 0.42);

    // --- かお
    // 目の くぼみ → 目（こぶに うまらない、すんだ 目）。上の こぶの かげが 目に 少し かかる
    disc(ctx, -43.4, -1.8, 5.8, rgrad(ctx, -43.4, -1.8, 5.8, ['rgba(140,26,6,0.75)', 'rgba(150,30,8,0.62)', 'rgba(180,44,12,0.22)', 'rgba(190,50,14,0)']));
    eye(ctx, -43.4, -1.8, 2.7, { iris: '#c08434', pupilR: 0.7, ring: 'rgba(70,14,0,0.75)' });
    tapers(ctx, [[[[-46.1, -2.3], [-45.4, -3.7], [-43.4, -4.4], [-41.4, -3.7], [-40.7, -2.3]], 1]], 'rgba(70,10,0,0.42)');
    tapers(ctx, [[[[-47.2, -3.2], [-45.8, -5], [-43.4, -5.7], [-41, -5], [-39.4, -2.8]], 0.8]], 'rgba(255,160,108,0.34)');
    tapers(ctx, [[[[-45.8, -0.2], [-44.6, 0.9], [-43.2, 1.2], [-41.8, 0.7]], 0.3]], 'rgba(255,226,200,0.5)');
    // 鼻の あな（ちいさな ひだの かげ）
    oval(ctx, -50.6, -2.6, 0.75, 0.45, 'rgba(90,10,0,0.55)', null, 1, -0.5);
    // 口: 小さく、くちびるは やわらかく あつい。はしを 下げない（下げると おこった かおに 見えた）
    disc(ctx, -52.4, 3, 2.2, rgrad(ctx, -52.8, 2.6, 2.2, ['rgba(255,160,114,0.45)', 'rgba(255,172,128,0)']));
    disc(ctx, -51.6, 7.8, 2, rgrad(ctx, -52, 7.4, 2, ['rgba(255,164,118,0.45)', 'rgba(255,176,132,0)']));
    tapers(ctx, [[[[-49.8, 1.6], [-48.8, 3.4], [-48.6, 5.6], [-49.2, 8], [-50.2, 9.6]], 1.2]], 'rgba(130,24,4,0.2)');
    tapers(ctx, [[[[-53, 5.75], [-52, 5.85], [-51, 5.75], [-49.7, 5.3]], 0.5, 0.1]], 'rgba(84,12,4,0.8)');
    // --- むなびれ（みじかく まるい）
    const P = RAN_FINS.pectoral;
    for (const [d, a] of [[0.7, 0.14], [1.5, 0.12]]) shape(ctx, P.pts.map(([x, y, k]) => [x + d, y + d * 1.2, k]), `rgba(150,60,40,${a})`, null);
    ranFin(ctx, P);
    // つけねは えらぶたの うしろの 肉の ふくらみ。前の ふちの すじは ふとい
    disc(ctx, -19.8, 14.6, 3.2, rgrad(ctx, -20, 14, 3.2, ['rgba(236,96,46,0.95)', 'rgba(222,72,28,0.75)', 'rgba(222,72,28,0)']));
    tapers(ctx, [[resample([[-20.4, 13.4], [-14, 11.9], [-7, 14.1]], 10), 0.7, 0, 1]], 'rgba(214,74,30,0.8)');
  },
};

// ---------- デメキン（クロデメキン） ----------
// 10〜20cm。リュウキンから うまれた ひんしゅ。からだは みじかく まるい。目が あたまの よこへ 玉の ように とびでる。くろい ビロードの 色
// （まっくろに ぬりつぶすと 形が きえるので、こい すみ色の こい うすいと うろこの 線・おなかの 銅色の つやを のこす）。
// 横からは 目が 1つしか 見えないので、少し 前から 見た 角度に して、むこうの 目も かおの 前へ のぞかせる（かげの 絵でも 目が 分かる）。
// むこうの 目は 手前の 目と ほぼ 同じ 高さに（ひたいの 上へ のせると、カエルの 目や こぶに 見えた）、ひろい つけねごと もりあげる。こうさいは ななめから 見た 細い だ円に して、ぜんぶ 見せる（ふちで 切ると、くろい 玉に 線が ある だけに 見えた）。
// 目の むきは 前と 横（上を むかせると チョウテンガンに、下に ふくろを つけると スイホウガンに なる）
// 比率（資料は 文だけ）: からだの 高さ ÷ 口先から おの つけね = 0.58（56 ÷ 96）、目 ÷ あたまの 高さ = 0.42、せびれ ÷ からだの 高さ = 0.5、おびれ ÷ 長さ = 0.8
const TELE_T = {
  top: [[-50, 7.4], [-50.4, 4], [-49, -0.6], [-46, -6], [-41, -11.6], [-34, -17.4], [-25, -23], [-14, -27], [-3, -28.4], [8, -26.8], [19, -22], [29, -15.4], [37, -9.4], [42, -7], [46, -6.6]],
  bot: [[46, 7.6], [41, 9.2], [34, 13.4], [25, 19.4], [13, 25], [0, 27.8], [-13, 27.2], [-25, 23.8], [-35, 18.8], [-43, 14], [-48, 10.6]],
  gill: [[-23, -23.8], [-17.6, -9], [-18.4, 5], [-23.4, 16], [-28.6, 22]],
};
const TELE = {
  edge: '#0c0c10',
  ray: 'rgba(10,10,14,0.5)',
  veil: ['#24242c', '#3a3a44', '#565661', '#7b7b86'],
  far: ['#1c1c22', '#2e2e36', '#44444e', '#62626c'],
  fin: ['#5e5e6a', '#3a3a44', '#202028'],
};
// とびでた 目。(x, y) = 目玉の まんなか、(dx, dy) = とびでる むき（つけねは ぎゃくがわ）。わきの かべ → 目玉 → こうさい → ひとみ
// flat = こうさいの わを つぶす わりあい（[よこ, たて]。横を むいた 目を 上から 見る とき など）
function popEye(ctx, x, y, r, dx, dy, look = [0, 0], flat = [1, 1]) {
  const bx = x - dx;
  const by = y - dy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * r;
  const ny = (dx / len) * r;
  // かべ（つけねが 少し ひろい つつ）。あたまの ひふが そのまま もりあがる。ふちは 引かず、色も うすく（ふちを 引くと、目玉の わきに よけいな 弧が 1本 見えた）
  const wall = [[bx + nx * 1.04, by + ny * 1.04], [x + nx, y + ny], [x + (dx / len) * r * 0.7, y + (dy / len) * r * 0.7], [x - nx, y - ny], [bx - nx * 1.04, by - ny * 1.04], [bx - (dx / len) * r * 0.5, by - (dy / len) * r * 0.5]];
  shape(ctx, wall, lgrad(ctx, bx - r, by - r, bx + r, by + r, ['rgba(92,92,104,0.3)', 'rgba(52,52,62,0.3)', 'rgba(20,20,24,0.3)']), null);
  disc(ctx, x, y, r, rgrad(ctx, x - r * 0.35, y - r * 0.4, r * 1.5, ['#7c7c88', '#3c3c46', '#17171c', '#08080a']), TELE.edge, 0.8);
  const ex = x + look[0];
  const ey = y + look[1];
  // すきとおった 角まくの 中に 細い 金茶の わと 大きな ひとみ
  oval(ctx, ex, ey, r * 0.74 * flat[0], r * 0.74 * flat[1], '#b08a44', 'rgba(0,0,0,0.7)', 0.5);
  oval(ctx, ex, ey, r * 0.6 * flat[0], r * 0.6 * flat[1], '#060608');
  stroke(ctx, [[x + r * 0.84, y + r * 0.18], [x + r * 0.62, y + r * 0.58], [x + r * 0.2, y + r * 0.84]], 'rgba(150,170,200,0.4)', r * 0.1);
  disc(ctx, x - r * 0.32, y - r * 0.36, r * 0.13, 'rgba(255,255,255,0.88)');
}
const telescopeGoldfish = {
  group: 'carp', level: 2, similar: ['ranchu', 'koi', 'bubbleEye'],
  box: [-57, -56, 124, 66],
  draw(ctx) {
    const F = handBody(TELE_T);
    const { edge, ray } = TELE;
    const f = { edge, ray, light: 'rgba(214,218,236,0.16)', wave: 1.6 };
    // おびれ: 2まい 1くみ。むこうがわ → 手前。つけねの 高さ いっぱいから 生えて、うしろへ 出てから 下へ たれる。
    // 上の 葉と 下の 葉は まんなかを すぎる まで 重ね、切れこみは ふちに 近い ところだけ（つけねまで 切れて いると、やぶれた ぬのや はたきの ひもに 見えた）
    veil(ctx, { base: [[42, -6.6], [44, 2]], front: [[42, -6.6], [54, -20], [74, -31], [95, -30]], tip: [[95, -30], [112, -21], [121, -4], [122, 16]], back: [[44, 2], [66, 1], [94, 4], [122, 16]] }, { ...f, stops: TELE.far, n: 8, seed: 21, waves: 3, folds: [[0.4, 7, 0.14]] });
    veil(ctx, { base: [[43, -1], [42, 7.6]], front: [[43, -1], [66, 4.4], [91, 18], [109, 43]], tip: [[109, 43], [108, 54], [98, 62], [84, 62]], back: [[42, 7.6], [58, 16], [74, 34], [84, 62]] }, { ...f, stops: TELE.far, n: 8, seed: 22, waves: 3 });
    veil(ctx, { base: [[41, -2], [41, 8]], front: [[41, -2], [62, 5], [83, 22], [97, 49]], tip: [[97, 49], [92, 60], [79, 64], [63, 60]], back: [[41, 8], [50, 18], [58, 36], [63, 60]] }, { ...f, stops: TELE.veil, n: 14, seed: 23, waves: 3, folds: [[0.35, 7, 0.14], [0.72, 6, 0.12]] });
    veil(ctx, { base: [[41, -7], [42, 5]], front: [[41, -7], [52, -15], [70, -21], [88, -17]], tip: [[88, -17], [105, -7], [114, 14], [111, 38]], back: [[42, 5], [62, 7], [88, 16], [111, 38]] }, { ...f, stops: TELE.veil, n: 15, seed: 24, waves: 4, folds: [[0.28, 7, 0.13], [0.62, 8, 0.15]] });
    // せびれ（つけねの 前から すぐ 高く、うしろの ふちは やわらかい）
    veil(ctx, { base: [[-11, -26.6], [6, -26], [22, -19.6], [30, -13.4]], front: [[-11, -26.6], [-10.4, -40], [-3, -52.4]], tip: [[-3, -52.4], [9, -50.6], [24, -42], [38, -30]], back: [[30, -13.4], [36, -20], [38, -30]] }, { ...f, stops: TELE.veil, n: 15, seed: 25, waves: 5, wave: 1.1, folds: [[0.35, 5, 0.12], [0.7, 5, 0.12]] });
    // むこうの 目: あたまより 先に 描く。つけねを ひろい 山に して かおの ひふから そのまま もりあげ、先に すきとおった 角まくと こうさいを のせる
    // （玉だけを のぞかせると、あたまに のせた 黒い ボールに 見えた）
    const farEye = [[-48, 2], [-50.8, -0.8], [-54, -4.6], [-54.8, -9.4], [-53.2, -14.4], [-49.6, -17.6], [-45, -18.2], [-41, -16.4], [-37, -14.2], [-32, -16.6], [-28, -8], [-40, 2]];
    shape(ctx, farEye, lgrad(ctx, -54, -15, -38, -3, ['#5a5a66', '#484852', '#2c2c34']), edge, 0.8);
    within(ctx, farEye, () => {
      oval(ctx, -50.9, -9, 3, 5.8, '#a88444', 'rgba(0,0,0,0.75)', 0.5, 0.26);
      oval(ctx, -51.3, -9.1, 2.2, 4.7, '#060608', null, 1, 0.26);
      disc(ctx, -51.2, -11, 0.8, 'rgba(255,255,255,0.85)');
    });
    fish(ctx, {
      edge, finTone: TELE.fin,
      back: [
        { pts: [[21, 20], [27, 38], [32, 43, 1], [39, 36], [41, 22], [37, 12]], base: [[21, 20], [37, 12]], tip: [[30, 42], [38, 37], [41, 22]], n: 9, branch: true, ray, shade: false },
        { pts: [[-10, 25.6], [-8, 40], [-2, 48, 1], [5, 40], [7, 25.6]], base: [[-10, 25.6], [6, 25.6]], tip: [[-3, 47.6], [4, 41], [7, 28]], n: 9, branch: true, ray, shade: false },
      ],
      body: F.body,
      stops: ['#17171c', '#26262e', '#363640', '#40404a', '#3e3c42', '#4a423e', '#5e4e3e'],
      over(c) {
        scaleNet(c, F.body, { size: 6, box: [-24, -30, 50, 30], color: 'rgba(0,0,0,0.6)', light: 'rgba(196,204,230,0.26)', width: 0.55 });
        // せなかの つや（ベタと 同じ 作り）: 両はしへ うすく きえる 広い 帯と、うろこ 1まいずつの ふぞろいな 光（つづいた 白い 線に すると、えのぐの ひとふでに 見えた）
        const arc = [[-24, -15.4], [-14, -18.4], [-3, -19.2], [9, -17.2], [21, -11.8], [32, -5.4], [42, -1.4]];
        const glow = (a) => hgrad(c, -24, 42, [0, 0.65, 1, 0.85, 0.4, 0].map((k) => `rgba(206,214,236,${a * k})`));
        for (const [w, a] of [[13, 0.045], [9, 0.05], [5, 0.05]]) stroke(c, arc, glow(a), w);
        const r = seeded(61);
        const bits = [];
        for (let row = 1; row < 7; row++) {
          const y = -30 + row * 4.68;
          for (let x = row % 2 ? -21 : -24; x < 42; x += 6) {
            const i = arc.findIndex(([ax]) => ax > x);
            const [p, q] = [arc[i - 1] ?? arc[0], arc[i]];
            const near = 1 - Math.abs(y - (p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0] || 1))) / 5.4;
            const w = near * (0.2 + r() * 1.1);
            if (w > 0.25) bits.push([[-0.95, -0.6, -0.25, 0.1, 0.45].map((t) => [x - 1.2 + 3.67 * Math.cos(t), y + 3.67 * Math.sin(t)]), w]);
          }
        }
        tapers(c, bits, glow(0.5));
        // おなかの 下の 銅色の つや
        c.fillStyle = rgrad(c, -6, 22, 26, ['rgba(196,142,82,0.4)', 'rgba(196,142,82,0)']);
        c.fillRect(-34, -4, 60, 34);
      },
      head: F.head,
      headDetail(c) { stroke(c, [[-46, 12], [-36, 17.6], [-27, 21]], 'rgba(210,170,120,0.22)', 3); },
      gill: TELE_T.gill,
      mouth: [[-50.4, 5.4], [-48.4, 6.6], [-46.4, 7]],
      front: [
        { pts: [[-19, 10], [-10, 11], [0, 17], [5, 26], [-5, 26.4], [-15, 20]], base: [[-19, 10], [-17.6, 16]], tip: [[4.4, 25], [-5, 26]], n: 9, branch: true, ray, shade: false },
      ],
      after(c) {
        // 手前の 目の 下に おちる かげ（玉が 前へ 出て いる ことが 分かる）
        shape(c, ell(-31, 1.6, 11, 11, 22), rgrad(c, -31, 1.6, 11, ['rgba(0,0,0,0.5)', 'rgba(0,0,0,0.42)', 'rgba(0,0,0,0)']), null);
        popEye(c, -36.8, -2.8, 8.4, -4.6, 0.6, [-1.5, 0.3]);
        // おの つけね → おびれ
        melt(c, [[32, -10.8], [38, -7.6], [42, -6.2], [50, -11], [56, -15], [56, 13], [50, 11], [42, 7.4], [36, 10], [32, 12.6]], 32, 57, '48,48,57', [-5.4, -3, -0.6, 1.8, 4.2, 6.4].map((y, i) => [[36 + (i % 3) * 1.8, y * 0.96], [43, y], [50, y * 1.36 - 0.6], [57 - (i % 2) * 2, y * 1.9 - 1]]), 'rgba(8,8,12,0.55)');
        // うわくちびる
        stroke(c, [[-50.6, 4.6], [-49, 3.6], [-47, 4.4]], 'rgba(190,196,214,0.5)', 0.6);
      },
    });
  },
};

// 2まいめ: うえから みた すがた（左むき）。両目が あたまの 左右（絵では 上下）へ とびでる。
// はなさきは 目より 前へ しっかり 出し、からだ（たまごの 形）を いちばん 太く して、目は その はばから 少しだけ 外へ 出す
// （目を よこへ 遠く 出し、からだを 細く すると、シュモクザメや オタマジャクシに 見えた）。
// せびれは 真上からだと せなかの まんなかの 細い うね。まっすぐな 線だけ だと さけ目に、ひろい 面に すると はりつけた 木の はに 見えたので、先だけ 少し たおす。
// およいで いる ときの ように おを 少し まげ、むなびれの ひらきかたも 左右で かえる（ぴったり 左右 同じに すると、おもちゃの ひこうきや 虫に 見えた）
const TELE_TOP = [[-58, 0], [-57.2, -4], [-54.4, -8.4], [-49.6, -12], [-44.6, -14.6], [-42.6, -18.2], [-41.6, -23.6], [-38.6, -28.6], [-33.4, -31.2], [-27.8, -30.2], [-23.8, -26.4], [-21.4, -22.8], [-17.4, -22.2], [-10, -24.6], [-1, -25.6], [9, -23.8], [20, -18.8], [29, -13], [36, -9.4], [43, -7], [49, -5.6], [49, 0]];
// おびれの 前の ふち。からだの はしの 線から そのまま つづけて、1本の なめらかな 線で 引く（べつべつに 引くと、おの つけねで 線が とぎれて ぎざぎざに 見えた）
const TELE_LOBE = [[39.6, -8.6], [43.8, -10.4], [47.2, -15.4], [51, -23.4], [57.4, -34.6], [68, -45]];
const teleBend = (l) => l.map(([x, y, k]) => [x, y + (x > 0 ? x * x * 0.0011 : 0), ...(k ? [k] : [])]);
const telescopeTop = {
  box: [-61, -44, 106, 55],
  draw(ctx) {
    const { edge, ray } = TELE;
    const f = { edge, ray, light: 'rgba(214,218,236,0.16)', wave: 1.5 };
    const body = teleBend(mirrorY(TELE_TOP));
    for (const s of [-1, 1]) {
      // s = -1 が 絵の 上がわ
      const P = (l) => teleBend(l.map(([x, y]) => [x, y * -s]));
      const S = (o) => ({ base: P(o.base), front: P(o.front), tip: P(o.tip), back: P(o.back) });
      // おびれ: 左右とも 上の 葉（大きい・外へ）と 下の 葉（うしろへ）。まんなかの すきまは 先だけ
      veil(ctx, S({ base: [[42, -1], [44, 1]], front: [[42, -1], [62, -8], [82, -14], [99, -16]], tip: [[99, -16], [103, -11], [102, -5], [95, 0.4]], back: [[44, 1], [60, 1.4], [78, 1.6], [95, 0.4]] }), { ...f, stops: TELE.far, n: 7, seed: 31, waves: 2, wave: 0.8 });
      veil(ctx, S({ base: [TELE_LOBE[0], [43, -0.6]], front: TELE_LOBE, tip: [[68, -45], [84, -43], [97, -32], [102, -16]], back: [[43, -0.6], [62, -4], [82, -9], [102, -16]] }), { ...f, stops: TELE.veil, n: 13, seed: s < 0 ? 32 : 35, waves: 4, folds: [[0.3, 6, 0.13], [0.66, 7, 0.14]] });
      // むなびれだけ 左右に ひろげる（はらびれも 出すと あしが 4本 ある 虫に 見えた）。はば広い うちわ形で、つけねは からだの 下。上がわは ひらき、下がわは からだに そわせる
      const pec = s < 0
        ? { pts: [[-13, -20], [-10, -28], [-3, -36], [6, -41], [15, -41.4], [21, -37], [20, -30], [13, -22], [6, -18]], base: [[-12, -20], [5, -19]], tip: [[-3, -36], [6, -41], [16, -41], [21, -36.4], [18, -27]] }
        : { pts: [[-12, 20], [-7, 28], [2, 34], [12, 36.6], [21, 35], [25, 30], [21, 24], [12, 18.6], [6, 16]], base: [[-11, 20], [6, 18]], tip: [[2, 34], [12, 36.6], [21, 35], [25, 30], [20, 23]] };
      fin(ctx, pec.pts, ['rgba(104,106,124,0.9)', 'rgba(76,78,94,0.92)', 'rgba(48,50,62,0.95)'], 'rgba(12,12,18,0.9)', { ...pec, n: 14, branch: true, ray, shade: false });
    }
    shape(ctx, body, vgrad(ctx, -26, 26, ['#26262e', '#3c3c46', '#4a4a56', '#3a3a44', '#1c1c22']), null);
    scaleNet(ctx, body, { size: 6, box: [-31, -28, 49, 29], color: 'rgba(0,0,0,0.55)', light: 'rgba(196,204,230,0.24)', width: 0.55 });
    // あたま（うろこの ない 面。目の つけねまで ひとつづき）と えらぶたの ふち
    const gill = [[-20.6, -21.4], [-17.8, -14.6], [-19, -7.4], [-20.8, 0], [-19, 7.4], [-17.8, 14.6], [-20.6, 21.4]];
    shape(ctx, [...TELE_TOP.slice(0, 12), ...gill, ...mirrorY(TELE_TOP).slice(-11)], rgrad(ctx, -36, 0, 28, ['#5c5c68', '#484852', '#33333c', '#1e1e24']), null);
    for (const [w, a] of [[3, 0.16], [0.8, 0.6]]) stroke(ctx, gill, `rgba(0,0,0,${a})`, w);
    volume(ctx, body, { dark: 0.3, wide: 6, light: 0.06 });
    // おの つけね → おびれ
    melt(ctx, teleBend(mirrorY([[31, 0, 1], [31, -12, 1], [36, -9.4], ...TELE_LOBE.slice(0, 4), [57.4, -34.6, 1], [57.4, 0]])), 31, 57, '46,46,55', [-6, -4, -1.9, 0, 1.9, 4, 6].map((y, i) => teleBend([[36 + (i % 2) * 2.4, y * 0.92], [43, y], [50, y * 1.56], [57 - (i % 2) * 2, y * 2.3]])), 'rgba(8,8,12,0.5)');
    // せびれ: 真上から 見るので、せなかの まんなかの 細い うね。先だけ 絵の 下がわへ 少し たおれる。つけねの がわには ふち線を ひかず うろこへ とかす
    // （ぐるりと ふちを とると、せなかに おいた 木の はに 見えた）
    const root = [[-13, -0.2], [-4, -1], [8, -1.3], [20, -1.1], [31, -0.4]];
    const free = [[-13, -0.2], [-7, 0.9], [2, 2.2], [13, 3], [24, 3.2], [32, 2.6], [37.6, 1]];
    const dorsal = teleBend([[...free[0], 1], ...free.slice(1, -1), [...free[6], 1], ...root.slice(1).reverse()]);
    within(ctx, body, () => { for (const [d, k] of [[3.4, 0.14], [1.8, 0.24]]) shape(ctx, dorsal.map(([x, y]) => [x + d * 0.4, y + d]), `rgba(0,0,0,${k})`, null); });
    shape(ctx, dorsal, hgrad(ctx, -13, 38, ['#4a4a56', '#5c5c69', '#666674', '#5a5a67', '#44444f']), null);
    // すじは うしろへ ねかせる（上から 見ると 立った すじは ちぢんで 見える）
    const at = sail({ base: root, tip: free.slice(1), front: free.slice(0, 2), back: [root[4], free[6]] });
    lines(ctx, [0.06, 0.15, 0.24, 0.33, 0.43, 0.53, 0.63, 0.73, 0.84].map((u) => teleBend([at(u, 0.05), at(u + 0.05, 0.5), at(u + 0.1, 1)])), 'rgba(8,8,12,0.5)', 0.42);
    tapers(ctx, [[teleBend(resample(free, 18)), 0.62, 1, 0.8]], 'rgba(12,12,16,0.85)');
    tapers(ctx, [[teleBend(resample(root, 18)), 0.9]], 'rgba(178,184,206,0.5)');
    // 口（先の 小さい くちびる）と はなの あな
    stroke(ctx, [[-56.4, -3], [-57.8, 0], [-56.4, 3]], 'rgba(170,176,196,0.7)', 0.9);
    stroke(ctx, [[-54.4, -3.6], [-55.6, 0], [-54.4, 3.6]], 'rgba(0,0,0,0.45)', 0.6);
    for (const s of [-1, 1]) {
      disc(ctx, -51.4, s * 4.4, 0.8, '#0a0a0c');
      // 目: あたまの よこが そのまま もりあがり（つけねは ひろく、くびれを 作らない）、外がわに 大きな すきとおった 角まく。中に 金茶の わと 大きな ひとみ
      // （まるい 玉を くびれの 先に つけると ヘッドホンに、せなかがわの 光の 点は 小さな ひとみに 見えた）
      const [x, y] = [-32.6, s * 20.8];
      const dome = [[x - 10.6, y - s * 3], [x - 9.6, y + s * 3], [x - 6, y + s * 8.4], [x, y + s * 10.6], [x + 6, y + s * 8.6], [x + 9.6, y + s * 4], [x + 11, y - s * 1], [x, y - s * 8]];
      within(ctx, body, () => {
        shape(ctx, dome, lgrad(ctx, 0, y - s * 7, 0, y + s * 10, ['rgba(74,74,86,0)', 'rgba(74,74,86,0.8)', '#34343e', '#17171c']), null);
        oval(ctx, x - 0.8, y + s * 4, 7.6, 5.4, '#b08a44', 'rgba(0,0,0,0.75)', 0.6, s * 0.12);
        oval(ctx, x - 1, y + s * 5, 6.1, 4.4, '#060608', null, 1, s * 0.12);
        stroke(ctx, [[x - 6.4, y + s * 5.6], [x - 3.6, y + s * 8.2], [x + 0.4, y + s * 9]], 'rgba(214,226,246,0.8)', 0.9);
      });
    }
    // りんかく。からだの ふちから おびれの 前の ふちまで ひとつづき（左右とも）
    const side = [...TELE_TOP.slice(0, -3), ...TELE_LOBE.slice(0, -1)];
    stroke(ctx, teleBend([...side.slice(1).reverse().map(([x, y]) => [x, -y]), ...side]), edge, 0.8);
  },
};

// ---------- ディスカス ----------
// 15〜20cm。横から 見ると ほとんど まる（高さ ÷ おびれを のぞく 長さ = 0.86）で、おさらの ように うすい。ひたいは 急に 立ち、口は とても 小さい。
// せびれと しりびれは つけねまで うろこが かぶり、からだと ひれの さかいが はっきり しない。だから からだと 2まいの ひれは ひとつづきの りんかく（DIS_RIM）で ぬり、
// さかいは 線で 切らずに 明るさだけで わける（線で 切ると、木の おさらに わっかを はめた ように 見えた）。先を とがらせたり 糸を のばしたり すると エンゼルフィッシュに なる。
// 色: 金茶から 赤い オレンジ。光は 左上から やわらかく あてて、びろうどの ような はだに する。たての おび 9本は うすい かげだけで、はっきり させるのは 目の おびと おの つけねの おび。
const DIS_FACE_UP = [[-50.5, 4.5], [-51.2, 3.6], [-50.9, 2.2], [-50.1, 0.5], [-49, -2.8], [-47, -8.4], [-44.7, -16], [-40.7, -23.8], [-34.7, -30.8], [-27, -36.2]];
const DIS_FACE_DOWN = [[-6, 43.2], [-15, 41.2], [-24.8, 37.4], [-33.8, 31.6], [-41, 24.2], [-45.7, 16.4], [-47.9, 10.8], [-49.2, 8.6], [-50.4, 7], [-50.8, 5.5]];
// ひれの つけね（からだの ふち）と ひれの ふち。となりあう 番号どうしが すじの はしに なる
const DIS_UP = { base: [[-27, -36.2], [-15, -40.8], [-2, -43.4], [11, -42.4], [23, -38], [33, -30.8], [41, -21.6], [46.4, -13.2], [49.6, -8]], tip: [[-23.6, -38.7], [-15.4, -44.4], [-1, -50.2], [14, -52.6], [28.4, -50.2], [40.6, -43.2], [50, -33], [55.6, -22.4], [56, -16]] };
const DIS_LOW = { base: [[-6, 43.2], [4, 43.6], [14, 41.8], [24, 37.8], [33.4, 31], [41, 22.4], [46.4, 14], [49.6, 8.8]], tip: [[-3.4, 45.8], [6.6, 50.6], [18, 52], [30, 49.4], [41, 43], [50, 33.4], [55.4, 23], [55.9, 16.8]] };
const DIS_N = 121;
const DIS_FINS = [DIS_UP, DIS_LOW].map((F) => ({ B: resample(F.base, DIS_N), T: resample(F.tip, DIS_N) }));
// ひれの ほねの 上の 点: つけねの i 番めから 外へ t（0〜1）。前の ほうは ねかせ、うしろは 立てる。すじも もようも これに そわせる（べつべつの むきに 引くと くしの 歯に 見えた）
function disRay(f, i, t) {
  const k = Math.min(DIS_N - 1, i + (13 - 8 * (i / DIS_N)) * Math.max(0, t) ** 0.8);
  const n = Math.min(DIS_N - 2, Math.floor(k));
  const at = (l) => [0, 1].map((c) => l[n][c] + (l[n + 1][c] - l[n][c]) * (k - n));
  const [b, e] = [at(f.B), at(f.T)];
  return [b[0] + (e[0] - b[0]) * t, b[1] + (e[1] - b[1]) * t];
}
// ひれの ほね: 前は かたい とげ（1本の 線）、うしろは 先で 2本に わかれる やわらかい すじ
const DIS_RAYS = DIS_FINS.flatMap((f, s) => Array.from({ length: 33 }, (_, j) => {
  const i = 2 + j * 3.5;
  const p = [0, 0.5, 1].map((t) => disRay(f, i, t));
  return i < (s ? 26 : 44) ? [p] : [[p[0], p[1], disRay(f, i - 0.8, 1)], [p[1], disRay(f, i + 0.8, 1)]];
}).flat());
// ひれの ふち: 前は とげの あいだの まくが ほんの 少し くぼみ、うしろは やわらかい すじの 先が ふぞろい（つるつるの わっかに しない）
const DIS_TIPS = DIS_FINS.map(({ B, T }) => Array.from({ length: 41 }, (_, j) => {
  const i = j * 3;
  const d = (i < 45 ? (j % 2 ? 0.02 : 0) : 0.01 + 0.01 * Math.sin(j * 2.3)) * (j > 38 ? 0 : 1);
  return [T[i][0] + (B[i][0] - T[i][0]) * d, T[i][1] + (B[i][1] - T[i][1]) * d];
}));
const DIS_RIM = [...DIS_FACE_UP, ...DIS_TIPS[0].slice(0, -1), [55.6, -15.2], [54.4, -13], [52.6, -10.8], [50.6, -7.7, 1], [50.6, 8.5, 1], [52.5, 11.5], [54.3, 13.8], [55.6, 16.2], ...DIS_TIPS[1].slice(0, -1).reverse(), ...DIS_FACE_DOWN];
const DIS_EYE = [-32.4, -5.2, 4.5];
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// 水色の すじ。1本ずつ 手で ならべると 糸くずに 見えたので、「波の かず」の 地図を 作り、ちょうど 1まわり する ところを 線で たどる。
// となりの すじと かならず そろって うねり、FORK の 点でだけ 1本が 2本に わかれるので、ほんものの もようの ように 顔から ひれまで つづく。
// （FORK = [x, y, 1 = うしろへ 2本に・-1 = まえへ 2本に]。y は、ちょうど すじの 上で わかれる 高さを 計算して 決めた。disWave の 数を かえたら y も 決めなおす。ずれると すじが 切れて 見える）
const DIS_FORK = [[-26, -19.36, 1], [-23, 15.63, 1], [-4, 27.75, -1], [2, -25.42, 1], [22, 23.6, 1], [26, -11.26, -1], [34, 6.35, 1], [-3, 10.2, -1], [-10, -12.87, 1], [34, -19.04, 1]];
function disWave(x, y) {
  // すじは 口の ほうへ すぼまり、わきで ひろがり、おの つけねで また すぼまる
  const H = Math.max(0.2, 1 - ((x - 2) / 60) ** 2) ** 0.46;
  // ひたいの すじは 口先から 目の 上へ ななめに あがる
  const brow = 0.42 * Math.min(0, x + 27) * smooth(3, -12, y);
  // さいごの 2つは ゆっくりした ゆれ: すじの あいだを ひろく・せまく して、布の しまもように 見せない
  const s = y / H + brow + 0.8 * Math.sin(x * 0.35 + y * 0.2) * smooth(-52, -30, x) + 0.9 * Math.sin(x * 0.16 - y * 0.2 + 1) + 0.34 * Math.sin(x * 0.62 + y * 0.44)
    + 0.8 * Math.sin(y * 0.33 + x * 0.05 + 2) + 0.6 * Math.sin(x * 0.1 + y * 0.12);
  let p = (s * PI * 2) / 4.9 + 0.7;
  for (const [a, b, g] of DIS_FORK) p += g * Math.atan2(y - b, x - a);
  return p;
}
// すじが とぎれる ところ [x, y, はば, 高さ]（ほんものも、とくに 顔と わきで 切れたり 点に なったり する）
const DIS_GAP = [[-41, 13, 1.6, 2], [-22, -9, 2, 1.8], [-9, 3, 3, 1.6], [16, -9, 2, 1.8], [30, 1, 2, 1.6], [8, 14, 1.8, 1.8], [-14, 22, 1.6, 1.8], [37, -16, 2.8, 1.7], [24, 28, 1.6, 1.8], [-6, -31, 1.6, 1.8]];
// すじの 太さの 半分: 顔・せなか・おなかで 太く、わきの まんなかで 細い。目の まわりは あける（0より 小さい）
function disWide(x, y) {
  const mid = Math.exp(-(((x - 8) / 34) ** 2) - ((y - 1) / 17) ** 2);
  const eyeGap = Math.exp(-(((x - DIS_EYE[0]) ** 2 + (y - DIS_EYE[1]) ** 2) / 40));
  let w = 1.02 - 0.46 * mid - 5 * eyeGap - 1.6 * smooth(-46, -50, x);
  w += 0.2 * Math.sin(x * 0.21 + y * 0.33) + 0.15 * Math.sin(x * 0.53 - y * 0.41 + 1) + 0.09 * Math.sin(x * 1.2 + y * 0.9);
  for (const [a, b, rx, ry] of DIS_GAP) w -= 1.5 * Math.exp(-(((x - a) / rx) ** 2) - ((y - b) / ry) ** 2);
  return Math.min(1.36, w);
}
// 地図から すじの まんなかの 線（波の かずが ちょうど 1まわり する ところ）を たどる。1マスごとに みじかい 線を 出して、はしを つなぐ
// （すじは ほぼ 横むきなので、マスは 横に ながく して 数を へらす。たてを あらく すると となりの すじと まざって 切れる）
function crests([x0, y0, x1, y1], e, d) {
  const [nx, ny] = [Math.ceil((x1 - x0) / e), Math.ceil((y1 - y0) / d)];
  const wrap = (a) => a - PI * 2 * Math.round(a / (PI * 2));
  const G = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) G.push(wrap(disWave(x0 + i * e, y0 + j * d)));
  const spot = new Map(); // マスの へん → 線が よこぎる 点
  const near = new Map(); // へん → となりの へん
  const cross = (i, j, k, l) => {
    const [a, b] = [G[j * (nx + 1) + i], G[l * (nx + 1) + k]];
    if ((a > 0) === (b > 0) || Math.abs(a - b) > PI) return null;
    const key = (i + k) * 4096 + j + l;
    const t = a / (a - b);
    if (!spot.has(key)) { spot.set(key, [x0 + (i + (k - i) * t) * e, y0 + (j + (l - j) * t) * d]); near.set(key, []); }
    return key;
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = [cross(i, j, i, j + 1), cross(i, j, i + 1, j), cross(i + 1, j, i + 1, j + 1), cross(i, j + 1, i + 1, j + 1)].filter((k) => k !== null);
    for (let n = 0; n + 1 < c.length; n += 2) { near.get(c[n]).push(c[n + 1]); near.get(c[n + 1]).push(c[n]); }
  }
  const out = [];
  const used = new Set();
  const walk = (k) => {
    const l = [];
    for (let at = k; at !== undefined; at = near.get(at).find((m) => !used.has(m))) { used.add(at); l.push(spot.get(at)); }
    return l;
  };
  for (const [k, n] of near) if (n.length === 1 && !used.has(k)) out.push(walk(k));
  return out.map((l) => (l[0][0] > l[l.length - 1][0] ? l.reverse() : l)); // いつも 前から うしろへ
}
// からだの すじ＋そのまま つづく ひれの すじ。返り値は [[点, 太さ], …]
function disLines() {
  const inside = ([x, y]) => (x / 50) ** 2 + (y / 43.2) ** 2 < 1 || x < -26;
  const rnd = seeded(7);
  const out = [];
  const add = (l, tail, w0 = null) => {
    // 目の まわりなど 太さが なくなる 所で 切る。はしは 細く
    let run = [];
    const end = () => {
      if (run.length > 2) {
        // 点は 3.3 くらいずつ あける（多すぎると 描くのが おそく なる）
        const pts = [run[0]];
        for (const p of run) if (Math.hypot(p[0] - pts[pts.length - 1][0], p[1] - pts[pts.length - 1][1]) > 3.3) pts.push(p);
        const m = pts.length - 1;
        if (m > 0) pts[m] = run[run.length - 1];
        if (m > 0) out.push(pts.map((p, i) => [i && i < m ? [0, 1].map((c) => (pts[i - 1][c] + p[c] * 2 + pts[i + 1][c]) / 4) : p, Math.max(0.1, (w0 ?? disWide(p[0], p[1])) * Math.min(1, 0.3 + i * 0.4, 0.12 + (m - i) * (tail ? 0.2 : 0.4)))]));
      }
      run = [];
    };
    for (const p of l) { if (disWide(p[0], p[1]) > 0.2) run.push(p); else end(); }
    end();
  };
  const ray = (f, i, from, end, n = 6) => Array.from({ length: n }, (_, q) => disRay(f, i + (0.25 + i * 0.005) * Math.sin(q * 1.4 + i), from + ((end - from) * q) / (n - 1)));
  const hits = [[], []];
  for (const l of crests([-52, -45, 51, 45], 1.8, 1.35)) {
    let run = [];
    for (let i = 0; i <= l.length; i++) {
      if (i < l.length && inside(l[i])) { run.push(l[i]); continue; }
      if (run.length > 3) {
        const [x, y] = run[run.length - 1];
        const s = y < 0 ? 0 : 1;
        const f = DIS_FINS[s];
        let k = 0;
        f.B.forEach((b, m) => { if (Math.hypot(b[0] - x, b[1] - y) < Math.hypot(f.B[k][0] - x, f.B[k][1] - y)) k = m; });
        const go = Math.hypot(f.B[k][0] - x, f.B[k][1] - y) < 2.6 && k < DIS_N - 6 && !hits[s].some((h) => Math.abs(h - k) < 4);
        if (go) { hits[s].push(k); run.push(...resample([run[run.length - 1], ...ray(f, k, 0.16, 0.58 + 0.26 * rnd())], 9).slice(1)); }
        add(run, go);
      }
      run = [];
    }
  }
  // ひれの まく: ほねと ほねの あいだに、長さも 太さも ふぞろいな すじと 点（そろえると くしの 歯や ふさかざりに 見えた）
  DIS_FINS.forEach((f, s) => {
    for (let i = s ? 9 : 3; i < DIS_N - 5; i += (i < 50 ? 3.4 : 2.3) + 2.7 * rnd()) {
      if (hits[s].some((h) => Math.abs(h - i) < 1.7)) continue;
      const from = rnd() < 0.4 ? 0.02 : 0.08 + 0.3 * rnd();
      const to = 0.62 + 0.24 * rnd();
      const w = 0.28 + 0.4 * rnd() ** 1.5;
      const cut = rnd() < 0.3 ? from + (to - from) * (0.5 + 0.2 * rnd()) : to;
      add(ray(f, i, from, cut, 6), true, w);
      if (cut < to) add(ray(f, i, cut + 0.09, Math.max(cut + 0.17, to), 4), false, w * 0.85);
    }
  });
  return out;
}
// うろこ: うしろへ ふくらむ 小さな 弧を たてに つなげた 列。列は えらぶたと 同じ むきに まがる（まっすぐな 列に すると 板の 木目に 見えた）
const DIS_SCALES = [];
for (let c = 0; c < 33; c++) {
  const pts = [];
  for (let r = -19; r <= 19; r++) {
    const y = (r + (c % 2) / 2) * 2.7;
    const x = -20 + c * 2.2 - 7 * (y / 44) ** 2;
    if ((x / 50) ** 2 + (y / 43) ** 2 < 0.8 && x > -16.6 - 8 * (y / 20) ** 2) pts.push([x, y * (1 - 0.1 * Math.max(0, x / 50) ** 2)]);
  }
  if (pts.length > 3) DIS_SCALES.push(pts);
}
let disStripes = null; // もようは はじめて 描く ときに 1回だけ 作る
// 太さの かわる すじを まとめて ぬる。k = 太さの ばいりつ、extra = まわりに 足す ふち、up = 上へ ずらす（光）、near = 光の あたる ところ [x, y, はんけい] だけ
// （りんかくの 点は いちど 計算したら とっておく。まいかい 計算すると おそい）
const disOutline = new Map();
function disPaint(ctx, color, k, extra = 0, up = 0, near = null) {
  const key = `${k},${extra}`;
  if (!disOutline.has(key)) {
    disOutline.set(key, disStripes.filter((l) => !near || l.some(([p]) => Math.hypot(p[0] - near[0], p[1] - near[1]) < near[2])).map((l) => {
      const [L, R] = [[], []];
      l.forEach(([[x, y], w], i) => {
        const [p, q] = [l[Math.max(0, i - 1)][0], l[Math.min(l.length - 1, i + 1)][0]];
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const h = w * k + extra;
        const [a, b] = [((q[1] - p[1]) / d) * h, ((q[0] - p[0]) / d) * h];
        L.push([x - a, y + b - up * w]);
        R.push([x + a, y - b - up * w]);
      });
      return [...L, ...R.reverse()];
    }));
  }
  ctx.beginPath();
  for (const l of disOutline.get(key)) trace(ctx, l, true);
  ctx.fillStyle = color;
  ctx.fill();
}

// ふちの ぼけた だ円の かげ（たての おび・光の あたり）。かさねた 線で ぼかすと 木の すじに 見えたので、まるい グラデーションを たてに のばす
function haze(ctx, x, y, rx, ry, rgb, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  ctx.fillStyle = rgrad(ctx, 0, 0, 1, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.72})`, `rgba(${rgb},${a * 0.24})`, `rgba(${rgb},0)`]);
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}
// ほそながい はらびれ。前の ふちは かたい とげ、先は 糸の ように ほそい。おなかに そって うしろへ ながす（下へ ひろげると つめに 見えた）
// front・back = つけね → 先。つけねは 色も ふちの 線も なしから はじめる（上の はしを 線で 切ると、はりつけた 葉っぱに 見えた）
function disPelvic(ctx, front, back, tones, g = [front[0], front[front.length - 1]]) {
  const pts = [...front, ...back.slice(0, -1).reverse()];
  shape(ctx, pts, lgrad(ctx, g[0][0], g[0][1], g[1][0], g[1][1], tones), null);
  const [F, K] = [resample(front, 14), resample(back, 14)];
  lines(ctx, [0.3, 0.52, 0.74].map((v) => F.slice(2).map((p, i) => [p[0] + (K[i + 2][0] - p[0]) * v, p[1] + (K[i + 2][1] - p[1]) * v])), 'rgba(74,26,8,0.34)', 0.36);
  tapers(ctx, [[K.slice(2), 0.55, 1, 1], [F.slice(1), 0.8, 1, 0.8]], 'rgba(84,38,14,0.85)');
  return F;
}
// calm = 2まいめの おや: 色と すじを 少しだけ おちつかせて、こどもを 目だたせる
function drawDiscus(ctx, calm = false) {
  disStripes ??= disLines();
  const teal = calm ? ['#a9d9cf', '#84c4c0', '#66aeb2', '#4b8c95', '#33646c'] : ['#a4f0e6', '#66d8d9', '#33b8c8', '#23859d', '#195f74'];
  // むこうがわの はらびれ
  disPelvic(ctx, [[-19, 38], [-12, 45.4], [-3, 51], [6, 54.6], [16, 57.2, 1]], [[-9, 40], [-3, 45], [4, 50.4], [16, 57.2, 1]], ['#7c3414', '#8a3c18', '#a85a30']);
  // おびれ: みじかい うちわ。つけねは からだの 色で、先へ いくほど すきとおる
  const tail = [[46, -7.4], [52.4, -8.2], [58, -11.2], [63.6, -14.8], [66.8, -15], [67.9, -11], [68.2, -7.4], [68.9, -3.4], [68.8, 0.6], [69, 4.4], [68.3, 8.4], [67.9, 12], [66.8, 15.8], [63.6, 15.6], [58, 12], [52.4, 9], [46, 8.2]];
  shape(ctx, tail, hgrad(ctx, 48, 69, ['#a64e1e', '#c4702e', '#dc9450', '#e9b47a', '#f3d6b0']), 'rgba(98,48,20,0.85)', 0.5);

  within(ctx, DIS_RIM, () => {
    // 地の 色: 左上から あたる やわらかい 光。中心は 金茶、右下と ふちは 赤い オレンジ茶
    ctx.fillStyle = rgrad(ctx, -12, -13, 76, calm ? ['#e6b06a', '#dc9a50', '#ca7f3b', '#a4572a', '#6c2f19'] : ['#efaf58', '#e5963f', '#d2752d', '#a8491d', '#6a2511']);
    ctx.fillRect(-56, -58, 118, 118);
    // ひれの まく: つけねに くらい 帯、外は 赤い オレンジ
    DIS_FINS.forEach((f) => {
      const on = (t) => f.B.filter((_, i) => i % 8 === 0).map((b, i) => [b[0] + (f.T[i * 8][0] - b[0]) * t, b[1] + (f.T[i * 8][1] - b[1]) * t]);
      for (const [t, c, w] of [[0.95, 'rgba(238,112,50,0.32)', 7], [0.31, 'rgba(74,20,10,0.24)', 8.4], [0.24, 'rgba(72,19,10,0.3)', 4.8]]) stroke(ctx, on(t), c, w);
    });
    lines(ctx, DIS_RAYS, 'rgba(74,24,8,0.34)', 0.32);
    // 2〜8本めの たての おび: ふちの ぼけた うすい かげ（1本ずつ ぼかすと おそいので、7本を 1まいの 色の うつりかわりで ぬる）
    const bars = ctx.createLinearGradient(-26, 0, 43, 0);
    for (let i = 0; i <= 42; i++) bars.addColorStop(i / 42, `rgba(80,28,10,${(calm ? 0.24 : 0.33) * [0, 0.2, 0.72, 1, 0.72, 0.2][i % 6]})`);
    ctx.fillStyle = bars;
    ctx.fillRect(-26, -54, 69, 108);
    // 水色の すじ: こい ふちどりは つけない（つけると、はりつけた リボンに 見えた）。明るさは からだの 光に あわせる
    disPaint(ctx, rgrad(ctx, -16, -24, 86, teal), 1, 0.06);
    disPaint(ctx, rgrad(ctx, -16, -26, 40, calm ? ['rgba(244,255,248,0.6)', 'rgba(230,255,248,0.3)', 'rgba(220,255,250,0)'] : ['rgba(246,255,250,0.85)', 'rgba(230,255,248,0.4)', 'rgba(220,255,250,0)']), 0.34, 0, 0.2, [-16, -26, 31]);
  });
  // びろうどの はだ: とても 小さい うろこ。すじの 上にも かけて、すじを はだの 中の 色に 見せる
  // （わきの まんなかで いちばん はっきり、ふちでは きえる。1回で ぜんぶ 引くと とても おそいので 4列ずつ）
  ctx.lineWidth = 0.32;
  for (let c = 0; c < DIS_SCALES.length; c += 4) {
    ctx.beginPath();
    for (const l of DIS_SCALES.slice(c, c + 4)) l.forEach(([x, y], i) => {
      const o = l[i - 1];
      if (!o || y - o[1] > 4) ctx.moveTo(x, y);
      else ctx.bezierCurveTo(o[0] + 2.9, o[1] + 0.6, x + 2.9, y - 0.6, x, y);
    });
    ctx.strokeStyle = `rgba(92,38,8,${0.27 - 0.17 * ((c - 13) / 16) ** 2})`;
    ctx.stroke();
  }

  within(ctx, DIS_RIM, () => {
    // 目を とおる おび（1本め）。すじの 上に かさねて うっすら のこし、くびと のどへ むかって 細く きえる
    const bar = resample([[-33.6, -33], [-32, -24], [-31.4, -14], [-31.8, -4], [-33, 7], [-35.6, 18], [-39.4, 27.6]], 14);
    for (const [e, a] of [[2.4, 0.09], [1.6, 0.14], [0.8, 0.19], [0, 0.24], [-0.9, 0.34]]) tapers(ctx, [[bar, 6, 0.55, 0.65]], `rgba(40,15,8,${a})`, e);
    // えらぶた: 1まいの 板の ふち。もりあがった ふちの 光と、うしろに おちる かげ
    const gill = [[-25.6, -19.6], [-20.4, -13], [-17.6, -4], [-17.8, 5], [-21, 13.4], [-27, 20], [-35, 25.4]];
    const g = (d) => gill.map(([x, y]) => [x + d, y + d * 0.3]);
    for (const [d, w, a] of [[2.6, 4.6, 0.08], [1.7, 2.8, 0.12], [0.9, 1.4, 0.16]]) stroke(ctx, g(d), `rgba(66,22,6,${a})`, w);
    tapers(ctx, [[resample(gill, 18), 0.8, 1, 1]], 'rgba(74,26,8,0.62)');
    tapers(ctx, [[resample(g(-1), 18), 1.1, 1, 1]], 'rgba(255,230,180,0.3)');
    // ほおの 骨の うすい もりあがり
    const cheek = resample([[-26.4, 1], [-25.6, 7], [-28.4, 13.4], [-35, 17], [-42, 16.8]], 14);
    tapers(ctx, [[cheek.map(([x, y]) => [x + 0.7, y + 0.6]), 2.4, 1, 1]], 'rgba(80,28,8,0.14)');
    tapers(ctx, [[cheek, 1.1, 1, 1]], 'rgba(255,226,170,0.15)');
    // 左上の 光
    haze(ctx, -8, -20, 36, 17, '255,244,214', calm ? 0.2 : 0.24);
    haze(ctx, -42, -7, 8, 17, '255,240,210', 0.26);
    for (const [w, a] of [[6, 0.06], [3, 0.08]]) stroke(ctx, [...DIS_FACE_DOWN, ...DIS_FACE_UP], `rgba(70,20,4,${a})`, w);
    // ひれの いちばん 外: 赤い オレンジの 帯と、ほそい 水色の ふち
    for (const t of DIS_TIPS) {
      const l = t.slice(1, -1);
      tapers(ctx, [[l, 4.4, 1, 1]], 'rgba(232,84,34,0.8)');
      tapers(ctx, [[l, 1.6, 1, 1]], teal[1]);
    }
  });
  // おの つけねの おび（9本め）と おびれの すじ。からだと おびれに またがって ぼかし、さかいを 見せない（からだの はしで 切ると、おびれを さしこんだ ように 見えた）
  ctx.save();
  ctx.beginPath();
  trace(ctx, DIS_RIM, true);
  trace(ctx, tail, true);
  ctx.clip();
  haze(ctx, 51, 0.4, 9, 13, '168,76,30', 0.95);
  const [A, B, C] = [[[47.4, -6], [47.8, 0.4], [47.4, 6.8]], [[58, -9.8], [59.4, 0.5], [58, 10.8]], [[66.6, -15.4], [69.4, 0.5], [66.6, 16.4]]].map((l) => resample(l, 15));
  lines(ctx, [...A.map((a, i) => [a, B[i]]), ...B.flatMap((b, i) => [-0.5, 0.5].map((d) => [b, [C[i][0], C[i][1] + d]]))], 'rgba(100,44,14,0.4)', 0.38);
  // 水色は すじに そって、先へ いくほど 細く うすく（同じ 長さで 切ると くぎに 見えた）
  const T = [];
  [[2, 0.5, 0], [4, 0.72, 1], [6, 0.6, 0], [8, 0.8, 1], [10, 0.56, 1], [12, 0.66, 0]].forEach(([i, q, dot]) => {
    const at = (t) => (t < 0.5 ? [0, 1].map((c) => A[i][c] + (B[i][c] - A[i][c]) * t * 2) : [0, 1].map((c) => B[i][c] + (C[i][c] - B[i][c]) * (t * 2 - 1)));
    T.push([resample([0, 0.4, 0.7, 1].map((t) => at(t * q)), 8), 1.15, 1, 1]);
    if (dot) T.push([resample([at(q + 0.07), at(q + 0.12), at(q + 0.17)], 5), 0.6, 1, 1]);
  });
  tapers(ctx, T, hgrad(ctx, 48, 68, calm ? ['rgba(110,180,180,0.9)', 'rgba(130,196,192,0.8)', 'rgba(150,206,200,0.3)'] : ['rgba(60,186,200,0.95)', 'rgba(84,206,212,0.85)', 'rgba(120,216,216,0.35)']));
  haze(ctx, 48.6, 0.4, 6.4, 15, '40,14,8', 0.86);
  ctx.restore();
  // りんかく: 光の あたる 左上は うすく、右下は こく。おの つけねの ところは ひかない
  const cut = DIS_FACE_UP.length + DIS_TIPS[0].length + 3;
  stroke(ctx, [...DIS_RIM.slice(cut), ...DIS_RIM.slice(0, cut)], lgrad(ctx, -40, -40, 40, 40, ['#94542a', '#74391a', '#54260e']), 0.55);
  // 口: 小さく、少しだけ 前へ 出た やわらかい くちびる。口の 線は みじかく 水平（下げると すねた かおに 見えた）
  haze(ctx, -50, 2.7, 2.2, 1.5, '255,214,170', 0.45);
  haze(ctx, -49.6, 6.2, 2, 1.3, '255,206,160', 0.4);
  tapers(ctx, [[resample([[-50.9, 4.6], [-49.2, 4.7], [-47.2, 4.6]], 7), 0.6, 0.4, 1]], 'rgba(62,20,8,0.85)');
  tapers(ctx, [[resample([[-49.6, 8.2], [-48, 7.9], [-46.4, 7]], 7), 1.1, 1, 1]], 'rgba(80,28,8,0.3)');
  disc(ctx, -44, -4, 0.55, 'rgba(50,18,8,0.75)');
  // 目: ふかい 赤の こうさい。あさい くぼみに はまって いる ように、上に かげ
  const [ex, ey, er] = DIS_EYE;
  haze(ctx, ex + 0.3, ey - 0.6, er * 1.6, er * 1.55, '30,8,4', 0.6);
  disc(ctx, ex, ey, er, rgrad(ctx, ex - 0.6, ey + 1, er * 1.25, ['#f0693c', '#dc3a20', '#b01c12', '#5c0c0a']), 'rgba(30,8,6,0.8)', 0.3);
  lines(ctx, Array.from({ length: 14 }, (_, i) => [0.6, 0.78 + 0.12 * Math.sin(i * 2.6)].map((r) => [ex + Math.cos(i * 0.449 + 0.14 * Math.sin(i * 3.7)) * er * r, ey + Math.sin(i * 0.449 + 0.14 * Math.sin(i * 3.7)) * er * r])), 'rgba(90,10,8,0.3)', 0.3);
  disc(ctx, ex, ey, er * 0.52, '#0b0707', 'rgba(250,176,96,0.75)', 0.32);
  disc(ctx, ex - 1.2, ey - 1.4, 1, rgrad(ctx, ex - 1.2, ey - 1.4, 1, ['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.7)', 'rgba(255,255,255,0)']));
  // むなびれ: ほとんど すきとおった うちわ。えらぶたの すぐ うしろの 細い つけねから ひろがり、下の もようが 見える
  const pec = [[-16.6, 5.4], [-10, 1.8], [-2.6, -0.4], [3.6, -0.2], [7.4, 2.6], [8.2, 6], [7.4, 9.4], [4.6, 12.4], [-0.6, 14], [-7.4, 13.4], [-13.4, 11.2], [-16.8, 9]];
  shape(ctx, pec.map(([x, y]) => [x + 0.9, y + 1.8]), 'rgba(60,20,4,0.13)', null);
  shape(ctx, pec, rgrad(ctx, -17, 7, 26, ['rgba(236,160,84,0.7)', 'rgba(255,214,150,0.34)', 'rgba(255,232,196,0.26)', 'rgba(255,240,216,0.36)']), 'rgba(110,54,20,0.3)', 0.3);
  const [pa, pb] = [resample([[-16.2, 5.8], [-16.4, 8.8]], 11), resample([[-1.6, -0.2], [4.6, 0.6], [8, 5.6], [5.8, 11.2], [-1, 13.6]], 11)];
  lines(ctx, pa.map((a, i) => [a, [(a[0] + pb[i][0]) / 2, (a[1] + pb[i][1]) / 2 + (i - 5) * 0.16], pb[i]]), 'rgba(104,50,16,0.36)', 0.32);
  haze(ctx, -16, 7.2, 3, 2.9, '214,120,50', 0.95); // 肉の ある つけね
  tapers(ctx, [[resample([[-16.8, 3.8], [-17.6, 7], [-16.8, 10.4]], 7), 0.9, 1, 1]], 'rgba(70,24,6,0.55)');
  // 手前の はらびれ: おなかの 中ほどから うろこの はだが そのまま のびる
  const F = disPelvic(ctx, [[-25.4, 32], [-22.8, 39.4], [-16.6, 46.6], [-7.4, 53], [3, 57.4], [14.6, 60.8, 1]], [[-14.6, 34.6], [-11.6, 41], [-5.4, 47.8], [2.6, 54], [14.6, 60.8, 1]], ['rgba(190,88,34,0)', 'rgba(192,90,36,0.9)', '#c8662c', '#cf7234', '#d8864a', '#dc9054'], [[-16, 35], [-24, 60]]);
  tapers(ctx, [[F.slice(3, 13).map(([x, y]) => [x + 1.1, y - 0.9]), 0.9, 1, 1]], teal[1]);
}
const discus = {
  group: 'cichlid', level: 2, similar: ['angelfish', 'bluegill', 'oscar'],
  box: [-54, -55, 71, 62],
  draw(ctx) { drawDiscus(ctx); },
};
// 2まいめ: おやの からだに こどもが あつまる（おやの からだから でる ミルクの ような ものを たべる）。
// こどもは うまれて 2しゅうかんくらい。まだ まるく なく、ほそながい 小さな さかな（ながさは おやの 1/12〜1/15）で、目が 大きい。
// 口を おやの はだに つけて いるので、口の 場所から 決める。むき・まがり・大きさは 1ぴきずつ かえる（れつに ならべると シールに 見えた）。
// [口の x, 口の y, しっぽの むき, ながさ, まがり, からだの ふとさ]
const FRY_EDGE = [[22, -48.8, -1.1, 9.4, 0.9, 1], [53.2, -27.4, -0.45, 8.4, -0.8, 0.9], [44.4, 38.2, 0.9, 9.2, 0.9, 0.95]];
const FRY = [[10.4, -31.6, -0.8, 9.8, 1.1, 1.05], [16.6, -25.4, -0.1, 8.4, -0.9, 0.86], [29.6, -34, -0.6, 9.2, 1.2, 0.95], [-0.4, -21.8, 0.35, 8.8, -1, 0.92], [8, -16, 0.6, 10, 1, 1.06], [23, -18.6, 0.1, 9.4, -1.3, 0.96], [36, -21.6, -0.3, 8.2, 0.8, 0.85], [34.4, -10.6, 0.3, 10, 1.1, 1.08], [18.8, -5.6, 0.85, 8.6, -0.7, 0.88], [14.6, 11.4, 0.2, 9, 1.3, 0.94], [30, 8.4, 0.65, 9.8, -0.9, 1.04], [20, 23.6, 1.15, 8.4, 0.8, 0.9], [56.2, 24, 0.15, 9.2, 0.9, 0.98]];
function drawFry(ctx, [x, y, ang, len, bend, fat], shade = true) {
  const s = len / 10;
  const [c, n] = [Math.cos(ang) * s, Math.sin(ang) * s];
  const P = (l) => l.map(([a, v, k]) => { const b = v * fat + bend * (a / 6) ** 2; const p = [x + a * c - b * n, y + a * n + b * c]; return k ? [...p, k] : p; });
  const body = P([[0, 0.2], [0.9, -1.1], [2.4, -1.95], [4.2, -1.85], [6.2, -0.95], [7.8, -0.45], [7.8, 0.45], [6.2, 0.9], [4.2, 1.8], [2.4, 1.9], [0.9, 1.3]]);
  if (shade) shape(ctx, body.map(([a, b]) => [a + 0.7, b + 1.3]), 'rgba(60,20,4,0.24)', null);
  // ひれは ほとんど すきとおる。3まいを 1回で ぬる（1まいずつ ぬると おそい）
  ctx.beginPath();
  for (const f of [[[7.4, -0.4], [8.8, -1.4], [10, -1.7], [9.8, 0], [10, 1.7], [8.8, 1.4], [7.4, 0.4]], [[2.8, -1.4], [4.6, -2.7], [6.8, -1.9], [7, -0.6]], [[3.8, 1.5], [5.2, 2.5], [6.9, 1.8], [7, 0.6]]]) trace(ctx, P(f), true);
  ctx.fillStyle = 'rgba(244,234,216,0.74)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,46,34,0.65)';
  ctx.lineWidth = 0.2;
  ctx.stroke();
  shape(ctx, body, lgrad(ctx, x + 4 * c + 1.6 * n, y + 4 * n - 1.6 * c, x + 4 * c - 1.6 * n, y + 4 * n + 1.6 * c, ['#4a3626', '#86684c', '#d2b890']), '#4a3222', 0.24);
  lines(ctx, [P([[3.5, -1.5], [3.6, 0.8]]), P([[5, -1.1], [5.1, 0.6]])], 'rgba(40,24,14,0.4)', 0.6 * s); // うすい しまは この ころから
  const [e] = P([[1.75, -0.25]]);
  disc(ctx, e[0], e[1], 0.86 * s, '#e6d2a6');
  disc(ctx, e[0], e[1], 0.66 * s, '#0c0808');
}
const discusParent = {
  box: [-54, -58, 71, 62],
  draw(ctx) {
    drawDiscus(ctx, true);
    for (const f of FRY_EDGE) drawFry(ctx, f, false); // おやの うしろに 描くと、あたまが ひれに かくれて「あたまの ない 魚」に 見えた
    for (const f of FRY) drawFry(ctx, f, f[0] < 44); // からだの 外には かげを つけない（白い ところに かげだけが うく）
  },
};

// ---------- ベタ（オス。トラディショナル＝ベールテール） ----------
// 6〜8cm。からだは ほそい（高さ ÷ 口先から おの つけね = 0.27）。ひとが そだてて ひれを 大きく した ひんしゅ。
// 大きな ひれ 3まい: せびれ（からだの まんなかより うしろ。つけねが せまく、先が うしろへ なびく）・
// しりびれ（つけねが とても 長く、うしろほど ふかい）・おびれ（切れこみの ない 1まいの ベール。うしろへ 出て たれさがる）。
// 飼育の 資料の 比: まんなかの せびれの すじ ＝ しりびれの はばの 1.5ばい、おびれの すじ ＝ 2ばい。
// 3まいの あいだは ほそく あけて、かげの 絵で 1つの かたまりに ならない ように する。はらびれは のどの 下の 2本の リボン。
// 色は ロイヤルブルーだけ（赤や オレンジに すると キンギョ・グッピーに 見える）
const BET_T = {
  top: [[-63, -2.4], [-62, -4.4], [-57, -7], [-50, -9.2], [-41, -10.8], [-30, -11.4], [-18, -11.2], [-6, -10.2], [5, -8.8], [12, -7.8], [18, -6.6], [21, -3.6]],
  bot: [[21, 3.6], [18, 6.8], [12, 8], [4, 9.2], [-8, 10.4], [-20, 11.2], [-32, 11], [-43, 9.4], [-52, 6.6], [-58.4, 3.4], [-62, 0.4]],
  gill: [[-42, -10.6], [-38.4, -4], [-38.8, 3.4], [-42.4, 9.2]],
};
const betta = {
  group: 'labyrinth', level: 2, similar: ['guppy', 'angelfish', 'kissingGourami'],
  box: [-66, -44, 91, 61],
  draw(ctx) {
    const F = handBody(BET_T);
    const edge = '#0a1240';
    const stops = ['#101c6c', '#1c38b4', '#2c5ce0', '#4a8cf2'];
    const f = { edge, ray: 'rgba(8,14,66,0.55)', light: 'rgba(150,210,255,0.24)', stops };
    // おびれ
    veil(ctx, { base: [[15, -6.6], [17, 0], [15, 6.8]], front: [[15, -6.6], [28, -15], [46, -20], [62, -16]], tip: [[62, -16], [78, -7], [87, 14], [83, 38], [71, 55]], back: [[15, 6.8], [30, 11], [54, 27], [71, 55]] }, { ...f, n: 19, seed: 51, wave: 1.8, waves: 6, folds: [[0.24, 7, 0.1], [0.5, 8, 0.12], [0.78, 6, 0.12]] });
    // しりびれ（つけね: はらびれの すぐ うしろから おの つけねまで）
    veil(ctx, { base: [[-30, 10], [-18, 10.4], [-2, 8.8], [13, 6.4]], front: [[-30, 10], [-27, 19], [-20, 27.4]], tip: [[-20, 27.4], [-3, 36], [16, 46.6], [39, 58]], back: [[13, 6.4], [25, 17], [34, 34], [39, 58]] }, { ...f, n: 21, seed: 52, wave: 1.7, waves: 7, folds: [[0.3, 5, 0.1], [0.58, 6, 0.12], [0.82, 6, 0.12]] });
    // せびれ（つけねは せまい）
    veil(ctx, { base: [[-17, -10.4], [-6, -9.6], [4, -8]], front: [[-17, -10.4], [-15, -22], [-8, -34], [4, -40.6]], tip: [[4, -40.6], [17, -41.4], [29, -36.4], [37.4, -28.4]], back: [[4, -8], [12, -15], [23, -21.6], [37.4, -28.4]] }, { ...f, n: 13, seed: 53, wave: 1.4, waves: 4, folds: [[0.34, 5, 0.1], [0.7, 5, 0.12]] });
    // はらびれ: のどの 下の 1か所から 2まい 重なって 生え、先だけ 分かれる。まんなかが 少し ひろく 先の とがる、すじの ある ひれ。からだより 先に 描いて つけねを からだの 下へ かくす
    // （同じ 細さの 2本を はなして まっすぐ 下げると、2本の あしや ひげに 見えた）
    for (const [sp, w, k] of [[[[-36, 5], [-35.4, 14], [-32, 23.4], [-26.4, 31.4], [-18.6, 38.4]], [5, 7, 6.4, 4, 0.5], 0], [[[-39, 5], [-39.8, 15], [-38, 26], [-33, 36.6], [-24.4, 47]], [5.6, 8, 7.6, 4.8, 0.5], 1]]) {
      const o = ribbon(sp, w);
      const p = Array.isArray(o) ? o : o.outline;
      shape(ctx, p, vgrad(ctx, 8, 47, k ? ['#182a90', '#2850d0', '#4074e4', '#a8c8fa'] : ['#121e70', '#1c3ca8', '#2850bc', '#8fb2ec']), edge, 0.6);
      within(ctx, p, () => lines(ctx, [-0.32, -0.11, 0.11, 0.32].map((d) => { const m = resample(sp, 5); return m.map(([x, y], i) => [x + d * w[i], y - d * w[i] * 0.4]); }), 'rgba(8,14,66,0.5)', 0.4));
    }
    fish(ctx, {
      edge, finTone: ['#5a8cf0', '#2448c0', '#101c6c'],
      body: F.body,
      stops: ['#0e1a66', '#163096', '#1f48c4', '#2a5edc', '#2450c6', '#15297e'],
      over(c) {
        // 青みどりの 光は まだらに（ぜんたいを 同じに 光らせると くさりの あみに 見えた）
        for (const [x, y, q] of [[-26, -3, 11], [-7, 1.4, 12], [6, -2.4, 8]]) disc(c, x, y, q, rgrad(c, x, y, q, ['rgba(70,206,226,0.5)', 'rgba(70,206,226,0.2)', 'rgba(70,206,226,0)']));
        // うろこは せなか・おなか・おの つけねへ むかって うすく する
        const fade = (rgb, a) => vgrad(c, -11.4, 11.2, [0.12, 0.6, 1, 0.9, 0.5, 0.08].map((k) => `rgba(${rgb},${a * k})`));
        scaleNet(c, F.body, { size: 3.6, box: [-41, -12, 18, 12], color: fade('6,12,60', 0.6), light: fade('110,222,242', 0.62), width: 0.42 });
        // せなかの つやは 両はしへ うすく きえる 帯と、うろこ 1まいずつの 小さな 光（つづいた 白い 線に すると プラスチックに 見えた）
        const glow = (a) => hgrad(c, -40, 12, [0, 0.7, 1, 0.75, 0.35, 0].map((k) => `rgba(214,238,255,${a * k})`));
        for (const [w, a] of [[4.4, 0.1], [2.4, 0.12]]) stroke(c, [[-40, -6.4], [-20, -7], [-4, -6], [12, -4]], glow(a), w);
        const r = seeded(54);
        const bits = [];
        for (const [y, x0, k] of [[-9.19, -39.2, 0.5], [-6.38, -41, 1], [-3.58, -39.2, 0.4]]) {
          for (let x = x0; x < 12; x += 3.6) {
            const w = k * (0.35 + r() * 0.65);
            bits.push([[-1.1, -0.75, -0.4, -0.05, 0.3].map((q) => [x - 0.9 + 2.2 * Math.cos(q), y + 2.2 * Math.sin(q)]), w]);
          }
        }
        tapers(c, bits, glow(0.62));
        c.fillStyle = hgrad(c, 0, 20, ['rgba(20,36,140,0)', 'rgba(20,36,140,0.55)', 'rgba(16,28,108,1)']);
        c.fillRect(0, -12, 22, 24);
      },
      head: F.head,
      headTone: 'rgba(8,10,40,0.5)',
      // えらぶたの 下の 青みどりの つやは、ふちの ない ぼんやりした 光で（線で 引くと ふでの あとに 見えた）
      headDetail(c) {
        shape(c, ell(-44, 4.6, 7.4, 5.2, 20, -0.2), rgrad(c, -43.6, 4.4, 7.2, ['rgba(70,196,226,0.42)', 'rgba(70,196,226,0.2)', 'rgba(70,196,226,0)']), null);
      },
      gill: BET_T.gill,
      preop: [[-46.4, -4], [-45, 1], [-46.6, 5.4]],
      mouth: [[-63, -2], [-60.8, -0.8], [-59, -0.6]],
      nostril: [-60, -4.4],
      front: [
        { pts: [[-38, 1.6], [-31, -1.4], [-24.6, 0.6], [-22.4, 4.4], [-26, 7.4], [-32, 7.4], [-37.6, 5.6]], tone: ['rgba(206,226,255,0.6)', 'rgba(150,186,244,0.5)', 'rgba(90,130,220,0.5)'], base: [[-38, 1.8], [-37.6, 5.4]], tip: [[-25, 0.4], [-22.6, 4.4], [-27, 7.4]], n: 8, ray: 'rgba(16,30,100,0.4)', shade: false },
      ],
      eye: [-54.4, -2.8, 2.9, { iris: '#8c9cae', pupilR: 0.7 }],
      after(c) {
        // おの つけねの はしの 線を けして、からだの 色を そのまま おびれへ つなぐ（はしが 見えると そで口の ように 見えた）
        shape(c, [[8, -7.6], [14, -6.8], [20, -6.2], [27, -7], [31, 0], [27, 7], [20, 6.2], [14, 7], [8, 8]], hgrad(c, 8, 31, ['rgba(20,34,128,0)', 'rgba(18,31,118,0.5)', 'rgba(17,30,114,0.95)', 'rgba(18,34,124,0.6)', 'rgba(20,38,136,0)']), null);
        tapers(c, [-5, -3.3, -1.7, 0.2, 1.8, 3.4, 5].map((y, i) => [[[14 + (i % 3) * 1.6, y * 0.86], [19, y * 0.96], [24, y * 1.2], [31 - (i % 2) * 2, y * 1.64]], 0.6]), 'rgba(6,10,56,0.6)');
      },
    });
  },
};

// ---------- ソードテール（オス。あかい ひんしゅ） ----------
// 6〜12cm。からだは ほそい つつ形（高さ ÷ 口先から おの つけね = 0.27）で、せなかは せびれの まえが いちばん 高い ゆるい 弧、おの つけねが 太い。あたまは 小さく とがり、口は うわむき。
// おびれは ふつうの 大きさの まるい うちわ形で、いちばん 下の すじだけが まっすぐ うしろへ のびて「つるぎ」に なる（おびれの 先から からだの 半分 あまり）。
// つるぎは 1本だけ（上にも あると べつの ひんしゅ）。おびれと つるぎは 1つの りんかくで 描き、つけねから 先まで まっすぐ 細く する（べつの 形を のせると、しっぽの 下に さした ほうちょうに 見えた）。
// つるぎは きいろ〜オレンジで、下の ふちが 太く くろい（しるし なので 線では なく 帯の はばで）。上の ふちは 細く くろい。くろは つるぎの はばに あわせて 細く し、先まで きいろを のこす
// （先が まっくろだと えんぴつや はりに 見えた）。すじを とおして、かたい ものでは なく ひれだと 分かる ように する。
// せびれは からだの まんなかから はじまる 大きめの おうぎ。オスの しりびれは 細い ぼう（交接器）
const SW_T = {
  // せなかは 口から せびれまで ほぼ まっすぐで、口は 上を むく（キンギョや コイの まるい かおに しない）
  top: [[-70.4, -3.4], [-68.8, -5], [-63, -7.4], [-56, -9.8], [-47.6, -12], [-37, -13.8], [-26, -14.6], [-14, -14.5], [0, -12.8], [14, -10.6], [24, -9.1], [31, -8.5], [34, -5]],
  bot: [[34, 5], [31, 8], [23, 8.8], [13, 9.6], [0, 11], [-13, 12.4], [-27, 13], [-40, 12], [-51, 9.2], [-60, 5.2], [-66.6, 1.2], [-69.6, -1.6]],
  gill: [[-45.4, -12.4], [-41, -4], [-41.4, 4], [-45.6, 11]],
};
// おびれ＋つるぎ。おびれは 上も 下も そろった まるい うちわ形に して（下を つるぎに とけこませると、上半分だけの おに 見えた）、下の かどの すじだけが のびる。
// 上の ふち → まるい うしろの ふち → つるぎの 上の ふち → まるい さき → 下の ふち
const SW_UP = [[61, 7.4], [66, 10.8], [78, 12.8], [92, 14.4], [107, 15.7]];
const SW_LOW = [[22, 5], [33, 8.4], [43, 13], [54, 16.2], [65, 17.9], [78, 18.7], [92, 18.3], [107, 17.2]];
const SW_TAIL = [[22, -4, 1], [32, -8.8], [41, -14.6], [49, -18.2], [56, -17.4], [61, -12], [63.2, -4], [62.4, 2.6], ...SW_UP, [109, 16.5], ...SW_LOW.slice().reverse()];
const swordtail = {
  group: 'livebearer', level: 2, similar: ['guppy', 'mosquitofish'],
  box: [-73, -36, 112, 24],
  draw(ctx) {
    const F = handBody(SW_T);
    const edge = '#7a1c06';
    const ray = 'rgba(140,34,8,0.42)';
    const soft = ['rgba(255,176,110,0.96)', 'rgba(244,108,48,0.94)', 'rgba(214,64,22,0.94)'];
    // ひれの つけねの かげは あたたかい 赤ちゃ（黒を かさねると オレンジが にごって カーキ色に 見えた）
    const warm = (c, f) => {
      fin(c, f.pts, f.tone ?? soft, edge, { ...f, shade: false });
      if (f.base) within(c, f.pts, () => { for (const w of [7, 4]) stroke(c, f.base, 'rgba(176,34,4,0.18)', w); });
    };
    warm(ctx, { pts: SW_TAIL, base: [[29, -8], [32, 0], [30, 6]], tip: [[48, -18], [58.6, -15.6], [63, -5], [61.6, 6], [55, 17.4]], n: 19, branch: true, ray });
    within(ctx, SW_TAIL, () => {
      // おびれの 下の かどの すじが そのまま つるぎに なる: オレンジから 黄色へ 長い きょりで うつる
      shape(ctx, [[34, 6], [46, 9], [57, 9], ...SW_UP.slice(1), [112, 16], [107, 20], [65, 23], [34, 12]], hgrad(ctx, 40, 108, ['rgba(255,170,60,0)', 'rgba(255,178,60,0.55)', '#ffb642', '#ffbe4a', '#fbb040']), null);
      const mix = (v) => SW_LOW.slice(1).map(([x, y], i) => { const t = SW_UP[Math.max(0, i - 3)][1]; return i < 3 ? [x, y - (1 - v) * (3 + i * 2.2)] : [x, y + (t - y) * (1 - v)]; });
      tapers(ctx, [0.3, 0.45, 0.6].map((v) => [resample(mix(v), 22), 0.5, 1, 0.6]), 'rgba(168,64,8,0.6)');
      // 下の くろい ふち: おの からだの 中に かくれた つけねで はば 0 から はじまり、うしろへ だんだん 太く、つるぎが 細く なるのに あわせて また 細く。いつも りんかくの 上に おく
      const low = resample(SW_LOW, 30);
      const thick = (i) => Math.min(2.7, Math.max(0, i - 4) * 0.24) * Math.min(1, 0.22 + (29 - i) * 0.085);
      shape(ctx, [[22, 5, 1], ...low.slice(1).map(([x, y], i) => [x, y - thick(i + 1)]), [108.4, 18, 1], ...low.slice(1).reverse().map(([x, y]) => [x, y + 1])], '#0e0a0a', null);
      // 上の ふちも 細く くろい（はば 0 から はじめる）
      tapers(ctx, [[resample([[62, 9], ...SW_UP.slice(1), [109, 16.4]], 16), 1.3, 1, 0.5]], '#1a0f0a');
    });
    for (const f of [
      // せびれ（大きめの おうぎ。つけねが ひろい）
      { pts: [[-24, -13.4], [-21.4, -22], [-17.4, -30.4], [-12, -33.4], [-3, -31.6], [6, -26.4], [11, -20], [8.4, -15], [5, -10.6]], base: [[-23, -13.6], [-10, -13.4], [5, -11.2]], tip: [[-17, -31], [-10, -33.2], [4, -27.6], [10.8, -20]], n: 13, branch: true, ray },
      // はらびれ
      { pts: [[-27, 11.6], [-23.4, 20.6, 1], [-17.4, 19], [-17, 11.6]], base: [[-27, 11.8], [-17, 11.6]], tip: [[-23.4, 20.6], [-17.6, 18.8]], n: 6, ray },
      // しりびれ（オスは うしろへ のびる 細い ぼう。おなかに そわせる）
      { pts: [[-14, 11], [-9, 14], [-2, 16.8], [6, 18.8], [10, 19.2, 1], [7, 17], [2, 14.4], [-1.6, 10]], base: [[-12, 11.4], [-2.6, 10.8]], tip: [[8, 18.8], [8.4, 18]], n: 4, ray },
    ]) warm(ctx, f);
    // せびれの あかい てん（すじの あいだに ふぞろいに ならぶ。野生にも ある もよう）
    for (const [x, y, q] of [[-18.6, -21.6, 1], [-15, -20.6, 0.8], [-11, -21, 1.1], [-6.6, -19.6, 0.8], [-2, -19.4, 1], [2.8, -17.6, 0.8], [-14.6, -26.6, 0.9], [-9.8, -27.4, 0.8], [-5, -26, 1], [0.4, -24.4, 0.8], [5, -22, 0.9]]) oval(ctx, x, y, q, q * 0.62, 'rgba(168,28,8,0.6)', null, 1, 0.5);
    fish(ctx, {
      edge, finTone: soft,
      body: F.body,
      stops: ['#c4300a', '#dc4210', '#ec5518', '#f26824', '#f97c34', '#ff9450', '#ffa868'],
      pattern(c) {
        // わきの まんなかの 少し こい すじ（野生の すがたの なごり）
        for (const [w, a] of [[4, 0.24], [2.6, 0.34], [1.2, 0.3]]) stroke(c, [[-41, -1.8], [-10, -0.8], [31, -0.4]], `rgba(150,16,6,${a})`, w);
        for (const y of [-5.6, 4]) stroke(c, [[-40, y - 0.6], [-10, y], [26, y * 0.9]], 'rgba(160,24,6,0.16)', 1.3);
      },
      scales: { size: 3.4, color: 'rgba(130,24,4,0.24)', light: 'rgba(255,220,180,0.26)', box: [-44, -14, 33, 13], width: 0.4 },
      head: F.head,
      headTone: 'rgba(230,80,24,0.2)',
      gill: SW_T.gill,
      preop: [[-51, -6], [-48.8, 0], [-51, 6]],
      mouth: [[-70.2, -3], [-68.4, -1.8], [-66, -1.2]],
      nostril: [-65.4, -5.2],
      shine: [[-40, -8.6], [-20, -9.2], [4, -7.8], [28, -5]],
      front: [
        { pts: [[-41, 3], [-34, 2.4], [-26.6, 5.6], [-25, 9.4], [-31, 10.4], [-39, 8]], tone: ['rgba(255,236,214,0.8)', 'rgba(255,204,160,0.7)', 'rgba(240,160,104,0.7)'], base: [[-41, 3], [-39.6, 7.6]], tip: [[-27, 5.6], [-25.2, 9.2], [-31, 10.2]], n: 8, ray: 'rgba(130,40,10,0.36)', shade: false },
      ],
      eye: [-59.6, -3.2, 3.2, { iris: '#cf9a48', pupilR: 0.68 }],
      after(c) {
        // おなかの ふちの かげを あたたかい オレンジで うわぬり（かげが 灰色に しずまない ように）
        within(c, F.body, () => { for (const w of [5, 3]) stroke(c, [[-60, 6.6], [-46, 11.6], [-27, 13.6], [-5, 12], [14, 9.8], [32, 8.6]], 'rgba(250,112,40,0.34)', w); });
        // おの つけねの はしの 線を けして、からだの 色を そのまま おびれへ とかす（まっすぐ 切れた はしが 見えると、おびれを さしこんだ ように 見えた）
        within(c, [[16, -9.6, 1], [26, -8.7], [32, -8.4], [46, -15.6, 1], [46, 13, 1], [32, 7.8], [26, 8.2], [16, 8.8, 1]], () => {
          c.fillStyle = hgrad(c, 18, 46, ['rgba(238,92,32,0)', 'rgba(238,92,32,0.75)', '#ee5e22', 'rgba(240,96,38,0.8)', 'rgba(242,104,44,0)']);
          c.fillRect(16, -15, 30, 26);
          tapers(c, [[resample([[20, -0.5], [34, -0.2], [46, 0.2]], 9), 3.4, 1, 1]], 'rgba(150,20,6,0.3)');
        });
        tapers(c, [-6.6, -4.4, -2.2, 0, 2.2, 4.4].map((y, i) => [[[24 + (i % 3) * 2, y], [32, y * 1.08], [39, y * 1.3], [46 - (i % 2) * 2, y * 1.62]], 0.55]), 'rgba(140,34,8,0.42)');
        // せなかと おなかの ふち線を おびれの ふちまで 引きなおす（とかした 色が 線に かぶり、そこだけ 細く かすれて 見えた）
        tapers(c, [
          [resample([...SW_T.top.slice(-6, -2), [28.4, -9], [31, -8.7], [34, -9.9], ...SW_TAIL.slice(2, 5)], 40), 0.62, 0, 0.6],
          [resample([...SW_T.bot.slice(1, 5).reverse(), [28.6, 8.45], ...SW_LOW.slice(1, 4)], 36), 0.62, 0, 1],
        ], edge);
      },
    });
  },
};

// ---------- まとめ ----------

export const SPECIES = { ranchu, telescopeGoldfish, discus, betta, swordtail };

// 見分けポイントの 印の 場所（marks の じゅんに 1つずつ、描いた ところの 上）
export const MARK_POINTS = {
  ranchu: [[-37, -19], [8, -24.6], [4, 9], [61, -10]],
  telescopeGoldfish: [[-38, -3], [2, 0], [98, 12], [16, 15]],
  discus: [[22, 3], [2, -31.3], [20, 47], [-33, 10]],
  betta: [[72, 14], [-14, 0], [8, -30], [-40.4, 28]],
  swordtail: [[86, 14.6], [70, 18], [-26, 2], [-8, -24]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（ずかんの 詳細ページ）。marks は [見分けポイントの 番号（0から）, x, y]
telescopeGoldfish.alt = { ...telescopeTop, marks: [[0, -33, -26], [1, 4, -14], [2, 84, 32]] };
discus.alt = { ...discusParent, marks: [[0, -9, -19], [2, 12, -47.6], [3, -33, 10]] };
