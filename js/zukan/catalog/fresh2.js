// catalog/fresh2.js — たんすいの ずかん画 その1（v0.23.0）: サケ・アユの なかま 7種と ほっそりした コイの なかま・メダカ 3種。
// なかま（GROUPS）と タブ（ORDERS）は fresh.js。registry.js が fresh.js〜fresh4.js を 1つに まとめる。
// 描き方は うみの さかな（sea.js の fish）と 同じ 部品。サケ（sea.js の salmon）の 指定を もとに、種類ごとの 比率（体高・あたま・口・ひれの 位置と 形）を 数字で かえる。
// きまり: 同じ もとから 組んでも 同じ 形に しない（v0.22.3 の 反省）。からだの 比率を 資料の 数字で 種類ごとに 決め、もようは 数・位置まで その 種類の ものに する。
// 真横・左むき。口は とじる。もよう（点・パーマーク）は 大きさと 間を すこし ふぞろいに（はしごに しない）。

import {
  PI, ell, shape, stroke, disc, within, vgrad, seeded, sprinkle,
} from '../draw.js';
import { fish } from './sea.js';

// ---------- 部品（この ファイルだけ） ----------

// さかなの からだの りんかくを 比率から 作る。
// P = { xs（口先の x）, xt（おの つけねの x）, sy（口先の y）, dTop（せなかの 高さ）, dBot（おなかの ふかさ）, pkT / pkB（いちばん 高い・ふかい ところ 0〜1）,
//       ped（おの つけねの 太さの 半分）, eT / eB（口先の まるさ。小さいほど まるく 立ち上がる）, eTail（うしろの すぼまり方）, jaw（口先の 上下の すきま）, xg（えらぶたの うしろの x） }
function frame(P) {
  const L = P.xt - P.xs;
  const side = (d, pk, e, y0) => (x) => {
    const t = Math.max(0, Math.min(1, (x - P.xs) / L));
    const pr = P.ped / d;
    if (t < pk) {
      const f = Math.pow(Math.sin((PI / 2) * (t / pk)), e);
      return y0 * (1 - f) + d * f;
    }
    const u = (t - pk) / (1 - pk);
    return d * (pr + (1 - pr) * Math.pow(Math.cos((PI / 2) * u), P.eTail ?? 1.5));
  };
  const topF = side(P.dTop, P.pkT ?? 0.38, P.eT ?? 0.7, -P.sy);
  const botF = side(P.dBot, P.pkB ?? 0.36, P.eB ?? 0.75, P.sy + (P.jaw ?? 2.2));
  const topY = (x) => -topF(x);
  const botY = (x) => botF(x);
  const N = 14;
  const xs = [];
  for (let i = 0; i <= N; i++) {
    // 口先の ほうを こまかく
    const t = Math.pow(i / N, 1.5);
    xs.push(P.xs + L * t);
  }
  const top = xs.map((x) => [x, topY(x)]);
  const bot = xs.map((x) => [x, botY(x)]).reverse();
  const body = [...top, ...bot];
  const xg = P.xg;
  const gy0 = topY(xg);
  const gy1 = botY(xg - 2);
  const gill = [[xg - 1, gy0 + 0.4], [xg + (P.gillBulge ?? 4), gy0 + (gy1 - gy0) * 0.36], [xg + (P.gillBulge ?? 4) * 0.6, gy0 + (gy1 - gy0) * 0.72], [xg - 2, gy1 - 0.4]];
  const head = [...top.filter(([x]) => x < xg - 1), [xg - 1, gy0], gill[1], gill[2], [xg - 2, gy1], ...bot.filter(([x]) => x < xg - 2)];
  const preop = [[xg - 6, gy0 + (gy1 - gy0) * 0.2], [xg - 3.4, gy0 + (gy1 - gy0) * 0.52], [xg - 5.4, gy0 + (gy1 - gy0) * 0.86]];
  return { body, head, gill, preop, topY, botY };
}

// せびれ・しりびれ（つけね x0〜x1、高さ h。dir = -1 せなか / 1 おなか）。lean = 先が うしろへ たおれる 量、back = うしろの 角の 高さの 比
function ridgeFin(F, dir, x0, x1, h, { lean = 3, back = 0.45, n = 12, branch = true, tone = null, ray = null, round = 0, front = 1 } = {}) {
  const Y = dir < 0 ? F.topY : F.botY;
  const y0 = Y(x0) - dir * 0.6;
  const y1 = Y(x1) - dir * 0.6;
  const a = [x0, y0];
  const b = [x0 + lean, y0 + dir * h * front, round ? 0 : 1];
  const c = [x1 + lean * 0.8, y1 + dir * h * back];
  const d = [x1 + 1.6, y1 + dir * 1.2];
  const pts = round ? [a, [x0 + lean * 0.4, y0 + dir * h * 0.7], b, [(x0 + x1) / 2 + lean, (y0 + y1) / 2 + dir * h * (0.5 + back * 0.5)], c, d, [x1, y1]] : [a, b, c, d, [x1, y1]];
  return { pts, base: [a, [x1, y1]], tip: [[b[0], b[1]], [c[0], c[1]], [d[0], d[1]]], n, branch, tone, ray };
}

// おびれ（つけねの x、ped = つけねの 半分の 太さ、len = 長さ、span = 上下の ひろがり、fork = 切れこみ）
function tailFin(xb, ped, len, span, fork, { n = 21, ray = null, tone = null, round = 0 } = {}) {
  const pts = round
    ? [[xb - 2, -ped], [xb + len * 0.5, -span * 0.9], [xb + len * 0.9, -span * 0.6], [xb + len, 0], [xb + len * 0.9, span * 0.6], [xb + len * 0.5, span * 0.9], [xb - 2, ped]]
    : [[xb - 2, -ped - 0.2], [xb + len * 0.45, -span * 0.62], [xb + len, -span, 1], [xb + len - fork * 0.25, -span * 0.42], [xb + len - fork, 0], [xb + len - fork * 0.25, span * 0.42], [xb + len, span, 1], [xb + len * 0.45, span * 0.62], [xb - 2, ped + 0.2]];
  return { pts, base: [[xb, -ped], [xb + 2, 0], [xb, ped]], tip: round ? [[xb + len * 0.8, -span * 0.75], [xb + len, 0], [xb + len * 0.8, span * 0.75]] : [[xb + len, -span + 1], [xb + len - fork, 0], [xb + len, span - 1]], n, ray, tone };
}

