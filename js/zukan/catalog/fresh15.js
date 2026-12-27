// catalog/fresh15.js — たんすいの ずかん画（v0.54.0 で 足した 20種の うち 5種: キッシンググラミー・シルバーハチェット・バタフライフィッシュ・オスカー・スマトラ）。
// きまりは catalog/sea.js の 先頭と 同じ（りんかくは 種類ごとに 手で 決める・ひれは つけねを ひろく からだに かさねる・目は 自然に）。
// まず かげ（1色）で 分かれる すがたを えらんだ: むかいあう 2ひき／おのの はの おなかと つばさ／たいらな せなかと 糸／3まいの うちわの うしろ／大きい 1ぴきと 小さい 2ひき
// - 5種とも 写真は 開けなかった（しらべる サイトに つながらない）。文の 資料（FishBase などの ひれの すじの 数・からだの 比・もようの 場所）と
//   編集の メモの 数だけで たしかめて ある（写真とは くらべて いない）
// - からだの 点は 真横・左むきで 決めて、pose で かたむけたり 鏡うつしに したり して 描く。色の 帯・うろこ・もようも いっしょに うつるので からだの まるみに そう

import { PI, ell, shape, stroke, disc, within, vgrad, lgrad, rgrad, seeded, resample, snake } from '../draw.js';

// ---------- 部品 ----------

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// よこむき・左むきの 点を、まがり（bend）→ 大きさ s → かたむき deg（プラスで あたまが 上）→ 鏡うつし（flip で 右むき）→ 場所 の じゅんに うつす
function pose({ deg = 0, x: ox = 0, y: oy = 0, s = 1, flip = false, bend = () => 0 } = {}) {
  const c = Math.cos((deg * PI) / 180) * s;
  const n = Math.sin((deg * PI) / 180) * s;
  const f = flip ? -1 : 1;
  const at = (p) => {
    const y = p[1] + bend(p[0]);
    const q = [(p[0] * c - y * n) * f + ox, p[0] * n + y * c + oy];
    if (p[2]) q.push(p[2]);
    return q;
  };
  const all = (list) => list.map(at);
  all.at = at;
  all.s = s;
  return all;
}

