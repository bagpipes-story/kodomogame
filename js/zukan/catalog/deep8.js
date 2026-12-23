// catalog/deep8.js — しんかいの ずかん画 その7（v0.41.0）: さかな 2・イカ 2・まきがい・グソクムシ・タラバガニの なかま・アカザエビ・クラゲ・サンゴ 10種。
// なかま（GROUPS）と タブ（ORDERS）は deep.js。registry.js が deep.js〜deep8.js を 1つに まとめる。
// もと: ソコダラ＝deep2.js の ギンザメ（むちの ような しっぽ）と sea.js の fish、ザラビクニン＝deep2.js の シンカイクサウオ（ゼリーの はだ・ひとつづきの ひれ）、
//       イカ＝deep3.js の ダイオウイカと deep6.js の ホタルイカ（うでは snake）、オオグソクムシ＝deep4.js の ダイオウグソクムシ（同じ むきで くらべられる）、
//       イガグリガニ＝うみの タラバガニ（sea4.js）、アカザエビ＝うみの アメリカンロブスター（sea6.js。ならべ方だけ。はさみと からだは べつの 形）、
//       アカサンゴ＝deep6.js の テヅルモヅル（えだわかれ）。
// きまり（v0.24〜v0.40 で 学んだ こと）:
// - かわいさより「その種類だと 見分けられる」こと。りんかくと 比率は 種類ごとに 決めて、数字を コメントに 書く（もとの 種類の 色を かえる だけに しない）
// - にた なかまとは かげ（シルエット）から ちがえる。ひれ・うで・あしは からだの りんかくから 生やす（すきまや はりつけた 部品を 作らない）
// - すきとおる からだ・白っぽい からだは、あおみの はいいろの かげと はっきりした ふちで 形を 出す（白い カードに 描く。くらい 海は 描かない）
// - もようは ふぞろいに（同じ 点や しまを ならべない）。色が しるしの ときは 線では なく 面で 見せる
// - 回転（ctx.rotate）と ctx.rect は 使わない（テストの にせキャンバスに ない）

import {
  PI, sym, ell, shape, stroke, disc, within, vgrad, hgrad, lgrad, rgrad, gloss, seeded, fill3d, resample, sprinkle, volume, snake,
} from '../draw.js';
import { fish, eye, mirrorY } from './sea.js';

// ---------- 部品（この ファイルだけ） ----------

// まわして うごかす（deep3.js の turner から うつした。回転は キャンバスでは なく 点で 計算する）
const turner = (cx, cy, ang, ox = 0, oy = 0) => {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const T = (x, y) => [cx + ox + (x - cx) * c - (y - cy) * s, cy + oy + (x - cx) * s + (y - cy) * c];
  T.all = (pts) => pts.map((p) => (p.length > 2 ? [...T(p[0], p[1]), p[2]] : T(p[0], p[1])));
  return T;
};

// 折れ線の 上で x に あたる y（左右 どちらむきの 列でも）。ひれを からだの ふちから 生やす ため
function yAt(line, x) {
  const L = line[0][0] < line[line.length - 1][0] ? line : line.slice().reverse();
  for (let i = 0; i < L.length - 1; i++) if (x >= L[i][0] && x <= L[i + 1][0]) return L[i][1] + ((L[i + 1][1] - L[i][1]) * (x - L[i][0])) / (L[i + 1][0] - L[i][0] || 1);
  return x < L[0][0] ? L[0][1] : L[L.length - 1][1];
}