// あぶらびれ（サケ・アユの なかまの しるし。すじの ない 小さな にくの ひれ）
function adipose(F, x, tone, s = 1) {
  const y = F.topY(x) + 0.5;
  return { pts: [[x, y], [x + 3.6 * s, y - 5.4 * s, 1], [x + 8.2 * s, y - 3.6 * s], [x + 7 * s, y + 1.2]], tone };
}

// はらびれ・むなびれ（つけね (x, y) から うしろ下へ のびる 小さな ひれ）
function paddle(x, y, len, w, ang, { n = 8, tone = null, ray = null } = {}) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const P = (u, v) => [x + c * u - s * v, y + s * u + c * v];
  return { pts: [P(0, -w * 0.35), P(len * 0.55, -w * 0.5), [...P(len, -w * 0.15), 1], P(len * 0.8, w * 0.5), P(0, w * 0.35)], base: [P(0, -w * 0.35), P(0, w * 0.35)], tip: [P(len, -w * 0.2), P(len * 0.8, w * 0.5)], n, tone, ray };
}

// ふぞろいな だえんの 列（パーマーク）。xs = まんなかの x の 列
function parr(c, xs, y, rx, ry, color, seed) {
  const r = seeded(seed);
  for (const x of xs) {
    const jx = x + (r() - 0.5) * rx * 0.5;
    const jy = y + (r() - 0.5) * ry * 0.3;
    shape(c, ell(jx, jy, rx * (0.8 + r() * 0.4), ry * (0.82 + r() * 0.36), 16, (r() - 0.5) * 0.25), color, null);
  }
}

// ふぞろいな 点（大きさ r0〜r1）を はんい [x0, x1] × [yA(x), yB(x)] に ちらす
function dots(c, n, x0, x1, yA, yB, r0, r1, color, seed, edge = null) {
  const r = seeded(seed);
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0);
    const a = yA(x);
    const b = yB(x);
    const y = a + r() * (b - a);
    disc(c, x, y, r0 + r() * (r1 - r0), color, edge, 0.25);
  }
}

// サケの なかまの 共通の 組み立て（比率 P と 色・もようを うけて fish に わたす）
function troutSpec(P, C) {
  const F = frame(P);
  const xm = P.mouthX; // 口の おわり
  const my = P.sy + (P.jaw ?? 2.2) * 0.5;
  const mEnd = [xm, my + (P.mouthDrop ?? 5)];
  const k = (t) => [P.xs + (xm - P.xs) * t, my + (mEnd[1] - my) * Math.pow(t, 0.8)];
  const mouth = [[P.xs + 0.2, my + 0.4], k(0.35), k(0.7), mEnd];
  const maxilla = [[P.xs + 0.8, my - 0.4], k(0.4).map((v, i) => v - (i ? 2.2 : 0)), [mEnd[0] - 1, mEnd[1] - 2.4], [mEnd[0] + 0.6, mEnd[1] - 0.6], [mEnd[0] - 1, mEnd[1] + 0.2], k(0.6), k(0.25)];
  return {
    F,
    spec: {
      edge: C.edge,
      finTone: C.fin,
      body: F.body,
      stops: C.stops,
      head: F.head,
      gill: F.gill,
      preop: F.preop,
      mouth,
      maxilla,
      maxillaColor: C.maxilla ?? 'rgba(214,222,226,0.45)',
      nostril: [P.xs + (P.eyeX - P.xs) * 0.45, F.topY(P.xs + (P.eyeX - P.xs) * 0.45) + 2.6],
      eye: [P.eyeX, P.eyeY, P.eyeR, { iris: C.iris ?? '#d8d2ae', pupilR: 0.52 }],
      lateral: [[P.xg + 3, 0.2], [(P.xg + P.xt) / 2, 0.8], [P.xt, 0.2]],
      shine: [[P.xg + 2, -P.dTop * 0.42], [(P.xs + P.xt) / 2, -P.dTop * 0.62], [P.xt - 6, -P.ped * 0.6]],
    },
  };
}

// ---------- ヤマメ ----------
// 資料の 数字: 20〜30cm。体高は 体長の 1/4、あたまは 1/4。口は 目の うしろの ふちの 下まで。目は 大きめ。せびれは まんなか、あぶらびれ、おびれは 浅く 切れこむ。
// 色: せなかは オリーブ色に 小さな くろい 点（せなかだけ）。わきに 青みがかった はい色の 大きな だえんの パーマークが 7〜10こ。その 上に 小さな こい まだらの 列。
// わきばらは ぎん色で うすい もも色の すじ。おなかは 白。あかい 点は ない（アマゴとの ちがい）
const YAMAME_P = { xs: -74, xt: 60, sy: 1, dTop: 17, dBot: 18, pkT: 0.4, pkB: 0.38, ped: 6.4, eT: 0.62, eB: 0.7, xg: -42, mouthX: -55, mouthDrop: 3.4, eyeX: -60.4, eyeY: -3.2, eyeR: 3 };
function yamameLike(ctx, red) {
  const P = YAMAME_P;
  const C = { edge: '#1e2a24', fin: ['#c8c8a8', '#8a9078', '#4a5244'], stops: ['#3c4a34', '#566848', '#7c8e6e', '#b8c4b8', '#dfe4e2', '#f4f4ee', '#fbfbf6'] };
  const { F, spec } = troutSpec(P, C);
  const ray = 'rgba(40,50,40,0.4)';
  const pale = ['#f2efe2', '#d8d2bc', '#9a9682'];
  fish(ctx, {
    ...spec,
    back: [
      tailFin(P.xt, P.ped, 19, 18, 5.4, { ray }),
      ridgeFin(F, -1, -14, 9, 13.6, { lean: 3, back: 0.5, n: 12, ray }),
      adipose(F, 36, ['#b0b494', '#6e7660', '#3c4436']),
      ridgeFin(F, 1, 24, 40, 11, { lean: 2.4, back: 0.35, n: 11, ray, tone: pale }),
      paddle(-4, F.botY(-4) - 0.6, 11, 7, 0.9, { tone: pale, ray }),
    ],
    pattern(c) {
      // わきばらの うすい もも色の すじ
      stroke(c, [[-40, 1], [0, 2], [58, 0.6]], 'rgba(226,150,150,0.3)', 5);
      // パーマーク（大きな だえん 9こ。青みの はい色）
      parr(c, [-34, -23.4, -12.6, -2, 8.6, 19, 29.4, 39.6, 49.4], 0.6, 3.5, 7.4, 'rgba(74,98,118,0.62)', 2301);
      // その 上の 小さな まだらの 列
      parr(c, [-38, -28, -18, -7.4, 3, 13.6, 24, 34.4, 44.6, 54], -9.4, 2, 2.6, 'rgba(60,78,74,0.5)', 2302);
      if (red) {
        // アマゴの しるし: パーマークの あいだと 上に ちらばる 小さな あかい 点（おの つけねの 前まで）
        dots(c, 26, -40, 44, () => -8, () => 5.6, 0.75, 1.1, '#e0402c', 2303, 'rgba(120,20,10,0.5)');
      }
    },
    scales: { size: 1.9, color: 'rgba(30,44,36,0.18)', light: 'rgba(255,255,255,0.26)', box: [-40, -18, 60, 19] },
    over(c) {
      // せなかの 小さな くろい 点（せなかだけ）
      dots(c, 46, -44, 56, (x) => F.topY(x) + 1.6, (x) => F.topY(x) * 0.45, 0.45, 0.8, 'rgba(14,20,14,0.8)', 2304);
    },
    headDetail(c) {
      stroke(c, [[-73, 0], [-64, -6.6], [-46, -13]], 'rgba(30,40,26,0.45)', 5);
      shape(c, ell(-50, 3, 6, 5, 14), 'rgba(240,244,240,0.4)', null);
    },
    front: [paddle(-39, 9.6, 15, 7.4, 0.5, { tone: pale, ray, n: 9 })],
  });
}
const yamame = {
  group: 'salmon', level: 2, similar: ['amago', 'rainbowTrout', 'iwana'],
  box: [-76, -32, 81, 27],
  draw(ctx) { yamameLike(ctx, false); },
};