// 線分を たくさん 1つの パスで 引く（1本ずつ ひくと おそい）
function lines(ctx, list, color, width) {
  ctx.beginPath();
  for (const l of list) {
    ctx.moveTo(l[0][0], l[0][1]);
    for (let i = 1; i < l.length; i++) ctx.lineTo(l[i][0], l[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// ふちの ぼけた だ円の 光・かげ
function haze(ctx, x, y, rx, ry, rgb, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = rgrad(ctx, 0, 0, rx, [`rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.7})`, `rgba(${rgb},${a * 0.25})`, `rgba(${rgb},0)`]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// 両はしが 細く きえる 線
const taper = (ctx, pts, w, color, a = 0.08, b = 0.08) => shape(ctx, snake(pts, [a, w * 0.7, w, w, w * 0.7, b], 24).outline, color, null);

// ぼんやりした 帯の 光・かげ
function glow(ctx, line, w, rgb, a, n = 6) {
  for (let k = 1; k <= n; k++) shape(ctx, snake(line, [0.1, (w * k) / n * 0.8, (w * k) / n, (w * k) / n * 0.8, 0.1], 16).outline, `rgba(${rgb},${a / n})`, null);
}

// 線の 上の x での y（はしより 外は はしの 高さ）
function yAt(line, x) {
  if (x <= line[0][0]) return line[0][1];
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]];
    if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
  }
  return line[line.length - 1][1];
}

const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function tint(S, t) {
  const x = Math.min(0.9999, Math.max(0, t)) * (S.length - 1);
  const i = Math.floor(x);
  return `rgb(${S[i].map((v, k) => Math.round(v + (S[i + 1][k] - v) * (x - i))).join(',')})`;
}

// からだ 1ぴき分: S = { top（せなか。前→うしろ）, bot（おなか。前→うしろ）, face（口先。下→上）}。
// at(x, v) = せなか 0 〜 おなか 1 の 間の 点（絵の 座標）
function form(S, put) {
  const top = resample(S.top, 60);
  const bot = resample(S.bot, 60);
  const at = (x, v, off = 0) => {
    const a = yAt(top, x);
    return put.at([x, a + (yAt(bot, x) - a) * v + off]);
  };
  const rail = (v, x0, x1, off = 0, n = 14) => Array.from({ length: n }, (_, i) => at(x0 + ((x1 - x0) * i) / (n - 1), v, off));
  const corner = (l) => l.map((p, i) => (i === l.length - 1 ? [p[0], p[1], 1] : p)); // うしろの はしは まっすぐ 切る（まるめると おびれの つけねに こぶが 出た）
  const outline = put([...S.face, ...corner(S.top), ...corner(S.bot).reverse()]);
  // りんかくの 線は おの つけねで とじない（とじると おびれを さしこんだ 栓に 見える）
  const open = put([...S.bot.slice().reverse(), ...S.face, ...S.top]);
  const x1 = S.top[S.top.length - 1][0];
  // 見える りんかくの 線は おの つけねの 手前で とめ、さいごは 細く きえる（はしまで 同じ 太さで 引くと、おびれの 上に みじかい 棒が つき出た）
  const cut = x1 - 5;
  const near = (l) => l.filter((p) => p[0] < cut - 1);
  const edge = put([[cut, yAt(bot, cut)], ...near(S.bot).reverse(), ...S.face, ...near(S.top), [cut, yAt(top, cut)]]);
  const tails = [top, bot].map((l) => put(Array.from({ length: 7 }, (_, i) => [cut - 0.6 + i, yAt(l, Math.min(x1, cut - 0.6 + i))])));
  return { at, rail, outline, open, edge, tails, s: put.s, x0: Math.min(...S.face.map((p) => p[0])) - 2, x1 };
}
function edgeLine(ctx, F, color, w) {
  stroke(ctx, F.edge, color, w);
  for (const l of F.tails) shape(ctx, snake(l, [w, w * 0.8, w * 0.45, 0.04], 12).outline, color, null);
}

// せなかから おなかへ こまかい だんで 色を かえる（からだの まがりと ほそさに そう）。小さい さかなは だんも 小さいので 数を へらす（描く 時間の ため）
function skin(ctx, F, stops) {
  const steps = F.s < 0.6 ? 9 : Math.round(24 * Math.min(1, F.s + 0.1));
  const S = stops.map(rgbOf);
  within(ctx, F.outline, () => {
    // 1だんは つぎの だんに すこし かさなる だけ（下まで ぬると 同じ 場所を 何十回も ぬって おそい）。はしは りんかくの 外まで（切りぬくので はみださない）
    for (let i = 0; i < steps; i++) shape(ctx, [...F.rail(i / steps, F.x0, F.x1, i ? 0 : -2), ...F.rail(Math.min(1, (i + 2) / steps), F.x0, F.x1, i > steps - 3 ? 2 : 0).reverse()], tint(S, (i + 0.5) / steps), null);
  });
}

// まるみ: せなかと おなかの ふちへ むかって こまかい だんで くらく する
function round(ctx, F, w, rgb, a) {
  const n = F.s < 0.6 ? 3 : Math.round(2 + 7 * F.s);
  within(ctx, F.outline, () => {
    for (let k = 1; k <= n; k++) stroke(ctx, F.open, `rgba(${rgb},${a / n})`, (w * 2 * k) / n);
  });
}

// うろこ（からだの 線に そって ならべる）。only(x) = そこだけ 描く
function scaleNet(ctx, F, { x0, x1, size, rows, color, light = null, width = 0.35, only = null }) {
  const net = []; // 段ごとに 1本の 線（ぜんぶを 1本に すると ブラウザの ぬりが おそい）
  for (let j = 0; j < rows; j++) {
    const v = (j + 0.5) / rows;
    const cells = [];
    net.push(cells);
    for (let x = x0 + (j % 2 ? size / 2 : 0); x < x1; x += size) {
      if (x > x1 - size * (0.4 + ((j * 7) % 5) * 0.45)) continue; // おの つけねの はしは ふぞろいに おわる
      if (only && !only(x)) continue;
      const [p, q] = [F.at(x, v), F.at(x + 1, v)];
      const e = F.at(x, v + 1 / rows);
      cells.push([p, Math.atan2(q[1] - p[1], q[0] - p[0]), Math.hypot(q[0] - p[0], q[1] - p[1]), Math.hypot(e[0] - p[0], e[1] - p[1])]);
    }
  }
  const ARC = F.s < 0.6 ? [-1, -0.4, 0.4, 1] : [-1, -0.5, 0, 0.5, 1]; // 小さい さかなは うろこも あらい 線で たりる
  const pass = (k, back, style, w) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = w;
    for (const cells of net) {
      ctx.beginPath();
      for (const [p, d, u, h] of cells) {
        // うろこの たての 大きさは その 場所の 段の 高さに あわせる（ほそい おの つけねで 小さく なる）
        const [cx, cy] = [Math.cos(d), Math.sin(d)];
        ARC.forEach((t, i) => {
          const a = size * u * (0.5 * Math.cos(t * 1.25) * k - back);
          const b = h * 0.78 * Math.sin(t * 1.25) * k;
          const [x, y] = [p[0] + cx * a - cy * b, p[1] + cy * a + cx * b];
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        });
      }
      ctx.stroke();
    }
  };
  within(ctx, F.outline, () => {
    if (light && F.s > 0.6) pass(0.84, 0.12, light, width * 1.5);
    pass(1, 0, color, width);
  });
}

// ひれ: base（からだに しずめた つけね）と tip（ふち）を 同じ むきに。すじは つけねから 出て 先で 2つに 分かれる。
// spines = 前から 何本が とげか（とげの あいだの まくは dip だけ へこむ）。つけねには 線を 引かない（引くと はりつけた 部品に 見える）。
// over(c, P) = すじの 下の もよう。P(u, t) = ひれの はし u（0〜1）・つけねから 先 t（0〜1）の 点
function rayFin(ctx, put, { base, tip, n: n0 = 14, tone, ink, spines = 0, dip = 0.12, rag = 0.012, seed = 7, soft = 0, w = 0.42, line = 0.6, over = null, light = 0.25, ray = 0.5 }) {
  const s = put.s;
  const n = s < 0.6 && !spines ? Math.ceil(n0 * 0.65) : n0; // 小さい さかなは すじを へらす（つまって 見え、描く 時間も かかる）
  const rnd = seeded(seed);
  const [B0, T0] = [put(resample(base, n)), put(resample(tip, n))];
  const T = T0.map((p, i) => mix(p, B0[i], i < 1 || i > n - 2 ? 0 : rnd() * rag * 2));
  const rim = [];
  T.forEach((p, i) => {
    rim.push(i < spines ? [...p, 1] : p);
    if (i < n - 1) rim.push(mix(mix(p, T[i + 1], 0.5), mix(B0[i], B0[i + 1], 0.5), i < spines ? dip : rag));
  });
  const pts = [[...B0[0], 1], ...rim, [...B0[n - 1], 1], ...B0.slice(1, -1).reverse()];
  const m = n >> 1;
  shape(ctx, pts, lgrad(ctx, ...B0[m], ...T[m], tone), null);
  within(ctx, pts, () => {
    const P = (u, t) => {
      const k = u * (n - 1);
      const i = Math.min(n - 2, Math.floor(k));
      return mix(mix(B0[i], B0[i + 1], k - i), mix(T[i], T[i + 1], k - i), t);
    };
    over?.(ctx, P);
    if (s > 0.6) lines(ctx, B0.slice(1).map((b, i) => [mix(B0[i], b, 0.5), mix(mix(T[i], T[i + 1], 0.5), b, 0.04)]), `rgba(255,255,255,${light})`, w * 1.7 * s);
    // 根もとの 太い ところと、先まで とどく 細い すじ。分かれめを 1つの パスで 引く（べつに 引くと かさなりが 点に 見えた）
    const L = [];
    for (let i = 0; i < n; i++) {
      if (i < spines) L.push([B0[i], T[i]]);
      else for (const d of [-0.26, 0.26]) L.push([B0[i], mix(B0[i], T[i], 0.58), mix(T[i], T[Math.max(0, Math.min(n - 1, i + Math.sign(d)))], Math.abs(d))]);
    }
    lines(ctx, L, `rgba(${ink},${ray * 0.9})`, w * 0.8 * s);
    if (s > 0.6) lines(ctx, B0.map((b, i) => [b, mix(b, T[i], i < spines ? 0.8 : 0.3)]), `rgba(${ink},${ray * 0.4})`, w * 1.7 * s);
  });
  // soft = うしろの ふちの つけね がわの なん点かは 線を 引かない（かたの はだへ とけこむ。引くと はりつけた 羽根に 見えた）
  if (soft) {
    const e = [B0[0], ...rim.slice(0, rim.length - soft)];
    stroke(ctx, e, `rgba(${ink},0.95)`, line * s);
    shape(ctx, snake([e[e.length - 1], ...rim.slice(rim.length - soft, rim.length - soft + 3)], [line * s, line * s * 0.5, 0.04], 10).outline, `rgba(${ink},0.95)`, null);
  } else stroke(ctx, [B0[0], ...rim, B0[n - 1]], `rgba(${ink},0.95)`, line * s);
  return { pts, B: B0, T };
}

// おの つけね: からだの はしの 色を、おびれの 上へ すこしずつ うすく のばす（からだの はしが 見えると、おびれを さしこんだ 栓に 見えた）。
// からだの ぬりと まるみの あと・りんかくの 線の 前に 描く。S = からだ、T = おびれ（rayFin の 返り値。上に かさねた ぶんの すじを 引きなおす）、len = のばす 長さ、grow = のびる あいだに ひろがる はば
function tailFade(ctx, put, S, T, stops, len, grow, ink) {
  const [x, y0] = S.top[S.top.length - 1];
  const y1 = S.bot[S.bot.length - 1][1];
  const ym = (y0 + y1) / 2;
  const h = (y1 - y0) / 2;
  const tone = lgrad(ctx, ...put.at([x, y0]), ...put.at([x, y1]), stops.map((c, i) => {
    const k = 1 - 0.07 * (2 * i / (stops.length - 1) - 1) ** 4; // ふちの まるみの かげの ぶん すこし くらく
    return `rgba(${rgbOf(c).map((v) => Math.round(v * k)).join(',')},${put.s < 0.6 ? 0.34 : 0.2})`;
  }));
  const n = put.s < 0.6 ? 5 : 12;
  for (let i = 1; i <= n; i++) {
    const d = (len * i) / n;
    const g = h + (grow * i) / n - 0.3;
    // まんなかほど 遠くまで のびる（まっすぐ 切れた さかいに しない）
    const l = x - 0.5 - i * 0.42; // からだの がわも すこしずつ
    shape(ctx, put([[l, ym - h + 0.3, 1], [x, ym - h + 0.3], [x + d * 0.3, ym - g], [x + d * 0.8, ym - g * 0.5], [x + d, ym], [x + d * 0.8, ym + g * 0.5], [x + d * 0.3, ym + g], [x, ym + h - 0.3], [l, ym + h - 0.3, 1]]), tone, null);
  }
  if (put.s > 0.6) lines(ctx, T.B.slice(1, -1).map((b, i) => [mix(b, T.T[i + 1], 0.16 + 0.08 * (i % 3)), mix(b, T.T[i + 1], 0.52)]), `rgba(${ink},0.3)`, 0.34 * put.s);
}

// えらぶた: ふちの こい 線（両はしは きえる）・うしろに おちる かげ・内がわの 光
function gill(ctx, put, F, line, ink, a = 0.5, light = 0.3) {
  const s = put.s;
  within(ctx, F.outline, () => {
    if (s > 0.6) for (let k = 1; k <= 6; k++) taper(ctx, put(line.map(([x, y]) => [x + 0.2 + k * 0.32, y])), k * 0.8 * s, `rgba(${ink},${a * 0.1})`);
    taper(ctx, put(line.map(([x, y]) => [x - 0.9, y])), 0.8 * s, `rgba(255,255,255,${light})`);
    taper(ctx, put(line), 0.8 * s, `rgba(${ink},${a * 1.4})`);
  });
}

// さかなの 目: 浅い くぼみの かげ → 虹彩（上は くらく 下は あかるい）→ ひとみ → 小さな 光。白い わに しない
function fishEye(ctx, x, y, r, { iris, pupil = 0.56, ring = '30,20,16', sock = 0.35, px = -0.04 }) {
  haze(ctx, x, y, r * 1.6, r * 1.5, ring, sock);
  disc(ctx, x, y, r, rgrad(ctx, x - r * 0.1, y + r * 0.35, r * 1.35, iris), `rgba(${ring},0.85)`, r * 0.1);
  within(ctx, ell(x, y, r, r, 20), () => {
    ctx.fillStyle = vgrad(ctx, y - r, y + r, ['rgba(0,0,0,0.42)', 'rgba(0,0,0,0.06)', 'rgba(255,255,255,0.12)']);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    lines(ctx, Array.from({ length: 18 }, (_, i) => [pupil + 0.06, 0.94].map((k) => [x + Math.cos(i * 0.349) * r * k, y + Math.sin(i * 0.349) * r * k])), `rgba(${ring},0.1)`, r * 0.05);
    disc(ctx, x + r * px, y, r * pupil, '#0b0909');
  });
  disc(ctx, x - r * 0.24, y - r * 0.28, r * 0.15, 'rgba(255,255,255,0.88)');
}

// ふぞろいな すじ・まだら 1つ: 芯の 線に そって 太さが でこぼこ する（同じ 太さの 線や まるい てんを ならべると シールに 見える）
function vein(pts, w, rnd, rough = 0.5) {
  const n = Math.max(7, Math.round(pts.length * 3.4));
  const W = Array.from({ length: n }, (_, i) => w * Math.min(1, (pts.length < 3 ? 0.62 : 0.42) + 1.9 * Math.min(i, n - 1 - i) / (n - 1)) * (1 - rough / 2 + rnd() * rough));
  return snake(pts, W, n).outline;
}

// 水めん: ほそい 線 1本（かげで からだと くっつかない ように うすく、はしは きえる）
function surface(ctx, pts, gapFrom = null, gapTo = null) {
  const c = resample(pts, 60);
  const parts = gapFrom === null ? [c] : [c.filter((p) => p[0] < gapFrom), c.filter((p) => p[0] > gapTo)];
  for (const p of parts) {
    shape(ctx, snake(p, [0.05, 0.5, 0.62, 0.5, 0.05], p.length).outline, 'rgba(40,130,180,0.2)', null);
    shape(ctx, snake(p.map(([x, y]) => [x, y + 1]), [0.05, 1.6, 2, 1.6, 0.05], p.length).outline, 'rgba(90,180,216,0.05)', null);
  }
}

// ---------- キッシンググラミー ----------
// 資料の 数字: からだの 高さは 長さの 半分。せびれは とげ 16〜18本＋やわらかい すじ 13〜16本、しりびれは とげ 13〜15本＋やわらかい すじ 17〜19本で、
// 2まいは 鏡の ように からだを はさみ、うしろの すじが すこし 長い（せびれの ほうが すこし 長い）。おびれは まるみの ある かどで、うしろの ふちは ほんの すこし へこむ。
// 口は からだの いちばん 前で まっすぐ 前を むき、あつい くちびるが つつの ように 前へ 出る。はらびれは みじかい（ほかの グラミーの 長い 糸は ない）。
// 目は あたまの 長さの 3.5〜4ぶんの 1で、口先から 目までと ほぼ 同じ 長さ、たかさは 口の はしと 同じ（文の 資料。まえは 口先が この 1.7ばい 長く、じょうごに 見えた）
const KG = {
  top: [[-46, -6], [-42, -9.4], [-37, -13.4], [-30, -18], [-21.6, -22.2], [-12, -25.4], [-1, -27], [13, -25.6], [26, -20.8], [37, -14], [45, -9.5], [52, -7.8]],
  bot: [[-46, 6.6], [-41.4, 9.8], [-35.4, 14.2], [-27.4, 19.2], [-18, 23.4], [-8, 26.2], [3, 27.2], [17, 25.2], [29, 20], [38, 13.8], [45, 9.6], [52, 8]],
  gill: [[-23.6, -13], [-19.4, -7], [-17.8, 0], [-19.6, 7.4], [-24.6, 13.6]],
  edge: '#9c6466',
  ink: '156,96,98',
  fin: ['rgba(240,198,194,0.96)', 'rgba(247,216,212,0.92)', 'rgba(251,232,229,0.88)', 'rgba(254,243,241,0.86)'],
};
// 口先（下 → 上）。open = 口を すこし あけるか（2ひきで おしあう ときは とじて、前が たいらに つぶれる）。
// ひたいと あごの 線が そのまま くちびるへ つづき、先だけ すこし めくれる。くちびるの たかさは 目より すこし 小さく する
// （太い 玉に すると ブタの はなや 人の 口に、つけねが くびれると はめこんだ 栓に 見えた）
const kgFace = (open) => (open ? [
  [-48.2, 5.6], [-50.8, 5.7], [-53, 5], [-54, 3.6], [-53.6, 2.4], [-52.4, 1.5], [-53.6, 0.8], [-54.2, -0.4], [-53.8, -2], [-52, -3.3], [-49, -4.3]]
  : [[-48, 5.3], [-50.2, 5], [-51.8, 4], [-52.4, 2.5], [-52.2, 0.8], [-52.6, -0.9], [-52.4, -2.5], [-51.2, -3.7], [-48.8, -4.4]]);
// むなびれの むき（2ひきで かえる）: うしろへ ひらく／下へ こぐ
const KG_PEC = [
  [[-13, -0.6], [-3, -1.4], [5, 2], [8, 8], [5.6, 14], [-1, 17.4], [-9.6, 16.4], [-16.4, 11.6]],
  [[-12.6, 1.6], [-4.4, 5], [0.6, 11], [0.8, 17.4], [-4, 21], [-10.6, 20.4], [-16, 16.6], [-19.4, 11.4]],
];
function kissing(ctx, put, { open = false, seed = 1, pecs = 0 } = {}) {
  const s = put.s;
  const S = { ...KG, face: kgFace(open) };
  const F = form(S, put);
  const f = { ink: KG.ink, tone: KG.fin, ray: 0.42, seed, line: 0.5 };
  // おびれ（かどは まるく、うしろの ふちは ほんの すこし へこむ）
  const tail = rayFin(ctx, put, { ...f, base: [[48, -7], [50, 0], [48, 7.2]], tip: [[50, -8.2], [60, -13.6], [70, -16.8], [76, -15.4], [77, -9], [75.6, 0.2], [77, 9.2], [76, 15.8], [70, 17.2], [60, 14], [50, 8.4]], n: 21, rag: 0.008 });
  // せびれ・しりびれ: 前は ひくい とげ、うしろの やわらかい ところが 高く まるい
  rayFin(ctx, put, { ...f, base: [[-20, -20], [-6, -24], [12, -23.4], [30, -16.4], [44, -8]], tip: [[-19.6, -23.2], [-13, -29.8], [-2, -33.4], [11, -34], [24, -33.2], [36, -32.4], [46, -29.4], [52.8, -23], [52.8, -15.8], [47, -9]], n: 31, spines: 17, dip: 0.13 });
  rayFin(ctx, put, { ...f, base: [[-12, 23], [2, 25], [18, 22.6], [32, 15.6], [44, 8.2]], tip: [[-12, 25.4], [-6, 30], [4, 32.8], [16, 33.2], [28, 33], [38, 31.4], [46.4, 26.8], [51, 20.4], [50.6, 14.4], [46.6, 9.2]], n: 30, spines: 14, dip: 0.13, seed: seed + 3 });
  // はらびれ（1本めの すじだけ すこし 長い）
  rayFin(ctx, put, { ...f, base: [[-26, 17.4], [-15, 21.6]], tip: [[-22.4, 26.4], [-16.4, 35.4], [-12.4, 36.6], [-10.2, 31.8], [-10.8, 25.6]], n: 8, seed: seed + 5 });
  const tone = ['#e6b0ae', '#efc4c1', '#f6d6d2', '#fae2de', '#fceae7', '#fdf2f0', '#fffaf9', '#faf0ef'];
  skin(ctx, F, tone);
  // うろこは 小さい（わきに 45まい くらい）。ぎんいろの 光を ところどころに
  scaleNet(ctx, F, { x0: -20, x1: 54, size: s < 0.9 ? 3 : 2.6, rows: s < 0.9 ? 13 : 18, color: `rgba(${KG.ink},0.26)`, light: s < 0.9 ? null : 'rgba(255,255,255,0.5)', width: 0.3 * s });
  within(ctx, F.outline, () => {
    haze(ctx, ...put.at([0, -9]), 34 * s, 9 * s, '255,250,246', 0.5);
    haze(ctx, ...put.at([6, 10]), 30 * s, 8 * s, '255,255,255', 0.4);
    // あたまは うろこが 小さく なめらか。ほおと ひたいに うすい あかみ
    haze(ctx, ...put.at([-36, 4]), 11 * s, 8 * s, '246,166,152', 0.42);
    haze(ctx, ...put.at([-30, -12]), 10 * s, 5 * s, '232,140,128', 0.3);
  });
  round(ctx, F, 6, '168,98,102', 0.27);
  gill(ctx, put, F, KG.gill, KG.ink, 0.5);
  taper(ctx, put([[-29.6, -6], [-27, 0], [-28.6, 6], [-33, 10]]), 0.5 * s, `rgba(${KG.ink},0.45)`);
  tailFade(ctx, put, S, tail, tone, 11, 2.6, KG.ink);
  edgeLine(ctx, F, KG.edge, 0.65 * s);
  // くちびる: はだより すこし こい ばらいろの、あつい 肉。りんかくは あたまと ひとつづきで、つけねの さかいは やわらかい ひだだけ
  within(ctx, F.outline, () => {
    const b = -46.6;
    const G = s < 0.9 ? 12 : 20; // ももいろは ほおの てまえから 先へ とても ゆっくり こく（かたい さかいが あると、赤い ゴムの 栓に 見えた）
    for (let k = 0; k < G; k++) { const x = b + 6 - (k * 10.6) / G; shape(ctx, put([[x + 1.8, -12], [x, -4], [x + 0.3, 0], [x - 0.2, 4], [x + 1.2, 12], [-60, 12, 1], [-60, -12, 1]]), `rgba(208,98,104,${(open ? 0.36 : 0.44) / G})`, null); }
    haze(ctx, ...put.at([b - 5, -2.4]), 2.6 * s, 1 * s, '255,238,234', 0.75);
    haze(ctx, ...put.at([b - 4.4, 3]), 2.4 * s, 0.9 * s, '255,238,234', 0.6);
    // くちびるの つけね: 口の はしへ まわりこむ うすい ひだ。上下で 長さを かえる（同じ まるい 玉 2つに しない）
    taper(ctx, put([[b - 2, -4.4], [b - 0.8, -2.8], [b - 0.4, -1], [b - 0.8, 0.6]]), 0.5 * s, `rgba(${KG.ink},${open ? 0.42 : 0.3})`);
    taper(ctx, put([[b - 1, 2.4], [b - 1.6, 3.8], [b - 3, 5]]), 0.5 * s, `rgba(${KG.ink},${open ? 0.42 : 0.3})`);
    if (open) {
      // すこし あいた 口: 前で ひらき、おくほど 細く きえる
      for (let k = 0; k < 7; k++) shape(ctx, put([[b - 8, 0.8 + k * 0.06], [b - 5.6, 0.7 + k * 0.06], [b - 3.6 - k * 0.2, 0.9 + k * 0.04], [b - 0.8 - k * 0.4, 1.4], [b - 3.6 - k * 0.2, 1.8 - k * 0.04], [b - 5.6, 1.9 - k * 0.06], [b - 8, 2 - k * 0.07]]), 'rgba(108,40,48,0.14)', null);
    } else taper(ctx, put([[b - 6.4, 0.8], [b - 4.4, 0.8], [b - 1.8, 0.7]]), 0.6 * s, 'rgba(120,44,56,0.55)');
  });
  disc(ctx, ...put.at([-44.2, -5]), 0.5 * s, 'rgba(120,50,48,0.7)');
  // むなびれ（大きく まるい。ほとんど すきとおる）
  const pec = { base: [[-18.6, 2.4], [-19.4, 8.6]], tip: KG_PEC[pecs], n: 15 };
  rayFin(ctx, put, { ...f, ...pec, tone: ['rgba(248,190,178,0.8)', 'rgba(255,226,218,0.5)', 'rgba(255,240,236,0.5)'], line: 0.42, ray: 0.36 });
  haze(ctx, ...put.at([-17.6, 5.6]), 3.2 * s, 3.6 * s, '240,164,152', 0.8);
  fishEye(ctx, ...put.at([-38.6, -2.6]), 4.5 * s, { iris: ['#f6e3a6', '#e6c878', '#b88f48'], ring: '92,44,40', pupil: 0.6, sock: 0.22 });
}
// 2ひきが 口と 口を おしあう。あたまを 6度 上げて、くちびるの 先だけが まんなか（x = 0）で ふれる。上と 下を あけて、かげでも 2ひきと 分かる ように する。
// 鏡に うつした ように 同じだと、水めんに うつった 1ぴきや リボンに 見えた。かたむき・大きさ・おの まがり・むなびれの むきを 2ひきで かえる
const KG_L = { deg: 4, s: 0.8, bend: (x) => (x > 0 ? (x / 60) ** 2 * -7 : 0) }; // 左むき（右がわの さかな。しるしは こちらに つける）
const KG_R = { deg: 11, s: 0.75, flip: true, bend: (x) => (x > 0 ? (x / 60) ** 2 * 6 : 0) };
const mouthAt = (o) => { // くちびるの 先を 原点へ
  const q = pose(o).at([-52.4, -0.6]);
  return pose({ ...o, x: -q[0], y: -q[1] });
};
const kgPut = mouthAt(KG_L);
const kissingGourami = {
  group: 'labyrinth', level: 2, similar: ['discus', 'betta', 'angelfish'],
  box: [-100, -21, 102, 35],
  draw(ctx) {
    kissing(ctx, mouthAt(KG_R), { seed: 21, pecs: 1 });
    kissing(ctx, kgPut, { seed: 11 });
  },
};
const kissingOne = {
  box: [-61, -35, 78, 37],
  draw(ctx) { kissing(ctx, pose({ deg: 0 }), { open: true, seed: 11 }); },
};

// ---------- シルバーハチェット ----------
// 資料の 数字: 5〜6センチ。せなかは 口先から せびれまで ほぼ まっすぐ、おなかは 半分の まる（からだの 高さは 長さの 半分。むなびれの 下が いちばん ふかい）。
// むなびれは とても 長く、つばさの 形で しりびれの はじまりまで とどく。せびれは うしろに 1つ、その うしろに とても 小さな あぶらびれ。しりびれは つけねが 長い。
// ムネエソ（しんかい）と ちがい、ひかる てんは なく、目は ふつう
const SH = {
  top: [[-49.6, -12.4], [-46, -14.6], [-38, -16.2], [-26, -17], [-10, -17.2], [6, -17], [18, -16.2], [28, -14.4], [38, -12], [46, -10], [53, -9.3]],
  bot: [[-50.4, -9.4], [-49.6, -5], [-47.4, 2.4], [-43.6, 11.4], [-38, 20.4], [-30.4, 28.4], [-21, 33.2], [-11.6, 33.8], [-2, 29.8], [8, 23], [18.4, 15.2], [29, 7.8], [40, 1.4], [47, -1.4], [53, -2]],
  face: [[-51.4, -10.8]],
  ink: '66,78,88',
  edge: '#4e5a64',
};
function hatchet(ctx, put, { wings, seed = 3 } = {}) {
  const s = put.s;
  const F = form(SH, put);
  const clear = ['rgba(196,208,214,0.95)', 'rgba(216,226,230,0.82)', 'rgba(232,240,243,0.74)'];
  const f = { ink: SH.ink, tone: clear, ray: 0.42, seed };
  const wing = (W, far) => rayFin(ctx, put, {
    ...f, ...W, n: 11, rag: 0.006, soft: 3, line: 0.7, ray: 0.55, light: 0.5,
    tone: far ? ['rgba(178,192,200,0.95)', 'rgba(196,208,214,0.86)', 'rgba(212,222,228,0.8)'] : ['rgba(206,218,222,0.96)', 'rgba(224,234,238,0.86)', 'rgba(238,245,248,0.8)'],
  });
  if (wings.far) wing(wings.far, true);
  // おびれ（ふかく 2つに わかれる。すきとおる）
  const tail = rayFin(ctx, put, { ...f, base: [[50, -8.6], [52, -5.8], [50, -2.6]], tip: [[53, -9.4], [61, -14], [70, -19.6], [77, -23, 1], [73.6, -15], [68, -5.6], [74, 4], [78, 11.4, 1], [70, 7.8], [61, 2.6], [53, -1.8]], n: 23, rag: 0.004 });
  // せびれ（うしろに 1つ）と とても 小さな あぶらびれ。どちらも つけねを からだに しずめる
  rayFin(ctx, put, { ...f, base: [[15, -13.6], [28, -11.4]], tip: [[19, -18.4], [23.6, -22.8], [29, -26.2], [33, -25.2], [34, -20.6], [32.4, -13.6]], n: 9 });
  const [a0, a1] = [put.at([41.6, -10]), put.at([46.6, -14.8])];
  shape(ctx, put([[39.6, -9], [41.4, -11.8], [44, -14.2], [46.8, -15.2], [47.4, -14.2], [46, -12], [45.6, -8.6]]), lgrad(ctx, ...a0, ...a1, ['rgba(150,164,166,0.95)', 'rgba(214,224,228,0.6)']), `rgba(${SH.ink},0.7)`, 0.36 * s);
  // しりびれ（つけねが 長く、おなかの のぼりに そう。前の すじが 長い）・はらびれ（とても 小さい）
  rayFin(ctx, put, { ...f, base: [[10, 20], [20, 11.8], [32, 3], [45, -3.4]], tip: [[12, 26.6], [18.4, 30.6], [24.4, 27.4], [31, 19.6], [38, 11.8], [45, 5.6], [49.4, 0.4]], n: 24, seed: seed + 2 });
  rayFin(ctx, put, { ...f, base: [[-1, 28], [5, 24.6]], tip: [[1.4, 32.6], [5, 36], [7.6, 34.2], [8, 30], [7.4, 25.4]], n: 6, line: 0.5 });
  const tone = ['#66704a', '#8d9878', '#c6cfc8', '#e6ecec', '#f6f9fa', '#eaf0f3', '#dbe4e9', '#e9eff2', '#dfe7ec', '#c3ced6'];
  skin(ctx, F, tone);
  scaleNet(ctx, F, { x0: -24, x1: 54, size: 3, rows: 15, color: `rgba(${SH.ink},0.22)`, light: 'rgba(255,255,255,0.6)', width: 0.32 * s });
  within(ctx, F.outline, () => {
    // むねの 大きな 筋肉（むなびれを うごかす）: つけねから おなかの ふちへ ひろがる ほそい すじ
    const L = [];
    for (let i = 0; i < 17; i++) {
      const a = 0.62 + i * 0.105;
      L.push(put([[-24 + Math.cos(a) * 9, 1 + Math.sin(a) * 9], [-24 + Math.cos(a) * 22, 1 + Math.sin(a) * 21], [-24 + Math.cos(a) * 40, 1 + Math.sin(a) * 34]]));
    }
    lines(ctx, L, 'rgba(96,112,124,0.24)', 0.5 * s);
    lines(ctx, L.map((l) => l.map(([x, y]) => [x + 0.7 * s, y])), 'rgba(255,255,255,0.5)', 0.6 * s);
    haze(ctx, ...put.at([-16, 12]), 20 * s, 12 * s, '255,255,255', 0.6);
    haze(ctx, ...put.at([-30, 20]), 13 * s, 8 * s, '176,206,222', 0.34);
    haze(ctx, ...put.at([6, 14]), 14 * s, 9 * s, '232,226,196', 0.32);
  });
  round(ctx, F, 4.4, '58,74,88', 0.32);
  // むねの ふちは うすい 刃: あかるい 帯と 細い 線を ふちに そわせる（まるい かげだけだと ふくれた おなかに 見えた）
  within(ctx, F.outline, () => {
    const keel = SH.bot.slice(3, 11);
    glow(ctx, put(keel.map(([x, y]) => [x + 1.4, y - 2.4])), 3 * s, '255,255,255', 0.7, 5);
    taper(ctx, put(keel.map(([x, y]) => [x + 2.6, y - 4.6])), 0.4 * s, `rgba(${SH.ink},0.16)`);
  });
  // わきの すじ: えらの うしろから おの つけねまで くろい 線 1本。太さは すこし ふぞろい、前と うしろは うすく きえる（まっすぐな 帯に すると ペンキの しまに 見えた）。
  // 上と 下は ほそい 光だけ（うろこが すけて 見える くらい うすく）
  const side = [[-24, -9.2], [-12, -8.9], [2, -8.8], [16, -8.1], [28, -7], [40, -6.1], [50, -5.7], [56, -5.7]];
  within(ctx, F.outline, () => {
    glow(ctx, put(side.slice(1, 7).map(([x, y]) => [x, y - 1.7])), 1.7 * s, '246,236,190', 0.6, 4);
    glow(ctx, put(side.slice(1, 7).map(([x, y]) => [x, y + 1.7])), 1.7 * s, '255,255,255', 0.6, 4);
  });
  gill(ctx, put, F, [[-29, -14.6], [-26, -9], [-25.4, -2], [-28, 5], [-33.6, 11.4]], SH.ink, 0.5);
  tailFade(ctx, put, SH, tail, tone, 8, 1.2, SH.ink);
  edgeLine(ctx, F, SH.edge, 0.75 * s);
  // すじは おの つけねの 上まで つづくので、おびれを かさねた あとに 描く
  shape(ctx, snake(put(side), [0.5, 1.25, 1.6, 1.4, 1.7, 1.45, 1.6, 1.3, 0.7].map((w) => w * s), 40).outline, lgrad(ctx, ...put.at(side[0]), ...put.at(side[side.length - 1]), ['rgba(35,38,44,0)', 'rgba(35,38,44,0.8)', '#23262c', '#23262c', '#23262c', '#23262c', '#23262c', '#23262c', 'rgba(35,38,44,0.85)', 'rgba(35,38,44,0)']), null);
  // 口: あたまの いちばん 上で 上を むく。下あごが 前の かべに なる（はしを 下げると すねた かおに 見える）
  taper(ctx, put([[-51, -11], [-49.5, -9.2], [-48.4, -6.8]]), 0.9 * s, 'rgba(40,48,56,0.85)');
  disc(ctx, ...put.at([-46.4, -12.6]), 0.5 * s, 'rgba(40,48,56,0.7)');
  fishEye(ctx, ...put.at([-38.8, -7.2]), 5 * s, { iris: ['#e9e4c4', '#cfcbb0', '#96998c'], ring: '52,60,64', pupil: 0.62, sock: 0.25 });
  if (wings.near) {
    haze(ctx, ...put.at([-21, -1]), 7 * s, 5 * s, '60,76,90', 0.24);
    wing(wings.near, false);
    // 肉の ある つけね: かたの はだが はねの 根もとへ かぶさる
    haze(ctx, ...put.at([-22.6, -2]), 5 * s, 5 * s, '214,223,226', 1);
    haze(ctx, ...put.at([-20, 0.6]), 3.6 * s, 3 * s, '226,234,237', 0.9);
  }
}
// むなびれ: かまの 形。つけねは かたの ひくい ところ。先は せなかの 線より 上へ 出る（かげでも つばさと 分かる ように）。
// 1まいだけ せなかを こえると せびれや サメの ひれに 見えたので、むこうがわの 1まいも 前に のぞかせ、V の 形の つばさに する
const SH_WING = { base: [[-25.4, -3], [-21, 4]], tip: [[-22, -11], [-14.6, -21], [-4, -29.6], [10, -36], [28, -39.6, 1], [17, -31.6], [7.6, -22.8], [-0.6, -13], [-8, -4.4], [-16, 3]] };
const SH_FAR = { base: [[-26, -12], [-13, -12]], tip: [[-25, -22.6], [-21.8, -29], [-15, -36], [-6, -41.4], [5, -45.4, 1], [1.8, -37], [-2.8, -28], [-7.4, -19], [-10.6, -11]] };
const silverHatchet = {
  group: 'characin', level: 3, similar: ['archerfish', 'glassCatfish', 'neonTetra'],
  box: [-59, -50, 81, 37],
  draw(ctx) {
    surface(ctx, [[-58, -47.6], [-30, -48.4], [0, -47.4], [34, -48.4], [80, -47.6]]);
    hatchet(ctx, pose(), { wings: { near: SH_WING, far: SH_FAR } });
  },
};
// 2まいめ: 水めんから とびだした ところ。むなびれを 2まいとも つばさの ように ひらき、水の しずくと 水めんの わ で とんだ ところを 見せる
// （そらを とぶ 鳥には しない: 水めんの すぐ 上）
// トビウオに 見えない ように: 大きく 1ぴきだけに して まるい おなかを 主役に し、からだは つよく 立てる（トビウオは たいらに すべる）。
// 2まいとも つけねは かた。てまえの はねは わきから せなかを こえて うしろへ、むこうの はねは まっすぐ 上へ、V の 形に 大きく ひらく
// （てまえを 下へ さげると、たたんだ ひれや はらびれに 見え、まるい おなかも かくれた）
const LEAP_NEAR = { base: [[-25.4, -3], [-21, 4]], tip: [[-20.6, -10.4], [-12.4, -18.6], [-1, -25.8], [13, -32.6], [31, -36.6, 1], [20, -28], [10.4, -18.4], [1.4, -10], [-7, -2.6], [-16, 3]] };
const LEAP_FAR = { base: [[-28, -9], [-18, -9]], tip: [[-30.4, -18], [-32, -28], [-30.6, -38.4], [-25.4, -48.4], [-14, -57.6, 1], [-16.4, -47], [-16.8, -37], [-15.6, -28], [-13.4, -12]] };
const LEAP = pose({ deg: 33 });
function drops(ctx, list) {
  for (const [x, y, r, dx, dy] of list) {
    // しずくは とんだ むきに すこし のびる
    const l = Math.hypot(dx, dy) || 1;
    const [u, v] = [dx / l, dy / l];
    shape(ctx, [[x - u * r * 1.9, y - v * r * 1.9], [x - v * r * 0.8, y + u * r * 0.8], [x + u * r, y + v * r], [x + v * r * 0.8, y - u * r * 0.8]], rgrad(ctx, x - r * 0.3, y - r * 0.3, r * 2, ['#f4fbfe', '#c2e2f0', '#7db9d4']), 'rgba(60,130,165,0.8)', 0.35);
  }
}
const hatchetLeap = {
  box: [-51, -57, 76, 64],
  draw(ctx) {
    for (const [x, y, rx, a] of [[50, 58, 25, 0.5], [50, 58, 15, 0.5], [50, 58, 7, 0.4]]) {
      const E = ell(x, y, rx, rx * 0.16, 36);
      for (const [i, k] of [[2, 14], [19, 16]]) shape(ctx, snake(E.slice(i, i + k), [0.1, 0.9, 1.1, 0.9, 0.1], 20).outline, `rgba(70,150,190,${a})`, null);
    }
    drops(ctx, [[42, 48, 1.7, 0.2, 2], [35, 43, 1.2, -0.4, 1], [48, 53, 1.2, 0.1, 1.4], [32, 52, 1, -1, 1], [68, 47, 1.1, 1, 1], [73, 40, 0.8, 0.6, 1]]);
    hatchet(ctx, LEAP, { wings: { near: LEAP_NEAR, far: LEAP_FAR } });
  },
};

// ---------- バタフライフィッシュ（パントドン） ----------
// 資料の 数字: 10〜13センチ。長さは 高さの 4ばい、せなかは つくえの ように たいら、おなかは ふねの 底。口は 大きく、ほとんど 上へ ひらく。
// はらびれは ずっと 前（むなびれの 下）に あり、4本の すじが 糸の ように 長い（ふたまたに わかれない）。せびれは みじかく、ずっと うしろ。
// おびれは まんなかの 2本の すじが いちばん 長く、ふちは ほとんど なめらかに 描く（ぼろぼろに すると、けがを した ひれに 見えた）。色は 上が オリーブ、下が 銀がかった きいろ。むなびれに ちゃいろの 帯が ならぶ
const BF = {
  top: [[-49.4, -10.2], [-44, -11], [-30, -11.4], [-10, -11.4], [10, -11], [27, -9.8], [39, -7.8], [52, -5.3]],
  bot: [[-51, -8.2], [-49.4, -4], [-45.6, 1.2], [-39.6, 6.2], [-31, 10.6], [-20, 13.6], [-8, 14.2], [6, 12.8], [20, 9.6], [33, 6], [43, 3.6], [52, 2.5]],
  face: [[-51.8, -9.8], [-50.8, -10.6]],
  ink: '62,42,22',
  edge: '#3e2c18',
  tone: ['rgba(150,120,74,0.96)', 'rgba(196,172,120,0.88)', 'rgba(220,202,156,0.82)', 'rgba(232,218,180,0.8)'],
};
// にじんだ しみ 1つ: 芯の 線に そう。両はしは まるく 細り、ふちは でこぼこ（かどの ある しみだと はりがみに 見えた）
function blot(pts, w, rnd) {
  return snake(pts, [0.35, 0.8, 1, 1, 0.95, 0.75, 0.35].map((k) => w * k * (0.75 + rnd() * 0.5)), 13).outline;
}
// むなびれ: チョウの はねの ように ひろい、先の とがった つばさ。前の すじが いちばん 長く 太くて すこし まがり、うしろの ふちは ほんの すこし へこみながら つけねへ もどる
// （だ円の うちわに おなじ はばの 帯を ならべると、貝がらを はりつけた ように 見えた）。
// もようは 文の 資料の とおり: 小さい てんが すじの 上に ならび、はねを よこぎる 帯に 見える（大きい まだらを ちらすと ガの はねに 見えた）。
// まくは うすく すきとおり、ふちは なめらか（すじの 先を 出しすぎると、やぶれた ひれや 鳥の 羽に 見えた）。
// root = つけね（前 → うしろ）、front = 前の すじの まがり、tip = 先（前の すじの 先 → うしろの つけね）、
// bands = 帯の ところ [t, うしろへ いくほど ずれる 量, てんの 太さ]（t = つけね 0 → 先 1）。左右で べつの ならびに する
function wingFin(ctx, put, { root, front, tip, bands, seed, n = 12, far = false }) {
  const rnd = seeded(seed);
  const [R, E] = [put(resample(root, 24)), put(resample(tip, 24))];
  const pick = (L, u) => { const k = Math.min(0.9999, Math.max(0, u)) * 23; const i = Math.floor(k); return mix(L[i], L[i + 1], k - i); };
  const bow = put([front])[0]; // 前の すじの まんなかが とおる ところ
  const mid = mix(R[0], E[0], 0.5);
  const [bx, by] = [(bow[0] - mid[0]) * 4, (bow[1] - mid[1]) * 4];
  // すじの まがりは うしろほど まっすぐに なる
  const P = (u, v) => {
    const p = mix(pick(R, u), pick(E, u), v);
    const k = v * (1 - v) * (1 - Math.min(1, u)) ** 1.4;
    return [p[0] + bx * k, p[1] + by * k];
  };
  const ray = (u, a = 0, b = 1, m = 9) => Array.from({ length: m }, (_, i) => P(u, a + ((b - a) * i) / (m - 1)));
  // うしろの ふちは すじの 先だけ ほんの すこし 出る（同じ なみを ならべない）
  const rim = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    rim.push(P(u, 1));
    if (i < n - 1) rim.push(P(u + 0.5 / (n - 1), 0.98 - rnd() * 0.018));
  }
  const pts = [[...R[0], 1], ...ray(0, 0.15, 0.88, 6), ...rim, ...R.slice(1, -1).reverse().filter((_, i) => i % 5 === 0)];
  const [c0, c1] = [P(0.4, 0), P(0.3, 1)];
  shape(ctx, pts, far ? 'rgba(222,212,186,1)' : 'rgba(244,236,214,0.84)', null); // うしろの はねの もようが すけて まざらない ように
  shape(ctx, pts, lgrad(ctx, ...c0, ...c1, ['rgba(150,118,70,0.9)', 'rgba(196,170,120,0.62)', 'rgba(216,196,158,0.44)', 'rgba(226,212,184,0.36)']), null);
  within(ctx, pts, () => {
    for (const [t, slope, w] of bands) for (let i = 0; i < n; i++) {
      if (rnd() < 0.24) continue; // ところどころ ぬける
      const u = Math.min(0.97, i / (n - 1) + (rnd() - 0.5) * 0.02);
      const v = t + slope * u + (rnd() - 0.5) * 0.045;
      const l = 0.018 + rnd() * 0.034;
      const line = [P(u, v - l), P(u, v), P(u, v + l)];
      shape(ctx, blot(line, w * 1.35, rnd), 'rgba(110,70,44,0.2)', null);
      shape(ctx, blot(line, w * (0.75 + rnd() * 0.4), rnd), `rgba(84,48,30,${0.55 + rnd() * 0.25})`, null);
    }
    // まくの うすい 光と すじ（つけねから 出て、先で 2つに 分かれる）
    const U = Array.from({ length: n }, (_, i) => i / (n - 1));
    lines(ctx, U.slice(1).map((u) => ray(u - 0.5 / (n - 1), 0.1, 1)), 'rgba(255,250,232,0.3)', 1);
    lines(ctx, U.slice(1).flatMap((u) => [-0.022, 0.022].map((d) => [...ray(u, 0, 0.5, 5), ...ray(u + d * 0.55, 0.62, 0.76, 2), P(Math.min(1, u + d), 1)])), 'rgba(66,40,18,0.62)', 0.5);
    lines(ctx, U.slice(1).map((u) => ray(u, 0, 0.55, 6)), 'rgba(66,40,18,0.4)', 0.9);
  });
  stroke(ctx, rim, `rgba(${BF.ink},0.75)`, 0.45);
  shape(ctx, snake(ray(0, 0, 1, 12), [1.5, 1.7, 1.5, 1.1, 0.7], 30).outline, '#6a4a26', `rgba(${BF.ink},0.95)`, 0.4); // いちばん 太い 前の すじ
}
// せびれ・しりびれ・おびれの もよう: 小さい てんと、うすく きれぎれの 帯だけ（むなびれと 同じ まだらを くりかえさない）。
// bars = [位置 t, はば, こさ]
function finSpecks(c, P, rnd, count, bars = []) {
  for (const [t, w, a] of bars) {
    for (let u = 0.04 + rnd() * 0.1; u < 0.96;) {
      const e = u + 0.07 + rnd() * 0.06; // ながいと とがった おびれで くの字に おれる
      const v = t + (rnd() - 0.5) * 0.07;
      shape(c, blot([P(u, v), P((u + e) / 2, v + 0.015), P(Math.min(1, e), v - 0.01)], w * (0.7 + rnd() * 0.6), rnd), `rgba(84,52,24,${a})`, null);
      u = e + 0.03 + rnd() * 0.13;
    }
  }
  for (let i = 0; i < count; i++) {
    const [u, v] = [0.05 + rnd() * 0.9, 0.18 + rnd() * 0.76];
    shape(c, blot([P(u, v), P(u, v + 0.05 + rnd() * 0.07)], 1 + rnd() * 0.8, rnd), `rgba(78,48,22,${0.35 + rnd() * 0.3})`, null);
  }
}
// 糸の ような はらびれの すじ 1本: つけねは 太く、先は 細い。こい ちゃいろの 輪が ふぞろいに ならぶ
function thread(ctx, put, pts, w, far, rnd) {
  const s = put.s;
  const c = resample(put(pts), 48);
  const W = c.map((_, i) => (w * (1 - i / 47) ** 0.75 + 0.5) * s);
  shape(ctx, snake(c, W, 48).outline, far ? '#bfab82' : '#a5875a', `rgba(${BF.ink},${far ? 0.5 : 0.85})`, 0.28 * s);
  for (let i = 5 + Math.floor(rnd() * 3); i < 45; i += 2 + Math.floor(rnd() * 3)) shape(ctx, snake(c.slice(i, i + 2), [W[i], W[i + 1]], 3).outline, `rgba(66,42,20,${(far ? 0.2 : 0.36) + rnd() * 0.3})`, null);
}
// はらびれ: つけねは むなびれの すぐ 下で おなかに しずむ。4本の すじは みじかい まくの 中に よりそって 出て、まくの はしで はなれて そのまま 糸に なる。
// 糸は ぜんぶ 同じ むき（ななめ うしろの 下）へ、およぐ 水に ながれる ように ゆるい まがりで そろって のびる
// （まちまちの むきに ひろげると、こん虫の あしや 根に 見えた）
const BF_NEAR = [
  [[-23, 10.4], [-20.8, 20.6], [-14.6, 33.6], [-4, 45.4], [9, 54], [22, 59.6]],
  [[-21.4, 10.8], [-18, 19.6], [-10, 31], [2, 41], [16, 48.2], [29, 52]],
  [[-19.6, 11], [-15, 18], [-6, 27.6], [6, 35.6], [19, 41], [30, 43.6]],
  [[-18, 11.2], [-12.4, 16.6], [-3, 24], [7, 29.8], [17, 33.4]],
];
// むこうがわの はらびれは すこし 前に 見える。うすくて みじかい 2本だけ（てまえの 糸と まじわらない）
const BF_FAR = [
  [[-29, 8.6], [-28.6, 19], [-26.4, 31], [-21.6, 42.6], [-14, 52]],
  [[-27, 9], [-26, 18.6], [-22.6, 29.6], [-17, 40], [-9.6, 48]],
];
function pelvic(ctx, put, L, w, far, rnd) {
  const q = L.map((l) => resample(l, 24));
  const web = [...L.map((l) => l[0]), q[q.length - 1][11], ...q.slice(0, -1).map((l, i) => [mix(l[8], q[i + 1][8], 0.5), l[11]]).reverse().flat()];
  shape(ctx, put(web), far ? 'rgba(206,188,144,0.85)' : 'rgba(190,164,112,0.92)', null);
  for (const l of L) thread(ctx, put, l, w, far, rnd);
}
// せなかの まだら [芯の 点（x, v）…, 太さ]
const BF_MOTTLE = [
  [[-30, 0.02], [-28, 0.2], [-24, 0.32], 4.4], [[-20, 0], [-17, 0.16], [-18, 0.36], 5], [[-8, 0.02], [-5, 0.2], [0, 0.3], 5.2], [[6, 0], [9, 0.22], [7, 0.42], 4.6], [[17, 0], [19, 0.2], [24, 0.3], 4.4],
  [[28, 0.04], [31, 0.3], [29, 0.5], 3.6], [[38, 0.1], [41, 0.4], [40, 0.6], 3], [[47, 0.1], [48, 0.5], [47, 0.8], 2.4], [[-26, 0.46], [-21, 0.5], [-15, 0.48], 2.6], [[-10, 0.5], [-4, 0.52], [2, 0.5], 2.8], [[12, 0.54], [17, 0.52], [22, 0.56], 2.4],
];
// むなびれの 帯（wingFin の bands）
const WING_A = [[0.24, 0.05, 2], [0.42, 0.02, 2.6], [0.6, 0.03, 3], [0.77, 0, 3], [0.91, -0.02, 2.2]];
const WING_B = [[0.3, 0.04, 2.2], [0.49, 0, 2.8], [0.68, 0.04, 3], [0.86, 0, 2.6]];
const WING_C = [[0.27, 0, 2], [0.45, 0.05, 2.6], [0.65, 0, 3], [0.82, 0.03, 2.8]];
const BF_SKIN = ['#4e3f22', '#66532e', '#806a3e', '#9c8552', '#bba46c', '#d6c48e', '#e9dfb6', '#efe8c8', '#d9cc9e'];
const freshButterflyfish = {
  group: 'freshButterfly', level: 3, similar: ['arowana', 'betta'],
  box: [-54, -60, 104, 63],
  draw(ctx) {
    const put = pose();
    const F = form(BF, put);
    const f = { ink: BF.ink, tone: BF.tone, ray: 0.5, light: 0.22 };
    const rnd = seeded(1503);
    surface(ctx, [[-51, -17], [-30, -17.4], [10, -16.9], [60, -17.5], [96, -17]], -33, 49); // うすく。つばさと せびれの まわりは あける
    pelvic(ctx, put, BF_FAR, 0.9, true, rnd);
    // おびれ（まんなかが いちばん 長い）
    const tail = rayFin(ctx, put, { ...f, base: [[49, -4.6], [51, -1.6], [49, 1.8]], tip: [[52, -6], [59, -12], [67, -16.2], [75, -16.4], [82, -12.6], [89, -7], [96, -3.4], [104, -1.4], [96, 0.6], [89, 4.4], [81, 10], [73, 13.6], [65, 13.2], [58, 9], [52, 3]], n: 23, rag: 0.012, seed: 31, over: (c, P) => finSpecks(c, P, rnd, 26, [[0.34, 2.2, 0.34], [0.66, 2, 0.32]]) });
    rayFin(ctx, put, { ...f, base: [[30, -7.4], [39, -5.8]], tip: [[32, -12.4], [36.4, -18.6], [41, -21.4], [43.4, -17.4], [43, -11.6], [42, -7]], n: 7, over: (c, P) => finSpecks(c, P, rnd, 9) });
    rayFin(ctx, put, { ...f, base: [[14, 9.4], [28, 6], [43, 2]], tip: [[15.4, 14.4], [19.6, 21], [26, 25], [34, 26], [42, 23], [48, 17.6], [49.4, 11.6], [46.6, 4.2]], n: 14, seed: 33, over: (c, P) => finSpecks(c, P, rnd, 24) });
    pelvic(ctx, put, BF_NEAR, 1.5, false, rnd);
    skin(ctx, F, BF_SKIN);
    within(ctx, F.outline, () => {
      for (const m of BF_MOTTLE) {
        const line = m.slice(0, -1).map(([x, v]) => F.at(x, v));
        const w = m[m.length - 1];
        shape(ctx, vein(line, w * 1.35, rnd), 'rgba(58,36,16,0.22)', null);
        shape(ctx, vein(line, w, rnd), 'rgba(54,33,15,0.62)', null);
      }
      haze(ctx, -14, 11, 22, 4.6, '214,120,84', 0.3); // おなかの ほんのり あかい つや
      haze(ctx, 4, 4, 34, 4, '255,250,220', 0.45);
    });
    scaleNet(ctx, F, { x0: -26, x1: 54, size: 4, rows: 7, color: `rgba(${BF.ink},0.34)`, light: 'rgba(255,248,214,0.32)', width: 0.4 });
    round(ctx, F, 4.4, '40,24,8', 0.42);
    within(ctx, F.outline, () => {
      // 目を とおる こい すじ（ひたい → 目 → ほお）
      glow(ctx, [[-43, -11.4], [-39.6, -6], [-36, 0], [-34, 5.4]], 6.4, '44,26,10', 0.62);
      for (const l of [[[-31, -4], [-30, 1], [-32, 6]], [[-43, 0], [-40, 2.6], [-38.6, 4.6]]]) shape(ctx, vein(l, 1.8, rnd), 'rgba(58,36,16,0.35)', null);
      // 大きな 口: 先が いちばん 上、はしは 目の 前の 下。下あごが 前の かべに なる
      shape(ctx, [[-52, -9.8], [-49.6, -9], [-46, -5], [-43.2, -0.8], [-44.8, 0.4], [-48, -3.4], [-51, -7.6]], 'rgba(222,204,150,0.6)', null);
      taper(ctx, [[-51.6, -9.6], [-49, -7], [-46.4, -3.4], [-44.2, -0.2]], 0.95, 'rgba(36,20,8,0.9)');
    });
    gill(ctx, put, F, [[-29.4, -9], [-26.6, -4], [-26.4, 1.6], [-29, 7], [-33.4, 9.4]], BF.ink, 0.5);
    tailFade(ctx, put, BF, tail, BF_SKIN, 12, 2.6, BF.ink);
    edgeLine(ctx, F, BF.edge, 0.75);
    disc(ctx, -47, -9.2, 0.5, 'rgba(30,18,8,0.8)');
    fishEye(ctx, -39.4, -5.8, 4.1, { iris: ['#d9b866', '#b78c40', '#6e4c1e'], ring: '34,20,8', pupil: 0.6 });
    // むなびれ（上へ ひろげる）
    haze(ctx, -20, 0, 9, 6, '30,18,6', 0.3);
    // すこし 前に むこうがわの はねも のぞかせる（はばの ひろい はねが 2まい そろうと チョウに 見える。細い 1まいだけだと トビウオに 見えた）。
    // 2まいの 先は はなして V の 形に あける（かさねると、かげが せなかに のった まるい 玉に なった）
    wingFin(ctx, put, { root: [[-29.4, -9], [-26, -8.4], [-22, -8]], front: [-37.6, -30], tip: [[-28, -56], [-22, -54.6], [-16.6, -49], [-14, -42], [-14.6, -34], [-16.6, -26], [-19, -17]], bands: WING_C, seed: 41, far: true });
    within(ctx, F.outline, () => haze(ctx, -26, -9, 8, 5, '84,64,34', 0.7));
    wingFin(ctx, put, { root: [[-26.4, -4.6], [-24.4, -0.4], [-20.6, 3.2]], front: [-18.6, -34], tip: [[10, -59.6], [17, -56.6], [22.6, -49.6], [25, -41], [23, -32.4], [17.6, -25.6], [10.4, -19.6], [2.6, -12.6], [-5.4, -5.2], [-14, 1.4]], bands: WING_A, seed: 37 });
    haze(ctx, -24.4, -1.6, 5.4, 6, '142,110,64', 1);
    haze(ctx, -26, -4.2, 3.4, 3.4, '122,94,52', 0.9);
  },
};

// 2まいめ: 上から 見た すがた。せなかは はばの ひろい ふねの 形、目は 左右に すこし 出る。むなびれを 2まいとも ひらくと チョウに にる（名前の わけ）。
// 左右は 鏡の ように 同じに しない（はねの むきと ひらきかたを すこし かえる）。からだは ごく ゆるく 1つの 弓に まがる（うしろだけ きつく まげると、おびれが ねじれて つけた ように 見えた）
const BT = {
  top: [[-52.4, -4], [-48.6, -6.9], [-42, -9.9], [-33, -12.4], [-22, -13.3], [-8, -12.9], [6, -11.4], [20, -9], [32, -6.5], [43, -4.5], [53, -3.3]],
  bot: [[-52.4, 4], [-48.6, 6.9], [-42, 9.9], [-33, 12.4], [-22, 13.3], [-8, 12.9], [6, 11.4], [20, 9], [32, 6.5], [43, 4.5], [53, 3.3]],
  face: [[-54.6, 1.9], [-55.2, 0], [-54.6, -1.9]],
};
const butterflyTop = {
  box: [-56, -61, 104, 57],
  draw(ctx) {
    const put = pose({ bend: (x) => ((x + 20) / 100) ** 2 * 4.4 });
    const F = form(BT, put);
    const rnd = seeded(1509);
    const f = { ink: BF.ink, tone: BF.tone, ray: 0.6, light: 0.22 };
    // はらびれの 糸は まっすぐ 下へ さがるので ここでは 見せない（よこに のばすと こん虫の あしに 見えた）。
    // はねは うしろへ ながし、はばを ひろく（まよこに はると ガや トンボに 見えた）
    wingFin(ctx, put, { root: [[-28, -9], [-21, -10.4], [-13, -9]], front: [-25, -36], tip: [[-3, -58], [6, -57.4], [15, -52], [21, -43.4], [21.6, -34], [16.4, -25.6], [6.6, -18.4], [-6, -12]], bands: WING_B, seed: 47 });
    wingFin(ctx, put, { root: [[-28, 9], [-20, 10.4], [-12, 9]], front: [-18, 37], tip: [[9, 54], [17.4, 51.4], [25, 44], [28.4, 34.6], [26, 26], [18, 19.4], [7, 15], [-5, 12]], bands: WING_C, seed: 43 });
    // おびれは からだの まんなかの 線に そって のびる、先の 長い 葉の 形（よこへ たおすと ねじれて 見え、ま上からの 細い 線だけだと とんぼの しっぽに 見えた）
    const tail = rayFin(ctx, put, { ...f, base: [[49, -3], [52, 0], [49, 3]], tip: [[53, -4.4], [60, -7.6], [67, -9.4], [74, -9], [81, -6.6], [89, -3.6], [104, 0], [89, 3.2], [81, 6], [74, 8.4], [67, 9], [60, 7.4], [53, 4.4]], n: 21, rag: 0.01, seed: 45, over: (c, P) => finSpecks(c, P, rnd, 20, [[0.36, 1.8, 0.34], [0.68, 1.7, 0.3]]) });
    const tone = ['#c0ab74', '#a8905a', '#917a48', '#83693c', '#786036', '#83693c', '#917a48', '#a8905a', '#c0ab74'];
    skin(ctx, F, tone);
    within(ctx, F.outline, () => {
      for (const m of [[[-30, 0.1], [-27, 0.24], [-29, 0.4], 4.6], [[-26, 0.62], [-24, 0.78], [-28, 0.94], 4.4], [[-16, 0.04], [-13, 0.22], [-16, 0.38], 5], [[-14, 0.66], [-10, 0.8], [-12, 0.98], 5], [[-3, 0.1], [1, 0.3], [-2, 0.46], 4.8], [[0, 0.62], [4, 0.82], [2, 0.98], 4.4], [[12, 0.04], [15, 0.26], [12, 0.44], 4.2], [[14, 0.62], [19, 0.8], [17, 0.98], 3.8], [[26, 0.06], [29, 0.34], [27, 0.52], 3.4], [[30, 0.66], [33, 0.94], 3], [[40, 0.08], [42, 0.5], [41, 0.9], 2.6], [[50, 0.1], [51, 0.5], [50, 0.9], 2.2]]) {
        const line = m.slice(0, -1).map(([x, v]) => F.at(x, v));
        const w = m[m.length - 1];
        shape(ctx, vein(line, w * 1.35, rnd), 'rgba(50,30,12,0.22)', null);
        shape(ctx, vein(line, w, rnd), 'rgba(48,29,12,0.6)', null);
      }
    });
    scaleNet(ctx, F, { x0: -26, x1: 56, size: 4, rows: 9, color: `rgba(${BF.ink},0.36)`, light: 'rgba(255,244,206,0.26)', width: 0.4 });
    round(ctx, F, 4.6, '34,20,6', 0.42);
    within(ctx, F.outline, () => {
      // せなかの まんなかは たいらで、すこし 光る。あたまは うろこが なく ひらたい
      haze(ctx, -14, -3, 34, 4.4, '255,246,210', 0.24);
      haze(ctx, -38, 0, 9, 5, '255,240,196', 0.2);
      glow(ctx, [[-40, -11], [-36.6, -5], [-36.6, 5], [-40, 11]], 5, '40,24,8', 0.5); // 目から 目へ わたる こい 帯
      taper(ctx, [[-48.6, -4.9], [-51, -3.2], [-52.6, -1.4], [-53, 0], [-52.6, 1.4], [-51, 3.2], [-48.6, 4.9]], 0.8, 'rgba(34,20,8,0.8)'); // 口は 前の ふちに そって 上から 見える（よこへ ながく のばすと カエルの 口に 見えた）
      taper(ctx, [[-30.4, -12.6], [-27.6, -6], [-28, 0], [-27.6, 6], [-30.4, 12.6]], 0.6, 'rgba(34,20,8,0.45)');
      for (const y of [-2.6, 2.6]) disc(ctx, -46.6, y, 0.42, 'rgba(26,14,4,0.65)');
    });
    tailFade(ctx, put, BT, tail, tone, 11, 0.8, BF.ink);
    edgeLine(ctx, F, BF.edge, 0.75);
    // せびれは とても 小さい。ま上から 見るので、せなかの まんなかに 立つ 細い 刃に 見える
    const ridge = put([[27, 0], [33, -0.2], [39, -0.5], [45, -0.3], [50.6, 0.3]]);
    haze(ctx, ...put.at([39, 2]), 12, 2.6, '34,20,6', 0.4);
    shape(ctx, snake(ridge, [0.3, 2.2, 3.4, 2.8, 0.3], 20).outline, lgrad(ctx, ...ridge[0], ...ridge[4], ['#7d6738', '#a89058', '#c2ab74']), `rgba(${BF.ink},0.9)`, 0.45);
    taper(ctx, ridge, 0.5, `rgba(${BF.ink},0.7)`);
    // 目は ひらたい あたまの よこに 出る。上からも 金色の わと ひとみが 見える（小さい すきまだけだと かおが どこか 分からなかった。まんなかに のせると カエルに 見える）
    for (const d of [-1, 1]) {
      const y = d * 9.6;
      shape(ctx, ell(-40.6, y, 3.7, 2.3, 22), rgrad(ctx, -40.6, y + d, 4.2, ['#e2c06a', '#b78c40', '#6e4c1e']), 'rgba(34,20,8,0.95)', 0.5);
      shape(ctx, ell(-40.8, y + d * 0.6, 2.1, 1.4, 18), '#0d0906', null);
      disc(ctx, -41.7, y + d * 0.2, 0.4, 'rgba(255,255,255,0.88)');
      // まゆ: はだが 目の 内がわに かぶさる
      taper(ctx, [[-45, y - d * 0.4], [-42.8, y - d * 1.7], [-40.4, y - d * 2], [-38, y - d * 1.5], [-36.4, y - d * 0.3]], 1, 'rgba(60,42,18,0.9)');
    }
  },
};

// ---------- オスカー（タイガーオスカー） ----------
// 資料の 数字: せびれは とげ 12〜14本＋やわらかい すじ 17〜21本、しりびれは とげ 3本＋やわらかい すじ 16〜20本。からだは みじかく ぶあつい たまご形（長さは 高さの 2.2ばい）、
// あたまと 目と 口が 大きく、くちびるが あつい。せびれと しりびれの うしろが 大きく のびて、まるい おびれに かぶさる（3まいの うちわ）。
// おの つけねの 上に、くろい まるに オレンジの わ の 目玉もよう。ブルーギルの ただの たまご形に ならない ように、うしろの 3まいを 大きく した
const OS = {
  top: [[-49.6, -5.4], [-47.2, -9.2], [-43, -13.2], [-36.6, -16.4], [-27, -19.6], [-14, -21.8], [1, -22.2], [15, -20.6], [27, -17], [37, -12.8], [45, -10.4], [53, -9.7]],
  bot: [[-50, 6.8], [-46.6, 10.2], [-41, 13.9], [-33, 17], [-22, 20.4], [-9, 22.4], [5, 22.4], [18, 20], [29, 16.2], [38, 12.4], [45, 10.4], [53, 9.7]],
  face: [[-52, 5], [-54, 3.4], [-54.2, 1.6], [-53, 0.4], [-52.6, -0.8], [-52.2, -2.2], [-51, -3.4]], // 下あごが すこし 長く あつい。上と 下の くびれは あさく（ふかいと 人の 口に 見えた）
  ink: '12,11,9',
  edge: '#0d0c0a',
};
// オレンジの まだら [芯の 点（x, v）…, 太さ]。わきと おなかに 多く、せなかと あたまは 少ない。
// たての 線を 同じ 間かくで ならべると ほのおの がらに 見えたので、枝わかれ・切れた わ・からだに そう ひと・点を まぜ、太さは 1〜6 に ばらす。
// むねの 上（x = 4〜14）と おの 手前（x = 30〜40 の 中ほど）には くらい ところを のこす
const OS_MARBLE = [
  // むなびれの うしろの 大きい ひとかたまり（3つに 枝わかれ）
  [[-9, 0.86], [-3, 0.78], [4, 0.8], [11, 0.74], 6.2], [[-3, 0.78], [-2, 0.62], [-5, 0.5], [-10, 0.42], 4.2], [[4, 0.8], [7, 0.66], [5, 0.54], 5.3], [[11, 0.74], [15, 0.64], [15, 0.52], 3.2],
  // えらの うしろ
  [[-17, 0.26], [-19, 0.4], [-16, 0.52], [-17, 0.62], 3.7], [[-17, 0.26], [-12, 0.2], [-7, 0.25], 2.9],
  // 切れた わ
  [[17, 0.38], [15, 0.28], [18, 0.18], [24, 0.15], [28, 0.2], 3.1], [[23, 0.36], [28, 0.42], 2.1],
  // おなかに そう ながい すじ
  [[-19, 0.8], [-13, 0.93], [-4, 0.95], 3.7], [[13, 0.94], [21, 0.88], [28, 0.9], 5.8], [[21, 0.88], [22, 0.72], [27, 0.62], 4.2], [[27, 0.62], [33, 0.6], 2.4],
  [[35, 0.84], [39, 0.72], [43, 0.76], 3.7], [[33, 0.26], [37, 0.36], 2.6],
  // 点
  [[1, 0.4], [3, 0.42], 3.2], [[10, 0.44], [11, 0.47], 1.8], [[-7, 0.13], [-5, 0.14], 2], [[30, 0.42], [31, 0.44], 2], [[18, 0.62], [19, 0.6], 1.7], [[-12, 0.66], [-11, 0.7], 2.4], [[31, 0.76], [32, 0.74], 1.8], [[-14, 0.36], [-13, 0.38], 1.7], [[41, 0.56], [42, 0.58], 1.8], [[0, 0.24], [1, 0.25], 1.6],
];
const OS_HEAD = [[[-31, 0.62], [-28, 0.74], [-29, 0.86], 2.8], [[-28, 0.74], [-25, 0.7], 1.4], [[-38, 0.74], [-35, 0.8], 1.8], [[-26, 0.38], [-25.4, 0.45], 1.5], [[-34, 0.88], [-32, 0.9], 1.3], [[-43, 0.82], [-41, 0.84], 1.2]];
const OS_PUT = pose({ deg: 9, x: -4, y: 0 });
const oscar = {
  group: 'cichlid', level: 2, similar: ['discus', 'angelfish'],
  box: [-60, -32, 79, 45],
  draw(ctx) {
    const put = OS_PUT;
    const F = form(OS, put);
    const rnd = seeded(1511);
    const f = { ink: OS.ink, tone: ['#26231d', '#332f27', '#45403a', '#57524a'], ray: 0.7, light: 0.13, line: 0.7 };
    // ひれの 先の うすい オレンジの けむり（すすの ような くろい ひれに、よわく 入る）
    const smoke = (list) => (c, P) => { for (const [u, t, r, a] of list) haze(c, ...P(u, t), r, r * 0.7, '206,92,34', a); };
    const tail = rayFin(ctx, put, { ...f, base: [[49, -8.8], [51, 0], [49, 9]], tip: [[53, -10.6], [61, -13.6], [70, -16.4], [77, -15.4], [81, -9.4], [82.4, 0], [81, 9.8], [77, 15.6], [70, 16.6], [61, 13.8], [53, 10.8]], n: 21, rag: 0.012, seed: 51, over: smoke([[0.4, 0.6, 9, 0.16], [0.7, 0.75, 8, 0.18]]) });
    // せびれ: 前は ひくい とげ 13本、うしろの やわらかい ところが 大きく のびて おびれの 上へ
    rayFin(ctx, put, { ...f, base: [[-25, -17], [-10, -19.4], [8, -19], [26, -14], [47, -7.6]], tip: [[-25, -20.6], [-17, -26.6], [-6, -29], [6, -29], [16, -27.8], [24, -28], [34, -32.4], [45, -35.4], [56, -34.4], [63.6, -29], [65.4, -22], [60, -16.4], [51.6, -9.6]], n: 32, spines: 13, dip: 0.16, seed: 53, over: smoke([[0.8, 0.5, 9, 0.2], [0.6, 0.6, 7, 0.16]]) });
    rayFin(ctx, put, { ...f, base: [[10, 19.6], [20, 17], [32, 12.6], [47, 7.8]], tip: [[10.6, 23.6], [14, 29], [22, 33], [33, 36.6], [45, 37.4], [55.4, 34], [62, 27.6], [63, 20.6], [58, 14.8], [51, 9.6]], n: 23, spines: 3, dip: 0.12, seed: 55, over: smoke([[0.6, 0.55, 9, 0.22], [0.35, 0.5, 7, 0.16]]) });
    rayFin(ctx, put, { ...f, base: [[-24, 17], [-11, 19.4]], tip: [[-22.6, 24], [-17, 33], [-9.4, 41, 1], [-6.4, 35], [-5.6, 26.6], [-7.6, 21]], n: 8, spines: 1, seed: 57 });
    const tone = ['#1c1c18', '#26261f', '#302f26', '#38352a', '#3a362b', '#35312a', '#2b2824', '#201e1b'];
    skin(ctx, F, tone);
    // オレンジは うろこ 1まいずつに のる 色: まず ぼんやりした 下の 色、その 上に まだらの 中の うろこだけを 1まいずつ ぬる
    // （なめらかな ひとかたまりで ぬると、きずや ようがんに 見えた）
    const paint = (list, x0, x1) => {
      for (const m of list) shape(ctx, vein(m.slice(0, -1).map(([x, v]) => F.at(x, v)), m[m.length - 1] * 1.15, rnd), 'rgba(176,82,30,0.8)', null);
      const H = 41; // からだの 高さ（v を 長さに なおす）
      const segs = list.flatMap((m) => m.slice(0, -2).map((a, i) => [a[0], a[1] * H, m[i + 1][0], m[i + 1][1] * H, m[m.length - 1] * 0.72]));
      const inside = (x, y) => Math.max(...segs.map(([ax, ay, bx, by, w]) => {
        const l = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
        const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l));
        return 1 - Math.hypot(x - ax - (bx - ax) * k, y - ay - (by - ay) * k) / w;
      }));
      const rows = 14;
      const L = 3.3;
      const cells = {}; // 色ごとに まとめて 1かいで ぬる（1まいずつ ぬると おそい）
      for (let j = 0; j < rows; j++) for (let x = x0 + (j % 2 ? L / 2 : 0); x < x1; x += L) {
        const v = (j + 0.5) / rows;
        const k = inside(x, v * H) + (rnd() - 0.5) * 0.2;
        if (k < 0.06) continue;
        const h = 0.62 / rows;
        const c = `rgba(${k > 0.5 ? '236,150,72' : k > 0.25 ? '222,122,50' : '186,90,38'},${rnd() < 0.5 ? 0.8 : 0.93})`;
        (cells[c] ??= []).push([F.at(x - L * 0.5, v), F.at(x - L * 0.3, v - h * 0.8), F.at(x, v - h), F.at(x + L * 0.38, v - h * 0.62), F.at(x + L * 0.52, v), F.at(x + L * 0.38, v + h * 0.62), F.at(x, v + h), F.at(x - L * 0.3, v + h * 0.8)]);
      }
      for (const [c, list] of Object.entries(cells)) {
        ctx.beginPath();
        for (const q of list) {
          q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.closePath();
        }
        ctx.fillStyle = c;
        ctx.fill();
      }
    };
    within(ctx, F.outline, () => {
      haze(ctx, ...put.at([4, 14]), 34, 9, '150,84,40', 0.24);
      paint(OS_MARBLE, -21, 55);
      // あたまの はだは うろこが こまかく なめらか。小さな まだらが にじむ だけに する
      for (const m of OS_HEAD) for (const [k, c] of [[1.3, 'rgba(150,72,28,0.4)'], [0.8, 'rgba(208,112,48,0.7)']]) shape(ctx, vein(m.slice(0, -1).map(([x, v]) => F.at(x, v)), m[m.length - 1] * k, rnd), c, null);
      // うろこの 光（まだらの 上にも かかる）
      haze(ctx, ...put.at([-4, -13]), 30, 6, '200,210,196', 0.2);
    });
    // うろこは まだらの 上から（下に かくれると まだらが シールに 見える）
    scaleNet(ctx, F, { x0: -21, x1: 55, size: 3.3, rows: 14, color: 'rgba(12,5,0,0.46)', light: 'rgba(200,200,170,0.13)', width: 0.42 });
    round(ctx, F, 6, '0,0,0', 0.55);
    gill(ctx, put, F, [[-25.4, -13.4], [-21.4, -6], [-20.4, 1.6], [-23, 9.6], [-28.6, 15.8]], '0,0,0', 0.7, 0.12);
    within(ctx, F.outline, () => {
      haze(ctx, ...put.at([-40, 6]), 10, 6, '170,160,130', 0.22);
      haze(ctx, ...put.at([-41, -11]), 8, 4, '180,184,170', 0.2);
      taper(ctx, put([[-31.6, -6], [-29, 0], [-30.6, 6], [-35, 10.4]]), 0.6, 'rgba(0,0,0,0.6)');
    });
    tailFade(ctx, put, OS, tail, tone, 14, 2.4, '8,8,6');
    edgeLine(ctx, F, OS.edge, 0.8);
    // あつい くちびる: 上は みじかく、下あごが 長くて あつい。はだと 同じ 色の もりあがりを、ぼけた 光と かげだけで 出す
    // （同じ あつさの 2まいを はっきり ふちどると、おこった 人の 口や くちばしに 見えた）
    within(ctx, F.outline, () => {
      haze(ctx, ...put.at([-49.6, -2.4]), 4.6, 2.1, '206,196,168', 0.3);
      haze(ctx, ...put.at([-50.4, 3.6]), 5.2, 2.5, '206,196,168', 0.36);
      haze(ctx, ...put.at([-47.4, 7.4]), 6.4, 1.8, '0,0,0', 0.4); // 下くちびるの 下の かげ
      haze(ctx, ...put.at([-46, -5.2]), 4.6, 1.3, '0,0,0', 0.3);
      // 口の 線: みじかく、前で すこし ひらき、おくは うすく きえる。からだが 上を むいて いるので、線は 絵の よこに そろえる（はしを 下げると すねた かおに なる）
      for (let k = 0; k < 6; k++) shape(ctx, put([[-55, -0.3 + k * 0.05], [-52.4, 0], [-49.4 - k * 0.3, 0], [-46.6 - k * 0.6, -0.3], [-49.4 - k * 0.3, 0.7 - k * 0.04], [-52.4, 1.2 - k * 0.05], [-55, 1.5 - k * 0.05]]), 'rgba(8,6,4,0.4)', null);
      taper(ctx, put([[-51.6, 0.5], [-48, 0.2], [-45.4, -0.3], [-43.4, -0.8]]), 0.75, 'rgba(8,6,4,0.7)', 0.5, 0.03);
      haze(ctx, ...put.at([-43.6, -0.6]), 2.2, 1.8, '0,0,0', 0.3);
    });
    disc(ctx, ...put.at([-44.4, -7]), 0.65, '#070605');
    fishEye(ctx, ...put.at([-35.4, -6]), 4.7, { iris: ['#f2783a', '#dc4a1c', '#8c2410'], ring: '10,8,6', pupil: 0.56, sock: 0.6 });
    // 目玉もよう: まっくろな まるを オレンジの わ が ぐるりと かこむ（わの 太さは すこし ふぞろいに。まんまるの 同じ 太さだと ボタンに 見える）
    const [ox, oy] = put.at([46.4, -3]);
    haze(ctx, ox, oy, 7.6, 7.2, '176,66,18', 0.75); // 外がわは ぼける
    const blob = (rx, ry, n, k, dx = 0) => ell(ox + dx, oy, rx, ry, n).map(([x, y]) => [x + (rnd() - 0.5) * k, y + (rnd() - 0.5) * k]);
    for (let k = 0; k < 4; k++) shape(ctx, blob(5.6 - k * 0.2, 5.3 - k * 0.2, 13, 0.7), 'rgba(222,96,30,0.5)', null);
    shape(ctx, blob(4.7, 4.5, 13, 0.6, -0.3), 'rgba(248,152,64,0.7)', null);
    shape(ctx, blob(3.9, 3.8, 15, 0.4, 0.35), '#0d0b0a', null); // まんなかは すこし うしろへ よせて、わを おびれがわで 細く
    // わの 2かしょを くらい うろこが さえぎる
    for (const [d, w] of [[0.42, 1.9], [-1.75, 1.4]]) shape(ctx, blot([[ox + Math.cos(d - 0.24) * 5.7, oy + Math.sin(d - 0.24) * 5.4], [ox + Math.cos(d) * 5, oy + Math.sin(d) * 4.8], [ox + Math.cos(d + 0.24) * 5.7, oy + Math.sin(d + 0.24) * 5.4]], w, rnd), 'rgba(40,34,26,0.8)', null);
    // むなびれ（まるい。うすい すす色で、下の もようが すける）
    rayFin(ctx, put, { ...f, base: [[-20.4, 1.8], [-21.6, 9]], tip: [[-14, -0.8], [-4, -1], [3.6, 3], [6, 9], [3, 14.6], [-4.6, 17.6], [-13, 16.4], [-19, 12]], n: 14, seed: 59, tone: ['rgba(40,36,30,0.92)', 'rgba(62,56,46,0.62)', 'rgba(84,76,62,0.5)'], ray: 0.6, light: 0.16, line: 0.5 });
    haze(ctx, ...put.at([-19.6, 5.4]), 3.6, 4.2, '44,40,33', 0.9);
  },
};