// たくさんの 点・線を 1つの パスで ぬる（1こずつ ぬるより ずっと かるい）
function dotsAt(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, r] of list) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, PI * 2);
  }
  ctx.fillStyle = color;
  ctx.fill();
}
// ふぞろいな はんてんを 1つの パスで（sprinkle は 1つずつ ぬるので、何百も あると おそい）
function speckle(ctx, pts, n, r, color, seed) {
  const rnd = seeded(seed);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const w = Math.max(...xs) - x0;
  const h = Math.max(...ys) - y0;
  within(ctx, pts, () => dotsAt(ctx, Array.from({ length: n }, () => [x0 + rnd() * w, y0 + rnd() * h, r * (0.6 + rnd() * 0.7)]), color));
}
// cap ＝ 線の はし。何百本も ある 細い 線は 'butt' に すると 半分の 時間で すむ（はしの まるさは 見えない）
function segsAt(ctx, lines, color, width, cap = 'round') {
  ctx.beginPath();
  for (const l of lines) {
    ctx.moveTo(l[0][0], l[0][1]);
    for (let i = 1; i < l.length; i++) ctx.lineTo(l[i][0], l[i][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.lineJoin = cap === 'butt' ? 'bevel' : 'round';
  ctx.stroke();
}

// ---------- さかな ----------

// からだの 上から 生える ひれ（むなびれ・はらびれ）: つけねは からだの 色に とけて 線を 引かない（ふちどりを ぐるりと 引くと シールに 見える）。
// rim = つけねの 上 → さき → つけねの 下（とじない 線）、root = つけねの まんなか、tip = 色を きめる さき
function growFin(ctx, rim, root, tip, { tone, edge, ray = 'rgba(30,22,18,0.35)', n = 8, width = 0.5, fade = 0.3, rayW = 0.4 }) {
  shape(ctx, rim, lgrad(ctx, root[0], root[1], tip[0], tip[1], [`rgba(${tone[0]},0)`, `rgba(${tone[0]},0.9)`, `rgba(${tone[1]},1)`, `rgba(${tone[1]},1)`]), null);
  within(ctx, rim, () => {
    const R = resample(rim, n * 2 + 2);
    const L = R.length - 1;
    const rays = [];
    for (let i = 1; i <= n; i++) {
      const q = R[Math.round((i / (n + 1)) * L)];
      rays.push([[root[0] + (q[0] - root[0]) * fade, root[1] + (q[1] - root[1]) * fade], q]);
    }
    segsAt(ctx, rays, ray, rayW);
  });
  const m = Math.hypot(tip[0] - root[0], tip[1] - root[1]);
  const e = rgrad(ctx, root[0], root[1], m, [`rgba(${edge},0)`, `rgba(${edge},0.55)`, `rgba(${edge},0.95)`, `rgba(${edge},0.95)`]);
  stroke(ctx, rim, e, width);
}


// ---------- とげの ある あし・はさみ（イガグリガニ・アカザエビ） ----------

// ふし 1つ（a → b。太さ wa → wb、まんなかが すこし ふくらむ）。at(t, v) ＝ ふしの 中の 点（t: つけね 0 → 先 1、v: 左の ふち −1 → 右の ふち 1）
function joint(a, b, wa, wb, swell = 0.08) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const n = [-u[1], u[0]];
  const half = (t) => ((wa + (wb - wa) * t) * (1 + swell * Math.sin(PI * Math.max(0, Math.min(1, t))))) / 2;
  const at = (t, v) => [a[0] + u[0] * l * t + n[0] * v * half(t), a[1] + u[1] * l * t + n[1] * v * half(t)];
  const side = (v) => [0, 0.16, 0.34, 0.52, 0.7, 0.86, 1].map((t) => at(t, v));
  const pts = [...side(-1), [b[0] + u[0] * wb * 0.24, b[1] + u[1] * wb * 0.24], ...side(1).reverse(), [a[0] - u[0] * wa * 0.2, a[1] - u[1] * wa * 0.2]];
  return { pts, at, u, n, l, half };
}

// とげ 1本: (x, y) から (dx, dy) へ。左上が あかるく 右下が くらい 円すい。先は うすい 色。まとめて ぬれる ように 形だけ かえす
const thorn = (x, y, dx, dy, w) => {
  const l = Math.hypot(dx, dy) || 1;
  const nx = (-dy / l) * w * 0.5;
  const ny = (dx / l) * w * 0.5;
  return { a: [x + nx, y + ny], b: [x - nx, y - ny], c: [x + dx, y + dy], m: [x, y], w, d: [x - (dx / l) * w * 0.42, y - (dy / l) * w * 0.42] };
};
// とげを まとめて 描く（かげ → 本体 → くらい がわ → 先の うすい 色 → ふち）。1本ずつ 色を かえると おそい
// edge = ふちの 線の 色。こちらを むいた みじかい とげ（ねもとから 先まで flat より 近い）は ふちの V字を 引かず、上から 見た 円すい（まるい 土台・右下の かげ・うすい 先）に する。
// 小さな V字を ならべると ねじの あたまや 印刷の 矢じるしに 見える
function thorns(ctx, all, C, { shadow = true, edge = C.edge, line = 0.42, flat = 0 } = {}) {
  const near = all.filter((s) => Math.hypot(s.c[0] - s.m[0], s.c[1] - s.m[1]) < flat);
  const list = all.filter((s) => !near.includes(s));
  if (near.length) {
    const cone = (k, dx, dy, color) => {
      ctx.beginPath();
      for (const q of near) { // まるい 土台 ＋ 先への 三角（1つの パスで）
        const r = q.w * 0.54 * k;
        const [x, y] = [q.m[0] + dx, q.m[1] + dy];
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, PI * 2);
        const l = Math.hypot(q.c[0] - q.m[0], q.c[1] - q.m[1]) || 1;
        const [nx, ny] = [(-(q.c[1] - q.m[1]) / l) * r, ((q.c[0] - q.m[0]) / l) * r];
        ctx.moveTo(x - nx, y - ny); // まると 同じ まわり向き（ぎゃくだと 重なりが 白く ぬける）
        ctx.lineTo(q.c[0] + dx, q.c[1] + dy);
        ctx.lineTo(x + nx, y + ny);
        ctx.closePath();
      }
      ctx.fillStyle = color;
      ctx.fill();
    };
    cone(1.05, 1, 1.2, 'rgba(80,14,20,0.32)');
    cone(1, 0, 0, C.base);
    cone(0.62, -0.25, -0.25, C.light);
    dotsAt(ctx, near.map((q) => [q.c[0] - 0.1, q.c[1] - 0.1, q.w * (C.pale ? 0.21 : 0.15)]), C.tip);
  }
  if (!list.length) return;
  const path = (each) => {
    ctx.beginPath();
    list.forEach(each);
  };
  const poly = (...p) => {
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.closePath();
  };
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  if (shadow) {
    path((s) => poly(mix(s.a, [s.a[0] + 1.4, s.a[1] + 1.8], 1), [s.c[0] + 1.6, s.c[1] + 2.2], mix(s.b, [s.b[0] + 1.4, s.b[1] + 1.8], 1)));
    ctx.fillStyle = 'rgba(90,14,20,0.24)';
    ctx.fill();
  }
  path((s) => poly(s.a, s.c, s.b, s.d));
  ctx.fillStyle = C.light;
  ctx.fill();
  path((s) => { // 右下を むく がわが かげ
    const q = (s.a[0] - s.m[0]) + (s.a[1] - s.m[1]) > 0 ? s.a : s.b;
    poly(s.m, s.c, q, s.d);
  });
  ctx.fillStyle = C.base;
  ctx.fill();
  path((s) => poly(mix(s.a, s.c, C.pale ?? 0.46), s.c, mix(s.b, s.c, C.pale ?? 0.46))); // pale ＝ うすい 先が はじまる ところ（ねもと 0 → 先 1）
  ctx.fillStyle = C.tip;
  ctx.fill();
  path((s) => {
    ctx.moveTo(s.a[0], s.a[1]);
    ctx.lineTo(s.c[0], s.c[1]);
    ctx.lineTo(s.b[0], s.b[1]);
  });
  ctx.strokeStyle = edge;
  ctx.lineWidth = line;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// トウジン（真横・左むき。ソコダラの なかま。もとは ギンザメの むちの ような しっぽと sea.js の fish）
// 資料の 数字（全長 L ＝ 201。はなさき −90 → いとの さき 111。この 種類を 写した 江戸時代の 写生図（シーボルトの 絵）でも はかった）:
// あたま（はなさき〜えらぶた）42 ＝ L の 0.21（写生図 0.21）。はなさき（めの 前まで）18.6 ＝ あたまの 0.44（資料 0.40〜0.48、写生図 0.46）。
// めの さしわたし 10.4 ＝ あたまの 0.25（資料 0.22〜0.30）。いちばん 高いのは あたまの すぐ うしろ: 22.4 ＝ L の 1/9（写生図 0.115）。下あごは 12 ＝ あたまの 0.28（資料 0.23〜0.29）。
// せなかの 線は ほぼ まっすぐで、おなかの 線が うしろへ 上がって いく（だから しっぽは せなかの 高さで 糸に なる）。x ＝ 82 で 太さ 1.2、のこり 29 は くらい 糸 1本だけ。おびれは ない。
// ひれ: 第1せびれは あたまの すぐ うしろに 高い おうぎ（体高の 0.9。先の 1/3 が くろい）→ すきま → とても ひくい 第2せびれ。しりびれは 第2せびれより はっきり 高い。
// どちらの 長い ひれも うしろへ すこしずつ ひくく なって x ＝ 90 で きえる（高さを のこした まま 切ると、しっぽが ナイフの 先に 見える）。
// はなさきから めの 下を とおって ほおまで、かたい うねが 1本（その 下は 白っぽい 面）。口は あたまの 下がわ、あごの 先に みじかい ひげ 1本。
// - ギンザメ（つるつるの はだ・つばさの ような むなびれ・せびれの とげ）と ちがう: うろこ、ほそく 小さい むなびれ、とがった はなさき
// - はなさきは つけねを ふかくして 先へ なだらかに とがらせる（ほそく 長いと カジキや シギウナギに 見える）。せびれは すじの 先が 1本ずつ とび出す おうぎに（ふちが なめらかな 三角だと サメに 見える）
const GREN_TOP = [[-90, 1.2, 1], [-83, -1.8], [-76, -4.4], [-69, -6.8], [-62, -8.7], [-55, -10.1], [-48, -11], [-40, -11.4], [-28, -11.1], [-14, -10.4], [2, -9.5], [18, -8.6], [34, -7.7], [50, -6.9], [66, -6.2], [82, -5.5], [90, -5], [98, -4.1], [105, -2.9], [111, -1.4, 1]];
const GREN_BOT = [[105, -2.3], [98, -3.3], [90, -4.1], [82, -4.3], [66, -3.1], [50, -1], [34, 1.2], [18, 3.6], [2, 6.3], [-14, 8.9], [-28, 10.5], [-40, 11.1], [-50, 11.1], [-57, 10.6], [-62, 9.4], [-68, 7.6], [-73.6, 5.8], [-79, 4.2], [-85, 2.6]];
// 第1せびれ: すじの つけね x と 先。すじと すじの あいだの まくは すこし へこむ（写生図の おうぎの ふち）
const GREN_RAYS = [[-46.6, -46.4, -32], [-44.7, -43.2, -30.8], [-42.8, -39.9, -28.6], [-40.9, -36.7, -25.6], [-39, -33.9, -22], [-37, -31.6, -18.4], [-35, -29.8, -15.2]];
const GREN_D1 = [[-48, -10], ...GREN_RAYS.flatMap(([, x, y], i) => {
  const q = GREN_RAYS[i + 1];
  return q ? [[x, y, 1], [(x + q[1]) / 2 - 0.5, (y + q[2]) / 2 + 1]] : [[x, y, 1]];
}), [-31, -11.4], [-31.4, -10]];
const grenadier = {
  group: 'cod', level: 3, similar: ['longnoseChimaera', 'chimaera'],
  box: [-93, -34, 114, 28],
  draw(ctx) {
    const edge = '#3a322e';
    const finTone = ['#a89c92', '#84776e', '#544a44'];
    const ray = 'rgba(30,22,18,0.38)';
    // 第2せびれ（とても ひくい）と しりびれ（高い）: つけねは からだの ふちに そわせ、いとの 先で あわさる
    const longFin = (line, x0, h, sgn) => {
      const base = [];
      const tip = [];
      for (let x = x0; x < 90; x += 4) {
        const u = (x - x0) / (90 - x0);
        const y = yAt(line, x);
        base.push([x, y - sgn * 0.8]);
        tip.push([x + 1.6, y + sgn * h * Math.min(1, u * 9 + 0.1) * (1 - u) ** 1.05]); // うしろへ すこしずつ ひくく
      }
      base.push([91, -4.5]);
      tip.push([91.4, -4.5]);
      return { pts: [...base, ...tip.slice().reverse()], base, tip, n: 36, ray };
    };
    // 下あごと あごの 先の みじかい ひげ（あたまの 下に ひきつけ、前だけ ほそく あける。すきまは 背景が 見える）は からだより 先に 描く。
    // 下あごを 大きく・白く・はなして 描くと スプーンや カモの くちばしに 見える
    shape(ctx, snake([[-65.6, 10.6], [-66.2, 13], [-65.6, 15.8], [-63.6, 18.6]], [1.1, 0.9, 0.65, 0.3], 24).outline, '#5e524a', null);
    shape(ctx, [[-52.6, 9.6], [-54.4, 11.9], [-58.6, 12.6], [-63, 12], [-66.2, 10.9], [-67.4, 9.9], [-65.8, 9.4], [-62, 10], [-57.6, 10.6]], lgrad(ctx, -67, 9, -54, 13, ['#d3cbc5', '#c2b8b0', '#a89c92']), edge, 0.5);
    fish(ctx, {
      edge,
      finTone,
      back: [
        // 第1せびれ（あたまの すぐ うしろ。前の すじが いちばん 長い おうぎ）
        { pts: GREN_D1, base: [[-46.6, -10.6], [-35, -10.8]], tip: GREN_RAYS.map(([, x, y]) => [x, y]), n: 7, ray: 'rgba(24,18,16,0.6)', shade: false },
        longFin(GREN_TOP, -14, 2.5, -1),
        longFin(GREN_BOT, -22, 7.6, 1),
      ],
      body: [...GREN_TOP, ...GREN_BOT],
      stops: ['#665c54', '#80756b', '#9c9188', '#b5ada6', '#ccc9ca', '#dfe3e8'],
      pattern(c) {
        // おなかは あおみの ある 白っぽい 色（むねから しりびれの はじまりまで）
        shape(c, [[-58, 5], [-40, 2.6], [-24, 2.6], [-8, 4], [8, 9], [-20, 14], [-52, 14]], 'rgba(228,236,246,0.6)', null);
        stroke(c, [[-48, -9.8], [-20, -9], [20, -6.8], [60, -5.8]], 'rgba(56,46,40,0.3)', 3.2);
        // しっぽの ほうは こい
        c.fillStyle = lgrad(c, 0, 0, 84, 0, ['rgba(70,58,52,0)', 'rgba(70,58,52,0.3)', 'rgba(58,48,42,0.95)']);
        c.fillRect(0, -14, 114, 30);
      },
      // ざらざらの うろこ（かさなる うろこの ふちが ななめの あみ目に 見える）
      scales: { size: 2.9, color: 'rgba(48,38,32,0.32)', light: 'rgba(255,255,255,0.3)', box: [-50, -12, 66, 12], width: 0.4 },
      head: [[-90, 1.2, 1], [-83, -1.8], [-76, -4.4], [-69, -6.8], [-62, -8.7], [-55, -10.1], [-49.6, -10.9], [-47.6, -5], [-47.4, 1], [-49, 7], [-52.6, 11], [-57, 10.6], [-62, 9.4], [-68, 7.6], [-73.6, 5.8], [-79, 4.2], [-85, 2.6]],
      headTone: 'rgba(126,110,98,0.14)',
      headDetail(c) {
        // うねの 下の 面（はなさきの うらから ほおの 下。白っぽい）
        shape(c, [[-90, 1.4, 1], [-80, 1.4], [-72, 2.9], [-63, 4.6], [-56, 4.4], [-50, 3.6], [-50, 12], [-60, 10.6], [-74, 6.4]], 'rgba(238,236,238,0.68)', null);
        // かたい うね（はなさき → めの 下 → ほお。うねは あかるく、すぐ 下が かげ）
        const ridge = [[-89, 1.1], [-80, 0.7], [-73, 2], [-65, 4.2], [-57, 4.2], [-50.6, 3]];
        stroke(c, ridge.map(([x, y]) => [x, y + 0.9]), 'rgba(60,46,38,0.42)', 0.7);
        stroke(c, ridge, 'rgba(248,243,236,0.9)', 1.0);
        for (let i = 0; i < 13; i++) disc(c, -86 + i * 2.7, yAt(ridge, -86 + i * 2.7) - 0.1, 0.3, 'rgba(90,72,60,0.5)'); // うねの 小さな とげの つぶ
        // はなさきの 上の うね（まんなか）と、ざらざらの つぶ
        stroke(c, [[-88, -0.2], [-78, -3], [-71, -5.4]], 'rgba(248,243,236,0.4)', 0.8);
        const r = seeded(8101);
        const d = [];
        for (let i = 0; i < 90; i++) d.push([-86 + r() * 36, -10 + r() * 13, 0.18 + r() * 0.16]);
        dotsAt(c, d, 'rgba(58,44,36,0.36)');
      },
      gill: [[-50, -7.6], [-47.6, -2.6], [-47.4, 2.6], [-49.4, 8], [-53, 11]],
      preop: [[-55.6, -3.4], [-54.6, 2], [-55.4, 7]],
      nostril: [-74.6, -2.4],
      shine: [[-46, -7], [-20, -6.6], [10, -5.2], [44, -4.6]],
      lateral: [[-47, -5.6], [-34, -4.6], [-14, -3.4], [14, -3], [44, -3.9], [74, -4.8]],
      after(c) {
        // 第1せびれの 先の くろい ところ（ぬった 面。下へ ぼかす）
        within(c, GREN_D1, () => {
          c.fillStyle = lgrad(c, -45, -32, -38.6, -14, ['rgba(20,16,16,0.95)', 'rgba(20,16,16,0.9)', 'rgba(20,16,16,0)']);
          c.fillRect(-49, -35, 22, 25);
          segsAt(c, GREN_RAYS.map(([bx, x, y]) => [[bx + (x - bx) * 0.3, -10.6 + (y + 10.6) * 0.3], [x, y]]), 'rgba(210,198,188,0.3)', 0.45); // くろい ところでも すじが 見える ように
        });
        stroke(c, GREN_D1.slice(1, -1), edge, 0.5);
        // はらびれ（小さい。いちばん 前の すじが 糸の ように のびる）と むなびれ（ほそい。からだの 高さの まんなか）
        const soft = { tone: ['132,119,110', '92,80,72'], edge: '58,50,46', ray };
        growFin(c, [[-46.4, 10.2], [-45, 16], [-42.6, 21], [-39.8, 26, 1], [-39.6, 20.6], [-37.6, 18.4], [-36.4, 14.6], [-37.6, 10.2]], [-42, 4], [-40, 25], { ...soft, n: 6, fade: 0.2 });
        growFin(c, [[-45.6, -3.4], [-39, -4.2], [-31, -2.8], [-25, 0.6, 1], [-31, 2.4], [-38, 2.8], [-45.4, 1.8]], [-46.6, -0.8], [-26, 0.4], { ...soft, n: 9, fade: 0.3 });
        // 上あごの ふち（口は よこに ひくく ひらく）
        stroke(c, [[-69, 7.4], [-64.6, 8.7], [-60, 9.9], [-56.4, 10.5]], 'rgba(44,28,24,0.85)', 0.7);
        stroke(c, [[-69, 6.4], [-64, 7.8], [-59, 9]], 'rgba(255,255,255,0.4)', 0.5);
        // め（大きい。あおみの ある 白っぽい わ と 大きな ひとみ。出っぱらせない）
        disc(c, -66.2, -1.5, 5.9, 'rgba(74,62,56,0.45)');
        eye(c, -66.2, -1.5, 5.2, { iris: '#cdd6d8', pupilR: 0.6, ring: 'rgba(30,24,22,0.85)' });
      },
    });
  },
};

// ザラビクニン（真横・左むき。あたまを すこし さげて、ひげの ような むなびれの すじで そこを さぐる。もとは シンカイクサウオの ゼリーの はだと ひとつづきの ひれ）
// 資料の 数字（からだの 長さ 156 ＋ おびれ 10）: あたま（口先〜えらあな）は からだの 長さの 0.24（資料 0.19〜0.26）。体高は 長さの 0.27（41 ÷ 156）で、
// あたまの うしろ〜おなかの 前が いちばん 高く、しっぽへ ゆるく ほそく なる。あたまは まるく ふかい。
// むなびれは 1まいの ひれで、まんなかが ふかく きれこむ（資料「ふかく くぼむ」。いちばん 前の すじの つけねは めの まんなかより 前の 下）:
// ほおの うしろの はばひろい おうぎ → きれこみ（すじが いちばん みじかい 10） → のどに そって 前へ、すじが だんだん 長く（32）・1本ずつ はなれる（ゆび・ひげの よう。手前 8本と むこう 3本。
// 本数は 資料で 見つからなかったので 文には 書いて いない）。つけねの 線は 上から 前の 下まで ひとつづき。左右 同じに ひらく おうぎに すると ゴムてぶくろや あごひげに 見えるので、みんな 前の 下へ ながす。せびれと しりびれは あたまの うしろから おびれまで つづく おび（ふちが はいいろがかった むらさき）。
// ひれの おびは 前から 3ぶんの1で いちばん 高く、小さな おびれへ むかって ひくく なる（近い なかまの 横からの 写真。しっぽまで 高い ままだと ソーセージの かげに 見える）。
// 色: ゼリーの ような もも色（シンカイクサウオの ほぼ 白と はっきり ちがえる）。めは 小さく くろく、上の ほう。口は 小さく よこ。うろこは ない。
// - シンカイクサウオ（まるい あたま＋いとの ような しっぽ）と ちがう かげ: ふかい どう・はばひろい ひれの おび・下へ のびる すじ・ななめの しせい
// - ひげは 口からでは なく のどの 下（むなびれ）から 出す（口から 出すと ナマズに 見える）。おたまじゃくしの おもちゃに 見えない ように どうを ふかく、ひれを ひろく する
const ZB = turner(-60, 0, -0.21); // 12°くらい あたまを さげる
const ZB_TOP = [[-80, 0.6], [-79.4, -5.4], [-77, -11], [-72.4, -15.6], [-66, -18.6], [-58, -20.6], [-48, -21.8], [-38, -22], [-26, -21.1], [-13, -18.9], [0, -16], [14, -12.5], [28, -9], [42, -5.8], [55, -3.2], [66, -1.5], [76, -0.4]];
const ZB_BOT = [[76, 0.4], [66, 1.4], [55, 3.4], [42, 6.4], [28, 10], [14, 13.4], [0, 16.2], [-13, 18.2], [-26, 19.2], [-39, 19.2], [-51, 18.2], [-61, 16.2], [-69, 13.0], [-75, 9.2], [-78.8, 4.8]];
const whiskerSnailfish = {
  group: 'snailfish', level: 2, similar: ['snailfish', 'blobfish'],
  box: [-91, -41, 96, 47],
  draw(ctx) {
    const edge = '#a04c5e';
    const P = (x, y) => ZB(x, y);
    // せびれ・おびれ・しりびれ（ひとつづき。前は ひくく はじまって、まんなかで いちばん 高い）
    const fins = [];
    const dB = [];
    const dT = [];
    for (let x = -44; x <= 72; x += 4) {
      const u = (x + 44) / 116;
      const h = 11.4 * Math.sin(Math.min(1, u * 2.7) * PI * 0.5) ** 1.3 * (1 - 0.84 * u ** 1.5) + Math.sin(x * 0.31) * 0.35 * Math.min(1, u * 4) * (1 - u);
      dB.push(P(x, yAt(ZB_TOP, x) + 1));
      dT.push(P(x + 2 + u * 2, yAt(ZB_TOP, x) - h));
    }
    const aB = [];
    const aT = [];
    for (let x = 72; x >= -16; x -= 4) {
      const u = (x + 16) / 88;
      const h = 10.4 * Math.sin(Math.min(1, u * 2.5) * PI * 0.5) ** 1.3 * (1 - 0.84 * u ** 1.5) + Math.sin(x * 0.29) * 0.35 * Math.min(1, u * 4) * (1 - u);
      aB.push(P(x, yAt(ZB_BOT, x) - 1));
      aT.push(P(x + 2 + u * 2, yAt(ZB_BOT, x) + h));
    }
    const tail = [[80, -2], [87, -1.9], [93, -1.4], [97, 0.1], [93, 1.4], [87, 1.8], [80, 1.9]].map(([x, y]) => P(x, y)); // おびれ（小さく ほそい。せびれ・しりびれと ひとつづき）
    fins.push([...P(-46, -18), 1], ...dT, ...tail, ...aT, [...P(-18, 14), 1]);
    const finFill = lgrad(ctx, -20, 0, 80, -30, ['rgba(248,196,204,0.92)', 'rgba(242,184,196,0.92)', 'rgba(214,166,186,0.94)']);
    shape(ctx, fins, finFill, null);
    within(ctx, fins, () => {
      // くらい ふち（はいいろがかった むらさき。線では なく はばの ある 帯。内がわへ ぼかす）
      const rim = [...dT.slice(3), ...tail, ...aT.slice(0, -3)];
      for (let w = 11; w > 0.6; w -= 1.3) stroke(ctx, rim, `rgba(98,76,108,${0.05 + (11 - w) * 0.009})`, w);
      const rays = [];
      dB.forEach((b, i) => { if (i) rays.push([b, dT[i]]); });
      aB.forEach((b, i) => rays.push([b, aT[i]]));
      for (let i = 0; i < 5; i++) rays.push([P(75, -0.6 + i * 0.3), P(94, -1.5 + i * 0.75)]);
      segsAt(ctx, rays, 'rgba(150,70,92,0.24)', 0.4);
    });
    shape(ctx, fins, null, 'rgba(110,66,92,0.85)', 0.5);
    // むなびれの 下の ほうの すじ 1本: a ＝ つけね、t ＝ 先、bow ＝ ふくらむ 量（よこ）、w ＝ 太さ
    const whisk = ([a, t, bow, w]) => {
      const dx = t[0] - a[0];
      const dy = t[1] - a[1];
      const l = Math.hypot(dx, dy);
      const at = (u, k) => [a[0] + dx * u + (dy / l) * bow * k, a[1] + dy * u - (dx / l) * bow * k];
      return snake([a, at(0.26, 0.7), at(0.55, 1), at(0.82, 0.62), t], [w, w * 0.96, w * 0.82, w * 0.6, w * 0.24], 30);
    };
    const wLine = '160,76,94';
    // むこうがわの むなびれの すじ 3本（からだの むこう。前の 下へ ながれる）
    [[[-69, 8], [-88.6, 25.6], -2.4, 2.1], [[-64, 12], [-82.4, 36.6], -2.6, 2.2], [[-57, 14], [-67.6, 38], -2, 2.2]].forEach((q) => {
      const S = whisk(q);
      shape(ctx, S.outline, vgrad(ctx, 11, q[1][1], ['#dd98a6', '#e6adb8', '#eebfc8']), `rgba(${wLine},0.55)`, 0.4);
    });
    // からだ（ゼリーの ような もも色。おなかは こい もも、せなかに あかるい てり）
    const body = [...ZB_TOP, ...ZB_BOT].map(([x, y]) => P(x, y));
    shape(ctx, body, lgrad(ctx, -56, -24, -44, 26, ['#f5b3ba', '#f7bfc4', '#f3aab4', '#e98c9b']), null);
    within(ctx, body, () => {
      // うっすら すける: せぼねの すじ と おなかの 中みの かげ
      stroke(ctx, [P(-34, -4), P(0, -3), P(40, -1.6), P(72, -0.6)], lgrad(ctx, ...P(-34, 0), ...P(72, 0), ['rgba(206,96,116,0)', 'rgba(206,96,116,0.2)', 'rgba(206,96,116,0.2)', 'rgba(206,96,116,0)']), 2.2);
      ctx.fillStyle = rgrad(ctx, ...P(-30, 9), 20, ['rgba(214,92,112,0.26)', 'rgba(214,92,112,0.12)', 'rgba(214,92,112,0)']);
      ctx.fillRect(-62, -14, 60, 40);
      // しっぽの ほうは ひれと 同じ むらさきへ ぼかす
      ctx.fillStyle = lgrad(ctx, ...P(24, 0), ...P(76, 0), ['rgba(222,162,184,0)', 'rgba(216,160,184,0.55)', 'rgba(172,132,162,0.97)']); // 先まで ももいろに すると ゆびの 先に 見える
      ctx.fillRect(6, -44, 84, 64);
      // ぬれた ゼリーの てり（ひろく やわらかく）
      stroke(ctx, [P(-76, -9), P(-66, -15.6), P(-50, -18), P(-28, -17.2), P(0, -12.8), P(34, -6)], lgrad(ctx, ...P(-78, 0), ...P(34, 0), ['rgba(255,255,255,0)', 'rgba(255,255,255,0.34)', 'rgba(255,255,255,0.26)', 'rgba(255,255,255,0)']), 5.4);
      stroke(ctx, [P(-73, -11), P(-62, -15.8), P(-46, -17.4), P(-26, -16.4), P(0, -12.4)], lgrad(ctx, ...P(-74, 0), ...P(0, 0), ['rgba(255,255,255,0)', 'rgba(255,255,255,0.6)', 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0)']), 1.7);
      stroke(ctx, [P(-44, 15.8), P(-26, 16.4), P(-4, 14)], lgrad(ctx, ...P(-44, 0), ...P(-4, 0), ['rgba(255,232,234,0)', 'rgba(255,232,234,0.5)', 'rgba(255,232,234,0)']), 1.8);
      // ざらざらの もと: ごく 小さな とげの つぶ
      const r = seeded(8110);
      const d = [];
      for (let i = 0; i < 90; i++) d.push([...P(-60 + r() * 100, -18 + r() * 34), 0.22 + r() * 0.2]);
      dotsAt(ctx, d, 'rgba(255,240,240,0.55)');
    });
    volume(ctx, body, { dark: 0.04, wide: 7, light: 0.08 });
    // ふちの 線は しっぽの 先へ うすく（おびれと ひとつづきに 見せる）。のどの 下（まくの つけね）には 引かない
    const bLine = lgrad(ctx, ...P(10, 0), ...P(66, 0), ['rgba(160,76,94,1)', 'rgba(160,76,94,0.6)', 'rgba(160,76,94,0)']);
    stroke(ctx, [...ZB_BOT.slice(-3).map(([x, y]) => P(x, y)), ...ZB_TOP.map(([x, y]) => P(x, y))], bLine, 0.55);
    stroke(ctx, ZB_BOT.slice(0, 10).map(([x, y]) => P(x, y)), bLine, 0.55);
    // えらあな（みじかい）・口（小さく よこ）・はなの あな
    stroke(ctx, [P(-45, -13), P(-43.4, -9.4), P(-43.8, -6)], 'rgba(150,56,76,0.6)', 0.7);
    stroke(ctx, [[-78.3, 7.2], [-75.8, 7.4], [-72.8, 7.3]], 'rgba(120,44,60,0.85)', 0.75); // みじかく まっすぐ（はしを 上げると わらった 口、下げて 下に うすい 線を そえると しかめた おじさんの 口に 見える）
    disc(ctx, ...P(-76.6, -5), 0.5, 'rgba(120,44,60,0.6)');
    // め（小さく くろい。上の ほう）
    const [ex, ey] = P(-66.6, -9.4);
    disc(ctx, ex, ey, 3.1, 'rgba(226,130,146,0.8)');
    disc(ctx, ex, ey, 2.4, '#170d12', 'rgba(120,50,66,0.8)', 0.35);
    disc(ctx, ex - 0.7, ey - 0.8, 0.55, 'rgba(255,255,255,0.8)');
    // むなびれ（てまえ）。上の おうぎの 下の ふちは 線で とじず、きれこみを とおって そのまま のどの すじへ つづく。
    // つけねは はだの 色に とけるだけで 線を 引かない
    const fan = [P(-46, -4), P(-39, -8), P(-29, -8.8), P(-19.6, -5.8), P(-14, 0), P(-12.6, 6), P(-16.6, 11.4), P(-23.4, 14.8), [-27.4, 11.2], [-32.8, 14.8], [-38.4, 16.8, 1], [-46, 14.6], [-50, 10], P(-49, 4)]; // 下の はしは 1本めの みじかい すじの 上（ここが きれこみ）;
    shape(ctx, fan, lgrad(ctx, ...P(-48, 2), ...P(-15, 8), ['rgba(244,176,186,0)', 'rgba(246,184,192,0.85)', 'rgba(250,208,212,0.95)']), null);
    within(ctx, fan, () => {
      const rays = [];
      for (let i = 0; i < 15; i++) {
        const t = i / 14;
        const a = -0.72 + t * 1.5;
        const [bx, by] = P(-46, -2.6 + t * 15);
        rays.push([[bx + 5 * Math.cos(a), by + 5 * Math.sin(a)], [bx + Math.cos(a) * 38, by + Math.sin(a) * 30]]);
      }
      segsAt(ctx, rays, lgrad(ctx, ...P(-42, 0), ...P(-26, 2), ['rgba(170,76,96,0)', 'rgba(170,76,96,0.34)']), 0.45);
      stroke(ctx, fan.slice(1, 9), 'rgba(255,240,240,0.6)', 2);
    });
    // きれこみから 前へ: みじかい すじ（うしろへ ねる）→ だんだん 長く、前の 5本は 前の 下へ。まがり・あいだは ふぞろい
    const RAYS = [
      [[-44.4, 12.6], [-33.6, 22], 0.9, 2.3], [[-47.6, 13.4], [-41, 26.8], 0.6, 2.4], [[-50.8, 13.8], [-48.6, 33], -0.8, 2.5],
      [[-54, 13.8], [-56.4, 39.4], -1.5, 2.6], [[-57.2, 13.4], [-62.8, 45], -2.4, 2.7], [[-60.2, 12.8], [-71.6, 42.6], -1.6, 2.7], [[-63, 11.8], [-78, 41], -3.4, 2.6], [[-65.6, 10.4], [-87, 33.6], -2.2, 2.4],
    ];
    const W = RAYS.map(whisk);
    const K = 6; // まくの 先（長い すじの 30ぶんの K）。つけねの ちかくだけ
    const kOf = (i) => [12, 11, 9][i] ?? K; // みじかい すじは まくの わりあいが 大きい
    const web = [];
    for (let i = 0; i < W.length - 1; i++) {
      const p = W[i].down[kOf(i)];
      const q = W[i + 1].up[kOf(i + 1)];
      web.push([p, [p[0] + (q[0] - p[0]) * 0.3, p[1] + (q[1] - p[1]) * 0.36 - 0.9], [p[0] + (q[0] - p[0]) * 0.7, p[1] + (q[1] - p[1]) * 0.7 - 0.9], q]);
    }
    const n = W.length - 1;
    // 色は つけねで はだに とけ、先ほど うすい
    const melt = (y1, cols) => lgrad(ctx, -56, 10, -58, y1, cols);
    shape(ctx, [[-41, 12], W[0].up[6], W[0].up[12], ...web.flat(), W[n].down[K], W[n].down[4], [-65, 9]], melt(26, ['rgba(233,140,155,0)', 'rgba(233,146,160,0.8)', 'rgba(242,176,188,0.95)']), null);
    W.forEach((S, i) => {
      const [a, t] = RAYS[i];
      shape(ctx, S.outline, lgrad(ctx, ...a, ...t, ['rgba(232,138,154,0)', 'rgba(236,152,166,1)', '#f4bcc6', '#f9d3d8', '#fdeaea']), null);
      const g = lgrad(ctx, ...a, ...t, [`rgba(${wLine},0)`, `rgba(${wLine},0.75)`, `rgba(${wLine},0.95)`, `rgba(${wLine},0.95)`]);
      const k0 = i ? kOf(i) : 15;
      stroke(ctx, [...S.up.slice(k0), S.outline[S.up.length + 1], ...S.down.slice(i < n ? kOf(i) : 4).reverse()], g, 0.42);
      stroke(ctx, S.c.slice(7, 25).map(([x, y]) => [x - 0.5, y - 0.2]), 'rgba(255,255,255,0.5)', 0.5);
    });
    for (const w of web) stroke(ctx, w, `rgba(${wLine},0.8)`, 0.42);
    stroke(ctx, [...fan.slice(0, 10), [-37.4, 16.7], W[0].up[15]], `rgba(${wLine},0.85)`, 0.5); // おうぎの ふち → きれこみ
  },
};

// ---------- イカ ----------

// ユウレイイカ（よこから・左むき。どうは ななめ 右上、いちばん 下の 2本の うでは よこへ、しょくわんは そこから 下へ たれる）
// 資料の 数字（どうの 長さ ML ＝ 60）: どうの 高さは 長さの 1/4（15）の ほそい 円すい。ひれは うしろに まるく、2まい あわせて ほぼ 円（長さ 24 ＝ ML の 0.4）。
// その うしろに みじかい はりの ような しっぽ。どうと あたまの あいだに 長い くだの ような くび。
// いちばん 下（4ばんめ）の 2本の うでは とても ふとく（どうの 高さの 半分）、長さ 78 ＝ ML の 1.3（はかった 標本は 1.2）。ふちに うすい ひだ、小さな 光る 点が 1れつ（資料は 55こ。ここでは 13こ）。
// ほかの 6本は ほそく、ML の 半分。しょくわん 2本は 糸の ように ほそく、4ばんめの うでの さやから まっすぐ 下へ たれる（生きて いる ときは ML の 3ばい いじょう。
// 絵に 入る ように 1.6ばいで ゆるく まげる）。先は ほそい ふくらみと くろい 点。めの 下の ふちに あおじろい 小さな 点が 2れつ
// - この「どうは 上・ふとい うでは よこ・糸は 下」の L字の しせいが、ダイオウイカ・ホタルイカ・ダイオウホウズキイカと ちがう かげに なる
// - 白い カードで きえない ように、はいいろがかった むらさきの ふちと かげ。おばけの はなしの ような 顔や 白い ぬのは 描かない
const GHOST_T = turner(0, 0, -0.52, 0, 0); // どうの むき（30°くらい 右上）
const ghostSquid = {
  group: 'squid', level: 2, similar: ['giantSquid', 'fireflySquid', 'colossalSquid'],
  box: [-87, -48, 82, 82],
  draw(ctx) {
    const T = GHOST_T;
    const line = 'rgba(112,94,134,0.9)';
    // すきとおる からだ: まんなかは 白っぽく、ふちへ むかって はいむらさきの かげ
    const pale = (pts, fill, { rim = 0.34, wide = 5, lw = 0.55, close = true } = {}) => {
      shape(ctx, pts, fill, null);
      within(ctx, pts, () => {
        for (let k = 4; k > 0; k--) shape(ctx, pts, null, `rgba(126,108,156,${rim * 0.27})`, (wide * k) / 4);
      });
      if (close) shape(ctx, pts, null, line, lw);
    };
    const milk = lgrad(ctx, -30, -40, 40, 30, ['#fbfafd', '#eeebf4', '#dcd6e6']);
    // しょくわん（糸の よう）: うでの さやの 中を とおって、とちゅうから 下へ たれる
    const tentacle = (pts, far) => {
      const S = snake(pts, [1.5, 1.35, 1.25, 1.2, 1.15, 1.15, 1.2, 2.8, 2.9, 1.2], 90);
      shape(ctx, S.outline, far ? '#e6dfec' : '#f4f0f6', far ? 'rgba(126,108,150,0.75)' : line, 0.42);
      const [ex, ey] = S.c[88];
      disc(ctx, ex, ey, 0.85, '#4c3a56'); // 先の くろい 点
      const suck = [];
      for (let i = 70; i < 86; i += 2) suck.push([S.c[i][0], S.c[i][1], 0.32]);
      dotsAt(ctx, suck, 'rgba(150,110,140,0.7)');
    };
    // 4ばんめの うで（ふとい）: 芯・太さ → りんかく。keel = 下の ふちの うすい ひだ
    const bigArm = (pts, far) => {
      const S = snake(pts, [6.6, 7.8, 8.2, 7.8, 6.8, 5.4, 3.9, 2.5, 1.3, 0.5], 60);
      const keel = [...S.down.slice(5, 54), ...S.down.slice(5, 54).reverse().map(([x, y], i) => [x, y + 2.3 * Math.sin((PI * (i + 1)) / 50) ** 0.6])];
      shape(ctx, keel, far ? 'rgba(222,212,232,0.8)' : 'rgba(236,228,242,0.85)', 'rgba(126,108,150,0.6)', 0.35);
      pale(S.outline, far ? '#e4deeb' : lgrad(ctx, -4, 0, -40, 0, ['rgba(238,233,243,0)', 'rgba(240,235,245,1)', '#f2eef6', '#efe9f3']), { rim: far ? 0.4 : 0.3, wide: 3.4, close: false });
      // ふちの 線は あたまの ところで 消す（ささった ぼうに 見せない）
      const c = far ? ['126,108,150', 0.75] : ['112,94,134', 0.9];
      stroke(ctx, [...S.up, S.outline[S.up.length + 1], ...S.down.slice().reverse()], rgrad(ctx, -2, 2, 17, [`rgba(${c[0]},0)`, `rgba(${c[0]},${c[1]})`], -2, 2, 7), 0.5);
      return S;
    };
    // むこうの 4ばんめの うでと しょくわん
    tentacle([[-42, -6.6], [-55, -6.6], [-63.6, -2.6], [-67.4, 6], [-69, 21], [-71, 40], [-76, 56], [-77, 68], [-70, 76.6], [-60, 79.4]], true);
    bigArm([[-5, 1.4], [-19.4, -3.6], [-36, -6], [-52, -8], [-68, -12.4], [-80, -18]], true);
    // ほそい うで 6本（つけねから 前へ。みじかい）
    const thin = [[-172, 30, 1.6], [-164, 28, -1.4], [-153, 27, 1.2], [-143, 25, -1.2], [-181, 31, -0.6], [-133, 23, 1.4]];
    thin.forEach(([deg, L, bend], k) => {
      const b = [-6.4 + (k % 3) * 0.5, -4.6 + k * 0.5 - (k % 2) * 0.8];
      const pts = [b];
      let [x, y] = b;
      for (let i = 1; i <= 6; i++) {
        const a = ((deg + bend * i * 2.6) * PI) / 180;
        x += (Math.cos(a) * L) / 6;
        y += (Math.sin(a) * L) / 6;
        pts.push([x, y]);
      }
      const S = snake(pts, [2.3, 2, 1.7, 1.3, 0.9, 0.4], 24);
      shape(ctx, S.outline, k % 2 ? '#e8e1ee' : '#f3eff6', line, 0.4);
    });
    // どうの うしろの ひれ（まるい 2まい）。はりの しっぽは どうの りんかくの つづきなので ここでは 描かない
    for (const s of [-1, 1]) {
      const f = T.all([[56, s * 0.6, 1], [54.2, s * 6.6], [58, s * 11.8], [64, s * 13.6], [71, s * 12], [76, s * 7], [77.4, s * 0.6, 1]]);
      shape(ctx, f, 'rgba(236,230,243,0.92)', null);
      within(ctx, f, () => {
        const rays = [];
        for (let i = 0; i < 13; i++) {
          const x = 55 + i * 1.8;
          rays.push([T(x, s * 2), T(x + (x - 66) * 0.32, s * 14)]);
        }
        segsAt(ctx, rays, 'rgba(126,108,150,0.2)', 0.4);
        for (const w of [4.4, 2.6, 1.2]) stroke(ctx, f, 'rgba(126,108,156,0.13)', w);
      });
      stroke(ctx, f.slice(0, -1).concat([[f[6][0], f[6][1]]]), line, 0.55);
    }
    // どう（ほそい 円すい。先は そのまま はりの しっぽに なる 1本の 線。すきとおって 中の ぎんいろの 内ぞうが 見える）
    const mantle = T.all([[17, 0], [16.4, -4], [18.2, -6.6, 1], [26, -7.4], [36, -7.4], [47, -6.3], [58, -4.4], [67, -2.6], [74, -1.6], [82, -0.95], [92, 0, 1], [82, 0.95], [74, 1.6], [67, 2.6], [58, 4.4], [47, 6.3], [36, 7.4], [26, 7.4], [18.2, 6.6, 1], [16.4, 4]]);
    // くび（長い くだ）と あたまは どうの えりの 中へ 入る
    const head = T.all([[24, -3], [14, -3.2], [8, -4], [3, -5.8], [-3, -6.4], [-8.4, -5.4], [-11, -1.6], [-10.4, 3.6], [-5.6, 6.4], [1, 6.4], [6, 4.8], [11, 3.6], [24, 3.2]]);
    pale(head, milk, { rim: 0.3, wide: 3.4, close: false });
    stroke(ctx, head.slice(0, 6), line, 0.55); // 前の ふち（うでの つけね）には 線を 引かない
    stroke(ctx, head.slice(6, 9), 'rgba(112,94,134,0.35)', 0.45);
    stroke(ctx, head.slice(8), line, 0.55);
    // ろうと（くびの 下の 小さな くだ）
    const funnel = T.all([[18, 3.4], [11, 4.4], [6.6, 6.2], [6.8, 8.2], [11, 8], [18, 6.6]]);
    pale(funnel, '#eee9f2', { rim: 0.3, wide: 2, lw: 0.45 });
    shape(ctx, mantle, milk, null);
    within(ctx, mantle, () => {
      // 中の ぎんいろの 内ぞう（すける。うすい もも〜きん）と 中の ほねの すじ
      const liver = T.all([[22, -1], [28, -4], [38, -3.6], [46, -1.4], [49, 0.6], [44, 2.8], [34, 3.8], [25, 3]]);
      shape(ctx, liver, lgrad(ctx, ...T(22, -3), ...T(48, 3), ['rgba(232,196,190,0.75)', 'rgba(214,190,206,0.6)', 'rgba(190,176,208,0.25)']), null);
      stroke(ctx, T.all([[25, -1.8], [33, -2.6], [42, -1.4]]), 'rgba(255,255,255,0.75)', 1.1);
      stroke(ctx, T.all([[18, -5.2], [40, -5], [66, -1.8], [86, -0.2]]), 'rgba(150,128,170,0.3)', 0.8);
      for (let k = 5; k > 0; k--) shape(ctx, mantle, null, 'rgba(126,108,156,0.085)', k * 1.3);
      stroke(ctx, T.all([[20, -5.4], [36, -5.9], [54, -3.9], [70, -1.6]]), 'rgba(255,255,255,0.8)', 1.2);
      // 小さな あかい 色の つぶ（まばら）
      const r = seeded(8130);
      const d = [];
      for (let i = 0; i < 120; i++) d.push([...T(18 + r() * 60, -7 + r() * 14), 0.22 + r() * 0.24]);
      dotsAt(ctx, d, 'rgba(190,92,108,0.5)');
    });
    shape(ctx, mantle, null, line, 0.6);
    stroke(ctx, T.all([[18.2, -6.6], [16.6, -3.4], [16.4, 0], [16.6, 3.4], [18.2, 6.6]]), 'rgba(255,255,255,0.7)', 0.9);
    // てまえの しょくわん → てまえの 4ばんめの うで（しょくわんは うでの 下の ふちから 出る）
    tentacle([[-28, 9], [-41, 10], [-47.4, 14], [-49.6, 28], [-49, 44], [-44, 58], [-35, 68], [-22, 72.6], [-10, 70.6]], false);
    const A = bigArm([[-3, 2.6], [-18, 6.4], [-34, 7.4], [-52, 7], [-70, 9.4], [-84, 13.6]], false);
    // 光る 点 1れつ（うでの まんなかより すこし 下。先ほど 小さく）と 赤い つぶ
    for (let i = 0; i < 13; i++) {
      const k = Math.round(7 + i * 3.6 + (i % 3) * 0.4);
      const [cx, cy] = A.c[k];
      const [dx, dy] = A.down[k];
      const x = cx + (dx - cx) * 0.42;
      const y = cy + (dy - cy) * 0.42;
      const rr = 0.8 - i * 0.03; // 小さく あわい（青い わを つけると ホタルイカの 点に 見える）
      disc(ctx, x, y, rr * 1.7, 'rgba(150,190,222,0.3)');
      disc(ctx, x, y, rr * 0.72, '#f8fdff');
    }
    stroke(ctx, A.up.slice(4, 46).map(([x, y]) => [x, y + 1.3]), 'rgba(255,255,255,0.85)', 1.1);
    sprinkle(ctx, A.outline, 70, 0.3, 'rgba(190,92,108,0.45)', 8131);
    // め（大きい。ぎんいろ。下の ふちに あおじろい 点が 2れつ）
    const [ex, ey] = T(-2, -0.2);
    disc(ctx, ex, ey, 5.7, rgrad(ctx, ex - 1.6, ey - 2, 6.4, ['#ffffff', '#d8dde6', '#8f97a8']), 'rgba(70,60,88,0.9)', 0.5);
    disc(ctx, ex + 0.1, ey + 0.1, 3.3, '#100d16');
    disc(ctx, ex - 1.2, ey - 1.3, 0.75, 'rgba(255,255,255,0.9)');
    const lamp = [];
    for (const [rr, n] of [[4.9, 7], [6.6, 8]]) for (let i = 0; i < n; i++) {
      const a = 0.25 + (i / (n - 1)) * 2.3;
      lamp.push([ex + Math.cos(a) * rr, ey + Math.sin(a) * rr]);
    }
    dotsAt(ctx, lamp.map(([x, y]) => [x, y, 0.95]), 'rgba(96,170,220,0.45)');
    dotsAt(ctx, lamp.map(([x, y]) => [x, y, 0.5]), '#eefaff');
  },
};

// ボウズイカ（ななめ 前の すこし 上から・あたまは 左むき。そこに すわる すがた）
// 近い なかま（ボウズイカ属）の 標本写真と 資料の 数字: どうは まるい ふくろ（長さ ÷ はば ＝ 1.55。標本写真 2まいで 1.5。みじかくすると かげが 同じ 大きさの 玉 3つの 雲に 見える。上下に すこし 平たい）。あたまの はばは どうの 0.84、
// うでは どうの 長さの 0.6〜0.75（標本は のびて 0.9。生きて いる ときは ちぢめて まとめる）。
// ひれは 大きな 半円が 左右に 1まいずつ: はばは どうの 長さの 0.55、前から 0.22〜0.77 の ところ。よこへ どうの はばの 0.38 はり出し、前と うしろの はしは まるく はなれて（ひれと どうの あいだに くびれが できる）、
// どうの まるい うしろは ひれより 長さの 0.24 だけ 出る（標本写真 2まい）。この「あたま・くびれ・まるい 耳 2つ・まるい おしり」が かげで 見える ように、
// 半分より すこし 高い ところ（58°）から 見おろす（ひくい むきだと、むこうの ひれが どうの うしろに かくれて 1つの 雲の かたまりに なる）。
// あたまと どうの あいだ、せなかに 首の みぞが 見える（ミミイカは ここが くっつく）。めは とても 大きく、もりあがる。
// うで 8本は みじかく まとまる（3ばんめが いちばん 長く、上の 1ばんめが いちばん みじかい）。長い 2本の しょくわんは ふだん しまって いるので 描かない。
// まよこからだと ひれと めが 1つずつしか 見えないので、立体の 位置（前 x・よこ y・高さ z）を ななめ上から 見た 絵に うつして 描く
// - メンダコ（うでの あいだの まく）・ホタルイカ（とがった どうと ひしがたの ひれ・青い 点）と ちがう。ひれは あたまの 上では なく どうの よこ（ネズミの 耳に しない）
const BOB = (() => {
  const s = 1.62;
  const F = [-0.883 * s, 0.398 * s]; // 前（あたまの むき）が 画面で すすむ むき
  const N = [0.469 * s, 0.749 * s]; // てまえの よこ
  const U = [0, -0.53 * s]; // 上
  const P = (x, y, z) => [x * F[0] + y * N[0] + z * U[0], x * F[1] + y * N[1] + z * U[1]];
  // だえんの 玉（半径 a・b・c）を うつした りんかく
  P.orb = (x, y, z, a, b, c, n = 40) => {
    const [cx, cy] = P(x, y, z);
    const V = [[F[0] * a, F[1] * a], [N[0] * b, N[1] * b], [U[0] * c, U[1] * c]];
    const m = [0, 0, 0];
    for (const [p, q] of V) { m[0] += p * p; m[1] += p * q; m[2] += q * q; }
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * PI * 2;
      const u = Math.cos(t);
      const v = Math.sin(t);
      const k = Math.sqrt(m[0] * u * u + 2 * m[1] * u * v + m[2] * v * v);
      out.push([cx + (m[0] * u + m[1] * v) / k, cy + (m[1] * u + m[2] * v) / k]);
    }
    return out;
  };
  // どう: ふくろの はばを 前から うしろへ [x, はばの 半分]。うしろは まるい。高さは はばの 0.62（上下に 平たい）。うつした 点を ぜんぶ つつむ 線（とつ包）が りんかく
  const W = [[1.6, 14.2], [-2, 16], [-8, 17.2], [-16, 17], [-23, 16.7], [-30.4, 15.6], [-37.2, 13.6], [-43.2, 10.8], [-47.6, 7.4], [-50.4, 3.8], [-51.4, 1]];
  const all = W.flatMap(([x, w]) => Array.from({ length: 40 }, (_, i) => P(x, Math.cos((i * PI) / 20) * w, 11.6 + Math.sin((i * PI) / 20) * w * 0.62))).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const half = (list) => {
    const h = [];
    for (const p of list) {
      while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (p[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (p[0] - h[h.length - 2][0]) <= 0) h.pop();
      h.push(p);
    }
    return h.slice(0, -1);
  };
  const hull = [...half(all), ...half(all.slice().reverse())];
  P.mantle = resample([...hull, hull[0]], 49).slice(0, -1);
  return P;
})();
const bobtailSquid = {
  group: 'squid', level: 3, similar: ['fireflySquid', 'flapjackOctopus'],
  box: [-81, -71, 78, 61],
  draw(ctx) {
    const P = BOB;
    const edge = '#46191a';
    const tone = ['#c4826a', '#94503f', '#5a2a2c'];
    // 色の つぶ: こげちゃ（大小）と きいろっぽい もの。せなかほど 多く、大きさは ふぞろい（同じ つぶを ならべると クッキーに 見える）
    const specks = (pts, n, seed, k = 1) => {
      speckle(ctx, pts, n, 0.42 * k, 'rgba(64,20,24,0.55)', seed);
      speckle(ctx, pts, Math.round(n * 0.12), 0.95 * k, 'rgba(74,24,26,0.42)', seed + 1);
      speckle(ctx, pts, Math.round(n * 0.32), 0.42 * k, 'rgba(238,196,120,0.62)', seed + 2);
    };
    // ---- うで 8本（みじかく まとまる。[ひらく 角度, 長さ, 先の まがり, ふとさ]。3ばんめが いちばん 長い）----
    const ARMS = [[-43, 25, 22, 7.4], [43, 25, -14, 7.6], [-29, 23.4, 4, 7.2], [30, 23.6, -20, 7.4], [-16, 21.4, -10, 6.8], [17, 21.8, 6, 7], [-5, 18.4, 12, 6.4], [6, 18.8, -10, 6.6]];
    ARMS.forEach(([yaw, L, curl, w], k) => {
      const pts = [];
      let x = 12;
      let y = Math.sin((yaw * PI) / 180) * 13;
      const z0 = 7;
      for (let i = 0; i <= 8; i++) {
        const u = i / 8;
        pts.push(P(x, y, z0 * (1 - u) ** 1.4 + 1.2 + 2.2 * Math.max(0, u - 0.7) / 0.3));
        const a = ((yaw + curl * u * u) * PI) / 180;
        x += (Math.cos(a) * L * 1.36) / 8;
        y += (Math.sin(a) * L * 1.36) / 8;
      }
      const S = snake(pts, [w * 1.15, w * 1.1, w, w * 0.88, w * 0.72, w * 0.52, w * 0.34, w * 0.16], 30);
      shape(ctx, S.outline, lgrad(ctx, ...pts[2], ...pts[8], ['#8a4a3b', '#a96450', '#c98a72']), null);
      within(ctx, S.outline, () => {
        const near = yaw > 0 ? S.up : S.down; // 口がわ（下）の ふちに きゅうばんの 列が のぞく
        stroke(ctx, (yaw > 0 ? S.down : S.up), 'rgba(255,220,196,0.3)', w * 0.34);
        stroke(ctx, near, 'rgba(60,16,18,0.32)', w * 0.5);
        const d = [];
        for (let i = 9; i < 28; i += 2) d.push([S.c[i][0] * 0.3 + near[i][0] * 0.7, S.c[i][1] * 0.3 + near[i][1] * 0.7, 0.75 - (i / 30) * 0.4]);
        dotsAt(ctx, d, 'rgba(250,224,206,0.85)');
      });
      speckle(ctx, S.outline, 24, 0.5, 'rgba(64,20,24,0.55)', 8160 + k * 3);
      stroke(ctx, [...S.up.slice(2), S.outline[S.up.length + 1], ...S.down.slice(2).reverse()], edge, 0.6);
    });
    // ---- ひれ（大きな 半円）。つけねは どうの よこの はだに とける ----
    const FX = -24.6; // ひれの まんなか（前後）
    const finPts = (sd) => Array.from({ length: 27 }, (_, i) => {
      const a = ((-36 + (i / 26) * 252) * PI) / 180; // 半円より すこし 多く まわす（前と うしろの はしが まるく はなれる）
      const o = Math.max(0, Math.sin(a));
      return P(FX + 14.2 * Math.cos(a), sd * (18.6 + 13.2 * Math.sin(a)), 10.4 + 2.6 * o + 0.8 * o * Math.sin(a * 4));
    });
    const drawFin = (sd, under = false) => {
      const f = finPts(sd);
      const [ax, ay] = P(FX, sd * 14, 10.6);
      const [bx, by] = P(FX, sd * 33.6, 13);
      const cols = sd > 0 && !under ? ['rgba(150,82,64,0)', 'rgba(164,92,72,0.9)', '#c08066', '#d8a48b'] : ['#8c4c3c', '#a8634e', '#c08066', '#d8a48b'];
      shape(ctx, f, lgrad(ctx, ax, ay, bx, by, cols), under ? edge : null, 0.65);
      if (under) return;
      within(ctx, f, () => {
        const rays = [];
        for (let i = 3; i < 24; i++) rays.push([P(FX + 9 * Math.cos(((-36 + (i / 26) * 252) * PI) / 180), sd * 21, 11), f[i]]);
        segsAt(ctx, rays, 'rgba(90,34,28,0.16)', 0.7);
        stroke(ctx, f.slice(3, 24), 'rgba(255,232,214,0.42)', 2.6);
      });
      specks(f, 80, sd > 0 ? 8141 : 8151, 0.8);
      stroke(ctx, f.slice(2, 25), sd > 0 ? lgrad(ctx, ...P(FX, 15, 10.6), ...P(FX, 25, 11.6), ['rgba(70,25,26,0)', 'rgba(70,25,26,0.55)', 'rgba(70,25,26,1)']) : edge, 0.65); // てまえの ひれの 線は つけねで はだに とかす
    };
    drawFin(-1);
    drawFin(1, true); // てまえの ひれの 下地（どうから はなれた うしろの はしが 白く すけない ように。どうの 上の ぶんは あとで とかして 重ねる）
    // ---- どう（まるい ふくろ。上下に すこし 平たい） ----
    const mantle = P.mantle;
    fill3d(ctx, mantle, tone, null, 0.6, [0.4, 0.26]);
    within(ctx, mantle, () => {
      // せなかの まんなかは こく、おなかがわ（下の ふち）は うすい
      const [mx, my] = P(-22, -3, 23);
      ctx.fillStyle = rgrad(ctx, mx, my, 40, ['rgba(84,30,30,0.42)', 'rgba(84,30,30,0.16)', 'rgba(84,30,30,0)']);
      ctx.fillRect(mx - 42, my - 42, 84, 84);
      const [bx, by] = P(-8, 18, 3);
      ctx.fillStyle = rgrad(ctx, bx, by, 24, ['rgba(238,186,164,0.4)', 'rgba(238,186,164,0)']);
      ctx.fillRect(bx - 26, by - 26, 52, 52);
    });
    specks(mantle, 340, 8145);
    volume(ctx, mantle, { dark: 0.08, wide: 9, light: 0.04 });
    // ぬれた てり（せなかの 左上に やわらかく）
    const [gx, gy] = P(-13, -7, 21);
    gloss(ctx, mantle, gx, gy, 17, 0.34);
    shape(ctx, mantle, null, edge, 0.7);
    drawFin(1);
    // ---- 首の みぞ（どうの ふちが あたまに かぶさる。すきまに かげ） ----
    const head = P.orb(8.6, 0, 10, 11.4, 14.4, 9.8);
    within(ctx, mantle, () => {
      for (const [d, a] of [[2.4, 0.2], [1.2, 0.3], [0, 0.5]]) shape(ctx, P.orb(4.4 - d, 0, 9.6, 11, 14.4, 9.6), `rgba(48,14,16,${a})`, null);
    });
    shape(ctx, P.orb(4.6, 0, 9.4, 9.6, 13.2, 8.8), '#5c2a2a', edge, 0.5);
    fill3d(ctx, head, tone, null, 0.7, [0.34, 0.26]);
    specks(head, 130, 8147);
    volume(ctx, head, { dark: 0.08, wide: 6, light: 0.05 });
    shape(ctx, head, null, edge, 0.6);
    // ---- め（とても 大きい。あたまの よこが そのまま もりあがり、めの あなは 外（よこ）を むいた 前後に 長い だえん） ----
    // まるい わで ぐるりと かこむと ゴーグルや カエルの かおに 見えるので、もりあがりの 線は あたまの 外へ 出た ところだけに 引き、内がわは はだに とかす
    const inHead = (x, y) => { let c = false; for (let i = 0, k = head.length - 1; i < head.length; k = i++) { const [xi, yi] = head[i]; const [xk, yk] = head[k]; if (yi > y !== yk > y && x < ((xk - xi) * (y - yi)) / (yk - yi) + xi) c = !c; } return c; };
    const [fx, fy] = P(1, 0, 0);
    const T0 = Math.atan2(fy, fx) + PI; // あたまの 前後の むき
    for (const sd of [-1, 1]) {
      const [x, y] = P(9.4, sd * 11.6, 11.8);
      const [nx, ny] = [sd * 0.53, sd * 0.85]; // 外むき
      const bump = ell(x, y, 10, 9, 36, T0);
      shape(ctx, bump, rgrad(ctx, x - 3, y - 4, 14, ['#c98a72', '#9d5746', '#74393a']), null);
      within(ctx, bump, () => { // 内がわの ふちを あたまの 色に とかす
        const [ix, iy] = [x - nx * 10, y - ny * 10];
        ctx.fillStyle = rgrad(ctx, ix, iy, 9, ['rgba(156,88,70,0.95)', 'rgba(156,88,70,0.6)', 'rgba(156,88,70,0)']);
        ctx.fillRect(ix - 10, iy - 10, 20, 20);
      });
      specks(bump, 50, 8170 + sd * 3, 0.8);
      // 外へ 出た ところだけ ふちどり
      const out = bump.map((q) => !inHead(...q));
      const s0 = out.findIndex((o, i) => o && !out[(i + 35) % 36]);
      const arc = [];
      for (let i = 0; i < 36 && out[(s0 + i) % 36]; i++) arc.push(bump[(s0 + i) % 36]);
      if (arc.length > 2) stroke(ctx, arc, edge, 0.6);
      // めの あな（むこうの めは ななめに 見えるので ほそい）
      const [ex, ey] = [x + nx * 1.6, y + ny * 1.6];
      const [rx, ry] = [7.6, sd > 0 ? 6.2 : 5.4];
      const T = turner(0, 0, T0, ex, ey);
      const eyeO = T.all([[-rx, 0.4], [-rx * 0.72, -ry * 0.62], [-rx * 0.2, -ry * 0.92], [rx * 0.36, -ry * 0.88], [rx * 0.8, -ry * 0.5], [rx, 0.3], [rx * 0.74, ry * 0.72], [rx * 0.2, ry], [-rx * 0.4, ry * 0.92], [-rx * 0.82, ry * 0.56]]);
      shape(ctx, ell(ex, ey + 0.4, rx + 1.3, ry + 1.2, 28, T0), 'rgba(70,24,26,0.32)', null); // まわりの くぼみ
      shape(ctx, eyeO, lgrad(ctx, ex, ey - ry, ex, ey + ry, ['#4a332a', '#8c7450', '#d8c79c', '#efe6cc']), 'rgba(40,14,14,0.95)', 0.6);
      within(ctx, eyeO, () => {
        shape(ctx, T.all([[-rx * 0.74, -0.6], [-rx * 0.3, -ry * 0.9], [rx * 0.4, -ry * 0.9], [rx * 0.76, -0.7], [rx * 0.5, ry * 0.36], [0, ry * 0.52], [-rx * 0.5, ry * 0.38]]), '#0b0909', null); // よこ長の 大きな ひとみ
        ctx.fillStyle = rgrad(ctx, ex - 1.8, ey - 1.6, 3.4, ['rgba(196,206,224,0.5)', 'rgba(196,206,224,0)']); // てりは ぼんやり（白い 点を うつと まんがの めに なる）
        ctx.fillRect(ex - 6, ey - 6, 9, 9);
        stroke(ctx, eyeO.slice(0, 6), 'rgba(30,8,10,0.5)', 1.6); // 上まぶたの かげ
      });
    }
  },
};

// ---------- まきがい ----------

// オキナエビスガイ（よこから・左むき。からの したから あしと あたまを 出して はう。きれこみが てまえに 見える むき）
// 資料の 数字: からの 高さ ＝ はば（8〜9cm どうし）。ここでは はば 100・高さ 92。まき 6〜7だんの 円すいで、よこの 線は 1まきずつ すこし まるく 出て、さかいで くびれる（むかしの 図 1まいで 確かめた。ふくらませすぎると かげが ソフトクリームの うずに 見える）。底は まるく ふくらむ。
// 右まき: 先を 上に すると、見えて いる 面の まきの さかいは 左下から 右上へ あがる（「Z」の まんなかの 線の むき）。からの 口は 左（あたまの 上）。
// きれこみ: 口の ふち（左の はし）から さいごの まきの まんなかを うしろ（右）へ。長さは 1まわりの 1/5 ＝ 見える はばの 半分、はばは からの 2〜3%。
// ほんとうに あいた すきま（中が くらい・ふちは なめらか）。その つづきは うまった あとの すこし うすい 帯に なって まきに そって 上まで つづく。
// あし: はって いる ときも からの 下に おさまる（長さ ＝ からの 底の 1.1ばい）。うしろの はしは はば広く まるい。からの すぐ 下の ふちに、小さな とっきの ならぶ ひだ（上足）が ぐるりと ある（カタツムリには ない）。つのは ほそく、前へ ひくく のばす。
// もよう: クリームいろに、だいだい〜あかの ほのおの ような すじが 上から 下へ ふぞろいに。まきに そう すじと 細い たての うねが 交わって こまかい つぶつぶ。
// - ソフトクリームの コーン・コマに 見えない ように: まきの さかいを はっきり・ほのおは ふぞろいに・足と あたま（つの 2本と め）を 出し、からを すこし うしろへ かたむける
// - 庭の カタツムリに 見えない ように: 長い きれこみ・かどの ある 円すい・つぶつぶの すじ・めは つのの ねもと（カタツムリは つのの 先）。
//   からより 長い ひらたい あし・とがった しっぽ・たてに 立つ V字の つのは カタツムリの しるしなので 描かない。はだは 赤みの ある まだらに
const SLIT = (() => {
  const H = 92;
  const R = 50;
  const g = 1.52; // 1まわりで どれだけ 大きく なるか
  const lean = turner(0, 92, 0.07); // うしろ（右）へ 4°（かたむけすぎると まきの さかいの「左下から 右上」が 見えなく なる）
  // q ＝ 先からの わりあい（0〜1。1 ＝ 底の かど）、f ＝ まわりの 角度（−π/2 ＝ 左の はし、0 ＝ てまえ、π/2 ＝ 右の はし）
  // 1まわり すすむ（下へ 左まわりに おりる）と q が g ばいに なる
  const qOf = (turn, f) => g ** (turn - f / (PI * 2) - 0.25); // turn ＝ まきの 番号（0 ＝ さいごの まきの 下の かど。左の はしで q＝1）
  const bulge = (v) => 1 + 0.062 * Math.sin(PI * Math.min(1, Math.max(0, v)) ** 0.8); // まきの ふくらみ（v ＝ まきの 中の 高さ。0 ＝ 上の さかい、1 ＝ 下の さかい）。わきの 線が まっすぐだと パーティーの ぼうしや テントに 見えるので、むかしの 図の ように 1まきずつ まるく 出し、さかいで くびれさせる
  // まきの 中の 点: turn ＝ 下の さかいの 番号（0, −1, …）、v ＝ 0（上の さかい）〜1（下の さかい）
  const at = (turn, v, f) => {
    const a = qOf(turn - 1, f);
    const b = qOf(turn, f);
    const q = Math.min(1.04, a + (b - a) * v);
    const r = R * q * bulge(v);
    return lean(r * Math.sin(f), H * q + 3.4 * q * Math.cos(f)); // すこし 上から 見るので てまえが さがる
  };
  return { H, R, g, at, lean, qOf };
})();
const slitShell = {
  group: 'snail', level: 3, similar: ['scalyFoot', 'nautilus'],
  box: [-80, -3, 54, 107],
  draw(ctx) {
    const S = SLIT;
    const edge = '#74421f';
    const line = (turn, v, f0 = -PI / 2, f1 = PI / 2, n = 25) => {
      const out = [];
      for (let i = 0; i < n; i++) out.push(S.at(turn, v, f0 + (i / (n - 1)) * (f1 - f0)));
      return out;
    };
    const r = seeded(8150);
    // からの りんかく（先 → 左の ふち ＝ からの 口の ふち → 底 → 右の ふち）
    const left = [];
    const right = [];
    for (let t = -6; t <= 0; t++) for (let k = 0; k < 5; k++) {
      left.push(S.at(t, k / 5, -PI / 2));
      right.push(S.at(t, k / 5, PI / 2));
    }
    left.push([...S.at(0, 1, -PI / 2)]);
    right.push([...S.at(0, 1, PI / 2)]);
    const base = line(0, 1).slice(1, -1).map(([x, y], i, a) => [x, y + 5.4 * Math.sin((PI * (i + 1)) / (a.length + 1))]); // 底は まるく すこし ふくらむ
    const tip = S.lean(-0.6, 0.6);
    // きれこみは 口の ふち（左の はし）で ほんとうに 切れて いる: りんかくに 高さ 2.5 の 切りこみを 入れ、むこうの 白が 見える ように する
    const V1 = 0.54;
    const V2 = 0.645;
    const lip = (v, d) => { const [x, y] = S.at(0, v, -PI / 2); return [x + d, y]; };
    const NOTCH = 5.4; // 切りこみの ふかさ（この おくは からの 中が くらく 見える）
    const lipCut = [[...lip(V1, 0), 1], [...lip(V1 + 0.004, NOTCH), 1], [...lip(V2 - 0.004, NOTCH), 1], [...lip(V2, 0), 1]];
    const cutI = left.length - 1 - 5 + 3; // さいごの まきの v ＝ 0.6 の 点を 切りこみに 入れかえる
    const rimL = [...left.slice(0, cutI), ...lipCut, ...left.slice(cutI + 1)];
    const shell = [tip, ...rimL, ...base, ...right.slice().reverse()];
    // ---- あし と あたま（からの 下から。色は 資料が ないので めだたない うすい だいだいに あかい まだら） ----
    const skinE = 'rgba(112,54,42,0.95)';
    // つの（ほそい 糸の よう。前へ、20°くらいの ひくい 角度で）
    const horn = (pts, w) => {
      const T = snake(pts, [w, w * 0.8, w * 0.62, w * 0.44, w * 0.2], 24);
      shape(ctx, T.outline, lgrad(ctx, ...pts[0], ...pts[3], ['#c98468', '#e2aa8c']), skinE, 0.42);
    };
    horn([[-50, 91.6], [-58, 88.2], [-66, 85], [-74, 82.4]], 2.1); // むこうの つの
    // うしろの はしは はば広く まるい（とがらせると カタツムリの しっぽに 見える）。前は あたま（みじかい つつの 鼻さき）の 下から はじまる
    const foot = [[-54.6, 102.6], [-53.6, 100], [-50, 96.6], [-44, 90], [-36, 85], [-20, 80], [24, 77], [34, 77.6], [41, 80.6], [46.6, 86], [50, 92.6], [50.6, 98.4], [48, 102.6], [42, 104.2], [20, 104.4], [-10, 104.6], [-36, 104.4], [-48, 104.8], [-53, 104.6]];
    // まだら（みじかい 波の すじ。まるい 点を ならべると キノコや てんとうむしに 見える）
    const mottle = (x0, y0, w, h, n) => {
      for (let i = 0; i < n; i++) {
        const x = x0 + r() * w;
        const y = y0 + r() * h;
        const l = 1.2 + r() * 3.8;
        stroke(ctx, [[x, y], [x + l * 0.5, y + (r() - 0.5) * 1.8], [x + l, y + (r() - 0.4) * 2]], `rgba(140,44,36,${(0.16 + r() * 0.3).toFixed(2)})`, 0.6 + r() * 1.2);
      }
    };
    shape(ctx, foot, vgrad(ctx, 84, 104.6, ['#9c5644', '#c07c62', '#d99e80', '#c0806a']), null);
    // 上足: からの すぐ 下の ふち。ぎざぎざの ひだから、小さな とっきが ふぞろいに ならぶ（長く そろえると マフラーの ふさに 見える）
    const skirt = resample([[-47, 90.6], [-38, 94], [-18, 96], [4, 95.8], [24, 93.4], [36, 88.4], [44, 81.6]], 74);
    const flap = skirt.map(([x, y], i) => [x, y + [0, 0.8, -0.2, 0.5, 1, 0.1, 0.6][i % 7]]);
    const papil = [];
    skirt.forEach(([x, y], i) => {
      if (i < 3 || i > 71 || [0, 3, 5, 6][i % 7] === undefined && i % 3) return;
      const l = 1 + ((i * 5) % 7) * 0.24;
      const t = (x + 2) / 48;
      papil.push([[x, y - 0.2], [x + t * l * 0.8, y + l + 0.5]]);
    });
    within(ctx, foot, () => {
      mottle(-56, 92, 104, 12, 60);
      stroke(ctx, [[-54, 101.8], [-20, 102.2], [24, 102], [52, 100.6]], 'rgba(100,46,36,0.45)', 0.8); // うらの ひらたい ところの さかい
      for (const [w, al] of [[6, 0.14], [3, 0.2]]) stroke(ctx, skirt.map(([x, y]) => [x, y + 1.4]), `rgba(76,28,22,${al})`, w); // ひだの 下の かげ
      segsAt(ctx, papil, 'rgba(100,46,36,0.95)', 1.15);
      shape(ctx, [...flap, [46, 74], [-50, 80]], vgrad(ctx, 84, 96, ['#8c4a3a', '#a96450', '#c78870']), 'rgba(100,46,36,0.85)', 0.4);
      segsAt(ctx, papil, '#dfa88c', 0.6);
    });
    shape(ctx, foot, null, skinE, 0.55);
    // うすい ちゃいろの ふた（みじかい うしろの はしに のる。うみの まきがいの しるし）
    shape(ctx, ell(45.4, 87.6, 5.4, 1.8, 18, 1), lgrad(ctx, 41, 83, 49, 92, ['#c89a5e', '#8e5e30']), 'rgba(84,48,22,0.9)', 0.45);
    // あたま: からの 下から 前へ 出る みじかい つつ（先は まるく 切れた 鼻さき。下を むく）
    const snout = [[-43, 88], [-50, 89.4], [-56, 92], [-60, 95.8], [-61, 99], [-59, 101.2], [-55.4, 101.2], [-51, 99.2], [-45, 97.4]];
    shape(ctx, snout, lgrad(ctx, -60, 90, -46, 101, ['#d99e80', '#c5836a', '#9c5644']), null);
    within(ctx, snout, () => {
      mottle(-61, 90, 16, 11, 16);
      stroke(ctx, [[-59.4, 96], [-56, 92.8], [-50, 90.6]], 'rgba(255,236,220,0.45)', 1.2);
    });
    stroke(ctx, snout.slice(1, -1), skinE, 0.55);
    // め（つのの ねもと。小さい）と てまえの つの。口は 下を むくので 見えない（線を 引くと わらった 顔に なる）
    horn([[-52.4, 94.6], [-60.4, 91.4], [-68.6, 88.8], [-77, 87.2]], 2.3);
    disc(ctx, -51.2, 93.4, 1.35, '#ecc3a2', skinE, 0.35);
    disc(ctx, -51.3, 93.3, 0.8, '#160d0c');
    // ---- から（クリームいろ） ----
    shape(ctx, shell, lgrad(ctx, -44, 30, 48, 80, ['#fff6e0', '#f9e8c4', '#eccf9c']), null);
    within(ctx, shell, () => {
      // ほのおの もよう（だいだい〜あか）。まきの 上の さかいから 下へ、はばも まがりも 長さも ふぞろいに。とちゅうで 2つに 分かれる ものも
      const flame = (t, f0, w, len, slant, col) => {
        const L = [];
        const Rr = [];
        const n = 6;
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          const v = 0.03 + u * len;
          const c = f0 + slant * u + Math.sin(u * 5 + f0 * 7) * 0.05;
          const h = (w * (0.55 + 0.6 * Math.sin(PI * Math.min(1, u * 0.9 + 0.22))) * (1 - u * 0.55) * (0.8 + r() * 0.45)) / 2;
          L.push(S.at(t, v, Math.max(-1.7, Math.min(1.7, c - h))));
          Rr.push(S.at(t, v, Math.max(-1.7, Math.min(1.7, c + h))));
        }
        shape(ctx, [...L, ...Rr.reverse()], col, null);
      };
      const cols = ['rgba(222,104,34,0.92)', 'rgba(206,74,28,0.92)', 'rgba(232,130,48,0.88)', 'rgba(190,58,26,0.9)'];
      for (let t = 0; t >= -5; t--) {
        const n = [8, 7, 7, 6, 5, 4][-t];
        for (let k = 0; k < n; k++) {
          const f0 = -1.62 + ((k + 0.15 + r() * 0.6) / n) * 3.2;
          const w = (0.2 + r() * 0.2) * (1 - t * 0.12);
          flame(t, f0, w, 0.5 + r() * 0.44, -0.12 - r() * 0.2, cols[Math.floor(r() * 4)]);
          if (r() < 0.6) flame(t, f0 + 0.16 + r() * 0.1, w * 0.45, 0.24 + r() * 0.5, -0.05 + r() * 0.2, cols[Math.floor(r() * 4)]);
          if (r() < 0.55) { // 下の ほうに はなれた しみ
            const v = 0.68 + r() * 0.24;
            const a = f0 + 0.2 * r();
            shape(ctx, [S.at(t, v - 0.06, a - 0.05), S.at(t, v - 0.02, a + 0.1), S.at(t, v + 0.07, a + 0.03), S.at(t, v + 0.03, a - 0.09)], cols[Math.floor(r() * 4)], null);
          }
        }
      }
      // こまかい つぶつぶ: まきに そう すじ（うね）の 上に、よこ長の つぶが ふぞろいに ならぶ（うねで つながった じゅずの よう）。
      // まるい 点を 同じ 間で ならべると 印刷の 網点に 見えるので、1まき 7すじに へらし、長さ・あいだを 1つずつ かえる
      const BEADS = [0.09, 0.21, 0.33, 0.45, 0.72, 0.84, 0.95]; // 0.56〜0.63 は きれこみの 帯なので あける
      for (let t = 0; t >= -5; t--) {
        const k = S.g ** t;
        const rows = t > -3 ? BEADS : BEADS.filter((_, i) => i % 2 === 0);
        const cord = [];
        const under = [];
        const beads = [];
        for (const v of rows) {
          cord.push(line(t, v, -PI / 2, PI / 2, 17));
          under.push(line(t, v + 0.052, -PI / 2, PI / 2, 17));
          let f = -1.54 + r() * 0.04;
          while (f < 1.54) {
            const d = (0.056 + r() * 0.05) / Math.sqrt(Math.max(k, 0.24));
            beads.push([S.at(t, v, f), S.at(t, v, f + d * 0.42)]);
            f += d;
          }
        }
        const w = 0.35 + 1.15 * k;
        segsAt(ctx, under, 'rgba(112,56,22,0.34)', w * 0.5);
        segsAt(ctx, cord, 'rgba(255,240,206,0.3)', w * 0.8);
        segsAt(ctx, beads.map((l) => l.map(([x, y]) => [x + w * 0.16, y + w * 0.42])), 'rgba(112,52,18,0.34)', w * 0.86);
        segsAt(ctx, beads, 'rgba(255,247,224,0.62)', w * 0.76);
      }
      // うまった きれこみの 帯（ほそく なめらかで つぶが ない。上下の ふちが 線に なる）: きれこみの おくから まきに そって、上の まきへも つづく
      for (let t = 0; t >= -3; t--) {
        const f0 = t ? -PI / 2 : 0.05;
        const a = line(t, V1, f0);
        const b = line(t, V2, f0);
        shape(ctx, [...a, ...b.slice().reverse()], 'rgba(255,246,222,0.82)', null);
        const k = Math.max(0.45, S.g ** t);
        segsAt(ctx, [a, b], 'rgba(120,64,26,0.62)', 0.55 * k);
        const mid = []; // 帯の 中の、みかづき形の うすい すじ（のびた あと）
        for (let i = 1; i < 24; i++) mid.push([S.at(t, V1, f0 + (i / 24) * (PI / 2 - f0)), S.at(t, V2, f0 + (i / 24) * (PI / 2 - f0))]);
        segsAt(ctx, mid, 'rgba(150,90,44,0.2)', 0.35);
      }
      // まきの さかい（ふかい みぞ）と、その 下に おちる かげ・上の ふくらみの 光
      for (let t = -1; t >= -6; t--) {
        const k = Math.max(0.35, S.g ** t);
        stroke(ctx, line(t, 1).map(([x, y]) => [x, y + 1.3 * k]), 'rgba(110,56,22,0.3)', 3 * k);
        stroke(ctx, line(t, 1), 'rgba(92,44,16,0.92)', 1.15 * k + 0.2);
        stroke(ctx, line(t, 0.93), 'rgba(255,250,232,0.4)', 1.2 * k);
      }
      // 円すいの まるみ（左上が あかるく、右が くらい）
      const [gx0] = S.at(0, 0.7, -PI / 2);
      const [gx1] = S.at(0, 0.7, PI / 2);
      ctx.fillStyle = hgrad(ctx, gx0, gx1, ['rgba(120,60,20,0.16)', 'rgba(255,252,240,0.26)', 'rgba(255,252,240,0.06)', 'rgba(110,52,18,0.16)', 'rgba(90,40,14,0.42)']);
      ctx.fillRect(-60, -4, 120, 104);
      ctx.fillStyle = vgrad(ctx, 78, 96, ['rgba(100,46,16,0)', 'rgba(100,46,16,0.26)']); // 底の かどの かげ
      ctx.fillRect(-60, 70, 120, 34);
    });
    // ---- きれこみ（からの 口の ふちから まんなかへ。ほんとうに あいた すきま）。ふちの 線は 左の はしでは とじない ----
    const f1 = -PI / 2;
    const f2 = 0.02;
    const up = line(0, V1, f1, f2, 22);
    const dn = line(0, V2, f1, f2, 22);
    const [ex, ey] = S.at(0, (V1 + V2) / 2, f2 + 0.03);
    const [e1, e2] = [S.at(0, V1 + 0.016, f2 + 0.022), S.at(0, V2 - 0.016, f2 + 0.022)]; // おくの はしは まるい
    const inX = lip(V1, NOTCH)[0];
    const upIn = up.filter(([x]) => x > inX);
    const dnIn = dn.filter(([x]) => x > inX);
    const slit = [[...lipCut[1].slice(0, 2), 1], ...upIn, e1, [ex, ey], e2, ...dnIn.slice().reverse(), [...lipCut[2].slice(0, 2), 1]];
    // なめらかな くちびる（きれこみの 上下の ふち）
    const lips = [[lipCut[0], lipCut[1], ...upIn, e1, [ex, ey], e2, ...dnIn.slice().reverse(), lipCut[2], lipCut[3]]];
    segsAt(ctx, lips, 'rgba(255,248,226,0.8)', 1.5);
    // 中は くらい ちゃいろ。おくの はしほど からの 中が うまって あかるい（まっ黒な ぼうに すると えんぴつに 見える）
    shape(ctx, slit, lgrad(ctx, inX, 0, ex, 0, ['#3c2016', '#331a12', '#4a2a1c', '#6c4228', '#9a6c44']), null);
    within(ctx, slit, () => {
      stroke(ctx, upIn.map(([x, y]) => [x, y + 0.3]), 'rgba(30,12,8,0.55)', 1.1); // 上の ふちの かげ
      // 下の ふちに やわらかい がいとうまくが のぞく（くらい すきまだけだと コインの 入れ口や ひびに、とっきを ならべると 歯の ある 口に 見える）
      const flesh = dnIn.slice(0, -3);
      stroke(ctx, flesh.map(([x, y], i) => [x, y - 0.35 - 0.35 * Math.sin(i * 1.3)]), lgrad(ctx, inX, 0, ex, 0, ['#d08a72', '#c47c64', '#a8604a', 'rgba(150,84,62,0)']), 1.7);
      stroke(ctx, flesh.map(([x, y], i) => [x, y - 1.1 - 0.35 * Math.sin(i * 1.3)]), lgrad(ctx, inX, 0, ex, 0, ['rgba(255,214,194,0.8)', 'rgba(255,214,194,0.5)', 'rgba(255,214,194,0)']), 0.4);
    });
    segsAt(ctx, lips, 'rgba(84,42,18,0.9)', 0.36);
    // からの ふち。口の ふち（左）は すこし あつく あかるい
    stroke(ctx, [0.02, 0.2, 0.4, 0.53].map((v) => lip(v, 1.2)), 'rgba(255,250,234,0.85)', 1.5);
    stroke(ctx, [0.665, 0.8, 0.97].map((v) => lip(v, 1.2)), 'rgba(255,250,234,0.85)', 1.5);
    const topL = left.slice(0, cutI);
    stroke(ctx, [lipCut[0].slice(0, 2), ...topL.slice().reverse(), tip, ...right, ...base.slice().reverse(), ...[1, 0.9, 0.8, 0.7].map((v) => lip(v, 0)), lipCut[3].slice(0, 2)], edge, 0.75);
  },
};

// ---------- ダンゴムシに ちかい なかま ----------

// オオグソクムシ（上から・あたまが 左。ダイオウグソクムシと おなじ むきで くらべられる ように）
// 資料の 数字: 長さ ÷ はば ＝ 3（れい: 12cm と 4cm。ダイオウは 2〜2.5）。ここでは からだ 143・はば 46（とげと あたまの 先まで）。わきの 線は ほぼ 平行で、しっぽの まえが すこし ほそい。
// ふし: あたま → むねの 板 7まい（2まいめから わきに べつの 板が つく）→ ほそい ふし 5まい → しっぽの 板。まうえからの 写真で はかった 長さの わりあいは 8・50・19・20％くらい、しっぽの 板の はばは からだの 0.7。
// （とげは 写真では からだの 3％。しるしなので カードで かぞえられる よう 3〜6％に すこし のばす）
// しっぽの とげ: 3＋1＋3 ＝ 7本。ほそく まっすぐで、あいだに なめらかな 板の ふちが はっきり 見え、長さは ふぞろい（ダイオウの 絵は みじかい 11本）。
// ダンゴムシや ゴキブリに 見えない ように、うみの グソクムシの しるしを さきに 読ませる（ほんとうに ちかい なかまなので、ちがう ところを 大きく 見せる）:
// - わきの 板は、写真の ように はばの ある まるい うろこの 形で、せなかより 明るい（小さな とがった 板を ならべると ダンゴムシの すそに 見える）
// - しっぽは およぐ ための おうぎ: わきの 尾の 板 2ついを 大きく ひらいて、ふちに みじかい 毛。しっぽの 板の 先までは とどかない（この しゅるいの しるし）
// - 触角は 弓なりに まげない（ゴキブリの ひげに 見える）。写真の ように、ふとい ふし 4つの 先に ほそい 糸が ついて よこへ まっすぐ ひらく
// - 色は つやの ある こげちゃに しない。クリームに ちかい うすちゃで、しっぽへ いくほど はいいろが まざる（写真の 色）。線は ほそく
// かげは ダイオウとも 分ける（あの 絵は とじた C字の 触角・からだから 長く 出る あし）: からだを ほそく、あしは からだの 下に しまって 先だけ 出す。
// めは くろい 三角で 大きく、前の かどに はなれて つく。
const JISO_HW = [[-70, 7], [-66, 12.4], [-58, 17], [-48, 20.2], [-34, 21.8], [-10, 22.2], [8, 21.8], [15, 20.2], [23, 18.6], [34, 16.4]];
const jisoHW = (x) => yAt(JISO_HW, x);
const japaneseIsopod = {
  group: 'isopod', level: 2, similar: ['giantIsopod'],
  box: [-90, -57, 77, 57],
  draw(ctx) {
    const edge = '#6b4a34';
    // 前は クリーム → しっぽは はいいろがかった うすちゃ
    const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
    const toneAt = (x) => {
      const t = Math.max(0, Math.min(1, (x + 20) / 80));
      return [mix([250, 236, 208], [234, 220, 204], t), mix([219, 184, 140], [194, 168, 146], t), mix([156, 112, 74], [128, 100, 86], t)];
    };
    const legC = ['#c9a27a', '#f0dcbc', '#dcb88e'];
    const limbOf = (pts, w, n) => {
      const T = snake(pts, w, n);
      shape(ctx, T.outline, lgrad(ctx, ...pts[0], ...pts[pts.length - 1], legC), edge, 0.4);
      return T;
    };
    for (const s of [-1, 1]) {
      const q = s > 0 ? 1 : 0;
      // 触角 2つい: 外がわは ふとい ふし 4つ ＋ ほそい 糸（左右で むきを すこし かえる）。内がわは みじかい
      const base = [[-65, s * 9], [-70, s * 12.8], [-74.2, s * 18], [-77.4 + q, s * 24.4], [-79.8 + q * 1.6, s * 31.4]];
      const whip = [base[4], [-81.8 + q * 2, s * 38.4], [-83.6 + q * 2.6, s * 45.6], [-86.4 + q * 4, s * 53.4]];
      limbOf(whip, [1.7, 1.35, 1, 0.5], 26);
      for (let i = 3; i >= 0; i--) shape(ctx, joint(base[i], base[i + 1], 3.6 - i * 0.42, 3.3 - i * 0.46, 0.1).pts, lgrad(ctx, ...base[i], ...base[i + 1], ['#dcb88e', '#f6e6cb']), edge, 0.4);
      limbOf([[-68.6, s * 4.4], [-73.4, s * 7], [-77, s * 11.6]], [2.2, 1.7, 0.6], 16);
      // あし 7つい（からだの 下に しまう。ふしの ある 先だけ 3〜6 出る。前の 3つは 前へ、うしろの 4つは うしろへ）。ながく ならべると ダンゴムシや ゴキブリに 見える
      for (let i = 0; i < 7; i++) {
        const x = -47 + i * 10;
        const h = jisoHW(x);
        const d = i < 3 ? -1 : 1;
        const l = [4.6, 4.8, 3.6, 3.2, 4, 5.2, 5.8][i] + q * 0.4;
        const k = [x + d * 2.4, s * (h + l * 0.5)];
        const e = [x + d * (6.4 + (i % 3) * 0.8), s * (h + l)];
        shape(ctx, joint(k, e, 2.2, 0.5, 0).pts, lgrad(ctx, ...k, ...e, ['#ecd3ae', '#a87850']), edge, 0.36);
        shape(ctx, joint([x - d * 1.6, s * (h - 5)], k, 3.4, 2.4).pts, legC[0], edge, 0.4);
      }
    }
    // しっぽの おうぎ: わきの 尾の 板（左右に 2まいずつ 大きく ひらく。先は しっぽの 板より 前で おわる）。
    // およぐ ための ひれなので、はばの ある うすい 板に して、外の ふちに ぎざぎざと みじかい 毛（ダンゴムシには ない ところ）
    for (const s of [-1, 1]) {
      const plates = [
        [[33, s * 12], [37, s * 19.6], [42.5, s * 27.8], [48.8, s * 34], [54.8, s * 35.2], [58.1, s * 31], [56.3, s * 24.3], [49.4, s * 16.4], [41.2, s * 10.8]],
        [[34, s * 10], [44, s * 17.6], [53.6, s * 24.8], [61.4, s * 26.4], [64.6, s * 21.6], [61.6, s * 15.4], [52, s * 10.4], [42, s * 7.6]],
      ];
      for (const [k, p] of plates.entries()) {
        const rim = resample(k ? [[53.6, s * 24.8], [58, s * 26.6], [61.4, s * 26.4], [64, s * 24.6], [64.6, s * 21.6]] : [[37, s * 19.6], [42.5, s * 27.8], [48.8, s * 34], [54.8, s * 35.2], [58.1, s * 31]], k ? 13 : 25);
        const [mx, my] = k ? [50, s * 14] : [47.6, s * 20];
        segsAt(ctx, rim.map(([x, y]) => { const l = Math.hypot(x - mx, y - my); return [[x, y], [x + ((x - mx) / l) * 1.5 + 0.5, y + ((y - my) / l) * 1.5]]; }), '#a98668', 0.36);
        fill3d(ctx, p, k ? toneAt(52) : toneAt(34), edge, 0.5);
        within(ctx, p, () => {
          const tip = k ? [61, s * 23] : [53.6, s * 31.9];
          stroke(ctx, [p[0], tip], 'rgba(107,74,52,0.3)', 0.8);
          segsAt(ctx, [-0.5, 0.5].map((v) => [[p[0][0] + 6, p[0][1] + s * 4 + v * 3], [tip[0] - 2 - v * s * 6, tip[1] - s * 3 + v * s * 5]]), 'rgba(107,74,52,0.16)', 0.6);
          stroke(ctx, p.slice(1, 6), 'rgba(255,248,232,0.6)', 1.8);
        });
      }
    }
    // しっぽの 板: 写真の 比率で 長さ ＝ からだの 1/5、つけねの はば ＝ からだの 0.7。うしろへ すこし すぼまり、まっすぐ ちかい ふちから とげ 7本が じかに のびる（べつの 三角を はりつけない）。
    // とげの つけねは はば 2.2、あいだに 板の ふちが 2 くらい 見える（つめて ならべると かみの やぶれ目や かんむりに 見える）
    const spines = [[-12.6, 58.6, 16, 5.4], [-8.6, 61, 9, 7.4], [-4.3, 62.3, 4, 6], [0, 62.8, 0, 9], [4.3, 62.3, -4, 6.8], [8.6, 61, -9, 7.8], [12.6, 58.6, -16, 5]];
    const shield = [[30, -15.6, 1], [37, -16.8], [45, -16.8], [52.6, -15.6]];
    const telson = shield.slice();
    for (const [y, x, deg, l] of spines) {
      const a = (-deg * PI) / 180;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const at = (u, v) => [x + c * u - d * v, y + d * u + c * v];
      telson.push([...at(-0.2, -1.15), 1], at(l * 0.5, -0.62), [...at(l, 0), 1], at(l * 0.5, 0.62), [...at(-0.2, 1.15), 1]);
    }
    telson.push(...shield.slice().reverse().map(([x, y, k]) => (k ? [x, -y, 1] : [x, -y])));
    fill3d(ctx, telson, toneAt(60), null, 0.6);
    within(ctx, telson, () => {
      // ふちの かげ・まんなかの ひくい うね（りゅうこつ）
      for (const [w, al] of [[7, 0.08], [4, 0.1], [1.8, 0.14]]) stroke(ctx, [[34, -16.8], [45, -17], [52.8, -15.8], [58.8, -12.8], [61.2, -8.6], [62.8, -4], [63.2, 0], [62.8, 4], [61.2, 8.6], [58.8, 12.8], [52.8, 15.8], [45, 17], [34, 16.8]], `rgba(90,62,48,${al})`, w);
      ctx.fillStyle = vgrad(ctx, -17, 17, ['rgba(255,250,238,0.3)', 'rgba(255,250,238,0.1)', 'rgba(90,62,48,0)', 'rgba(90,62,48,0.26)']);
      ctx.fillRect(28, -20, 46, 40);
      const ridge = (a) => lgrad(ctx, 32, 0, 60, 0, [`rgba(${a},0.5)`, `rgba(${a},0.36)`, `rgba(${a},0)`]);
      stroke(ctx, [[32, 1.7], [60, 1.1]], ridge('107,74,52'), 2);
      stroke(ctx, [[32, -0.5], [60, -0.4]], ridge('255,250,238'), 2.2);
      ctx.fillStyle = hgrad(ctx, 62, 71, ['rgba(110,72,46,0)', 'rgba(110,72,46,0.5)']); // とげの 先は すこし こい
      ctx.fillRect(60, -20, 14, 40);
    });
    shape(ctx, telson, null, edge, 0.5);
    // 板を うしろから 前へ かさねる（前の 板の うしろの ふちが、つぎの 板に かぶさる）。in ＝ せなかの 板の はば（わきの 板の ぶん せまい）
    const plate = (x0, x1, back, inset, rimW) => {
      const h0 = jisoHW(x0) - inset;
      const h1 = jisoHW(x1) - inset;
      const pts = mirrorY([[x0, 0], [x0 + 0.6, -h0 * 0.96], [x0 + (x1 - x0) * 0.5, -(h0 + h1) / 2 - 0.4], [x1 + back, -h1 - 0.8, 1], [x1 - 0.2, -h1 * 0.8], [x1 - 1, -h1 * 0.45], [x1 - 0.6, 0]]);
      fill3d(ctx, pts, toneAt((x0 + x1) / 2), null, 0.5, [0.3, 0.24]);
      within(ctx, pts, () => { // うしろの ふち: うすい くもりと 前の ほそい てり
        const rim = (d) => [[x1 + back - d, -h1 - 1], [x1 - 0.2 - d, -h1 * 0.8], [x1 - 1 - d, -h1 * 0.45], [x1 - 0.6 - d, 0], [x1 - 1 - d, h1 * 0.45], [x1 - 0.2 - d, h1 * 0.8], [x1 + back - d, h1 + 1]];
        stroke(ctx, rim(0.8), 'rgba(140,98,66,0.3)', rimW);
        stroke(ctx, rim(rimW + 0.6), 'rgba(255,250,236,0.36)', 0.9);
      });
      shape(ctx, pts, null, edge, 0.5);
    };
    for (let i = 4; i >= 0; i--) plate(13.6 + i * 4, 19.2 + i * 3.9, 2.4, 0, 1);
    for (let i = 6; i >= 0; i--) {
      const x0 = -56 + i * 10.1;
      const x1 = x0 + 11.9;
      // わきの 板（2まいめから。うしろの かどが とがり、うしろの ふしほど 長い）。せなかの 板より 先に 描いて、上から かさねる
      if (i > 0) for (const s of [-1, 1]) {
        const h = jisoHW(x0 + 6);
        const b = 0.4 + i * 0.75;
        const cox = [[x0 + 0.6, s * (h - 9.4)], [x0 + 0.6, s * (h - 3)], [x0 + 3, s * (h + 0.2)], [x0 + 7.6, s * (h + 1.7)], [x1 + b - 1.6, s * (h + 1.6)], [x1 + b, s * (h - 0.4)], [x1 + b * 0.2, s * (h - 4.6)], [x1 - 1, s * (h - 9.4)]]; // かどの まるい うろこの 形（写真の 形。とがった のこぎりの 歯に しない）
        const T = toneAt(x0);
        shape(ctx, cox, lgrad(ctx, x0, s * (h - 8), x0 + 3, s * (h + 1), s < 0 ? [T[1], T[0]] : [T[0], T[1], T[1], T[2]]), edge, 0.5);
        within(ctx, cox, () => stroke(ctx, [[x0 + 1.6, s * (h - 2.2)], [x0 + 5, s * (h - 0.8)], [x1 + b - 2, s * (h + 0.4)]], `rgba(255,250,236,${s < 0 ? 0.7 : 0.32})`, 0.8));
      }
      plate(x0, x1, 0.5, i ? 6.2 : 0.6, 1.6);
    }
    // あたま（前が まるく、まんなかが すこし つき出る）
    const head = mirrorY([[-72, 0], [-70.6, -5], [-67.4, -10.8], [-61, -15.8], [-54.6, -17.4, 1], [-55.6, -9], [-56.2, 0]]);
    fill3d(ctx, head, toneAt(-60), null, 0.55, [0.34, 0.26]);
    within(ctx, head, () => {
      stroke(ctx, [[-55.6, -18], [-56.8, -9], [-57.4, 0], [-56.8, 9], [-55.6, 18]], 'rgba(140,98,66,0.3)', 1.8);
      stroke(ctx, [[-64.6, -9.4], [-67.4, -5], [-68.4, 0], [-67.4, 5], [-64.6, 9.4]], 'rgba(107,74,52,0.28)', 0.6); // 前の ふちに そう 浅い すじ 1本だけ（ひしがたを 描くと 鼻に 見えて おこった 顔に なる）
    });
    shape(ctx, head, null, edge, 0.55);
    // からだ ぜんたいの まるみ（上が あかるく、下の わきが くらい）と、かたい せなかの てり
    const body = mirrorY([[-71, 0], [-67, -11], [-59, -16.6], [-48, -20], [-32, -21.8], [-10, -22.2], [8, -21.2], [17, -18.8], [25, -17], [32, -15.4], [33, 0]]);
    within(ctx, body, () => {
      ctx.fillStyle = vgrad(ctx, -24, 24, ['rgba(110,76,52,0.12)', 'rgba(255,252,240,0.14)', 'rgba(255,252,240,0.12)', 'rgba(110,76,52,0.03)', 'rgba(94,62,42,0.32)']);
      ctx.fillRect(-74, -25, 110, 50);
      const shine = (a) => lgrad(ctx, -60, 0, 30, 0, ['rgba(255,254,248,0)', `rgba(255,254,248,${a})`, `rgba(255,254,248,${a})`, 'rgba(255,254,248,0)']); // てりの はしは とかす（つつに 見える）
      stroke(ctx, [[-64, -6], [-44, -8.4], [-10, -9.6], [18, -8.6], [32, -7.4]], shine(0.24), 5);
      stroke(ctx, [[-64, -7], [-44, -9.4], [-10, -10.6], [18, -9.6], [32, -8]], shine(0.4), 1.6);
      sprinkle(ctx, body, 110, 0.36, 'rgba(120,80,52,0.26)', 8155); // こまかい つぶは ひかえめ（多いと むしや クッキーに 見える）
    });
    // め: 大きな くろい 三角（前の かどに はなれて）。小さな めが あつまった ものなので、てりは こまかい 点で
    for (const s of [-1, 1]) {
      const e = [[-69.6, s * 7, 1], [-66.2, s * 12.2], [-59.8, s * 16.2], [-57.8, s * 14.8], [-59.2, s * 11.2], [-63.4, s * 8.4]];
      shape(ctx, e, '#17100e', 'rgba(255,248,232,0.9)', 1.5);
      shape(ctx, e, '#17100e', 'rgba(60,34,18,0.95)', 0.5);
      within(ctx, e, () => {
        ctx.fillStyle = rgrad(ctx, -65.6, s * 11 - 1.4, 5, ['rgba(150,138,130,0.6)', 'rgba(120,108,100,0)']);
        ctx.fillRect(-72, s * 12 - 8, 16, 16);
        sprinkle(ctx, e, 50, 0.22, 'rgba(214,200,186,0.35)', 8157);
      });
    }
  },
};

// ---------- タラバガニの なかま ----------

// イガグリガニ（上から・まえが 上）
// 生きて いる この カニの 写真 2まいと、同じ属の カニを まうえから とった 写真で はかった 比率（こうらの はば ＝ 1）: こうらの 長さ 1.0、
// あしは つけねから 先まで 1.3、あしの 太さ 0.2、かるく まげて ひろげた はば ＝ 2.7（ここでは こうら 55・ぜんたい 150）。
// - こうらが 小さく あしが 長いと クモや タラバガニに 見える。こうらを 大きく、あしを みじかく ふとくする
// - とげは こうらの はばの 1/7 の 長さで、すきまなく ならぶ（タラバガニ・ハナサキガニは まばらな 大きい とげ）。先の 半分は 白い（写真でも 白い。ぜんぶ 赤いと ゆでた 売りものに 見える）
// - 上から 見るので、まんなかの とげは こちらを むいて みじかく、ふちの とげほど 外へ たおれて 長く 見える（ぜんぶ 同じ むき・長さに すると ウニや ウイルスに 見える）
// 見える あしは はさみ 1つい ＋ あるく あし 3つい ＝ 8本（4つい目は とても 小さく こうらの 下に かくれる）。あしの 先は こうらから 十分 はなす。
const KG = { base: '#dc4c3c', light: '#f79a82', dark: '#9c2a2a', tip: '#fff8f0', edge: '#6a191a', pale: 0.4 };
const KG_HALF = [[0, -31.4], [3.4, -30.8], [6.4, -28.6], [8.4, -24], [10.8, -18.4], [15.4, -11.6], [21.8, -4.6], [26.6, 3.4], [27.6, 11.6], [24.8, 19.4], [17.8, 25], [8.8, 27.8], [0, 28.4]]; // ようなしの 形の 右はんぶん

const chestnutKingCrab = {
  group: 'crab', level: 2, similar: ['spiderCrab', 'redSnowCrab'],
  box: [-80, -77, 80, 71],
  draw(ctx) {
    const C = KG;
    const r = seeded(8160);
    const jit = (v) => v * (0.84 + r() * 0.32);
    // ふし 1つ: 両がわの とげ → ふし → 上の とげ（こちらを むくので みじかい）。n = かたがわの とげの 数、top ＝ 上の とげの れつの こさ
    const seg = (a, b, wa, wb, n, L, top = 1.6) => {
      const J = joint(a, b, wa, wb, 0.12);
      const side = [];
      for (const v of [-1, 1]) for (let i = 0; i < n; i++) {
        const t = (i + 0.55 + (v > 0 ? 0.16 : -0.1) + (r() - 0.5) * 0.16) / n;
        const [x, y] = J.at(Math.min(0.97, t), v * 0.78);
        const l = jit(L);
        side.push(thorn(x, y, (J.n[0] * v * 0.92 + J.u[0] * 0.4) * l, (J.n[1] * v * 0.92 + J.u[1] * 0.4) * l, 2.5));
      }
      thorns(ctx, side, C, { shadow: false, line: 0.36, edge: '#8a2a2a' });
      const v0 = J.at(0.5, -1);
      const v1 = J.at(0.5, 1);
      const lit = v0[0] + v0[1] < v1[0] + v1[1];
      shape(ctx, J.pts, lgrad(ctx, ...(lit ? v0 : v1), ...(lit ? v1 : v0), [C.light, '#ea6350', C.base, C.dark]), '#8a2424', 0.5);
      const up = [];
      const m = Math.round(n * top);
      for (let i = 0; i < m; i++) {
        const t = (i + 0.4 + r() * 0.2) / m;
        const v = [-0.5, 0.46, 0][i % 3];
        const [x, y] = J.at(t, v * 0.8);
        const l = jit(L * 0.66);
        up.push(thorn(x, y, (J.n[0] * v * 1.5 + J.u[0] * 0.55) * l, (J.n[1] * v * 1.5 + J.u[1] * 0.55) * l, 2.6)); // まんなかの 線から 両がわへ ねる（むきが そろわないと まるい いぼに 見える）
      }
      dotsAt(ctx, up.map((q) => [q.m[0], q.m[1], 1.7]), 'rgba(240,120,98,0.8)');
      thorns(ctx, up, C, { edge: '#b2362f', line: 0.32 }); // 上の とげの ふちは うすい 赤（黒っぽいと とげが うかんで 見える）
    };
    // つめ（あしの 先。とげは なく、先は くらい）
    const claw = (a, b, w, bend) => {
      const m = [(a[0] + b[0]) / 2 + (a[1] - b[1]) * bend, (a[1] + b[1]) / 2 - (a[0] - b[0]) * bend];
      const T = snake([a, m, b], [w, w * 0.62, 0.3], 14);
      shape(ctx, T.outline, lgrad(ctx, ...a, ...b, [C.base, C.light, '#ffd9bf', '#7a4a3a']), C.edge, 0.45);
    };
    // あるく あし 3つい（つけねから: 長節 → 腕節 → 前節 → つめ）。左右の まげ方は すこし かえる
    const LEGS = [
      [1, [16, -9], [44, -28.6], [54, -31], [67.4, -17.6], [72.6, -5.6]],
      [-1, [-16, -9], [-43, -30], [-53.2, -31.8], [-67.2, -19.4], [-73, -8.4]],
      [1, [22, 4], [48.6, 4], [58.4, 8.4], [67.4, 25], [68.4, 38.4]],
      [-1, [-22, 4], [-48.8, 2.4], [-58.8, 6], [-69, 21.8], [-71.4, 34.8]],
      [1, [17, 16], [39.6, 32.4], [47, 38.8], [51, 54], [48.4, 65.4]],
      [-1, [-17, 16], [-38.6, 33.6], [-45.6, 40.6], [-48.4, 56], [-44.8, 67]],
    ];
    LEGS.forEach(([s, a, b, c, d, e]) => {
      claw(d, e, 5.6, s * 0.09);
      seg(c, d, 8.8, 6.6, 5, 7);
      seg(b, c, 9.6, 9.4, 3, 7.4);
      seg(a, b, 11, 10, 6, 7.6);
    });
    // 触角（ほそい。はさみの 内がわから 外へ）
    for (const l of [[[-7, -31], [-8, -41], [-11, -50], [-11.4, -61]], [[7, -31], [6.6, -42], [9.4, -51], [13.6, -58.6]]]) stroke(ctx, l, '#c8523f', 0.8);
    // はさみの あし（みじかく がっしり。ゆびの 先は なめらかで うすい 色）。右が ほんの すこし 大きい
    [[-1, 1], [1, 1.1]].forEach(([s, k]) => {
      const a = [s * 9.4, -20];
      const b = [s * 26, -39];
      const c = [s * 28.4, -47];
      const e = [s * (22 - k), -47 - 13 * k];
      const T = turner(0, 0, Math.atan2(e[1] - c[1], e[0] - c[0]), e[0], e[1]);
      // ゆび 2本（てのひらから 生えて、先で あう。あいだは すこし あく）
      for (const [v, L] of [[-s, 13.6], [s, 13]]) {
        const f = T.all([[-4, v * 0.6], [-3, v * 5.8 * k], [3, v * 6.2 * k], [L * 0.62 * k, v * 4.6], [L * k, v * 0.7, 1], [L * 0.62 * k, v * 1.7], [3, v * 1.5]]);
        shape(ctx, f, lgrad(ctx, ...T(-2, 0), ...T(L * k, 0), ['#e4584a', '#f0907a', '#ffe6d2', '#fff4e8']), C.edge, 0.5);
      }
      seg(c, e, 11.8 * k, 13 * k, 4, 6.6, 2.2);
      seg(b, c, 10.6, 11.2 * k, 2, 6.8);
      seg(a, b, 9.8, 10.6, 4, 6.8);
    });
    // め（みじかい えの 先の 小さい くろい め。ひたいの とげの 左右へ はり出す）
    for (const s of [-1, 1]) {
      stroke(ctx, [[s * 3.8, -27], [s * 6.2, -34.4]], C.edge, 3.4);
      stroke(ctx, [[s * 3.8, -27], [s * 6.2, -34.4]], C.light, 2.5);
      disc(ctx, s * 6.5, -35.6, 2.3, '#140c0e', C.edge, 0.3);
      disc(ctx, s * 6.5 - 0.7, -36.3, 0.5, 'rgba(255,255,255,0.7)');
    }
    // こうら: ふちの とげ（外へ たおれて 長い。2れつで すきまを うめる）→ こうら → 上の とげ（まんなかほど みじかい）
    const shell = sym(KG_HALF);
    const rim = resample([...shell, shell[0]], 53).slice(0, -1);
    const cy = 3;
    thorns(ctx, rim.map(([x, y], i) => {
      const d = Math.hypot(x, y - cy);
      const l = jit(y < -8 ? 6.6 : i % 2 ? 9.4 : 7.6); // 前の ほそい ところは みじかめに（長い とげで うめると、ようなしの くびれが かくれて まるい こうらに 見える）
      return thorn(x * 0.95, cy + (y - cy) * 0.95, (x / d) * l, ((y - cy) / d) * l, 2.9);
    }), C, { shadow: false, line: 0.38, edge: '#8a2a2a' });
    fill3d(ctx, shell, [C.light, '#e2543f', '#962628'], '#8a2424', 0.6, [0.36, 0.26]);
    within(ctx, shell, () => {
      // こうらの みぞ（胃の ところ・心臓の ところ・えらの ところの さかい）
      const g = [[[-10, -21], [-12, -9], [-8, -2], [0, 0], [8, -2], [12, -9], [10, -21]], [[-8, -2], [-6.8, 7], [-9.6, 16], [-12, 25]], [[8, -2], [6.8, 7], [9.6, 16], [12, 25]]];
      for (const [w, a] of [[5, 0.1], [3.2, 0.12], [1.4, 0.16]]) segsAt(ctx, g.map((l) => resample(l, 14)), `rgba(96,14,22,${a})`, w); // 1つの パスで（かさなりが こく ならない ように）
    });
    const wide = KG_HALF.slice().sort((p, q) => p[1] - q[1]).map(([x, y]) => [y, x]);
    const top = [];
    for (let row = 0; row < 11; row++) {
      const y = -26 + row * 5.1;
      const off = row % 2 ? 2.7 : 0;
      for (let k = -5; k <= 5; k++) {
        const x = k * 5.4 + off;
        if (Math.abs(x) < yAt(wide, y) - (y < -8 ? 2.4 : 1.6)) top.push([x + (r() - 0.5) * 1.2, y + (r() - 0.5) * 1.2]);
      }
    }
    dotsAt(ctx, top.map(([x, y]) => [x + 0.2, y + 0.3, 2.2]), 'rgba(110,18,26,0.28)'); // とげの ねもとの もりあがり
    dotsAt(ctx, top.map(([x, y]) => [x - 0.2, y - 0.1, 1.7]), '#ee6c58');
    top.sort((p, q) => Math.hypot(q[0], q[1] - cy) - Math.hypot(p[0], p[1] - cy));
    thorns(ctx, top.map(([x, y]) => {
      const l = jit(y < -10 ? 7.4 : 9.4);
      const q = 0.9 / 28;
      return thorn(x, y, (x * q - 0.14) * l, ((y - cy) * q - 0.3) * l, 2.9);
    }), C, { edge: '#9c2c2c', line: 0.34, flat: 2 });
    // ひたいの とげ（目の あいだの みじかい つの）
    thorns(ctx, [thorn(-2.4, -29.4, -1.4, -6, 2.2), thorn(2.4, -29.4, 1.4, -6, 2.2), thorn(0, -30, 0, -9, 2.8)], C, { shadow: false });
  },
};

// ---------- アカザエビ（上から・まえが 左。うみの アメリカンロブスターと おなじ ならべ方） ----------
// この しゅるいの 標本を まうえから とった 写真で はかった 比率（つのの 先〜しっぽの 先 ＝ 100。ここでは 108）:
// こうら（つのを ふくむ）48・おなかと しっぽ 52、こうらの はば 17.5、おなかの はば 19 → 12、ひらいた しっぽの はば 45。
// はさみの あし 95（うで 25 ＋ ふし 11 ＋ はさみ 59。はさみの はばは とげを のぞいて 6.5 だけ ＝ 長さの 1/10。ゆびは はさみの 47%）。ひじが よこへ はり出して、はさみは まっすぐ 前へ。
// ザリガニ・ロブスターに 見えない ように: はさみと うでを ほそ長く 左右 ほぼ 同じに（てのひらが ふくらむと ザリガニ）・つのが 長い・めが とても 大きい まめの 形・からだが ほそい・あるく あしが ほそくて 長い（先から 先まで ひろげると からだの 長さと 同じ。写真 1.02）・とげの 列（うねが 3〜4本）・おなかの ふしに ほった みぞ・しっぽの ふちの クリーム色の 毛。
// ゆでた りょうりに 見えない ように、いちめんの だいだいに しない: 写真の ように こうらの せなかは くすんだ ちゃいろがかり、うね・とげ・わきの 板の 先は 白っぽく、あるく あしは うすい ももいろ。
// 白い 帯は 描かない（それは にた なかまの サガミアカザエビ）。ゆびの 先は すこし うすい だけ。
const SC = { light: '#ffc9a6', base: '#e96f3f', dark: '#aa4422', tip: '#fff4e6', edge: '#7c2c14', groove: '#ffecd4' };
const scampi = {
  group: 'crab', level: 2, similar: ['sakuraShrimp', 'yetiCrab'],
  box: [-99, -61, 93, 62],
  draw(ctx) {
    const C = SC;
    const r = seeded(8165);
    // ---- 触角（ほそく 長い）: 1本は うしろへ ながれ、1本は はさみの あいだを 前へ ----
    const feeler = (pts, w) => shape(ctx, snake(pts, [w, w * 0.85, w * 0.7, w * 0.5, w * 0.3, w * 0.12], 70).outline, '#c8431f', null);
    // ---- あるく あし 4つい（ほそい。前の 2ついの 先は ごく 小さい はさみ、うしろの 2ついは ただの つめ） ----
    const LEGS = [
      [[31, -8], [25.4, -26], [28.8, -36.6], [36.6, -47], 0], [[25, -8], [14, -28.6], [11.4, -41.4], [15.4, -54.6], 0], [[18, -8], [3.6, -23.6], [0.8, -33.6], [-0.4, -44], 1], [[12, -8], [-3.6, -21.6], [-10, -30], [-17, -40], 1],
      [[31, 8], [28, 27], [32.6, 38.4], [41.6, 47.6], 0], [[25, 8], [13.4, 30.6], [12.4, 44.6], [18, 59.4], 0], [[18, 8], [2.4, 23.6], [0.4, 34], [0.4, 45.4], 1], [[12, 8], [-5.4, 20.6], [-10.4, 29.6], [-14.6, 41.4], 1],
    ];
    LEGS.forEach(([a, b, c, d, nip]) => {
      const u = [d[0] - c[0], d[1] - c[1]];
      const l = Math.hypot(...u);
      const T = turner(0, 0, Math.atan2(u[1], u[0]), c[0], c[1]);
      if (nip) for (const s of [-1, 1]) shape(ctx, T.all([[l - 4.6, s * 0.9], [l - 2, s * 1.3], [l + 0.4, s * 0.55, 1], [l - 2, s * 0.3], [l - 4.2, 0]]), '#f8c6ae', C.edge, 0.32);
      else shape(ctx, T.all([[l * 0.56, -0.95], [l * 0.8, -0.8], [l, 0.2, 1], [l * 0.8, 0.7], [l * 0.56, 0.95]]), '#dc8a6c', C.edge, 0.32);
      shape(ctx, joint(c, nip ? T(l - 4.4, 0) : T(l * 0.6, 0), 1.6, 1.3).pts, '#f9bfa6', C.edge, 0.36);
      shape(ctx, joint(b, c, 1.9, 1.6).pts, '#f4b096', C.edge, 0.36);
      shape(ctx, joint(a, b, 2.6, 1.9).pts, lgrad(ctx, ...a, ...b, ['#c4623f', '#ec9a7a', '#f5b096']), C.edge, 0.36);
    });
    feeler([[-14, -5], [-29, -8.6], [-41, -18], [-47.6, -31], [-46, -44.6], [-34, -53.4], [-10, -57.6], [24, -58.6], [58, -53.4], [89, -41]], 1.35);
    feeler([[-14, 5], [-32, 7.6], [-54, 8.4], [-76, 4], [-97, -5]], 1.35);
    // 面の 上の 小さな とげ [ねもと x, y, 先 x, y, 半径]: あかるい がわと くらい がわだけの 円すい。黒い V字を 引くと 印刷の 矢じるしや ファスナーに 見える
    const cones = (list) => {
      dotsAt(ctx, list.map(([x, y, , , q]) => [x + q * 0.5, y + q * 0.7, q * 1.15]), 'rgba(110,34,14,0.45)');
      for (const [side, col] of [[1, C.dark], [-1, '#ffcfa6']]) {
        ctx.beginPath();
        for (const [x, y, x2, y2, q] of list) {
          const l = Math.hypot(x2 - x, y2 - y) || 1;
          let [nx, ny] = [(-(y2 - y) / l) * q, ((x2 - x) / l) * q];
          if (nx + ny < 0) [nx, ny] = [-nx, -ny];
          ctx.moveTo(x - ((x2 - x) / l) * q, y - ((y2 - y) / l) * q);
          ctx.lineTo(x + nx * side, y + ny * side);
          ctx.lineTo(x2, y2);
          ctx.closePath();
        }
        ctx.fillStyle = col;
        ctx.fill();
      }
    };
    // ---- はさみの あし（つけね → ひじ → ふし → 長い はさみ）。左右 ほぼ 同じ大きさ、むきは すこし ちがう ----
    const CLAWS = [[-1, [4, -6.6], [-17.4, -24], [-27.6, -30.6], [-93, -20.6]], [1, [4, 6.6], [-18, 26], [-28.2, 32.8], [-96, 17]]];
    CLAWS.forEach(([s, a, b, c, e]) => {
      const L = Math.hypot(e[0] - c[0], e[1] - c[1]);
      // はさみの 中の むき: u ＝ 先へ、v ＝ −1 が そとがわ・＋1 が うちがわ（からだの まんなかがわ）
      const T0 = turner(0, 0, Math.atan2(e[1] - c[1], e[0] - c[0]), c[0], c[1]);
      const K = L / 58.4;
      const T = (u, v) => T0(u < L - 2 ? u * K : u, v * s * 0.68); // 形は 長さ 58・はば 9.6 で 決めて ある。長さは K ばい、はばは 0.68 ばいに ほそく する
      const P = (pts) => pts.map(([u, v, k]) => (k ? [...T(u, v), 1] : T(u, v)));
      const litSide = s > 0 ? 1 : -1; // 光は 左上から
      const across = lgrad(ctx, ...T(L * 0.3, litSide * 4.8), ...T(L * 0.3, -litSide * 4.8), [C.light, '#ee8d5e', C.base, C.dark]);
      // うごく ゆび（うちがわ）
      const dact = P([[27, 0.4], [28.6, 4.2], [36, 4.7], [47, 3.8], [55, 2], [L - 1.4, 0.7, 1], [54, 0.5], [44, 1.5], [34, 1.3]]);
      shape(ctx, dact, across, C.edge, 0.5);
      // てのひらと うごかない ゆび（ひとつづき）
      const palm = P([[-1, -2.6], [4, -4], [14, -4.7], [28, -4.8], [38, -4.2], [49, -2.9], [L, -0.5, 1], [50, -0.7], [40, -0.2], [32, 0.5], [30.4, 4.3], [18, 4.7], [6, 4], [-1, 2.6]]);
      const teeth = []; // はさみの ふちの とげ（大きさも あいだも ふぞろい）
      const edgeV = (u, v) => (v < 0 ? -yAt([[-1, 2.6], [4, 4], [14, 4.7], [28, 4.8], [38, 4.2], [49, 2.9], [L, 0.5]], u) : yAt([[-1, 2.6], [6, 4], [18, 4.7], [30, 4.4], [36, 4.7], [47, 3.8], [55, 2]], u));
      for (const v of [-1, 1]) for (let u = 2; u < 45; u += 2.1 + r() * 2) {
        const [x, y] = T(u, edgeV(u, v) * 0.86);
        const k = 0.7 + r() * 0.5;
        const [dx, dy] = [T(1.6 * k, v * 1.9 * k)[0] - T(0, 0)[0], T(1.6 * k, v * 1.9 * k)[1] - T(0, 0)[1]];
        teeth.push(thorn(x, y, dx, dy, 1.6 * k));
      }
      thorns(ctx, teeth, C, { shadow: false });
      shape(ctx, palm, across, C.edge, 0.55);
      // 長い うね 2本（あいだは みぞ）と、うねの 上の ちいさな とげの 列
      within(ctx, palm, () => {
        segsAt(ctx, [[T(1, -0.1), T(16, 0.1), T(31, -1)], [T(2, -3.4), T(16, -3.6), T(38, -3)], [T(2, 3.3), T(16, 3.5), T(30, 3.2)]], 'rgba(116,38,15,0.42)', 1.1);
        segsAt(ctx, [[T(1, -1.8), T(16, -1.9), T(34, -2), T(50, -1.7)], [T(1, 1.7), T(16, 1.9), T(29, 1.9)]], 'rgba(255,224,196,0.6)', 1);
      });
      const bumps = [];
      for (const v of [-1.8, 1.8]) for (let u = 3; u < (v < 0 ? 47 : 28); u += 1.9 + r() * 3.2) {
        const w = v + (r() - 0.5) * 0.9;
        bumps.push([...T(u, w), ...T(u + 1.3, w - 0.1), 0.42 + r() * 0.32]);
      }
      cones(bumps);
      ctx.fillStyle = rgrad(ctx, ...e, 13, ['rgba(255,224,196,0.62)', 'rgba(255,224,196,0)']); // ゆびの 先は すこし うすい
      within(ctx, palm, () => ctx.fillRect(e[0] - 2, e[1] - 13, 16, 26));
      within(ctx, dact, () => ctx.fillRect(e[0] - 2, e[1] - 13, 16, 26));
      stroke(ctx, P([[32, 0.5], [40, -0.2], [50, -0.7], [L, -0.5]]), C.edge, 0.45);
      // ひじの ふし → うで（とげが まばらに）
      for (const [p, q, wa, wb, n] of [[b, c, 6, 5.6, 3], [a, b, 4.4, 6, 5]]) {
        const J = joint(p, q, wa, wb);
        const t = [];
        for (const v of [-1, 1]) for (let i = 0; i < n; i++) {
          const [x, y] = J.at((i + 0.7) / n, v * 0.84);
          t.push(thorn(x, y, J.n[0] * v * 1.9 + J.u[0] * 1.7, J.n[1] * v * 1.9 + J.u[1] * 1.7, 1.7));
        }
        thorns(ctx, t, C, { shadow: false });
        const v0 = J.at(0.5, -1);
        const v1 = J.at(0.5, 1);
        const lit = v0[0] + v0[1] < v1[0] + v1[1];
        shape(ctx, J.pts, lgrad(ctx, ...(lit ? v0 : v1), ...(lit ? v1 : v0), [C.light, '#ee8d5e', C.base, C.dark]), C.edge, 0.55);
        cones(Array.from({ length: n + 1 }, (_, i) => { const [x, y] = J.at((i + 0.3 + r() * 0.4) / (n + 1), -0.1 + r() * 0.4); return [x, y, x + J.u[0] * 1.5, y + J.u[1] * 1.5, 0.5 + r() * 0.3]; }));
      }
    });
    // ---- しっぽの おうぎ（まんなか 1まい ＋ 左右 2まいずつ。うしろの ふちに うすい 毛） ----
    const tone = [C.light, C.base, C.dark];
    // うしろの ふちの みじかい 毛: 板ごとに はば 2 の クリーム色の 帯 1本（中に ほそい すじ）。1本ずつ ぎざぎざに 出すと、ふちが ぼけて きりぬきの しっぱいに 見える
    const fringe = (rim) => {
      const R = resample(rim, 30);
      const out = R.map(([x, y], i) => {
        const p = R[Math.max(0, i - 1)];
        const q = R[Math.min(29, i + 1)];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
        const s = n[0] < 0 ? -1 : 1;
        return [x + n[0] * s * 2.1, y + n[1] * s * 2.1];
      });
      shape(ctx, [...R, ...out.slice().reverse()], '#f8e8cc', 'rgba(176,122,82,0.9)', 0.3);
      segsAt(ctx, R.map((p, i) => [p, out[i]]).filter((_, i) => i % 2), 'rgba(176,122,82,0.45)', 0.24);
    };
    for (const s of [-1, 1]) {
      const plates = [
        [[66, s * 5], [70, s * 13], [75, s * 21], [80, s * 24.4], [84, s * 21.6], [83.6, s * 15], [77, s * 8]],
        [[67, s * 4], [73, s * 10], [80, s * 15.6], [85, s * 15], [86.6, s * 9.6], [80, s * 5]],
      ];
      plates.forEach((p, k) => {
        fringe(k ? [[79.6, s * 15.6], [82.8, s * 16], [85.2, s * 14.8], [86.5, s * 12], [86.4, s * 9]] : [[77, s * 23], [80, s * 24.4], [83, s * 23.4], [84.4, s * 20.4], [84.3, s * 17]]);
        fill3d(ctx, p, tone, C.edge, 0.5);
        within(ctx, p, () => {
          stroke(ctx, [p[0], [(p[2][0] + p[4][0]) / 2 - 2, (p[2][1] + p[4][1]) / 2]], 'rgba(255,217,180,0.65)', 1);
          stroke(ctx, [[p[0][0], p[0][1] + s], [(p[2][0] + p[4][0]) / 2 - 2, (p[2][1] + p[4][1]) / 2 + s * 1.2]], 'rgba(116,38,15,0.4)', 0.6);
        });
      });
    }
    const telson = mirrorY([[66, 0], [66, -5.6], [76, -5.6], [84, -5], [86.6, -3.6], [87.4, 0]]);
    fringe([[84.6, -4.9], [86.4, -3.8], [87.2, -1.9], [87.4, 0], [87.2, 1.9], [86.4, 3.8], [84.6, 4.9]]);
    fill3d(ctx, telson, tone, C.edge, 0.55);
    within(ctx, telson, () => segsAt(ctx, [[[70, -2.6], [84, -1.8]], [[70, 2.6], [84, 1.8]]], 'rgba(255,217,180,0.7)', 0.9));
    // ---- おなかの 6ふし（前の ふしが うしろの ふしに かぶさる ので うしろから 描く） ----
    const RING = [[29, 37, 9.8], [35.6, 44.4, 10], [43, 52, 9.6], [50.6, 59, 8.8], [57.6, 65, 7.8], [63.6, 72.4, 6.6]];
    for (let k = 5; k >= 0; k--) {
      const [x0, x1, h] = RING[k];
      const h2 = k < 5 ? RING[k + 1][2] : 6.2;
      // わきの 板は うしろむきに とがる
      const ring = mirrorY([[x0, 0], [x0, -h * 0.94], [x0 + 2.4, -h - 0.8], [x1 - 1.6, -h - 1.4], [x1 + 1.2, -h2 - 1.7, 1], [x1 - 0.8, -h2 * 0.8], [x1 - 0.2, 0]]);
      fill3d(ctx, ring, tone, null, 0.5, [0.34, 0.22]);
      within(ctx, ring, () => {
        const w = x1 - x0;
        const m = x0 + w * 0.36;
        const e = x1 - 2.2;
        for (const s of [-1, 1]) { // わきの 板の 先は 白っぽい
          ctx.fillStyle = rgrad(ctx, x1, s * (h2 + 1.6), 5, ['rgba(255,244,228,0.95)', 'rgba(255,236,214,0.5)', 'rgba(255,236,214,0)']);
          ctx.fillRect(x1 - 6, s * (h2 + 1.6) - 6, 12, 12);
        }
        // ほった ような みぞ: まんなかの うねの 左右の たての みぞ ＋ よこの みぞ（2〜5ばんめ）＋ わきの みぞ。くらい 線と うすい 色の ふちで 彫りに 見せる
        const cut = [];
        for (const s of [-1, 1]) {
          cut.push([[x0 + 1, s * 1.9], [e, s * 1.7]]);
          cut.push([[m - 0.8, s * h * 0.8], [m + 1, s * h * 0.62], [e, s * h * 0.6]]);
          if (k > 0 && k < 5) cut.push([[m, s * 2.1], [m - 0.3, s * h * 0.36], [m + 1, s * h * 0.6]]);
        }
        segsAt(ctx, cut.map((l) => l.map(([x, y]) => [x + 0.65, y + 0.65])), C.groove, 1);
        segsAt(ctx, cut, 'rgba(126,40,16,0.82)', 0.8);
        stroke(ctx, [[x0 + 1, 0], [x1, 0]], 'rgba(255,232,206,0.75)', 1.3); // まんなかの うね
        stroke(ctx, [[x1 - 1.4, -h2], [x1 - 1.2, 0], [x1 - 1.4, h2]], 'rgba(255,217,180,0.5)', 1); // うしろの ふち
      });
      shape(ctx, ring, null, C.edge, 0.55);
    }
    thorns(ctx, [thorn(71, -1.6, 3, -0.4, 1.6), thorn(71, 1.6, 3, 0.4, 1.6)], C, { shadow: false }); // 6ばんめの ふしの うしろに ならぶ 2本の とげ
    // ---- あたまの 前: 触角の つけねの うろこ・ふし、め ----
    for (const s of [-1, 1]) {
      stroke(ctx, [[-10, s * 2.4], [-22, s * 4], [-34, s * 3.4 - 1.6]], '#d9572c', 0.6);
      stroke(ctx, [[-10, s * 2.4], [-21, s * 5.6], [-30, s * 7.4]], '#d9572c', 0.5);
      shape(ctx, joint([-6, s * 5.6], [-16, s * 5.1], 4.2, 2.6).pts, lgrad(ctx, -6, 0, -16, 0, ['#c9582f', '#f0986c']), C.edge, 0.45);
      shape(ctx, [[-4, s * 9], [-9, s * 10.4], [-17.6, s * 10, 1], [-13, s * 7.6], [-5, s * 6.8]], lgrad(ctx, -4, 0, -17, 0, [C.base, C.light]), C.edge, 0.45);
      // め: 大きな くろい まめの 形（つのの 左右。横へ はり出す）
      const eye = [[-3, s * 2.6], [-6.4, s * 2.8], [-9.8, s * 4.2], [-11.2, s * 7], [-9.8, s * 9.6], [-6.8, s * 9.6], [-5.6, s * 7.6], [-3.6, s * 5.8]]; // ザリガニより ずっと 大きい
      shape(ctx, eye, rgrad(ctx, -7.8, s * 6.4 - 1.2, 5, ['#4c3a36', '#1c1210', '#0c0706']), '#0c0706', 0.4);
      disc(ctx, -8, s * 6 - 1.2, 0.5, 'rgba(255,255,255,0.55)');
    }
    // ---- こうら（つのまで ひとつづき） ----
    const car = mirrorY([[-23, 0, 1], [-16, -1.4], [-9, -2.5], [-4.4, -3.6], [-2.6, -7], [-5, -8.8, 1], [1, -9.4], [10, -10.4], [21, -10.8], [29.4, -10], [31.4, -7], [30, 0]]);
    // つのの ふちの 小さい 歯
    thorns(ctx, [-1, 1].flatMap((s) => [-15, -10.6, -6.4].map((x) => thorn(x, s * yAt([[-23, 0.2], [-16, 1.1], [-9, 2.1], [-4, 3.2]], x), -2.4, s * 1.1, 1.6))), C, { shadow: false });
    fill3d(ctx, car, tone, null, 0.6, [0.4, 0.22]);
    within(ctx, car, () => {
      // せなかの くすんだ ちゃいろ（生きた 色。わきと つのは だいだいの まま）
      for (const [x, w, a] of [[3, 13, 0.4], [21, 14, 0.46]]) {
        ctx.save();
        ctx.translate(x, 0);
        ctx.scale(1, 0.62);
        ctx.fillStyle = rgrad(ctx, 0, 0, w, [`rgba(112,82,40,${a})`, `rgba(112,82,40,${a * 0.7})`, 'rgba(112,82,40,0)']);
        ctx.fillRect(-w, -w, w * 2, w * 2);
        ctx.restore();
      }
      // 首の みぞ と うしろの ふちの おび、わきの みぞ
      const cut = [[[9, -10.4], [12.6, -7], [14, -3], [14.2, 0], [14, 3], [12.6, 7], [9, 10.4]], [[15, -6.4], [22, -6.2], [28, -6]], [[15, 6.4], [22, 6.2], [28, 6]], [[28, -10.6], [28.2, 0], [28, 10.6]]];
      segsAt(ctx, cut.map((l) => l.map(([x, y]) => [x + 0.7, y + 0.6])), 'rgba(255,217,180,0.75)', 0.9);
      segsAt(ctx, cut, 'rgba(126,40,16,0.7)', 0.8);
      // うね: まんなか 1本 と、つのから うしろへ ひらく 2本
      segsAt(ctx, [[[-22, 0], [28, 0]], [[-6, -3], [2, -4.4], [11, -4.4]], [[-6, 3], [2, 4.4], [11, 4.4]]], 'rgba(255,226,196,0.62)', 1.1);
      sprinkle(ctx, car, 60, 0.3, 'rgba(116,38,15,0.3)', 8167);
      stroke(ctx, [[-2, -7.6], [8, -8], [20, -8.2]], lgrad(ctx, -2, 0, 20, 0, ['rgba(255,240,224,0)', 'rgba(255,240,224,0.4)', 'rgba(255,240,224,0)']), 1.6);
    });
    shape(ctx, car, null, C.edge, 0.6);
    cones([-1, 1].flatMap((s) => [[-1.4, 3.5, 0.8], [3.2, 4.6, 0.95], [8.6, 4.4, 0.75], [16.8, 2.5, 0.85]].map(([x, y, q]) => [x + 1, s * y, x - 1.9, s * (y + 0.2), q])));
  },
};

// ---------- クラゲ ----------

// アカチョウチンクラゲ（よこから。かさは 上。およいで いる ところなので、すこし かたむく）
// 写真と 資料の 数字: かさの 高さ ÷ はば ＝ 1.3〜1.7（ここでは 78 ÷ 57 ＝ 1.37）。ゼリーの かべは てっぺんが あつく（高さの 1/6）、よこは うすい（はばの 1/11）。
// 赤い うちがわは うすい まくの ふくろ。よこの しわが ちょうちんの ように ならぶ。ふちには 赤い ねもとの ふくらんだ しょくしゅが ならぶ（14〜30本。ここでは 21本）。
// しょくしゅは 外へ 出てから ながれる（ほんとうは かさの 6ばい まで のびる。1まいめは かさの 1ばい あまり たらす）。
// - ほんものの ちょうちん・でんきゅう・ばね・ガラスの おおいの 中の おかしに 見えない ように、人が 作った ものの まっすぐさ・きそく正しさを 出さない:
//   1) かさは まっすぐ 立てない（12°くらい かたむけ、左右の ふくらみも ちがえる）。口の ふちは しょくしゅの あいだが まるく ふくらむ ひらひら
//   2) よこの しわは たての ひだと ひだの あいだに ゆるく たれる（写真の ような ぬれた うすい まく）。同じ 間・まっすぐ・同じ ふとさに しない。はしから はしまで つながる わに すると ばねや ねじに 見える
//   3) すこし 上から 見る ので 口の あなは 見えない（くらい あなが 見えると でんきの かさに 見える）
//   4) しょくしゅは 長さ・ゆれ・むきを 1本ずつ かえる（そろえると モップや あしに 見える）
// 1まいめ ＝ 赤い ところが のびた すがた（longBag）、2まいめ ＝ おりたたまれて ちぢんだ すがた（foldedBag）。かさの 大きさは おなじ
const RLJ_T = turner(0, -20, -0.2); // かさの かたむき（てっぺんが 左）
const RLJ_L = [[0, -61], [-9, -59.8], [-17.6, -55], [-24, -45.4], [-27.6, -31], [-29, -14], [-28.6, 0], [-26.8, 11]]; // 左の わき
const RLJ_R = [[0, -61], [8.6, -60], [16.8, -55.6], [23, -46.6], [26.6, -32], [27.8, -14], [26.8, 0], [25, 11]]; // 右の わき（すこし すぼまる）
const RLJ_Y = 11; // かさの 口の 高さ
const rljRim = (a, k = 1) => [-0.9 + Math.cos(a) * 25.9 * k, RLJ_Y + Math.sin(a) * 6.2 * k]; // 口の だえん（0〜π ＝ てまえ）

// しょくしゅ 1本: (x, y) から 出る。むきを 少しずつ まわして すすむので 折れめが 出ない（点を 手で ならべると 木の ねの ように かくかく する）。
// a0 ＝ 出る むき（0 ＝ 右、90 ＝ ま下、180 ＝ 左）、a1 ＝ 先の むき、turn ＝ どこまでに まがるか（長さの わりあい）、wav ＝ ゆれ、curl ＝ 先の まき。ねもとは まるく ふくらみ、その 先は 糸の ように ほそい
function rljTentacle(ctx, x, y, { L, a0, a1, turn = 0.4, wav = 8, ph = 0, curl = 0 }, far) {
  const pts = [[x, y]];
  const N = 30;
  let [px, py] = [x, y];
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N;
    const u = Math.min(1, t / turn);
    const a = ((a0 + (a1 - a0) * (1 - (1 - u) ** 2) + wav * Math.sin(t * 8.4 + ph) * Math.min(1, t * 2.4) + curl * Math.max(0, t - 0.7) ** 2) * PI) / 180;
    px += (Math.cos(a) * L) / N;
    py += (Math.sin(a) * L) / N;
    pts.push([px, py]);
  }
  const T = snake(pts, far ? [1.1, 1, 0.9, 0.8, 0.7, 0.6, 0.35] : [2, 1.55, 1.35, 1.2, 1, 0.8, 0.4], 50);
  const c = far ? ['#c9897c', '#dfaea0', '#ecccc0'] : ['#b8322a', '#d86a54', '#e4957c', '#efb8a2'];
  shape(ctx, T.outline, lgrad(ctx, x, y, px, py, c), null);
}

// ウミグモ（かさの 右の かたに とまる。(x, y) ＝ からだの まんなか、ang ＝ あたまの むき、k ＝ 大きさ）。
// からだを ふとく（長さ ＝ かさの 高さの 1/6）、あし 8本は 左右に 4本ずつ 間を あけて ひらき、もち上がった ひざで はっきり まげる。
// ほそい からだに まっすぐな あしだと オレンジの 星じるしに、横から 見た すがたで 4本ずつ 重ねると カードで かたまりに 見えるので、上から 見た すがたに する
function seaSpider(ctx, x, y, ang, k) {
  const T = turner(0, 0, ang, x, y);
  const dark = '#74300e';
  // [つけね, ひざ, すねの まんなか, つま先]（u ＝ あたまの むき、v ＝ よこ）
  const LEGS = [
    [[3, 1.4], [5.4, 6], [9.8, 7.6], [13, 5.8]], [[1.2, 1.8], [1.7, 7.6], [5, 10.8], [7, 12.6]],
    [[-0.8, 1.8], [-1.5, 7.8], [-4.8, 11], [-6.6, 13]], [[-2.6, 1.4], [-5.4, 6.4], [-9.8, 8.6], [-13, 7.2]],
  ];
  const legs = [-1, 1].flatMap((s) => LEGS.map((l, i) => l.map(([u, v]) => T((u + (s > 0 && i % 2 ? 0.5 : 0)) * k, v * s * (s > 0 ? 0.96 : 1) * k))));
  segsAt(ctx, legs, dark, 1.75 * k);
  segsAt(ctx, legs, '#f39a50', 1.05 * k);
  segsAt(ctx, legs.map(([a, b]) => [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b]), '#ffd0a0', 0.5 * k); // もち上がった ひざの 明るい ところ
  // からだ: ふしの ある 胴（あしの つけねごとに ふくらむ）→ 小さな おなか、あたまの こぶと くだの 口
  const P = (list) => T.all(list.map(([u, v, c]) => (c ? [u * k, v * k, 1] : [u * k, v * k])));
  shape(ctx, P(mirrorY([[4.4, 0], [4, -1.8], [2.8, -2.7], [1.9, -2.1], [0.8, -2.9], [-0.2, -2.2], [-1.4, -2.8], [-2.4, -1.9], [-3.6, -1.5], [-6, -0.7], [-6.4, 0]])), lgrad(ctx, ...T(1 * k, -2.8 * k), ...T(-1 * k, 2.8 * k), ['#ffc68c', '#f0984c', '#c4642a']), dark, 0.5);
  shape(ctx, P(mirrorY([[9.4, 0], [8.6, -0.7], [6.8, -1], [6.2, -1.8], [4.8, -1.9], [3.8, -1.2], [3.7, 0]])), lgrad(ctx, ...T(6 * k, -1.8 * k), ...T(6 * k, 1.8 * k), ['#ffc68c', '#e48a42']), dark, 0.5);
  dotsAt(ctx, [[...T(5.6 * k, -0.7 * k), 0.4 * k], [...T(5.6 * k, 0.7 * k), 0.4 * k]], '#2c1208');
}

// 1まいめの 赤い ふくろ（のびた すがた）: 1まいの うすい まくに ほそい しわ 10本
function longBag(ctx) {
  const top = -46.5;
  const bot = RLJ_Y;
  const H = bot - top;
  const r = seeded(8301);
  // まくの ゆるい 波（ちいさな 山が そろうと やねがわらや うろこに 見えるので、2つの 波を まぜて なめらかに）
  const wave = (u, p) => 0.62 * Math.sin(u * 4.4 + p) + 0.38 * Math.sin(u * 8.3 + p * 1.7 + 1);
  const front = (u) => Math.sqrt(Math.max(0, 1 - u * u)); // まるい からだの てまえほど 下がる
  // しわ: [高さ（ふくろの 中の わりあい）, 左の くびれ, 右の くびれ]。間も くびれも ふぞろい
  const CUT = [0.1, 0.17, 0.255, 0.33, 0.43, 0.5, 0.59, 0.68, 0.755, 0.86].map((c) => [c, 0.75, 0.75]);
  const nickW = 0.028;
  const hw = (t, s) => { // はば（左右で すこし ちがう）
    const dome = 0.44;
    const w = t < dome ? Math.sqrt(Math.max(0, 1 - ((dome - t) / dome) ** 2)) : 1;
    return (s < 0 ? 22.8 + 0.8 * Math.sin(t * 5) : 22 + 0.9 * Math.sin(t * 6 + 2)) * w * (1 + 0.1 * Math.max(0, (t - 0.55) / 0.45) ** 1.6);
  };
  const pos = (u, t, dy = 0) => RLJ_T(-0.6 + u * hw(t, u), top + H * t + front(u) * (1.2 + 5 * t) + dy);
  // りんかく: しわの ところで くびれる
  const nick = (t, s) => CUT.reduce((m, [c, l, q]) => Math.max(m, (s < 0 ? l : q) * Math.max(0, 1 - Math.abs(t - c) / nickW) ** 1.3), 0);
  const side = (s) => Array.from({ length: 58 }, (_, i) => { const t = i / 57; return RLJ_T(-0.6 + s * (hw(t, s) - nick(t, s) * Math.min(1, t * 6)), top + H * t); });
  const sack = [...side(-1).reverse(), ...side(1).slice(1), ...Array.from({ length: 13 }, (_, i) => { const u = 1 - ((i + 1) * 2) / 14; return pos(u, 1); })];
  const mid = (top + bot) / 2;
  shape(ctx, sack, lgrad(ctx, ...RLJ_T(-23, mid), ...RLJ_T(23, mid), ['#a01a24', '#d63a36', '#dc3f38', '#c42a2c', '#a81c24', '#7a111b']), null);
  within(ctx, sack, () => {
    // 光が すける うすい まく: 左上と 下の まんなかが 明るい
    for (const [x, y, q, c] of [[-9, -29, 20, '255,160,138'], [4, -3, 19, '255,122,96']]) {
      const [gx, gy] = RLJ_T(x, y);
      ctx.fillStyle = rgrad(ctx, gx, gy, q, [`rgba(${c},0.6)`, `rgba(${c},0.26)`, `rgba(${c},0)`]);
      ctx.fillRect(gx - q, gy - q, q * 2, q * 2);
    }
    // たての ひだ（やわらかい くらい すじと、その 左の 明るい すじ）
    const fold = (u, d) => Array.from({ length: 16 }, (_, i) => { const t = 0.04 + (i / 15) * 0.96; return pos(u + d + 0.035 * Math.sin(t * 7 + u * 9), t); });
    for (const u of [-0.72, -0.34, 0.18, 0.55, 0.84]) {
      for (const [w, a] of [[6, 0.08], [3, 0.1]]) stroke(ctx, fold(u, 0.06), `rgba(80,6,18,${a})`, w);
      stroke(ctx, fold(u, -0.05), 'rgba(255,196,178,0.08)', 2.6); // つよく すると よこの しわと 交わって れんがに 見える
    }
    // よこの しわ: 1本ずつ 高さ・波・長さを かえ、2本が とちゅうで 出あったり、きえたり する（はしから はしまでの まっすぐな わに しない）
    const dark = [];
    const light = [];
    CUT.forEach(([c], k) => {
      const p = k * 0.42 + r() * 0.5;
      const m = -0.5 + r();
      const step = (r() < 0.5 ? -1 : 1) * (0.022 + r() * 0.014);
      const bits = k % 3 === 1 ? [[-1, m + 0.22, 0], [m - 0.1, 1, step]] : [[-1, 1, 0]];
      for (const [u0, u1, dt] of bits) {
        const L = (dy) => Array.from({ length: 27 }, (_, i) => { const u = u0 + ((u1 - u0) * i) / 26; const j = dt ? dt * Math.min(1, (u - u0) * 3) : 0; return pos(u, c + j, wave(u, p) * 1.15 + dy); });
        dark.push(L(0));
        light.push(L(-1.35).slice(dt ? 9 : 2, 20));
      }
    });
    for (const [w, a] of [[3.4, 0.12], [1.9, 0.16], [0.7, 0.5]]) segsAt(ctx, dark, `rgba(84,4,16,${a})`, w);
    const shine = (a) => lgrad(ctx, ...RLJ_T(-21, mid), ...RLJ_T(17, mid), ['rgba(255,186,166,0)', `rgba(255,186,166,${a})`, `rgba(255,186,166,${a * 0.7})`, 'rgba(255,186,166,0)']); // てりの はしは とかす
    segsAt(ctx, light, shine(0.55), 1.1);
  });
  shape(ctx, sack, null, '#5c0d16', 0.6);
}

// 2まいめの 赤い ふくろ（ちぢんだ すがた）。
// - ふくろは かさの うらがわの まく なので、ちぢんでも 下は かさの ふちに つながった まま: 上の 2/3 が 6だんに おりたたまれ、下は たての すじが のびて ふちへ ひろがる。
//   おりたたまれた ところだけを かたまりに して まんなかに うかすと、ガラスびんに 入った 肉や のうみそに 見える。よこも かさの かべの すぐ 内がわまで ひろげる
// - ひだは まるみに そった 弓なりで、ごく ゆるく 波うつ（うすい まく）。はげしく なみうつと のうみそに、すじの あいだで 1つずつ たれると やねがわらや 木の みに、
//   つやの ある おなじ ふとさの わを かさねると ばねや わなげの おもちゃに 見える。だんの 高さ・かたむきは ふぞろいに、とちゅうで きえる みじかい しわを まぜ、てりは よわく
const FOLD_Y = [-49.4, -43.4, -36.8, -29.4, -22.8, -15.6, -9]; // おり目の 高さ（1つめは てっぺん）
function foldedBag(ctx) {
  const N = FOLD_Y.length;
  const r = seeded(8311);
  const base = (y) => yAt([[-49.4, 5], [-48, 11], [-45.6, 15.4], [-43, 18], [-36.8, 21.2], [-29.6, 22.8], [-22.6, 23], [-15.6, 22.4], [-9, 21.4], [-3, 21.2], [3, 22.4], [8, 24.4], [RLJ_Y, 25.7]], y);
  const puff = (y) => { // だんの まんなかが 外へ ふくらむ
    const k = FOLD_Y.findIndex((f, i) => i < N - 1 && y >= f && y <= FOLD_Y[i + 1]);
    return k < 0 ? 0 : [0.4, 1.5, 1.9, 1.7, 2, 1.7][k] * Math.sin(PI * ((y - FOLD_Y[k]) / (FOLD_Y[k + 1] - FOLD_Y[k]))) ** 0.7;
  };
  const dip = (y) => 2 + 4.2 * ((y + 50) / 61);
  const pos = (u, y, k = 1) => RLJ_T(-0.8 + u * (base(y) + puff(y) * k) * (u < 0 ? 1.03 : 1), y + Math.sqrt(Math.max(0, 1 - u * u)) * dip(y));
  const run = (y0, y1, n) => Array.from({ length: n }, (_, i) => y0 + ((y1 - y0) * i) / (n - 1));
  const way = FOLD_Y.map(() => [r() * 6, (r() - 0.5) * 1.6]); // だんごとの ゆれと かたむき
  const arc = (k, dy, u0 = -1, u1 = 1) => run(u0, u1, 29).map((u) => pos(u, FOLD_Y[k] + dy + (way[k][1] * u + 0.55 * Math.sin(u * 5.2 + way[k][0]) + 0.3 * Math.sin(u * 11 + way[k][0] * 2)) * Math.sqrt(1 - u * u * 0.96), 0.4));
  const ys = run(-49.4, RLJ_Y, 62);
  const o = [...ys.slice().reverse().map((y) => pos(-1, y)), ...run(-0.8, 0.8, 7).map((u) => RLJ_T(-0.8 + u * 5, -49.4 - 1 * (1 - u * u))), ...ys.map((y) => pos(1, y)), ...run(1, -1, 13).slice(1, -1).map((u) => pos(u, RLJ_Y))];
  shape(ctx, o, lgrad(ctx, ...RLJ_T(-25, -20), ...RLJ_T(25, -20), ['#a01a24', '#d43834', '#dc4038', '#c62c2d', '#a81c24', '#7a111b']), null);
  within(ctx, o, () => {
    // 光が すける うすい まく: 左上が 明るい。下の のびた ところは とくに うすいので、もっと 明るい（白くは しない。上の ひだと おなじ 赤で つづく）
    for (const [x, y, q, c, m] of [[-9, -34, 19, '255,150,128', 0.55], [-4, 4, 24, '255,146,122', 0.62], [15, 3, 14, '255,132,110', 0.4]]) {
      const [gx, gy] = RLJ_T(x, y);
      ctx.fillStyle = rgrad(ctx, gx, gy, q, [`rgba(${c},${m})`, `rgba(${c},${m * 0.55})`, `rgba(${c},0)`]);
      ctx.fillRect(gx - q, gy - q, q * 2, q * 2);
    }
    // おり目: すぐ 上が くらく、下の だんの かたに やわらかい 光
    const folds = [1, 2, 3, 4, 5, 6];
    const lit = (m) => lgrad(ctx, ...RLJ_T(-23, -24), ...RLJ_T(18, -24), ['rgba(255,190,170,0)', `rgba(255,190,170,${m})`, `rgba(255,184,162,${m * 0.6})`, 'rgba(255,184,162,0)']);
    segsAt(ctx, folds.map((k) => arc(k, -(FOLD_Y[k] - FOLD_Y[k - 1]) * 0.66, -0.94, 0.8)), lit(0.3), 3);
    for (const [d, w, a] of [[-1.7, 3.4, 0.12], [-1, 2.1, 0.18], [0, 0.8, 0.55]]) segsAt(ctx, folds.map((k) => arc(k, d)), `rgba(84,4,16,${a})`, w);
    segsAt(ctx, folds.map((k) => arc(k, 1.2, [-0.78, -0.56, -0.8, -0.5, -0.78, -0.76][k - 1], [0.24, 0.48, 0, 0.24, 0.5, 0.2][k - 1])), lit(0.55), 0.9);
    // とちゅうで きえる みじかい しわ
    const bits = [[1, -3.2, 0.1, 0.9], [2, -3.4, -0.96, -0.2], [3, -3.6, 0.34, 0.98], [4, -3.2, -0.6, 0.2], [5, -3.7, -0.98, -0.42], [5, -3.4, 0.46, 0.98], [6, -3.2, -0.2, 0.5]];
    segsAt(ctx, bits.map(([k, dy, u0, u1]) => arc(k, dy, u0, u1)), 'rgba(84,4,16,0.16)', 2);
    segsAt(ctx, bits.map(([k, dy, u0, u1]) => arc(k, dy, u0 + 0.06, u1 - 0.06)), 'rgba(84,4,16,0.34)', 0.6);
    // たての すじ（かさの うらを ふちまで はしる ほそい くだ）。下で まっすぐ のびて しょくしゅの ねもとへ
    const RIB = [-0.82, -0.5, -0.12, 0.26, 0.6, 0.86];
    segsAt(ctx, RIB.map((u) => run(-46, -9, 38).map((y) => pos(u, y, 1.4))), 'rgba(110,8,22,0.1)', 2.6); // おりたたまれた ところでは ごく うすく（こいと れんがに 見える）
    const ribs = RIB.map((u) => run(-10, RLJ_Y, 16).map((y) => pos(u, y)));
    segsAt(ctx, ribs, 'rgba(110,8,22,0.16)', 2.6);
    segsAt(ctx, ribs, 'rgba(110,8,22,0.4)', 0.6);
    segsAt(ctx, [-0.64, -0.3, 0.07, 0.43, 0.73].map((u) => run(-6, RLJ_Y, 12).map((y) => pos(u, y))), 'rgba(110,8,22,0.24)', 0.5);
    segsAt(ctx, [-0.57, -0.21, 0.16].map((u) => run(-4, RLJ_Y - 1, 12).map((y) => pos(u, y))), 'rgba(255,214,200,0.28)', 1.6);
  });
  shape(ctx, o, null, '#5c0d16', 0.6);
}

// かさ ぜんたい。bag ＝ 赤い うちがわを 描く 関数（のびた すがた／ちぢんだ すがた）。tents ＝ しょくしゅ [口の まわりの 角度, むきや 長さ]。shine ＝ かさの 白い てりの つよさ
function lanternJelly(ctx, bag, tents, shine = 1) {
  const Q = (pts) => RLJ_T.all(pts);
  const bellEdge = '#7f95b2';
  const wall = Q([...RLJ_L.slice().reverse(), ...RLJ_R.slice(1)]); // 左の すそ → てっぺん → 右の すそ
  // 口の ふち（てまえ がわ）: しょくしゅと しょくしゅの あいだが まるく ふくらむ ひらひら
  const near = tents.map(([a]) => a).filter((a) => Math.sin(a) >= 0).sort((a, b) => a - b); // 右 → 左
  const lobes = [];
  near.forEach((a, i) => {
    lobes.push(rljRim(a));
    if (i < near.length - 1) { const [x, y] = rljRim((a + near[i + 1]) / 2, 1); lobes.push([x, y + 2.1]); }
  });
  const hem = Q(lobes); // 右 → 左
  const bell = [...wall, ...hem];
  const back = Q(Array.from({ length: 19 }, (_, i) => rljRim(PI + (i / 18) * PI))); // むこうの ふち（左 → 右）
  const each = (far) => tents.filter(([a]) => (Math.sin(a) < 0) === far).forEach(([a, o]) => rljTentacle(ctx, ...RLJ_T(...rljRim(a)), o, far));
  each(true);
  // かさ（すきとおった ゼリー。白い カードで 見える ように ふちを あおみの はいいろに）
  const [lx, ly] = RLJ_T(-6, -26);
  shape(ctx, bell, rgrad(ctx, lx, ly, 58, ['rgba(238,244,251,0.72)', 'rgba(216,227,241,0.7)', 'rgba(176,196,222,0.8)'], lx, ly, 6), null);
  within(ctx, bell, () => {
    for (const [w, a] of [[10, 0.09], [6, 0.13], [2.6, 0.16]]) stroke(ctx, wall, `rgba(112,140,178,${a})`, w); // ゼリーの かべの あつみ
  });
  stroke(ctx, back, 'rgba(168,44,40,0.5)', 0.8);
  bag(ctx);
  // てまえの かべ（すきとおった ゼリーの てり: 左上に 長い 光、右に 細い 光）と、かさの ごく うすい たての すじ
  within(ctx, bell, () => {
    const ln = (p) => Q(p);
    const v0 = RLJ_T(-23, -51);
    const v1 = RLJ_T(-25, -2);
    stroke(ctx, ln([[-24.8, -4], [-25.6, -19], [-22.8, -36], [-15.4, -49.4]]), lgrad(ctx, ...v0, ...v1, [`rgba(255,255,255,${0.95 * shine})`, `rgba(255,255,255,${0.65 * shine})`, 'rgba(255,255,255,0)']), 2.4);
    stroke(ctx, ln([[-10.6, -53.6], [-6, -55.4], [-1.6, -55.9]]), `rgba(255,255,255,${0.8 * shine})`, 1.8);
    stroke(ctx, ln([[24, 2], [25, -12], [23.6, -27]]), `rgba(255,255,255,${0.4 * shine})`, 1.2);
    segsAt(ctx, [[[4, -58], [13, -50], [18.6, -38], [20.6, -22]], [[-1, -58], [-2.6, -53], [-3.4, -49]]].map((l) => resample(ln(l), 12)), 'rgba(120,146,182,0.22)', 0.7);
  });
  stroke(ctx, wall, bellEdge, 0.8);
  // 口の ふちの ひらひら（赤い ふちどり）と てまえの しょくしゅ・その ねもとの ふくらみ
  stroke(ctx, hem, 'rgba(255,214,200,0.9)', 2);
  stroke(ctx, hem, '#a82a28', 0.9);
  each(false);
  // ねもとの ふくらみ（しずくの 形で しょくしゅへ つづく。まるい 玉に てりを つけると ネックレスに 見える）
  near.forEach((a, i) => {
    const [x, y] = RLJ_T(...rljRim(a));
    const q = 1.25 + (i % 3) * 0.2;
    shape(ctx, [[x - q, y - 0.3], [x, y - q * 0.9], [x + q, y - 0.3], [x + q * 0.7, y + 1.6], [x, y + 2.6], [x - q * 0.7, y + 1.6]], '#c4372c', 'rgba(124,21,24,0.6)', 0.25);
  });
}

// しょくしゅの ならび。角度は 口の まわり（0〜π ＝ てまえ、−π〜0 ＝ むこう）。まんなかの ものほど こちらへ 出るので 下むきに 出る。長さ・ゆれ・先の まきは 1本ずつ ちがえる
const RLJ_ANG = [0.08, 0.3, 0.56, 0.78, 1.04, 1.28, 1.52, 1.78, 2.02, 2.28, 2.54, 2.78, 3.04, -0.3, -0.62, -1, -1.4, -1.8, -2.16, -2.5, -2.82];
const rljTents = (fn) => RLJ_ANG.map((a, i) => [a, fn(Math.cos(a), i)]);
const redLanternJelly = {
  group: 'jelly', level: 2, similar: ['crownJelly', 'pyrosome'],
  box: [-40, -67, 71, 99],
  draw(ctx) {
    const LEN = [84, 72, 92, 66, 88, 70, 82, 62, 90, 74, 86, 68, 80, 60, 70, 56, 66, 58, 70, 62, 56];
    lanternJelly(ctx, longBag, rljTents((c, i) => ({
      L: LEN[i] * 0.9, a0: 90 - 84 * Math.sign(c) * Math.abs(c) ** 1.3, a1: 76 + (i % 5) * 3.4 - 6 * c, turn: 0.26 + 0.3 * Math.abs(c),
      wav: 9 + (i % 4) * 4, ph: i * 1.7, curl: [0, 500, -300, 0, -700, 260, 0, 620, 0, -420, 0, 300, -500][i % 13],
    })));
    seaSpider(ctx, ...RLJ_T(24.4, -47), -2.3, 0.92);
  },
};

// ---------- サンゴ ----------

// アカサンゴ（しょうめん。いわに ついて たつ 1かぶ）
// 資料の 数字: 高さ 30〜50cm・はばも ほぼ 同じ。えだは 1つの 平らな 面に おうぎの ように ひろがる。根もとは ゆびの ふとさで、分かれる たびに ほそく なり、先は まるい。
// 色は こい 血の 赤（つやは にぶい）。根もとほど こく、先ほど だいだいがかった 赤。ポリプは 白く すきとおり、うでは 8本。
// 枝ぶり: ふとい えだ 7本は 手で 決め（いわに ひろがった 足から、すぐ ばらばらの むきに 立つ）、そこから 出る 中くらいの えだと 小えだは 点を 1つずつ のばして 作る。
// まわりの えだに 近づいたら よける・あきが なければ 止まる ので、えだどうしが 重ならない（平らな おうぎの しるし）
// - 木・はなの さいた 小えだ・しかの つのに 見えない ように、生きた サンゴの 写真に ある ところを 見せる:
//   1) 1本の 幹を 作らない  2) えだは あまり ほそく ならず、先が まるくて うすい だいだい〜白（のびて いる ところ）  3) ふちは ポリプの 入った もりあがりで でこぼこ
//   4) ポリプは 先だけでなく えだの ふちに ぐるりと ならぶ（根もとまで 赤）
// - ポリプは とがった 星形を きれいに ならべると ゆきの けっしょうや クリスマスの かざりに 見える。大きさは ふぞろいで、横向きの もの・とじた ものも まぜる
// - いわは ひくく 角ばった かけらで、サンゴの 足から すこし ずらす（まるい 台だと うえきばちや おきものの 台に 見える）
const CORAL = (() => {
  const r = seeded(8191);
  const branches = []; // { pts, w: [つけね, 先], gen, tip, root: 描く ときだけ 足す 根もとの 線 }
  const used = []; // [x, y, 半径, えだの 番号]
  const add = (pts, w, gen, tip) => {
    const id = branches.length;
    branches.push({ pts, w, gen, tip, id });
    pts.forEach(([x, y], i) => used.push([x, y, (w[0] + (w[1] - w[0]) * (i / pts.length)) / 2, id]));
    return branches[id];
  };
  // おうぎの ふち（少し でこぼこ）
  const inFan = (x, y) => {
    const a = Math.atan2(46 - y, x);
    return Math.hypot(x * 1.2, 46 - y) < 104 + 5 * Math.sin(a * 7 + 1) + 3 * Math.sin(a * 13) && y < 41 - Math.abs(x) * 0.16;
  };
  // まわりの えだまでの あき（出た ばかりの 親の えだとは くっついて いて よい）
  const clear = (x, y, s, near) => {
    let m = 99;
    for (const u of used) if (Math.hypot(u[0] - s[0], u[1] - s[1]) > near) m = Math.min(m, Math.hypot(u[0] - x, u[1] - y) - u[2]);
    return m;
  };
  const MAIN = [
    [[[-7, 49], [-9.4, 41], [-11.6, 33], [-13, 25]], [10.4, 9.4]], [[[8, 49], [10.6, 42], [13, 35], [15, 27.6]], [10.4, 9.4]],
    [[[-12, 26], [-23, 19], [-36, 14.6], [-48, 5], [-58, -1], [-70, -13]], [7.6, 3.8]], [[[-12, 26], [-17.4, 12], [-20, -4], [-28, -20], [-31, -36], [-38, -51]], [8, 3.8]],
    [[[2, 40], [3, 24], [-1.4, 7], [2, -11], [-1.6, -31], [2.4, -56]], [8, 3.8]], [[[14, 28.4], [18.6, 13], [25, -1], [27.6, -18], [36, -32], [39.6, -48]], [8, 3.8]],
    [[[14, 28.4], [25, 21.4], [38, 18], [50, 7.6], [62, 2.4], [73, -9]], [7.6, 3.8]],
    [[[-14.6, 41], [-19.6, 37], [-29, 35], [-40, 28.6], [-54, 26], [-66, 17]], [6.2, 3.6]], [[[15.6, 41.4], [21, 37.8], [31, 36], [43, 30.4], [55, 25.6], [68, 18.6]], [6.2, 3.6]],
  ];
  const mains = MAIN.map(([pts, w], i) => add(resample(snake(pts, [1, 1], 40).c, i < 2 ? 9 : 34), w, i < 2 ? 0 : 1, i > 1));
  // ふとい えだは どれも 根もとから 1本の 線で 描く（みじかい 幹に えだを つぎたすと、分かれめに 段と まるい つぎめが 出る）
  const TRUNK = [null, null, [[-6.4, 52], [-8.6, 43.6], [-11.4, 34.4]], [[-5, 52], [-7.4, 43], [-10.6, 34]], [[0.4, 52], [1.4, 46]], [[6, 52], [8.6, 43], [12.4, 35]], [[7.6, 52], [10, 43.6], [13.2, 35.6]], [[-7.6, 52], [-10.6, 45.6]], [[9, 52], [12, 46]]];
  mains.forEach((m, i) => { m.root = TRUNK[i]; });
  // とちゅうから 1本 のばす: s ＝ 出る ところ、a ＝ むき、turn ＝ まがりぐせ
  const sprout = (parent, i, sd, max, w, gen, ang) => {
    const s = parent.pts[i];
    const q = parent.pts[Math.max(0, i - 2)];
    let a = Math.atan2(s[1] - q[1], s[0] - q[0]) + sd * ang;
    let [x, y] = s;
    const near = parent.w[0] * 0.5 + 5.4;
    const pts = [[x, y]];
    for (let k = 0; k < max; k++) {
      const out = Math.atan2(y - 60, x); // 外むき（おうぎの かなめから はなれる むき）
      let best = null;
      for (const d of [0, 0.13, -0.13, 0.26, -0.26]) {
        const b = a + d;
        const nx = x + Math.cos(b) * 2.4;
        const ny = y + Math.sin(b) * 2.4;
        const c = Math.min(clear(x + Math.cos(b) * 6, y + Math.sin(b) * 6, s, near), 8);
        const v = c - Math.abs(d) * 6 - Math.abs(Math.atan2(Math.sin(b - out), Math.cos(b - out))) * 2.4;
        if ((!best || v > best[0]) && inFan(nx, ny) && clear(nx, ny, s, near) > w * 0.5 + 2.6) best = [v, b, nx, ny];
      }
      if (!best) break;
      [, a, x, y] = best;
      pts.push([x, y]);
    }
    return pts.length > 3 ? add(pts, [w, Math.max(3.4, w * 0.84)], gen, true) : null;
  };
  // 中くらいの えだ（左右 かわりばんこ・間は ふぞろい）→ 小えだ
  const second = [];
  for (let k = 7; k < 32; k += 4) for (const m of mains.slice(2)) {
    const i = Math.min(31, k + Math.floor(r() * 3));
    const sd = (Math.floor(k / 4) + m.id) % 2 ? 1 : -1;
    const b = sprout(m, i, sd, 5 + Math.floor(r() * 9), 5.2 - k * 0.04, 2, 0.62 + r() * 0.3);
    if (b) second.push(b);
  }
  for (const b of second) for (let i = 3, sd = r() < 0.5 ? 1 : -1; i < b.pts.length - 1; i += 2 + Math.floor(r() * 2), sd = -sd) sprout(b, i, sd, 3 + Math.floor(r() * 4), 4, 3, 0.7 + r() * 0.3);
  for (const m of mains.slice(2)) for (let i = 6; i < 33; i += 3) sprout(m, i, r() < 0.5 ? 1 : -1, 3 + Math.floor(r() * 3), 3.9, 3, 0.8 + r() * 0.3);
  return branches;
})();

const redCoral = {
  group: 'coral', level: 2, similar: ['basketStar', 'seaLily'],
  box: [-88, -66, 90, 65],
  draw(ctx) {
    const edge = '#4c0a10';
    // いわ: 角ばった かけら 1つ（ひくく、すこし 右へ ずれる）。面 3つで あらい 石に 見せる
    const rock = [[-29, 57.6, 1], [-27, 53, 1], [-19, 50.6, 1], [-8, 51.4, 1], [4, 49, 1], [15, 50.4, 1], [23, 49.6, 1], [29.4, 53, 1], [34, 55.4, 1], [31, 60, 1], [21, 62.4, 1], [9, 61, 1], [-5, 63, 1], [-19, 61.4, 1]];
    shape(ctx, rock, '#b4b0a9', null);
    within(ctx, rock, () => {
      shape(ctx, [[-28, 53, 1], [-19, 49, 1], [-8, 50, 1], [4, 48, 1], [23, 48, 1], [30, 53, 1], [16, 56.4, 1], [0, 55.2, 1], [-16, 57.6, 1]], '#d8d5cf', null); // 上の 面
      shape(ctx, [[16, 56.4, 1], [30, 53, 1], [36, 54, 1], [32, 64, 1], [19, 64, 1]], '#918c84', null); // 右の 面（かげ）
      segsAt(ctx, [[[-16, 57.6], [-14, 63]], [[0, 55.2], [4, 58.6], [2.6, 62.6]], [[16, 56.4], [18, 62.6]]], 'rgba(92,88,80,0.55)', 0.5);
      speckle(ctx, rock, 60, 0.5, 'rgba(92,88,80,0.4)', 8181);
    });
    shape(ctx, rock, null, '#858078', 0.5);
    // 外へ いくほど 明るい 赤（根もとは こい）
    const tone = (c) => rgrad(ctx, 0, 50, 100, c);
    // ふとい えだは 根もと 11 → 先 3 へ なめらかに ほそく
    const outs = CORAL.filter((b) => b.gen > 0).map((b) => {
      const c = b.root ? resample([...b.root, ...b.pts.filter((_, i) => i % 3 === 0 || i === 33)], 46) : b.pts;
      const w = b.root ? [9.4, 8.8, 8, 7.2, 6.4, 5.4, 4.4, 3.8] : [b.w[0] * 1.1, (b.w[0] + b.w[1]) / 2, b.w[1], b.w[1] * 0.92];
      return { ...b, S: snake(c, w, b.root ? 24 : Math.max(5, Math.round(b.pts.length * 0.6))), end: w[w.length - 1] };
    });
    // いわに うすく ふぞろいに ひろがって つく ところ。えだは ここから すぐ ばらばらの むきに 立つ（1本の 太い 幹に すると 木に 見える）
    const foot = [[-24, 55], [-21.4, 52.4], [-16.6, 50.4], [-12.6, 47], [-9, 44], [0, 41], [10, 44], [14, 47], [18.4, 50.4], [23.6, 52.4], [26.6, 54.6], [22, 55.6], [16.6, 57.6], [11, 55.8], [5, 57.8], [-1.4, 56.2], [-7, 57.8], [-12.6, 56], [-18, 57.2]];
    // えだの ふちの ひくい もりあがり（とじた ポリプの 入った ところ）: りんかくが でこぼこに なり、つるつるの 木の えだに 見えない
    const rk = seeded(8187);
    const knobs = outs.flatMap(({ S, root }) => S.c.flatMap((c, i) => {
      if (i < (root ? 5 : 1) || rk() < 0.5) return [];
      const e = (rk() < 0.5 ? S.up : S.down)[i];
      const k = 0.8 + rk() * 0.12;
      return [[c[0] + (e[0] - c[0]) * k, c[1] + (e[1] - c[1]) * k, 0.8 + rk() * 0.45]];
    }));
    // ぜんぶの えだを 1つの パスに（1本ずつ ぬるより かるく、重なりも こく ならない）
    const all = (list) => {
      ctx.beginPath();
      for (const o of list) {
        o.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
      }
    };
    const lines = outs.map((o) => o.S.outline);
    const tips = outs.map(({ S, end }) => [...S.c[S.c.length - 1], end * 0.5]);
    // ふちどりを さきに ぜんぶ、つぎに 色を ぜんぶ（つなぎめに 線を 出さない）
    shape(ctx, foot, null, edge, 1.3);
    all(lines);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.3;
    ctx.lineJoin = 'round';
    ctx.stroke();
    dotsAt(ctx, [...tips, ...knobs].map(([x, y, q]) => [x, y, q + 0.65]), edge);
    const base = tone(['#6e0c14', '#8e121a', '#ab1a1e', '#c4281f']);
    shape(ctx, foot, base, null);
    all(lines);
    ctx.fillStyle = base;
    ctx.fill();
    dotsAt(ctx, [...tips, ...knobs], base);
    // のびて いる 先は うすい だいだい〜白（この なかまの 生きた サンゴの しるし。木の えだに ない 色）
    const ends = (n) => outs.map(({ S }) => S.c.slice(-n));
    const e4 = 3.6;
    segsAt(ctx, ends(2), 'rgba(252,150,112,0.5)', e4);
    segsAt(ctx, ends(1).map(([q]) => [q, [q[0] + 0.01, q[1]]]), 'rgba(255,214,190,0.8)', e4 * 0.86);
    // まるみ: 左上に にぶい 光（ガラスの ように 光らせない）。えだごとの ほそい 形を まとめて 1回で ぬる（1本ずつ すけた 線を 重ねると、分かれめに まるい つぎめが 見える）
    const light = (k, w, col) => {
      all(outs.map(({ S }) => {
        const m = S.c.length - 1;
        const step = m > 20 ? 4 : 2; // 光は ゆるく まがるだけなので 点を へらす（重なる 形の 点が 多いと ぬるのが おそい）
        const at = [...Array(Math.ceil(m / step)).keys()].map((i) => i * step).concat(m);
        const L = at.map((i) => { const [x, y] = S.c[i]; const q = Math.hypot(S.up[i][0] - S.down[i][0], S.up[i][1] - S.down[i][1]); return [x - q * k, y - q * k, q * w * (i ? 0.5 : 0.1)]; });
        const n = L.length;
        const side = (v) => L.map(([x, y, q], i) => { const a = L[Math.max(0, i - 1)]; const b = L[Math.min(n - 1, i + 1)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x + ((b[1] - a[1]) / l) * q * v, y - ((b[0] - a[0]) / l) * q * v]; });
        return [...side(1), ...side(-1).reverse()];
      }));
      ctx.fillStyle = col;
      ctx.fill();
    };
    light(0.1, 0.56, tone(['rgba(190,44,40,0)', 'rgba(190,44,40,0.7)', 'rgba(214,58,46,0.8)', 'rgba(236,92,62,0.85)']));
    light(0.17, 0.2, tone(['rgba(236,120,100,0)', 'rgba(236,120,100,0.28)', 'rgba(250,150,120,0.42)', 'rgba(255,176,140,0.5)']));
    // ポリプ: どの えだにも、根もとの 近くから 先まで まんべんなく（先だけに 大きな 星を つけると、うめの 花の 木に 見える）。
    // ほとんどは えだの ふちから 外へ つき出た 横向き: つつの からだ ＋ ひらいた うで ＝ 小さな イソギンチャクの 形（正面の 星ばかりだと ゆきの けっしょうに 見える）。こちらを むいた ものは 8本うで、とじた ものは 赤い こぶ
    const r = seeded(8183);
    const put = [];
    const arms = []; // えだの 上（赤の 上なので ふちは いらない）
    const sideArms = []; // 白い カードの 上に 出る ものだけ ふちを つける（ぜんぶに つけると おそい）
    const stalks = [];
    const mouths = [];
    const shut = [];
    for (let k = 0; k < 2600 && put.length < 116; k++) {
      const b = outs[Math.floor(r() * outs.length)];
      const n = b.S.c.length;
      const i = b.root ? Math.floor((0.24 + r() * 0.76) * n) : Math.floor(r() * n);
      const rim = r() < 0.72;
      const v = rim ? 0.8 : (r() - 0.5) * 0.7;
      const e = (rim && r() < 0.5 ? b.S.down : b.S.up)[i];
      const [cx, cy] = b.S.c[i];
      const [x, y] = [cx + (e[0] - cx) * v, cy + (e[1] - cy) * v];
      if (y > 41 || put.some((p) => Math.hypot(p[0] - x, p[1] - y) < 4.6)) continue;
      put.push([x, y]);
      if (put.length % 5 === 0) { shut.push([cx + (x - cx) * 0.5, cy + (y - cy) * 0.5, 0.75 + r() * 0.35]); continue; }
      const R = 2 + r() * 0.8;
      if (rim) {
        const a = Math.atan2(e[1] - cy, e[0] - cx) + (r() - 0.5) * 0.6;
        const l = 1.3 + r() * 0.7;
        const m = [x + Math.cos(a) * l, y + Math.sin(a) * l];
        stalks.push([[x, y], m]);
        for (let j = 0; j < 7; j++) { // うでは 星の ように ひろく ひらく（せまく つめて 長い くきを つけると、小さな 手や コップに 見える）
          const q = (j - 3) * 0.6 + (r() - 0.5) * 0.16;
          const g = R * (0.94 + r() * 0.24);
          sideArms.push([m, [m[0] + Math.cos(a + q) * g, m[1] + Math.sin(a + q) * g]]);
        }
        continue;
      }
      const rot = r() * 0.8;
      const q = 0.74 + r() * 0.26;
      const turn = (r() - 0.5) * 0.3; // うでの 先の ながれ（そろって つよく まくと かざぐるまに 見える）
      for (let j = 0; j < 8; j++) {
        const a = rot + (j * PI) / 4 + (r() - 0.5) * 0.16;
        const l = R * (0.9 + r() * 0.24);
        arms.push([[x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.5 * q], [x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6 * q], [x + Math.cos(a + turn) * l, y + Math.sin(a + turn) * l * q]]);
      }
      mouths.push([x, y, 0.8]);
    }
    dotsAt(ctx, shut.map(([x, y, q]) => [x + 0.2, y + 0.25, q * 1.15]), 'rgba(76,10,16,0.75)');
    dotsAt(ctx, shut, '#ea6a4c');
    segsAt(ctx, sideArms, 'rgba(104,74,112,0.72)', 0.86, 'butt');
    segsAt(ctx, stalks, 'rgba(104,74,112,0.72)', 1.5);
    segsAt(ctx, stalks, '#f6e8ee', 1.05);
    segsAt(ctx, [...arms, ...sideArms], '#f8f8fd', 0.5, 'butt');
    dotsAt(ctx, mouths, 'rgba(250,250,253,0.98)');
    dotsAt(ctx, mouths.map(([x, y]) => [x, y, 0.32]), 'rgba(196,130,124,0.9)');
  },
};

// 2まいめ: えだの 先を 大きく。
// 近い なかまの 生きた ポリプの 写真で わかる こと: 赤い もりあがりから すきとおった 短い つつが のび、その 先に つつの 2ばいくらいの うでが ちょうど 8本、星の 形に ひらく。1本ずつ 両がわに こまかい えだ（はね）が ならぶ。
// えだの まわりは ぐるりと ポリプで うまる（まばらに 1つずつ 立てると、やしの 木や、手と ゆびに 見える）。
// - 「大きく した ところ」だと わかる ように、左下に 小さな かぶ ぜんたいを おき、まるで かこんだ えだの 先を 大きな まるの 中に 見せる（図鑑の 拡大図の かき方）。
//   えだは まるの ふちで 切れるので、切り口（ソーセージ）や ゆびの 形も 見えない
// - 花や ゆきの けっしょうに 見えない ように: つつの からだと 口を 見せる。うでは つけねが 太く 先が ほそく、先が うしろへ しなう
const LENS = { x: 24, y: 0, r: 61 }; // 大きな まる
const MINI = { x: -65, y: 34, k: 0.28 }; // 小さな かぶ ぜんたい（1まいめと おなじ 枝ぶり）
function miniCoral(ctx) {
  const at = ([x, y]) => [MINI.x + x * MINI.k, MINI.y + y * MINI.k];
  const rock = [[-29, 57], [-27, 53], [4, 49], [29, 53], [34, 56], [21, 62], [-5, 63], [-19, 61]].map(at);
  shape(ctx, rock, '#c4c0b9', '#8d8880', 0.35);
  const groups = [[1, 6.6], [2, 4.7], [3, 4]].map(([g, w]) => [CORAL.filter((b) => b.gen === g).map((b) => [...(b.root || []), ...b.pts.filter((_, i) => i % 3 === 0 || i === b.pts.length - 1)].map(at)), w * MINI.k]);
  const foot = [[-24, 55], [-14, 48], [0, 40], [15, 48], [26, 55], [5, 58]].map(at);
  shape(ctx, foot, '#7a0f17', '#4c0a10', 0.6);
  for (const [l, w] of groups) segsAt(ctx, l, '#4c0a10', w + 0.6);
  const [x, y] = at([0, 50]);
  const c = rgrad(ctx, x, y, 100 * MINI.k, ['#7a0f17', '#9c161c', '#b8221f', '#d23a28']);
  for (const [l, w] of groups) segsAt(ctx, l, c, w);
}
function coralCloseUp(ctx) {
  miniCoral(ctx);
  // かこみの 小さな まると、大きな まるへの 2本の 線
  const ring = '#8f98a6';
  const [sx, sy, sr] = [MINI.x + 60 * MINI.k, MINI.y - 21 * MINI.k, 5];
  const lens = ell(LENS.x, LENS.y, LENS.r, LENS.r, 64);
  segsAt(ctx, [[[sx - 1.6, sy - sr + 0.2], [LENS.x - 53, LENS.y - 30]], [[sx + 1.6, sy + sr - 0.2], [LENS.x - 41, LENS.y + 45]]], ring, 0.7);
  within(ctx, lens, () => coralLens(ctx));
  ctx.beginPath();
  ctx.arc(sx, sy, sr, 0, PI * 2);
  ctx.strokeStyle = '#5f6875';
  ctx.lineWidth = 0.9;
  ctx.stroke();
  shape(ctx, lens, null, ring, 1.3);
}
function coralLens(ctx) {
  const edge = '#5a0c12';
  const r = seeded(8188);
  // えだ [芯, 太さ, 点の 数]。うしろの ものから 描く
  const TWIGS = [
    [[[34, 24], [49, 3], [61, -20], [69.6, -40], [73.5, -53]], [19, 18.4, 17.6, 17, 17], 36], // まるの すぐ 外で おわる（はこから はみ出さない ように）
    [[[60.4, 57.5], [50, 43], [30, 18], [10, -4], [-6, -23]], [27, 26, 24.6, 22, 17], 52],
  ].map(([c, w, n]) => {
    const S = snake(c, w, n);
    const e = S.c[n - 1];
    const q = S.c[n - 4];
    const a = Math.atan2(e[1] - q[1], e[0] - q[0]);
    const R = w[w.length - 1] / 2;
    const cap = Array.from({ length: 9 }, (_, i) => { const b = a - PI / 2 + ((i + 1) / 10) * PI; return [e[0] + Math.cos(b) * R, e[1] + Math.sin(b) * R]; });
    return { S, o: [...S.up, ...cap, ...S.down.slice().reverse()] };
  });
  for (const { o } of TWIGS) shape(ctx, o, null, edge, 1.5);
  for (const { o, S } of TWIGS) {
    const m = Math.floor(S.c.length / 2);
    const [u, d] = [S.up[m], S.down[m]];
    const lit = u[0] + u[1] < d[0] + d[1] ? [u, d] : [d, u];
    shape(ctx, o, lgrad(ctx, ...lit[0], ...lit[1], ['#c8322a', '#e4553e', '#d23a2e', '#b2201f', '#74101a']), null);
    within(ctx, o, () => {
      // たてに はしる ごく 浅い すじと、ざらざらの つぶ（つるつるだと ソーセージに 見える）
      const lines = [-0.62, -0.2, 0.24, 0.66].map((v) => S.c.map(([x, y], i) => { const e = v < 0 ? S.down[i] : S.up[i]; const k = Math.abs(v) + Math.sin(i * 0.3 + v * 9) * 0.09; return [x + (e[0] - x) * k, y + (e[1] - y) * k]; }));
      segsAt(ctx, lines, 'rgba(80,8,16,0.15)', 1.1);
      for (const col of ['rgba(255,176,146,0.36)', 'rgba(70,6,14,0.3)']) dotsAt(ctx, Array.from({ length: 46 }, () => { const i = Math.floor(r() * S.c.length); const e = r() < 0.5 ? S.up[i] : S.down[i]; const k = r() * 0.94; return [S.c[i][0] + (e[0] - S.c[i][0]) * k, S.c[i][1] + (e[1] - S.c[i][1]) * k, 0.3 + r() * 0.4]; }), col);
    });
  }
  // とじた ポリプ（赤い 小さな もりあがり。先に 8つの きれめ）
  const SHUT = [[25, 23, 3.2], [51, 53, 3.4], [0, -21, 3], [21, -2.6, 2.8], [45, 16, 2.8], [69, -38, 2.8], [54, 34, 2.8]];
  dotsAt(ctx, SHUT.map(([x, y, q]) => [x + 0.7, y + 1, q + 0.7]), 'rgba(70,6,14,0.3)');
  for (const [x, y, q] of SHUT) {
    shape(ctx, ell(x, y, q, q * 0.92, 18), rgrad(ctx, x - q * 0.35, y - q * 0.4, q * 1.5, ['#f0745a', '#c42a26', '#7c121a']), edge, 0.4);
    segsAt(ctx, Array.from({ length: 8 }, (_, i) => { const a = (i * PI) / 4 + 0.3; return [[x + Math.cos(a) * q * 0.12, y + Math.sin(a) * q * 0.12], [x + Math.cos(a) * q * 0.55, y + Math.sin(a) * q * 0.5]]; }), 'rgba(70,6,14,0.6)', 0.42);
  }
  // ひらいた ポリプ [ねもと x, y, つつの むき（度）, つつの 長さ, うでの 長さ, こちらへの かたむき（度。0 ＝ まよこ、90 ＝ 正面）, まわり, ひらき方（1 ＝ ひらききる、小さいほど コップの 形）]
  // つつの 向き・ひらき方は 1つずつ かえる
  const POLYPS = [
    [57.4, 5.6, 30, 7, 13, 38, 0.2, 0.96], [55, -35, 212, 8, 13.4, 36, 0.1, 1], [39, -5, 222, 7, 12.6, 40, 0.3, 0.9],
    [59.4, 37, -14, 6, 12, 42, 0.3, 0.94], [39.4, 47, 148, 9, 14.4, 34, 0.24, 1], [18.4, 24, 136, 9, 15, 32, 0.1, 0.96], [0, 2.6, 150, 9, 15, 34, 0.36, 1],
    [18.4, -11, -48, 8, 13.6, 36, 0.12, 0.92], [-11.6, -15, 176, 8, 14, 36, 0.3, 0.96], [2.4, -28, 306, 8, 14, 34, 0.2, 1], [-9.4, -29, 236, 8, 14, 38, 0.05, 1],
    [41, 31, 250, 4, 14, 66, 0.3, 1.06], [11, -5, 210, 4, 13.6, 70, 0.12, 1.04], [63, -19, 300, 4, 12.6, 68, 0.2, 1],
  ];
  const line = '#8a8fb0';
  for (const [bx, by, deg, len, L, tip, rot, open] of POLYPS) {
    const a = (deg * PI) / 180;
    const [ax, ay] = [Math.cos(a), Math.sin(a)];
    const st = Math.sin((tip * PI) / 180);
    const ct = Math.cos((tip * PI) / 180);
    const [mx, my] = [bx + ax * len, by + ay * len];
    // 立体の 点（q ＝ じくからの はなれ、f ＝ まわりの 角度、z ＝ つつの 先への 高さ）を 絵に うつす。f が 0〜π の うでは むこうがわ
    const P = (q, f, z) => { const h = z * ct + q * Math.sin(f) * st; return [mx + ax * h - ay * q * Math.cos(f), my + ay * h + ax * q * Math.cos(f)]; };
    const arms = [];
    const swirl = tip > 50 ? 0.42 : 0; // こちらを むいた ものは うでを おなじ むきに ながす（まっすぐだと ゆきの けっしょうに 見える）
    for (let i = 0; i < 8; i++) {
      const f0 = rot + (i * PI) / 4 + (r() - 0.5) * 0.12;
      const bend = swirl + (r() - 0.5) * 0.3;
      const l = L * (0.92 + r() * 0.16);
      const droop = 0.3 + r() * 0.24;
      const at = (t, side = 0, out = 0) => { // うでの 中の 点。まず 上へ ひらき、先は うしろへ しなう
        const f = f0 + bend * t * t;
        const q = 2 + l * open * (0.42 * t + 0.5 * t * t);
        const z = l * ((1.32 - open * 0.42) * t - droop * open * t * t);
        return P(Math.hypot(q + out, side), f + Math.atan2(side, q + out), z);
      };
      const w = (t) => 1.25 * (1 - t * 0.68); // つけねが 太い（ほそい 線だけだと やしの はに 見える）
      const T = [0, 0.16, 0.34, 0.52, 0.7, 0.86, 1];
      const pinn = [];
      for (let j = 0; j < 6; j++) {
        const t = 0.22 + (j / 5) * 0.72;
        const n = 2.1 * Math.sin(PI * Math.min(0.94, 0.3 + t * 0.58));
        for (const s of [-1, 1]) pinn.push([at(t), at(t, s * n, n * 0.46)]);
      }
      arms.push({ far: Math.sin(f0) > 0.02, o: [...T.map((t) => at(t, -w(t))), at(1, 0, 0.8), ...T.slice().reverse().map((t) => at(t, w(t)))], pinn });
    }
    const draw = (list) => {
      if (!list.length) return;
      const pinn = list.flatMap((q) => q.pinn);
      const path = () => {
        ctx.beginPath();
        for (const { o } of list) { o.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); }
      };
      segsAt(ctx, pinn, line, 0.95, 'butt');
      path();
      ctx.lineWidth = 0.9;
      ctx.stroke();
      segsAt(ctx, pinn, '#f4f3f9', 0.5, 'butt');
      path();
      ctx.fillStyle = '#efedf7'; // すけた うすい あおむらさき（白だと カードに とけて りんかくだけに 見える）
      ctx.fill();
    };
    // ねもとの 赤い もりあがり → むこうの うで → つつ → 口の まわり → てまえの うで
    shape(ctx, ell(bx - ax * 0.6, by - ay * 0.6, 4.6, 3.7, 18, a + PI / 2), rgrad(ctx, bx - 1.4, by - 1.4, 6, ['#ec6a50', '#c02823', '#84141c']), 'rgba(90,12,18,0.8)', 0.45);
    draw(arms.filter((q) => q.far));
    const B = (u, v) => [bx + ax * u - ay * v, by + ay * u + ax * v];
    const body = [B(-0.8, -2.2), B(1.6, -2.7), B(len * 0.5, -2.3), B(len * 0.82, -2.6), B(len + 0.4, -3.2), B(len + 1.3 * ct, 0), B(len + 0.4, 3.2), B(len * 0.82, 2.6), B(len * 0.5, 2.3), B(1.6, 2.7), B(-0.8, 2.2), B(-1.6, 0)];
    if (len > 5) {
      shape(ctx, body, lgrad(ctx, ...B(0, 0), ...B(len, 0), ['rgba(244,196,196,0.96)', 'rgba(240,226,234,0.95)', 'rgba(246,244,250,0.96)']), line, 0.55);
      // すきとおった つつの 中（白い すじ ＝ のど、両わきの かげ）。はみ出さない 長さなので 切りぬき（within）は 使わない（14こ ぶんで おそく なる）
      segsAt(ctx, [[B(1.6, 0), B(len, 0)]], 'rgba(255,255,255,0.95)', 1.5);
      segsAt(ctx, [-1, 1].map((v) => [B(0.6, v * 1.35), B(len * 0.5, v * 1.2), B(len, v * 1.6)]), 'rgba(140,130,166,0.42)', 0.45, 'butt');
    }
    const [ox, oy] = P(0, 0, 0.6);
    shape(ctx, ell(ox, oy, 3.1, Math.max(1.3, 3.1 * st), 18, a + PI / 2), rgrad(ctx, ox - 0.8, oy - 0.8, 4, ['#ffffff', '#efe9f0', '#cdc9da']), line, 0.42);
    shape(ctx, ell(ox, oy, 1.4, 0.62, 12, a + PI / 2), '#c88a86', 'rgba(130,70,74,0.7)', 0.24);
    draw(arms.filter((q) => !q.far));
  }
}

export const SPECIES = {
  grenadier,
  whiskerSnailfish,
  ghostSquid,
  bobtailSquid,
  slitShell,
  japaneseIsopod,
  chestnutKingCrab,
  scampi,
  redLanternJelly,
  redCoral,
};

// 見分けポイントの 印の 場所（i18n/zukan/deep.js の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  grenadier: [[-84, 0.6], [93, -4.4], [-66.6, -4.4], [-66.6, 10.6]],
  whiskerSnailfish: [[-68, 32], [-36, -21], [-60, 4], [30, -29]],
  ghostSquid: [[-60, 8], [-49, 44], [30, -18], [62.4, -24]],
  bobtailSquid: [[60, 4], [-20, -22], [34, -30], [-56, 8]],
  slitShell: [[2.6, 74, 1], [13.6, 42.6], [3.6, 14.2, -1], [30.6, 58]],
  japaneseIsopod: [[66, 0], [-22, 20, -1], [-2, -10], [-63.6, -12]],
  chestnutKingCrab: [[-34, -57], [-63, 13], [8, 18], [25, -56]],
  scampi: [[-46, -27.6], [78, 16], [47.6, -4.2]],
  redLanternJelly: [[-8, -18], [-23, -40], [-32.4, 40], [18.5, -51.3]],
  redCoral: [[40, 31.4], [53.8, -33.4], [-64, -14.6], null],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// ---------- 2まいめの 絵（詳細ページだけ。のこりの しるし も 見える） ----------
// ちぢんだ ときは しょくしゅを よこへ ひろげる（外へ 出て、ゆるい 弓なりに たれる。長さ・ゆれは ばらばら）。
// ガラスの おおいや びんに 見えない ように、かさの 白い てりを よわく し、しょくしゅを 長く して クラゲが 先に 読める ように する。
// ウミグモは 描かない（しるしは 1まいめに ある。ここでは ちぢんだ うちがわを 主役に する）
redLanternJelly.alt = {
  box: [-73, -64, 91, 70],
  draw(ctx) {
    const LEN = [76, 64, 80, 52, 62, 44, 54, 40, 58, 50, 70, 62, 74, 56, 46, 40, 38, 42, 48, 60, 66];
    lanternJelly(ctx, foldedBag, rljTents((c, i) => ({
      L: LEN[i], a0: 90 - 96 * Math.sign(c) * Math.abs(c) ** 1.2, a1: 84 - 34 * c + (i % 3) * 5, turn: 0.9,
      wav: 10 + (i % 4) * 5, ph: i * 1.9, curl: [0, 700, -400, 0, -900, 400, 0, 900, 0, -700, 0, 500, -600][i % 13],
    })), 0.5);
  },
  marks: [[0, -6, -30], [1, -25, -4]],
};

// ポリプを 大きく 見た ところ（小さな かぶ ぜんたい ＋ まるの 中の 拡大）
redCoral.alt = {
  box: [-90, -65, 87, 65],
  draw: coralCloseUp,
  marks: [[0, 45.7, 46.7], [1, 67.8, -20.5], [3, 74.6, 9.8]],
};