// ---------- アマゴ ----------
// 資料の 数字: 20〜25cm。形と ひれは ヤマメと 同じ。パーマーク 7〜11こに、あかい 小さな 点（ひとみ くらいの 大きさ）が 側線の まわりと 上に ちらばる（おの つけねの 前まで）。せなかに くろい 点
const amago = {
  group: 'salmon', level: 3, similar: ['yamame', 'dollyVarden', 'rainbowTrout'],
  box: [-76, -32, 81, 27],
  draw(ctx) { yamameLike(ctx, true); },
};

// ---------- ニジマス ----------
// 資料の 数字: ふつう 40cm。ヤマメより 体高が あり（1/4 より すこし 高い）、口先は まるく、口は ヤマメより 小さい。おびれは ほぼ まっすぐ〜浅い 切れこみ。
// 色: せなかは オリーブみどり、わきは ぎん色、おなかは 白。側線に そって あかむらさき〜にじ色の 帯。えらぶたも もも色。
// 小さな くろい 点が からだ ぜんたい（おなかを のぞく）と せびれ・あぶらびれ・おびれに たくさん。おとなに パーマークは ない
const RAINBOW_P = { xs: -72, xt: 60, sy: 1.6, dTop: 19.6, dBot: 20.6, pkT: 0.4, pkB: 0.4, ped: 7.6, eT: 0.5, eB: 0.56, xg: -43, mouthX: -58, mouthDrop: 2.8, eyeX: -60.6, eyeY: -3.6, eyeR: 2.7 };
const rainbowTrout = {
  group: 'salmon', level: 1, similar: ['yamame', 'ito', 'amago'],
  box: [-74, -36, 82, 30],
  draw(ctx) {
    const P = RAINBOW_P;
    const C = { edge: '#1c2a26', fin: ['#b8c2a4', '#7c8a70', '#465044'], stops: ['#2e4a3a', '#48684e', '#7c9a80', '#bccac4', '#e2e8e6', '#f6f6f2', '#fcfcf8'] };
    const { F, spec } = troutSpec(P, C);
    const ray = 'rgba(36,50,40,0.4)';
    const pale = ['#f0ece0', '#d4cfbc', '#98947e'];
    const tail = tailFin(P.xt, P.ped, 19, 19, 2.6, { ray });
    const dorsal = ridgeFin(F, -1, -13, 10, 13, { lean: 3, back: 0.56, n: 12, ray });
    const adi = adipose(F, 37, ['#aab498', '#6c7a62', '#3a4638']);
    fish(ctx, {
      ...spec,
      back: [tail, dorsal, adi, ridgeFin(F, 1, 24, 41, 11.4, { lean: 2.4, back: 0.4, n: 11, ray, tone: pale }), paddle(-3, F.botY(-3) - 0.6, 11, 7, 0.9, { tone: pale, ray })],
      pattern(c) {
        // にじ色の 帯（あかむらさき。まんなかが こく ふちは とける）
        for (const [w, a] of [[11, 0.16], [7.6, 0.3], [4.4, 0.42]]) stroke(c, [[-44, 0.6], [-10, 1.6], [26, 1.2], [60, 0.2]], `rgba(214,84,124,${a})`, w);
      },
      scales: { size: 1.9, color: 'rgba(26,44,36,0.18)', light: 'rgba(255,255,255,0.26)', box: [-41, -21, 60, 22] },
      over(c) {
        // くろい 点: せなか〜わき（おなかは なし）
        dots(c, 150, -44, 58, (x) => F.topY(x) + 1.4, (x) => F.botY(x) * 0.34, 0.5, 0.95, 'rgba(12,18,14,0.82)', 2311);
      },
      headDetail(c) {
        stroke(c, [[-71, 0], [-62, -8], [-46, -15]], 'rgba(26,44,32,0.45)', 5);
        shape(c, ell(-50.6, 2.4, 6.6, 6, 14), 'rgba(226,110,140,0.4)', null); // えらぶたの もも色
        dots(c, 12, -66, -47, () => -12, () => -3, 0.4, 0.7, 'rgba(12,18,14,0.75)', 2312);
      },
      front: [paddle(-40, 11, 15, 7.4, 0.5, { tone: pale, ray, n: 9 })],
      after(c) {
        // ひれの くろい 点（せびれ・あぶらびれ・おびれ）
        within(c, dorsal.pts, () => dots(c, 20, -12, 14, () => -34, () => -19, 0.5, 0.85, 'rgba(12,18,14,0.8)', 2313));
        within(c, adi.pts, () => dots(c, 4, 38, 45, () => -15, () => -9, 0.45, 0.7, 'rgba(12,18,14,0.8)', 2314));
        within(c, tail.pts, () => dots(c, 46, 60, 80, () => -19, () => 19, 0.5, 0.9, 'rgba(12,18,14,0.8)', 2315));
      },
    });
  },
};