// ---------- スマトラ（タイガーバーブ） ----------
// 資料の 数字: 5〜7センチ。からだは ひし形で たかい（高さは おびれを のぞく 長さの 半分）。くろい 帯は ちょうど 4本: 目を とおる・せびれの 前・しりびれの 上・おの つけね。
// せびれは くろく、ふちが あかい（オスは こい）。はなさき・はらびれ・おびれの ふちが あかい。あぶらびれは ない。
// 小さい せの たかい 魚 1ぴきだと タイリクバラタナゴと 同じ かげに なるので、むれに した（てまえの 大きい 1ぴき＋うしろの 上に 小さい 2ひき。ひれは ふれあわない）
const TB = {
  top: [[-49.6, -4], [-45.6, -7.7], [-38, -12.6], [-29, -16.9], [-19, -20], [-9, -23.6], [-1, -24.4], [9, -22.4], [19, -18.2], [29, -13.2], [38, -9.4], [45, -7.8], [53, -7.6]],
  bot: [[-49.6, 4.9], [-45, 8.2], [-37, 12.4], [-26.4, 17], [-14, 21], [-3, 23.4], [8, 22.2], [18, 18], [28, 12.8], [37, 9], [45, 7.5], [53, 7.3]],
  face: [[-51.4, 3.7], [-52.1, 2.3], [-51.7, 1.2], [-52.7, 0.3], [-52.5, -1.2], [-51.3, -2.6]], // さきは すこし まるく、小さな 口（まっすぐな とがりだと ニンジンに 見えた）
  ink: '92,52,14',
  edge: '#6a4416',
};
// 帯 [せなかがわの 前の x, うしろの x, おなかがわの 前の x, うしろの x, どこまで（v）]。上が ひろく 下が せまい くさび形（同じ はばを ならべると バーコードに 見える）
const TB_BANDS = [[-39.6, -32.4, -36.6, -33.4, 0.86], [-17.4, -6.4, -13.4, -8.6, 0.9], [19.4, 30, 21.6, 27.4, 1.05], [42.4, 50.4, 43.2, 49.4, 1.1]];
function tigerFish(ctx, put, seed) {
  const s = put.s;
  const F = form(TB, put);
  const rnd = seeded(seed);
  const red = ['rgba(236,92,40,0.98)', 'rgba(232,58,30,0.96)', 'rgba(224,44,26,0.94)', 'rgba(238,92,60,0.9)'];
  const f = { ink: '120,24,10', ray: 0.42, light: 0.26 };
  // おびれ（ふたまた。すきとおり、上と 下の ふちだけ あかい）
  const tail = rayFin(ctx, put, {
    ...f, ink: '128,52,22', seed: seed + 1, base: [[50, -7], [52, 0], [50, 7]], tip: [[53, -8.4], [61, -13.8], [70, -20], [80, -25, 1], [77, -14.6], [70.4, 0], [77.4, 14], [81, 24, 1], [70.4, 19.6], [61, 13.6], [53, 8.2]], n: 23, rag: 0.006, light: 0.16,
    tone: ['rgba(246,196,120,0.96)', 'rgba(252,222,176,0.86)', 'rgba(254,236,206,0.82)'],
    over: (c) => {
      // 上と 下の 外がわの すじに そって あかい 帯（ふちから 5 くらい）。内がわへ すこしずつ うすく、まんなかは すきとおる
      const m = s < 0.6 ? 3 : 8;
      for (const e of [[[48, -6], [53, -8.4], [61, -13.8], [70, -20], [82, -26.4]], [[48, 6], [53, 8.2], [61, 13.6], [70.4, 19.6], [83, 25.6]]]) for (let k = 1; k <= m; k++) stroke(c, put(e), `rgba(228,62,20,${2.8 / m * (1 - k / m * 0.45)})`, (13 * k / m) * s);
    },
  });
  // せびれ: 下の 2/3 が くろく、ふちが あかい 帯
  rayFin(ctx, put, {
    ...f, ink: '60,10,6', seed: seed + 2, base: [[-3, -21], [8, -19.6], [20, -14.6]], tip: [[-1, -28], [4, -37.4], [10, -45.4], [14.6, -48.4], [17, -44], [19, -35], [21.6, -26.6], [24.6, -21], [23, -16.4]], n: 12, rag: 0.01, light: 0.07,
    tone: ['#1c1816', '#1c1816', '#e23a1c', '#ee5a30'],
    over: (c, P) => {
      const U = Array.from({ length: 12 }, (_, i) => i / 11);
      const cut = (t) => U.map((u) => P(u, t + Math.sin(u * 9) * 0.012));
      shape(c, [...cut(-0.05), ...cut(0.62).reverse()], '#1b1715', null);
      shape(c, [...cut(0.62), ...cut(1.02).reverse()], '#e33a1c', null);
      if (s > 0.6) for (let k = 0; k < 6; k++) shape(c, [...cut(0.56), ...cut(0.59 + k * 0.014).reverse()], 'rgba(27,20,18,0.24)', null);
    },
  });
  // はらびれ（まっか）・しりびれ（あかっぽい。くろい 帯の 先が つけねに かかる）
  rayFin(ctx, put, { ...f, tone: red, seed: seed + 3, base: [[-9, 19], [2, 20.6]], tip: [[-8.4, 27], [-4, 35], [1, 40], [5.6, 38], [8, 31], [6.6, 23]], n: 9 });
  rayFin(ctx, put, {
    ...f, seed: seed + 4, tone: ['rgba(226,80,34,0.96)', 'rgba(238,96,50,0.92)', 'rgba(246,140,90,0.88)'], base: [[18, 15.4], [32, 9.2]], tip: [[20, 23], [24.6, 31], [29.6, 34], [34.6, 29.6], [37.4, 21], [36, 11]], n: 10,
    over: (c, P) => { for (let k = 0; k < (s < 0.6 ? 2 : 5); k++) shape(c, [P(0, -0.1), P(0.95, -0.1), P(0.8, 0.2 + k * 0.03), P(0.1, 0.26 + k * 0.03)], 'rgba(24,18,16,0.4)', null); },
  });
  const tone = ['#85692a', '#b18c3a', '#d9b254', '#eac86e', '#f2d78e', '#f8e7b8', '#fcf2d8', '#f3e4be']; // せなかは オリーブがかった 金、おなかは 銀がかる（オレンジに すると クマノミに 見えた）
  skin(ctx, F, tone);
  // うろこは 大きい（わきに 20〜25まい）。1まいずつ 金の 光
  scaleNet(ctx, F, { x0: -23, x1: 56, size: s < 0.6 ? 6 : 4.2, rows: s < 0.6 ? 6 : 11, color: `rgba(${TB.ink},0.42)`, light: 'rgba(255,250,214,0.6)', width: 0.42 * s });
  within(ctx, F.outline, () => {
    haze(ctx, ...put.at([4, -10]), 26 * s, 7 * s, '255,238,160', 0.5);
    haze(ctx, ...put.at([0, 12]), 22 * s, 8 * s, '255,252,236', 0.45);
  });
  round(ctx, F, 5.4, '110,54,8', 0.4);
  tailFade(ctx, put, TB, tail, tone, 9, 2.8, '128,52,22'); // 4本めの 帯に かぶらない ように 帯より 先
  within(ctx, F.outline, () => {
    TB_BANDS.forEach(([a0, a1, b0, b1, v1], k) => {
      const side = (x0, x1, g) => Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        const belly = Math.sin(t * PI) * 0.7;
        return F.at(x0 + (x1 - x0) * t + g * belly + (rnd() - 0.5) * 0.7, -0.08 + (v1 + 0.08) * t);
      });
      const [L, R] = [side(a0, b0, -1), side(a1, b1, 1)];
      const poly = k < 2 ? [...L, F.at((b0 + b1) / 2, v1 + 0.05), ...R.reverse()] : [...L, ...R.reverse()];
      shape(ctx, poly, null, 'rgba(120,120,60,0.35)', 1.6 * s);
      shape(ctx, poly, '#1b1715', 'rgba(27,23,21,0.55)', 0.8 * s);
    });
  });
  // くろい 帯の 上にも うろこの 光を うすく（ぬりつぶすと テープを まいた ように 見える）
  if (s > 0.6) scaleNet(ctx, F, { x0: -19, x1: 53, size: 4.2, rows: 9, color: 'rgba(150,140,110,0.16)', width: 0.5 * s, only: (x) => TB_BANDS.some(([a, b]) => x > a - 2 && x < b + 1) });
  within(ctx, F.outline, () => {
    haze(ctx, ...put.at([10, -17]), 44 * s, 3.4 * s, '255,250,220', 0.26);
    // あかい はなさき: 上の くちびるから はなの あなの うしろまで ひろく、あごは すこしだけ。ふちは うろこの ように でこぼこ（まるく ぼかすと 赤い 玉の はなに 見えた）
    const N = s < 0.6 ? 5 : 18;
    for (let k = 0; k < N; k++) {
      const g = 5.4 * (1 - k / N) - 2; // すこしずつ せまく。目の まえの 金色へ とけこむ（はっきり 切ると 口べにに 見えた）
      shape(ctx, put([[-56, -14, 1], [-44.4 + g * 0.8, -12], [-44 + g * 0.9, -9], [-42.2 + g, -7], [-44 + g * 0.9, -5], [-43.2 + g * 0.9, -3], [-45 + g * 0.8, -1.2], [-44.8 + g * 0.8, 0.6], [-46.6 + g * 0.7, 2], [-46.8 + g * 0.6, 3.6], [-48.4 + g * 0.6, 4.6], [-48.6 + g * 0.5, 8], [-56, 9, 1]]), `rgba(224,38,16,${1.9 / N})`, null);
    }
    haze(ctx, ...put.at([-48, -3.4]), 3.4 * s, 1.5 * s, '255,190,160', 0.5);
    haze(ctx, ...put.at([-49.4, 5.2]), 3.4 * s, 1.6 * s, '150,20,10', 0.3);
  });
  gill(ctx, put, F, [[-25, -13.4], [-21.6, -6.6], [-20.8, 0.6], [-22.8, 7.6], [-27.6, 13]], TB.ink, 0.5);
  edgeLine(ctx, F, TB.edge, 0.75 * s);
  // 口: 先に ある 小さな 口。すこし ななめで、上の くちびるの ふちが 見える
  taper(ctx, put([[-52, 1.1], [-50.6, 1.2], [-49, 1.6]]), 0.8 * s, 'rgba(90,10,4,0.85)', 0.6, 0.05);
  if (s > 0.6) taper(ctx, put([[-51.8, -1.5], [-50.6, -1], [-49.6, -0.1], [-48.9, 1.2]]), 0.4, 'rgba(120,14,6,0.45)');
  disc(ctx, ...put.at([-45.8, -4.4]), 0.55 * s, 'rgba(90,10,4,0.8)');
  fishEye(ctx, ...put.at([-36.4, -3]), 4.5 * s, { iris: ['#f3c04a', '#d8902a', '#8a4c14'], ring: '20,14,10', pupil: 0.62, sock: 0.2 });
  rayFin(ctx, put, { ...f, ink: '150,84,30', seed: seed + 6, base: [[-20, 4], [-20.6, 9.4]], tip: [[-13, 3], [-6, 5.6], [-3.6, 9.6], [-6, 14], [-12.6, 15.6], [-18.6, 12.6]], n: 9, tone: ['rgba(250,214,140,0.8)', 'rgba(255,240,204,0.5)', 'rgba(255,248,230,0.5)'], ray: 0.36, line: 0.42 });
}
const tigerBarb = {
  group: 'worldCarp', level: 2, similar: ['angelfish', 'auchaPerch'],
  box: [-57, -97, 105, 42],
  draw(ctx) {
    tigerFish(ctx, pose({ deg: 8, x: 66, y: -56, s: 0.52, bend: (x) => (x > 0 ? (x / 60) ** 2 * -5 : 0) }), 71);
    tigerFish(ctx, pose({ deg: 5, x: -14, y: -71, s: 0.5, flip: true, bend: (x) => (x > 0 ? (x / 60) ** 2 * 5 : 0) }), 81);
    tigerFish(ctx, pose({ deg: 0 }), 61);
  },
};