// ---------- イワナ（ニッコウイワナ） ----------
// 資料の 数字: 20〜30cm。ヤマメより 長く つつ形（体高 1/5）。あたまは 大きく やや 平たい（1/4）。口は 大きく 目の うしろを こえる。おびれは ほぼ まっすぐ。うろこは とても 細かい。
// 色: せなかは こい オリーブちゃ色に 小さな 白い 点（あたまにも）。わきの 下の ほうは すこし 大きな うすい きいろ〜うすオレンジの 点。おなかは きいろっぽい 白。
// はらびれ・しりびれの 前の ふちが 白い。くろい 点は ない
const IWANA_P = { xs: -78, xt: 62, sy: 1.6, dTop: 15.4, dBot: 17, pkT: 0.34, pkB: 0.34, ped: 6.2, eT: 0.55, eB: 0.6, eTail: 1.5, xg: -42, mouthX: -53, mouthDrop: 4, eyeX: -63.6, eyeY: -3, eyeR: 2.5 };
function charSpec(P, C, ray) {
  const { F, spec } = troutSpec(P, C);
  return { F, spec, ray };
}
const iwana = {
  group: 'salmon', level: 2, similar: ['dollyVarden', 'yamame', 'ito'],
  box: [-80, -27, 82, 25],
  draw(ctx) {
    const P = IWANA_P;
    const C = { edge: '#241e14', fin: ['#a89c78', '#70664c', '#40382a'], stops: ['#3a3824', '#544e32', '#766c48', '#a89a70', '#d6c89c', '#efe4c4', '#f8f0dc'], iris: '#d8c890' };
    const { F, spec } = troutSpec(P, C);
    const ray = 'rgba(50,40,24,0.4)';
    const low = ['#e8c890', '#c89858', '#8a6434'];
    const anal = ridgeFin(F, 1, 25, 41, 10.4, { lean: 2.2, back: 0.4, n: 11, ray, tone: low });
    const pelvic = paddle(-2, F.botY(-2) - 0.6, 11, 7, 0.9, { tone: low, ray });
    const pect = paddle(-39, 9, 15, 7, 0.5, { tone: low, ray, n: 9 });
    fish(ctx, {
      ...spec,
      back: [tailFin(P.xt, P.ped, 18, 16.6, 2, { ray }), ridgeFin(F, -1, -12, 8, 11.6, { lean: 3, back: 0.56, n: 12, ray }), adipose(F, 38, ['#948a68', '#625a40', '#383224'], 0.9), anal, pelvic],
      scales: { size: 1.8, color: 'rgba(30,24,12,0.12)', light: 'rgba(255,255,255,0.14)', box: [-40, -15, 62, 16] },
      over(c) {
        // せなかの 小さな 白い 点
        dots(c, 70, -46, 58, (x) => F.topY(x) + 1.6, (x) => -1.6, 0.6, 1, 'rgba(244,240,222,0.92)', 2321);
        // わきの 下の ほうの すこし 大きな うすい きいろ〜うすオレンジの 点
        dots(c, 34, -40, 56, () => -0.6, (x) => F.botY(x) * 0.62, 1, 1.5, 'rgba(250,220,150,0.92)', 2322);
      },
      headDetail(c) {
        stroke(c, [[-77, 0.6], [-66, -6], [-46, -11.6]], 'rgba(30,26,12,0.42)', 5);
        dots(c, 16, -70, -46, () => -9, () => 0, 0.5, 0.8, 'rgba(240,234,212,0.85)', 2323);
      },
      front: [pect],
      after(c) {
        // はらびれ・しりびれ・むなびれの 前の ふちが 白い
        for (const f of [anal, pelvic, pect]) stroke(c, [f.pts[0], f.pts[1], f.pts[2]].map((p) => [p[0], p[1]]), 'rgba(252,250,244,0.95)', 1.3);
      },
    });
  },
};

// ---------- オショロコマ ----------
// 資料の 数字: 15〜25cm。イワナに にるが すこし 体高が あり ずんぐり、あたまと 口は 小さい。
// 色: せなかは オリーブちゃ色に 小さな うすい 点。細い パーマーク 8〜12こが おとなにも のこる。わきに 小さな あかい 点。おなかと 下の ひれは オレンジ〜あか。下の ひれの 前の ふちは 白
const DOLLY_P = { xs: -66, xt: 56, sy: 1.6, dTop: 17, dBot: 18.6, pkT: 0.42, pkB: 0.42, ped: 7, eT: 0.52, eB: 0.56, xg: -42, mouthX: -54.6, mouthDrop: 3, eyeX: -56.6, eyeY: -3.6, eyeR: 2.8 };
const dollyVarden = {
  group: 'salmon', level: 3, similar: ['iwana', 'amago', 'yamame'],
  box: [-68, -31, 75, 28],
  draw(ctx) {
    const P = DOLLY_P;
    const C = { edge: '#2a2014', fin: ['#a8a078', '#6e684a', '#3e3828'], stops: ['#3e4028', '#5a5a38', '#807c52', '#b0a47a', '#e0b070', '#f09848', '#f4b060'], iris: '#dcc890' };
    const { F, spec } = troutSpec(P, C);
    const ray = 'rgba(60,36,16,0.4)';
    const low = ['#f6a04a', '#e0702c', '#a84818'];
    const anal = ridgeFin(F, 1, 22, 38, 11, { lean: 2.2, back: 0.4, n: 11, ray, tone: low });
    const pelvic = paddle(-2, F.botY(-2) - 0.6, 11, 7, 0.9, { tone: low, ray });
    const pect = paddle(-39, 11, 14, 7, 0.5, { tone: low, ray, n: 9 });
    fish(ctx, {
      ...spec,
      back: [tailFin(P.xt, P.ped, 17, 17, 3.4, { ray }), ridgeFin(F, -1, -12, 8, 12.4, { lean: 3, back: 0.56, n: 12, ray }), adipose(F, 33, ['#989068', '#645e42', '#383424'], 0.9), anal, pelvic],
      pattern(c) {
        // 細い パーマーク（10こ。おとなにも のこる）
        parr(c, [-34, -25, -16.4, -7.6, 1, 9.6, 18.4, 27, 35.6, 44.4], 0, 2.2, 8, 'rgba(60,70,60,0.5)', 2331);
      },
      scales: { size: 1.8, color: 'rgba(30,24,12,0.12)', light: 'rgba(255,255,255,0.14)', box: [-40, -18, 56, 19] },
      over(c) {
        // せなかの 小さな うすい 点
        dots(c, 40, -44, 52, (x) => F.topY(x) + 1.6, () => -6, 0.5, 0.8, 'rgba(236,230,200,0.85)', 2332);
        // わきの あかい 小さな 点
        dots(c, 30, -40, 50, () => -5, () => 7, 0.8, 1.2, '#e63a26', 2333, 'rgba(120,20,10,0.5)');
      },
      headDetail(c) {
        stroke(c, [[-65, 0.6], [-56, -7], [-45, -13]], 'rgba(30,30,14,0.42)', 5);
      },
      front: [pect],
      after(c) {
        for (const f of [anal, pelvic, pect]) stroke(c, [f.pts[0], f.pts[1], f.pts[2]].map((p) => [p[0], p[1]]), 'rgba(252,250,244,0.95)', 1.3);
      },
    });
  },
};

// ---------- イトウ ----------
// 資料の 数字: 100〜150cm（日本で いちばん 大きい 淡水魚）。体高は 体長の 1/6 と ひくく 細長い。あたまは 長く（1/4）上が 平たい。口は とても 大きく 目の ずっと うしろまで。目は 小さく 前より。
// 色: せなかは みどりがかった ちゃ色、わきは ぎん白。こまかい くろい 点（ゴマ）が あたまの 上から せなか・わきに びっしり（ニジマスより 小さく 多い）。もも色の 帯も 白い 点も ない
const ITO_P = { xs: -84, xt: 66, sy: 2.6, dTop: 10.6, dBot: 13.6, pkT: 0.5, pkB: 0.42, ped: 4.8, eT: 0.42, eB: 0.6, eTail: 1.5, xg: -45, mouthX: -56, mouthDrop: 3.2, eyeX: -68, eyeY: -1.4, eyeR: 1.9, jaw: 2.6 };
const ito = {
  group: 'salmon', level: 2, similar: ['rainbowTrout', 'iwana', 'yamame'],
  box: [-86, -23, 86, 22],
  draw(ctx) {
    const P = ITO_P;
    const C = { edge: '#1c2420', fin: ['#a8ac94', '#707866', '#3e463c'], stops: ['#3a4634', '#55644a', '#829078', '#bcc6bc', '#e2e6e2', '#f4f4f0', '#fbfbf8'] };
    const { F, spec } = troutSpec(P, C);
    const ray = 'rgba(36,46,38,0.4)';
    const pale = ['#ecdcc8', '#c8ac90', '#8c7460'];
    fish(ctx, {
      ...spec,
      back: [tailFin(P.xt, P.ped, 18, 15.6, 4.6, { ray }), ridgeFin(F, -1, -6, 12, 10.6, { lean: 3, back: 0.5, n: 11, ray }), adipose(F, 42, ['#9aa088', '#667060', '#384038'], 0.85), ridgeFin(F, 1, 30, 44, 9.4, { lean: 2.2, back: 0.4, n: 10, ray, tone: pale }), paddle(4, F.botY(4) - 0.6, 10, 6, 0.9, { tone: pale, ray })],
      scales: { size: 1.8, color: 'rgba(26,36,30,0.16)', light: 'rgba(255,255,255,0.22)', box: [-43, -12, 66, 15] },
      over(c) {
        // こまかい くろい 点（ゴマ）: せなか〜わき
        dots(c, 260, -46, 64, (x) => F.topY(x) + 1.2, (x) => F.botY(x) * 0.3, 0.3, 0.55, 'rgba(10,14,12,0.85)', 2341);
      },
      headDetail(c) {
        stroke(c, [[-83, 1.4], [-70, -4.6], [-48, -9.6]], 'rgba(26,36,26,0.42)', 4);
        // あたまの 上にも ゴマ
        dots(c, 40, -78, -46, (x) => F.topY(x) + 1, () => -1, 0.3, 0.5, 'rgba(10,14,12,0.85)', 2342);
        shape(c, ell(-52, 4, 6, 4.4, 14), 'rgba(240,244,240,0.4)', null);
      },
      front: [paddle(-42, 8, 14, 6.4, 0.45, { tone: pale, ray, n: 9 })],
    });
  },
};