export const SPECIES = { kissingGourami, silverHatchet, freshButterflyfish, oscar, tigerBarb };

// 見分けポイントの 印の 場所（marks の じゅんに 1つずつ、描いた ところの 上）
export const MARK_POINTS = {
  kissingGourami: [null, null, kgPut.at([30, -28.4]), null], // ほかの 3つは 2まいめで 見せる（ここでは 線が あいての かおや おびれを よこぎる）
  silverHatchet: [[-26, 23], [8, -36], [-34, -16], null], // 4 の すじは 2まいめで 見せる（ここでは 線が すじと おびれに かさなる）
  freshButterflyfish: [[13, -47], [9.6, 54.6, 1], [98, -2], [-52, -9]],
  oscar: [OS_PUT.at([46.4, -3]), [-21.6, 14.4], [-31.7, -17.5], OS_PUT.at([54, -28])],
  tigerBarb: [[-9.6, -16], [-49, 0], [2, 34], [-24, 11]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（ずかんの 詳細ページ）。marks は [見分けポイントの 番号（0から）, x, y]
kissingGourami.alt = { ...kissingOne, marks: [[0, -57, 5], [1, -14, -15], [2, 34, -28], [3, -29, 14]] };
silverHatchet.alt = { ...hatchetLeap, marks: [[0, ...LEAP.at([-30, 22])], [1, ...LEAP.at([-22, -44])], [3, ...LEAP.at([28, -7])]] };
freshButterflyfish.alt = { ...butterflyTop, marks: [[0, 6, -50], [2, 100, 6.4]] };