// ---------- アユ ----------
// 資料の 数字: 15〜25cm。ほっそり（体高 1/5）。あたまは 小さく とがる。口は 大きく 目の 下まで、くちびるは 白っぽく あつい。せびれは 1つで 高く つけねが 長い（まんなか）。
// あぶらびれ。しりびれは 長め。おびれは ふかく 切れこむ。うろこは とても 小さい。
// 色: せなかは オリーブ色、おなかは ぎん白。むなびれの うしろに きいろい だえんの もよう。ひれは きいろっぽい
const AYU_P = { xs: -74, xt: 58, sy: 1.4, dTop: 13, dBot: 13.6, pkT: 0.4, pkB: 0.4, ped: 4.6, eT: 0.75, eB: 0.8, eTail: 1.6, xg: -46, mouthX: -60.6, mouthDrop: 3, eyeX: -63, eyeY: -2.6, eyeR: 2.4 };
const ayu = {
  group: 'ayu', level: 1, similar: ['dace', 'paleChub', 'yamame'],
  box: [-76, -31, 83, 23],
  draw(ctx) {
    const P = AYU_P;
    const C = { edge: '#26301e', fin: ['#ece09a', '#c8b866', '#8a7c3c'], stops: ['#4a5630', '#66763e', '#94a468', '#c8d2b8', '#e6eae2', '#f6f6f0', '#fcfcf8'], iris: '#e6dc9a' };
    const { F, spec } = troutSpec(P, C);
    const ray = 'rgba(80,70,20,0.4)';
    fish(ctx, {
      ...spec,
      back: [tailFin(P.xt, P.ped, 23, 19, 12, { ray }), ridgeFin(F, -1, -16, 10, 17, { lean: 4, back: 0.42, n: 13, ray }), adipose(F, 36, ['#f0c060', '#d89a38', '#9a6a20'], 0.85), ridgeFin(F, 1, 20, 42, 9.6, { lean: 2, back: 0.36, n: 14, ray }), paddle(-6, F.botY(-6) - 0.6, 10, 6.4, 0.9, { ray })],
      pattern(c) {
        // むなびれの うしろの きいろい だえん
        shape(c, ell(-33, 1.4, 8, 4.2, 18, 0.1), 'rgba(246,204,20,1)', null);
        shape(c, ell(-33, 1.4, 9, 5, 18, 0.1), 'rgba(244,208,40,0.25)', null);
      },
      scales: { size: 1.7, color: 'rgba(40,50,30,0.14)', light: 'rgba(255,255,255,0.22)', box: [-44, -14, 58, 14] },
      headDetail(c) {
        stroke(c, [[-73, 0.4], [-64, -6], [-48, -11]], 'rgba(40,50,26,0.42)', 4.4);
        shape(c, ell(-52, 3, 5, 4, 14), 'rgba(240,244,236,0.4)', null);
      },
      front: [paddle(-43, 7, 13, 6.4, 0.45, { ray, n: 9 })],
      after(c) {
        // 白っぽく あつい くちびる
        stroke(c, [[-73.6, 2], [-68, 4.4], [-61.6, 6]], 'rgba(244,240,226,0.9)', 1.3);
        stroke(c, [[-73.8, 2.8], [-68, 5.2], [-61, 6.6]], 'rgba(30,40,24,0.65)', 0.5);
      },
    });
  },
};

// ---------- オイカワ（なつの オス） ----------
// 資料の 数字: 15cm。よこに 平たく 体高は 1/4。あたまは 小さく、口は 先に あり 小さい。ひげは ない。せびれは まんなか。おびれは 切れこむ。
// オスの しりびれは 大きな 三角で おの つけね ちかくまで とどく。
// 色（なつの オス）: わきに もも色〜あかの たての 帯 7〜10本と 青みどりが かわるがわる（ふぞろい）。あたまは くろっぽく、ほおに 白い つぶ（追星）。
// むなびれ・はらびれ・しりびれは あかオレンジ〜もも色。せびれは ふちが こく まくが あかっぽい
const OIKAWA_P = { xs: -70, xt: 56, sy: 0.6, dTop: 16.6, dBot: 18.6, pkT: 0.42, pkB: 0.44, ped: 6, eT: 0.7, eB: 0.72, xg: -45, mouthX: -62.6, mouthDrop: 3, eyeX: -59.6, eyeY: -3, eyeR: 3 };
const paleChub = {
  group: 'carp', level: 2, similar: ['dace', 'ayu', 'medaka'],
  box: [-72, -31, 79, 38],
  draw(ctx) {
    const P = OIKAWA_P;
    const C = { edge: '#1e2a2e', fin: ['#e8a090', '#c06658', '#7c3a34'], stops: ['#2e4a4a', '#3e6e6a', '#5aa09a', '#9cc8c4', '#dce8e4', '#f4f2ee', '#fbf8f4'], iris: '#e0d8b8' };
    const { F, spec } = troutSpec(P, C);
    const ray = 'rgba(90,30,24,0.42)';
    const red = ['#f6907a', '#e25a48', '#a0302a'];
    // 長い 三角の しりびれ（オス）
    const ay0 = F.botY(14) - 0.6;
    const ay1 = F.botY(34) - 0.6;
    const anal = { pts: [[14, ay0], [18, ay0 + 12], [40, ay0 + 22, 1], [48, ay1 + 9], [40, ay1 + 2], [34, ay1]], base: [[14, ay0], [34, ay1]], tip: [[20, ay0 + 13], [40, ay0 + 21.6], [47.6, ay1 + 9]], n: 12, branch: true, tone: red, ray };
    const dorsal = ridgeFin(F, -1, -10, 8, 13.6, { lean: 4, back: 0.5, n: 10, ray, tone: ['#e8a8a0', '#a85a58', '#4a2a30'] });
    fish(ctx, {
      ...spec,
      mouth: [[-69.6, 1.4], [-66, 3], [-62.6, 3.6]],
      maxilla: null,
      back: [tailFin(P.xt, P.ped, 21, 17, 9, { ray: 'rgba(40,50,56,0.4)', tone: ['#c8ccc0', '#8a9490', '#4a5658'] }), dorsal, anal, paddle(-8, F.botY(-8) - 0.6, 11, 7, 0.95, { tone: red, ray })],
      pattern(c) {
        // もも色〜あかの たての 帯（ふぞろいに 9本）と 青みどり
        const r = seeded(2351);
        for (let k = 0; k < 9; k++) {
          const x = -36 + k * 10 + (r() - 0.5) * 3;
          const w = 3 + r() * 2.2;
          const top = -9 + r() * 4;
          const bot = 9 + r() * 5;
          shape(c, [[x - w * 0.5, top], [x + w * 0.4, top + 1], [x + w * 0.7 + r(), (top + bot) / 2], [x + w * 0.3, bot], [x - w * 0.5, bot - 1.4], [x - w * 0.9, (top + bot) / 2]], 'rgba(236,96,118,0.78)', null);
        }
        stroke(c, [[-40, -11], [0, -13], [50, -6]], 'rgba(40,150,150,0.3)', 5);
      },
      scales: { size: 2.2, color: 'rgba(20,50,56,0.2)', light: 'rgba(255,255,255,0.28)', box: [-43, -18, 56, 20] },
      headTone: 'rgba(22,28,34,0.72)',
      headDetail(c) {
        // ほおと 口の まわりの 白い つぶ（追星）
        const r = seeded(2352);
        for (const [x, y] of [[-66, 0.6], [-64, 3.4], [-61, 5.6], [-57.4, 7], [-53.6, 7.6], [-63.6, -1.6], [-56, 4.4], [-52, 3.6], [-49.6, 6.6]]) disc(c, x + r() * 0.6, y + r() * 0.6, 0.75 + r() * 0.3, 'rgba(250,250,244,0.95)', 'rgba(60,70,76,0.6)', 0.2);
      },
      front: [paddle(-42, 9, 15, 7, 0.55, { tone: red, ray, n: 9 })],
      after(c) {
        // しりびれの 白い つぶの 列（追星）
        within(c, anal.pts, () => {
          for (let k = 0; k < 6; k++) disc(c, 20 + k * 3.6, ay0 + 6 + k * 2.2, 0.55, 'rgba(252,250,244,0.9)');
        });
        // せびれの こい ふち
        stroke(c, [dorsal.pts[1], dorsal.pts[2]].map((p) => [p[0], p[1]]), 'rgba(30,24,34,0.7)', 1.1);
      },
    });
  },
};

// ---------- ウグイ（はるの 色） ----------
// 資料の 数字: 30cm。紡錘形で 体高は 1/4.5。口先は とがり、口は すこし 下むき。ひげは ない。うろこは 小さい。せびれは まんなか、しりびれは みじかい、おびれは 切れこむ。
// 色（はる。オスも メスも）: わきに 3本の あかい すじ、その あいだは くろい 帯。上から: くろい せなか → あかオレンジ → くろ → ほおから おまでの あかオレンジ → おなかの ふちの あか。
// 下の ひれの つけねが あかい。あたまに 白い つぶ
const UGUI_P = { xs: -76, xt: 60, sy: 1.6, dTop: 14.6, dBot: 15.6, pkT: 0.42, pkB: 0.42, ped: 5.6, eT: 0.8, eB: 0.72, eTail: 1.6, xg: -46, mouthX: -67, mouthDrop: 3, eyeX: -62.6, eyeY: -2.6, eyeR: 2.6, jaw: 2.8 };
const dace = {
  group: 'carp', level: 2, similar: ['paleChub', 'ayu', 'crucianCarp'],
  box: [-78, -28, 83, 25],
  draw(ctx) {
    const P = UGUI_P;
    const C = { edge: '#161c1e', fin: ['#c8c4b4', '#8c8a80', '#4a4a48'], stops: ['#23291f', '#333a2c', '#525a48', '#a0a89c', '#dde0da', '#f3f3ee', '#fbfbf8'], iris: '#dcd6b6' };
    const { F, spec } = troutSpec(P, C);
    const ray = 'rgba(40,40,40,0.4)';
    const low = ['#f0d8c8', '#e08868', '#b04a30'];
    fish(ctx, {
      ...spec,
      mouth: [[-75.4, 3], [-71, 4.6], [-67, 5]],
      maxilla: null,
      back: [tailFin(P.xt, P.ped, 21, 17.6, 9, { ray }), ridgeFin(F, -1, -12, 6, 12.6, { lean: 4, back: 0.45, n: 10, ray }), ridgeFin(F, 1, 22, 36, 10, { lean: 2.6, back: 0.4, n: 10, ray, tone: low }), paddle(-8, F.botY(-8) - 0.6, 10.6, 6.6, 0.95, { tone: low, ray })],
      pattern(c) {
        // あかい すじ 3本（ふちは ぼかし、はばを すこし ゆらす）と、その あいだの うすぐらい 帯。えらぶたの うしろから はじまる
        const soft = (pts, rgb, w, a) => { for (const [k, al] of [[1.9, a * 0.22], [1.35, a * 0.4], [0.8, a * 0.75]]) stroke(c, pts, `rgba(${rgb},${al})`, w * k); };
        // うすぐらい 帯（まっくろに しない）
        soft([[-42, -1.4], [-12, -0.6], [22, -0.2], [58, 0]], '30,34,36', 2.6, 0.55);
        soft([[-38, 6.6], [-8, 7.2], [24, 6.2], [54, 3.6]], '40,44,46', 1.8, 0.32);
        // 上の すじ（うすく みじかい）
        soft([[-34, -5.4], [-8, -5], [20, -4.2], [40, -3.2]], '228,112,70', 1.9, 0.6);
        // まんなかの すじ（ほおから おの つけねまで。はばが ゆれる）
        soft([[-44, 3], [-26, 3.6], [-6, 3.2], [16, 3.4], [38, 2.6], [60, 1]], '236,96,56', 2.9, 0.85);
        soft([[-20, 3.9], [-6, 3.6]], '236,96,56', 3.6, 0.5);
        // おなかの ふちの すじ
        soft([[-40, 11.4], [-14, 12.6], [14, 11], [36, 7.6]], '232,110,72', 2, 0.7);
      },
      scales: { size: 1.8, color: 'rgba(10,14,16,0.2)', light: 'rgba(255,255,255,0.18)', box: [-44, -16, 60, 17] },
      headDetail(c) {
        stroke(c, [[-75, 1], [-66, -5], [-48, -12]], 'rgba(10,12,14,0.55)', 5);
        // ほおの あか（あかい すじの はじまり）と 白い つぶ
        shape(c, ell(-53.6, 4, 6, 2.6, 14, 0.1), 'rgba(236,96,56,0.5)', null);
        shape(c, ell(-53.6, 4, 8, 3.8, 14, 0.1), 'rgba(236,96,56,0.2)', null);
        const r = seeded(2361);
        for (let k = 0; k < 5; k++) disc(c, -72 + r() * 14, -6 + r() * 5, 0.4, 'rgba(250,250,244,0.5)');
      },
      front: [paddle(-43, 8.6, 14, 6.6, 0.5, { tone: low, ray, n: 9 })],
    });
  },
};

// ---------- メダカ（ミナミメダカの オス） ----------
// 資料の 数字: 3〜4cm。あたまと せなかの 上は 平らで ほぼ まっすぐ。目は とても 大きく 高い ところ。口は 小さく 上むき。体高は 1/4.5。
// せびれは 小さく ずっと うしろ（しりびれの うしろの 上）。オスは せびれに 切れこみが あり、しりびれは つけねが とても 長い 平行四辺形。おびれは うしろが まっすぐ。
// 色: うすい オリーブちゃ色で 半分 すきとおる。せなかの まんなかに 細い こい 線。おなかは ぎん色、目は 青く ひかる
const medaka = {
  group: 'medaka', level: 1, similar: ['paleChub', 'loach', 'dace'],
  box: [-73, -25, 80, 32],
  draw(ctx) {
    const edge = '#4a4630';
    const ray = 'rgba(80,74,40,0.42)';
    const fn = ['#f0ead0', '#d4cba0', '#9a9268'];
    // せなかは ほぼ まっすぐ、おなかが ふくらむ。口先は 上（上むきの 口）
    const top = [[-70, -9.6], [-62, -11.4], [-48, -12], [-28, -12.2], [-6, -12], [16, -11.2], [34, -9.6], [48, -7.6], [58, -6.6]];
    const bot = [[58, 6.6], [48, 8.6], [34, 12.6], [16, 16.6], [-6, 18.4], [-26, 18.6], [-44, 16], [-58, 10], [-67, 2.6], [-71, -4.6]];
    const body = [...top, ...bot];
    const topY = (x) => { for (let i = 0; i < top.length - 1; i++) if (x >= top[i][0] && x <= top[i + 1][0]) return top[i][1] + ((top[i + 1][1] - top[i][1]) * (x - top[i][0])) / (top[i + 1][0] - top[i][0]); return top[top.length - 1][1]; };
    // オスの せびれ（うしろの ふちに 切れこみ）
    const dorsal = { pts: [[30, topY(30) + 0.4], [33, -22, 1], [41, -22.6], [43.4, -18.6, 1], [45.6, -21, 1], [47.6, -15], [45, topY(45) + 0.4]], base: [[30, topY(30)], [45, topY(45)]], tip: [[33, -22], [41, -22.6], [47, -15.6]], n: 7, tone: fn, ray };
    // しりびれ（平行四辺形。つけねが とても 長い）
    const anal = { pts: [[0, 18], [4, 30, 1], [44, 22.6], [50, 10.6, 1], [46, 9.4]], base: [[0, 18], [46, 9.4]], tip: [[4, 30], [44, 22.6], [49.6, 11]], n: 19, tone: fn, ray };
    const tail = { pts: [[56, -6.8], [66, -11.6], [77, -13, 1], [78, 0], [77, 13, 1], [66, 11.6], [56, 6.8]], base: [[58, -6.4], [60, 0], [58, 6.4]], tip: [[77, -12.6], [78, 0], [77, 12.6]], n: 17, tone: fn, ray };
    fish(ctx, {
      edge,
      finTone: fn,
      back: [tail, dorsal, anal, { pts: [[-10, 18], [-6, 25.6, 1], [0, 22], [-2, 18.2]], base: [[-10, 18], [-2, 18.2]], tip: [[-6, 25.6], [0, 22]], n: 6, tone: fn, ray }],
      body,
      stops: ['#8a8452', '#a8a068', '#c6bd88', '#dcd6b0', '#e8e6d6', '#f2f2ee', '#fafaf6'],
      pattern(c) {
        // せなかの 細い こい 線と、すきとおって 見える せぼねの かげ
        stroke(c, [[-56, -10.4], [0, -11], [56, -5.8]], 'rgba(60,54,26,0.6)', 1);
        stroke(c, [[-40, -1], [0, 0], [56, 0]], 'rgba(120,110,70,0.28)', 1.6);
        // おなかの ぎん色（内ぞうを つつむ まく）
        shape(c, ell(-22, 8, 22, 8.6, 20), 'rgba(236,240,244,0.7)', null);
        shape(c, ell(-26, 6, 14, 4, 16), 'rgba(160,200,220,0.3)', null);
      },
      scales: { size: 4.4, color: 'rgba(90,84,50,0.2)', light: 'rgba(255,255,255,0.22)', box: [-44, -12, 58, 18] },
      over(c) {
        // おの つけねの こい もよう
        shape(c, ell(54, 0, 4.4, 5, 12), 'rgba(70,62,30,0.3)', null);
      },
      head: [[-70, -9.6], [-62, -11.4], [-48, -12], [-44, -12], [-40, -2], [-42, 10], [-46, 15.4], [-58, 10], [-67, 2.6], [-71, -4.6]],
      headDetail(c) {
        stroke(c, [[-69, -9], [-56, -11], [-45, -11.4]], 'rgba(70,64,30,0.4)', 3);
        shape(c, ell(-50, 6, 6, 5, 14), 'rgba(240,244,244,0.5)', null);
      },
      gill: [[-45, -11.6], [-40, -2], [-42, 10], [-46, 15]],
      // 上むきの 小さな 口
      mouth: [[-71.4, -6.6], [-68.4, -5.4], [-66, -3]],
      shine: [[-40, -7], [0, -8], [50, -5]],
      front: [{ pts: [[-41, 2], [-30, -1, 1], [-22, 4], [-30, 8.6], [-41, 6.6]], base: [[-41, 2], [-41, 6.6]], tip: [[-24, 2], [-27, 7.6]], n: 8, tone: fn, ray }],
      // 高い ところに ある とても 大きな 目（青く ひかる）
      eye: [-58.6, -4.4, 6, { iris: '#a8c4d0', pupilR: 0.5 }],
    });
  },
};

export const SPECIES = {
  yamame,
  amago,
  rainbowTrout,
  iwana,
  dollyVarden,
  ito,
  ayu,
  paleChub,
  dace,
  medaka,
};

// 見分けポイントの 印の 場所（i18n/zukan/fresh.js の marks と 同じ 数・同じ じゅん）
export const MARK_POINTS = {
  yamame: [[8.6, 0.6], [10, -12], [-24, -5], [40, -15]],
  amago: [[14, -3], [8.6, 4], [10, -12]],
  rainbowTrout: [[10, 1.4], [72, -6], [41, -17]],
  iwana: [[20, -6], [1, 21], [-20, -9], [-54, 6.6]],
  dollyVarden: [[14, 0], [-7.6, 6], [0, 15], [24, 26]],
  ito: [[-66, -5], [-58, 6.6], [10, -6]],
  ayu: [[-33, 1.4], [40, -12], [10, 6], [76, -12]],
  paleChub: [[38, 30], [4, 0], [-58, 4], [-32, 14]],
  dace: [[0, 3.6], [0, -0.6], [30, -8], [-71, 4.6]],
  medaka: [[-58.6, -4.4], [40, -19], [24, 22], [-10, -12]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
