// catalog/bird7.js — とりの ずかん画 その6（v0.22.2）: 身近な 小鳥と カラスの なかま 8種（ツバメ・ウグイス・ヒヨドリ・モズ・オナガ・カケス・ジョウビタキ・ヤマガラ）。
// なかま（GROUPS）・タブ（ORDERS）と 共通の 部品は bird.js。作り方は bird2.js の スズメ（見本）と、OKを もらった bird3.js（メジロ・シジュウカラ・ルリビタキ・カワセミ）と 同じ:
//   1. とまり木・足 → 2. しっぽ → 3. からだ（blob の りんかくに 下地の 色、patch で 色分け、こまかい 羽の すじ、volume）
//   → 4. つばさ（foldedWing）→ 5. かお（目・くちばし）
// 資料の 数字は 2026-12-07 に 調べた もの（Canon 野鳥写真図鑑・サントリー 日本の鳥百科 ほかの 抜き書き）。

import {
  shape, stroke, disc, within, lgrad, seeded, furFlow, volume, blob,
} from '../draw.js';
import {
  feather, patch, foldedWing, tailFan, beak, shank, perchFoot, perch, birdEye,
} from './bird.js';

// ---------- しせい（v0.22.3）: 種類ごとに からだの かたむきと あたまの むきを かえる ----------
// 小鳥を ぜんぶ スズメと 同じ かたむきで 描くと、かげ（りんかく）が そっくりに なる（開発者の 指摘）。
// そこで、スズメと 同じ 向きで 決めた 点を、くびの つけねを 中心に「あたまは th、からだは tb」だけ 回して 置きなおす。
// あたまと からだの あいだ（x0〜x1）は 角度を なめらかに つなぐので、りんかくは 1本の まま。キャンバスの 回転は 使わず 点を 計算する。
function pose(th, tb, { px = -15, py = -7, x0 = -22, x1 = -6, dx = 0, dy = 0 } = {}) {
  const at = (x) => th + (tb - th) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
  const P = (p) => {
    const a = at(p[0]);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const x = p[0] - px;
    const y = p[1] - py;
    const q = [px + x * c - y * s + dx, py + x * s + y * c + dy];
    if (p.length > 2) q.push(p[2]);
    return q;
  };
  // 多角形は 辺を こまかく 分けてから 置きなおす（まがる ところで 辺が まっすぐに ならない ように）
  const poly = (pts) => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
      for (let k = 0; k < n; k++) out.push(P([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]));
    }
    return out;
  };
  const parts = (list) => list.map((q) => {
    if (q.e) {
      const [cx, cy, rx, ry, rot = 0] = q.e;
      const c = P([cx, cy]);
      return { ...q, e: [r2(c[0]), r2(c[1]), rx, ry, r2(rot + at(cx))] };
    }
    const [xa, ya, ra, xb, yb, rb] = q.c;
    const a = P([xa, ya]);
    const b = P([xb, yb]);
    return { ...q, c: [r2(a[0]), r2(a[1]), ra, r2(b[0]), r2(b[1]), rb] };
  });
  return { at, P, poly, parts };
}
const r2 = (v) => Math.round(v * 100) / 100;
const RAW = { shape, stroke, within, furFlow, feather, patch, foldedWing, tailFan, beak, birdEye };
// しせい Q に 合わせて 点を 置きなおしてから 描く 部品（名前は もとの 部品と 同じ。draw の 中で 使う）
function posed(Q) {
  const done = new WeakSet();
  const pl = (pts) => (done.has(pts) ? pts : Q.poly(pts));
  const mid = (pts) => pts.reduce((s, p) => s + p[0], 0) / pts.length;
  return {
    body: (pts) => { done.add(pts); return pts; },
    shape: (ctx, pts, ...r) => RAW.shape(ctx, pl(pts), ...r),
    within: (ctx, pts, fn) => RAW.within(ctx, pl(pts), fn),
    stroke: (ctx, pts, ...r) => RAW.stroke(ctx, pts.map(Q.P), ...r),
    patch: (ctx, body, pts, ...r) => RAW.patch(ctx, body, Q.poly(pts), ...r),
    furFlow: (ctx, pts, count, len, dir, ...r) => {
      const a = Q.at(mid(pts));
      return RAW.furFlow(ctx, Q.poly(pts), count, len, typeof dir === 'function' ? (x, y) => dir(x, y) + a : dir + a, ...r);
    },
    feather: (ctx, a, b, ...r) => RAW.feather(ctx, Q.P(a), Q.P(b), ...r),
    foldedWing: (ctx, s, t, ...r) => RAW.foldedWing(ctx, Q.P(s), Q.P(t), ...r),
    tailFan: (ctx, base, ang, ...r) => RAW.tailFan(ctx, Q.P(base), ang + Q.at(base[0]), ...r),
    beak: (ctx, upper, lower, fu, fl, edge, o = {}) => RAW.beak(ctx, upper.map(Q.P), lower && lower.map(Q.P), fu, fl, edge, {
      ...o,
      nostril: o.nostril && [...Q.P(o.nostril), o.nostril[2], o.nostril[3]],
      shine: o.shine && o.shine.map(Q.P),
      gape: o.gape && o.gape.map(Q.P),
    }),
    birdEye: (ctx, x, y, ...r) => RAW.birdEye(ctx, ...Q.P([x, y]), ...r),
  };
}
// あし 1本（もも → かかとの ふし → 足）。かかとは うしろへ すこし 出る。足は とまり木を つかむ
function legAt(ctx, hip, foot, col, edge, { size = 7, w = 2.3, bend = 2, back = true, rings = 4 } = {}) {
  const heel = [(hip[0] + foot[0]) / 2 + bend, hip[1] + (foot[1] - hip[1]) * 0.45];
  shank(ctx, hip, heel, w * 1.2, w, col, edge, { rings: 0 });
  shank(ctx, heel, foot, w, w * 0.86, col, edge, { rings });
  perchFoot(ctx, foot[0], foot[1] - 0.2, size, col, edge, { back });
}

// ---------- ウグイス（やぶの えだに とまる。真横・左むき） ----------
// 資料の 数字: 全長 14〜15.5cm。あたまは まるく、くちばしは ほそく あたまの 半分。しっぽは 長め（全長の 4わり）で すこし 上げる。あしは 長め。
// 色: 上面は じみな ちゃいろがかった オリーブ（メジロの ような きみどりでは ない）。下面は にごった 白、わきは はいいろがかった うす茶。
// 目の 上に うすい 白っぽい まゆ、目を とおる ほそい こい 線。目の まわりに 白い わは ない。
// くちばしは 上が ちゃいろ・下が うすい もも色。あしは うすい もも色
const WARBLER_BODY = [
  { e: [-25, -16.4, 11, 10.2] },
  { e: [-7, 3, 20.6, 15, 0.26] },
  { c: [-10, -4, 11.6, 22, 9, 6.6] },
  { c: [2, 11, 9.6, 22, 13, 4.4] },
  { e: [3, 18.4, 5.2, 3.8] },
];
const bushWarbler = {
  group: 'warbler', level: 1, similar: ['whiteEye', 'sparrow', 'bulbul'],
  box: [-47, -29, 67, 34],
  draw(ctx) {
    const edge = '#4a3e26';
    const olive = '#8c7c50';
    const leg = '#e2aa98';
    const legE = '#7a4a3c';
    const Q = pose(-0.14, -0.3);
    const { shape, within, stroke, patch, furFlow, feather, foldedWing, tailFan, beak, birdEye, body: keep } = posed(Q);
    const body = keep(blob(Q.parts(WARBLER_BODY), { k: 5, step: 0.8 }));
    const hip = Q.P([2, 17.6]);
    const fy = hip[1] + 15;
    const py = (x) => fy + (x - hip[0]) * 0;
    perch(ctx, hip[0] - 48, py(hip[0] - 48) + 3.2, hip[0] + 56, py(hip[0] + 56) + 3.2, 3.2, 2.6, 2701);
    legAt(ctx, [hip[0] + 6.5, hip[1] - 0.8], [hip[0] + 5.5, py(hip[0] + 5.5)], '#c08a7a', legE, { size: 6.768, w: 1.9320000000000002, bend: 2.6, back: false });
    legAt(ctx, hip, [hip[0] - 1, py(hip[0] - 1)], leg, legE, { size: 7.2, w: 2.1, bend: 2.6 });
    // しっぽ（長めで、すこし 上げる。先は まるい）
    tailFan(ctx, [20, 8], -0.2, 42, 5.6, 4, '#7c6a42', 'rgba(50,40,20,0.7)', { fan: 0.08, tip: 0.75, fringe: 'rgba(170,150,100,0.8)', lens: [0.9, 1, 1, 0.9] });
    shape(ctx, body, lgrad(ctx, -20, -10, 10, 24, ['#efe9da', '#e2dac6', '#cdc3aa']), null);
    // わき（はいいろがかった うす茶）
    patch(ctx, body, [[-16, 2], [0, 6], [14, 8], [22, 12], [14, 18], [0, 16], [-12, 10]], 'rgba(176,160,128,0.5)', 2.6);
    // 上面（ちゃいろがかった オリーブ）: あたま ぜんたいと せなか〜こし
    patch(ctx, body, [[-40, -14.6], [-38, -26], [-26, -29.4], [-14, -27], [-6, -20], [10, -15], [30, 0], [34, 12], [22, 10], [8, 2], [-6, -2], [-14, -6], [-22, -8.6], [-30, -12]], olive, 1.6);
    // うすい まゆ（くちばしの ねもと → 目の うしろ）と 目を とおる ほそい こい 線
    patch(ctx, body, [[-36.6, -19.4], [-31, -21.8], [-24, -21.4], [-19, -18.6], [-19.6, -17.6], [-24.4, -19.8], [-31, -20], [-36.4, -18]], '#e6dfc8', 0.4);
    patch(ctx, body, [[-36.4, -17.2], [-31, -18.2], [-25, -17.6], [-20.6, -15.4], [-21, -14.6], [-25.4, -16.4], [-31, -16.8], [-36.4, -16.2]], '#5c4e30', 0.25);
    within(ctx, body, () => {
      furFlow(ctx, [[-34, -4], [-14, -2], [6, 10], [14, 20], [-6, 20], [-26, 12]], 100, 2.4, (x, y) => 0.9 + (y - 6) * 0.02, 'rgba(140,128,100,0.3)', 2702, 0.28);
      furFlow(ctx, [[-37, -18], [-30, -28], [-12, -26], [8, -13], [6, -5], [-14, -8]], 90, 2, 0.4, 'rgba(60,48,20,0.3)', 2703, 0.26);
    });
    volume(ctx, body, { dark: 0.1, wide: 3.4, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    foldedWing(ctx, [-14, 0.6], [31, 15], 15.6, {
      prim: '#6a5a38', primFringe: 'rgba(176,156,104,0.9)',
      sec: '#705e3a', secFringe: 'rgba(176,156,104,0.9)',
      tert: '#76643e', tertFringe: 'rgba(180,160,110,0.9)',
      great: '#80704a', greatFringe: 'rgba(180,162,114,0.85)',
      median: '#86764c', medianFringe: 'rgba(184,166,118,0.8)',
      lesser: olive, lesserLine: 'rgba(60,48,20,0.45)',
      edge: 'rgba(50,40,20,0.55)',
    }, { nPrim: 4, nSec: 4, primProj: 0.2, seed: 2704 });
    // くちばし（ほそい。上は ちゃいろ、下は うすい もも色）
    beak(ctx,
      [[-35.4, -18], [-40, -17], [-44.6, -14.8, 1], [-40, -15.2], [-35.4, -15.2]],
      [[-35.4, -15.2], [-40, -15.2], [-44.4, -14.7, 1], [-40, -13.8], [-35.6, -13.2]],
      '#6a5236', '#e0b4a0', '#3a2c1a', { nostril: [-37.6, -16.6, 0.6, 0.3] });
    birdEye(ctx, -29, -17.4, 1.8, { iris: '#2a1a10' });
  },
};

// ---------- ヤマガラ（えだに とまる。真横・左むき） ----------
// 資料の 数字: 全長 約14cm。あたまが 大きく くびは みじかい。くちばしは みじかく 太い（あたまの 1/3）。しっぽは みじかめ（全長の 35%）。あしは しっかり。
// 色: あたまは くろく、おでこから ほおへ クリーム色の もよう、うなじの まんなかにも クリーム色の すじ。あごから むねの 上は くろ。
// せなかの 上と 下面は オレンジがかった くり色。せなか・つばさ・しっぽは あおみの ある はいいろ（つばさの 白い おびは ない）。
// くちばしは くろ、あしは あおい はいいろ
const VTIT_BODY = [
  { e: [-25, -17, 13.6, 12.6] },
  { e: [-7, 3, 21, 17, 0.3] },
  { c: [-10, -4, 12.2, 20, 10, 7.2] },
  { c: [2, 12, 10.6, 20, 15, 4.6] },
  { e: [-8, 18, 6, 4.6] },
];
const variedTit = {
  group: 'tit', level: 2, similar: ['tit', 'redstart', 'sparrow', 'nuthatch'],
  box: [-57, -30, 52, 32],
  draw(ctx) {
    const edge = '#3e342c';
    const black = '#17171b';
    const cream = '#f2e6c4';
    const chestnut = '#c66a2e';
    const leg = '#6e7a8a';
    const legE = '#343a44';
    const Q = pose(-1.45, -0.6);
    const { shape, within, stroke, patch, furFlow, feather, foldedWing, tailFan, beak, birdEye, body: keep } = posed(Q);
    const body = keep(blob(Q.parts(VTIT_BODY), { k: 5, step: 0.8 }));
    const hip = Q.P([-8, 18]);
    const tip = Q.P([-44.4, -16.2]);
    const fy = tip[1] + 0.6;
    perch(ctx, tip[0] - 26, fy + 3.6, tip[0] + 74, fy + 5.6, 3.8, 3.2, 2711);
    // 足で おさえた 木の実（エゴノキの み）。くちばしの 先が とどく
    const sx = tip[0] + 6.4;
    RAW.shape(ctx, [[sx - 3.6, fy - 3.2], [sx, fy - 5.4], [sx + 3.6, fy - 3.2], [sx + 3, fy - 0.2], [sx, fy + 0.8], [sx - 3, fy - 0.2]], lgrad(ctx, sx - 3, fy - 5, sx + 3, fy, ['#c8b48a', '#9a8660', '#6e5c3e']), '#4a3c26', 0.4);
    legAt(ctx, [hip[0] + 5, hip[1] - 0.8], [sx + 11, fy + 0.4], '#5a6472', legE, { size: 7, w: 2.3, bend: 3, back: false });
    legAt(ctx, hip, [sx + 5.6, fy], leg, legE, { size: 7.6, w: 2.5, bend: 3 });
    tailFan(ctx, [19, 12], 0.42, 27, 5.6, 4, '#5e6a7a', 'rgba(30,36,46,0.7)', { fan: 0.07, tip: 0.6, fringe: 'rgba(150,166,190,0.85)', lens: [0.96, 1, 1, 0.96] });
    // からだ: 下地は 下面の くり色
    shape(ctx, body, lgrad(ctx, -20, -10, 10, 26, ['#d87c3a', chestnut, '#a8521e']), null);
    // おなかの まんなか（すこし うすい）
    patch(ctx, body, [[-14, 14], [0, 16], [10, 15], [8, 23], [-10, 23]], 'rgba(232,180,120,0.5)', 2.4);
    // せなか〜こし（あおみの はいいろ）と せなかの 上（くり色）
    patch(ctx, body, [[0, -20], [12, -15], [30, 2], [34, 14], [22, 12], [8, 2], [0, -4]], '#74828f', 2);
    patch(ctx, body, [[-13, -11], [-8, -23], [3, -19.4], [8, -10], [1, -2], [-8, -4]], '#b85e2a', 1.6);
    // あたまの くろ（目の 上〜うなじ）
    patch(ctx, body, [[-33.4, -26.4], [-26, -31], [-13, -28], [-7, -19], [-8, -10], [-12.6, -12.6], [-17, -19.4], [-25, -21.8], [-30.6, -24.4]], black, 0.5);
    // おでこ〜ほお（クリーム色）
    patch(ctx, body, [[-38.6, -18.6], [-36, -24], [-33.4, -26.4], [-30.6, -24.4], [-25, -21.8], [-17.4, -19.4], [-13, -12.4], [-13, -6.8], [-19.6, -5.4], [-27, -8.4], [-33, -13], [-38, -15.4]], cream, 0.4);
    // うなじの まんなかの クリーム色の すじ
    patch(ctx, body, [[-10.6, -22.6], [-7.6, -17.6], [-8, -12], [-10.6, -13.6], [-12.4, -19]], cream, 0.4);
    // あご〜むねの 上の くろ・ほおの うしろの くろい ふち
    patch(ctx, body, [[-39, -15.6], [-33.6, -14.6], [-28.6, -9.6], [-23.6, -6.4], [-21.6, -1], [-27, 2.4], [-35, -2], [-38.6, -9]], black, 0.5);
    patch(ctx, body, [[-25, -7.4], [-18, -6], [-13, -7.4], [-12, -11], [-9.4, -7.6], [-13, -2.6], [-20, -0.4], [-25, -2.4]], black, 0.6);
    within(ctx, body, () => {
      furFlow(ctx, [[-22, 2], [-6, 4], [10, 12], [14, 21], [0, 22], [-16, 14]], 90, 2.4, 0.8, 'rgba(110,50,14,0.3)', 2712, 0.28);
      stroke(ctx, [[-28, -27.4], [-21, -28.6], [-14, -25.4]], 'rgba(120,140,190,0.28)', 1.6);
    });
    volume(ctx, body, { dark: 0.1, wide: 3.4, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // つばさ（あおみの はいいろ。白い おびは ない）
    foldedWing(ctx, [-14, 0.6], [33, 18.6], 17, {
      prim: '#4a5462', primFringe: 'rgba(150,170,200,0.9)',
      sec: '#505a68', secFringe: 'rgba(150,170,200,0.9)',
      tert: '#56606e', tertFringe: 'rgba(160,178,204,0.9)',
      great: '#627080', greatFringe: 'rgba(164,182,206,0.85)',
      median: '#6c7a8a', medianFringe: 'rgba(170,186,208,0.8)',
      lesser: '#74828f', lesserLine: 'rgba(40,50,64,0.45)',
      edge: 'rgba(24,28,36,0.6)',
    }, { nPrim: 4, nSec: 4, primProj: 0.26, seed: 2713 });
    beak(ctx,
      [[-36.8, -19.8], [-41, -18.4], [-44.4, -16.2, 1], [-40.6, -15.9], [-36.6, -15.9]],
      [[-36.6, -15.9], [-40.6, -15.9], [-44.2, -16, 1], [-40.4, -13.9], [-37, -13.2]],
      '#24221f', '#34302c', '#100e0c', { nostril: [-38.6, -18, 0.6, 0.35], shine: [[-38, -19], [-41.4, -17.6]] });
    birdEye(ctx, -29.6, -19, 1.9, { iris: '#22160e', rim: 'rgba(40,34,28,0.8)' });
  },
};

// ---------- ジョウビタキ（オス。えだに とまる。真横・左むき） ----------
// 資料の 数字: 全長 14〜15cm。からだは まるく あたまが 大きい。くちばしは ほそく みじかい。あしは ほそい。しっぽは 全長の 4わり。つばさの 先は しっぽの 1/3。
// 色: あたまの てっぺん〜うなじは ぎんいろがかった 白。かお・のど・せなかは くろ。つばさは くろく、白い もよう（次列かざきりの ねもと）。
// むねから 下は あかみの オレンジ。こしと しっぽの 外がわは オレンジ、しっぽの まんなかは くろ。くちばし・あしは くろ
const REDSTART_BODY = [
  { e: [-25, -17, 12.2, 11.4] },
  { e: [-7, 3, 20.8, 16.4, 0.3] },
  { c: [-10, -4, 12, 22, 11, 7] },
  { c: [2, 12, 10, 22, 16, 4.4] },
  { e: [3, 19.6, 5, 3.8] },
];
const redstart = {
  group: 'flycatcher', level: 2, similar: ['bluetail', 'variedTit', 'shrike'],
  box: [-45, -33, 19, 70],
  draw(ctx) {
    const edge = '#3a2a20';
    const black = '#1b1a1c';
    const orange = '#e8782a';
    const leg = '#3a3632';
    const legE = '#14120f';
    const Q = pose(0.04, 0.74);
    const { shape, within, stroke, patch, furFlow, feather, foldedWing, tailFan, beak, birdEye, body: keep } = posed(Q);
    const body = keep(blob(Q.parts(REDSTART_BODY), { k: 5, step: 0.8 }));
    const hip = Q.P([2, 19]);
    const fy = hip[1] + 15;
    perch(ctx, hip[0] + 2, fy + 1, hip[0] + 2.4, fy + 26, 5.6, 6, 2721, { stops: ['#a08a6a', '#7c6a50', '#5a4c3a'] });
    RAW.shape(ctx, [[hip[0] - 3.6, fy + 1, 1], [hip[0] + 2, fy - 0.8], [hip[0] + 7.6, fy + 1, 1], [hip[0] + 2, fy + 2.6]], '#b8a482', 'rgba(50,36,22,0.7)', 0.4);
    legAt(ctx, [hip[0] + 4.6, hip[1] - 1], [hip[0] + 4.4, fy + 0.2], '#2c2926', legE, { size: 5.6, w: 1.7, bend: 2.4, back: false, rings: 6 });
    legAt(ctx, hip, [hip[0] + 0.4, fy + 0.6], leg, legE, { size: 6, w: 1.8, bend: 2.4, rings: 6 });
    // しっぽ（外がわは オレンジ、まんなか＝上に 見える 羽は くろ）
    tailFan(ctx, [20, 12], 0.34, 36, 5.6, 4, '#e0702a', 'rgba(70,30,10,0.7)', { fan: 0.06, tip: 0.6, fringe: 'rgba(250,170,100,0.8)', colors: ['#2a2422', '#d86a26', '#e0702a', '#e87a30'], lens: [0.98, 1, 1, 0.96] });
    // からだ: 下地は オレンジ（むね〜おなか・こし）
    shape(ctx, body, lgrad(ctx, -20, -10, 10, 26, ['#f08a36', orange, '#c85e1c']), null);
    // おなかの 下（すこし うすい）
    patch(ctx, body, [[-8, 16], [8, 15], [18, 16], [10, 23], [-6, 23]], 'rgba(244,190,130,0.5)', 2.4);
    // せなか（くろ）。こしは オレンジの まま
    patch(ctx, body, [[-13, -10], [-8, -22], [10, -17], [23, -5], [17, 3], [8, 2], [-6, -2]], black, 1.4);
    // かお〜のど〜むねの 上（くろ）
    patch(ctx, body, [[-40, -14.6], [-38.8, -21], [-36, -22.8], [-27, -22.2], [-18, -19.6], [-13.4, -13.4], [-11, -6], [-15, 0.6], [-23, 3.6], [-32, 0.6], [-38.4, -7]], black, 0.8);
    // あたまの てっぺん〜うなじ（ぎんいろがかった 白。まんなかは すこし はいいろ）
    const crown = [[-36, -22.8], [-34, -28], [-26, -31], [-14, -28], [-7, -19], [-8, -11], [-13.4, -13.4], [-18, -19.6], [-27, -22.2]];
    patch(ctx, body, crown, '#e4e6ea', 0.5);
    within(ctx, body, () => within(ctx, crown, () => stroke(ctx, [[-30, -27], [-20, -27], [-11, -20]], 'rgba(150,156,168,0.45)', 3)));
    within(ctx, body, () => {
      furFlow(ctx, [[-22, 4], [-6, 4], [10, 12], [14, 21], [0, 22], [-16, 14]], 90, 2.4, 0.8, 'rgba(130,56,10,0.3)', 2722, 0.28);
      furFlow(ctx, [[-34, -24], [-26, -30], [-14, -27], [-8, -14], [-16, -18]], 40, 2, 0.5, 'rgba(120,126,140,0.4)', 2723, 0.26);
    });
    volume(ctx, body, { dark: 0.1, wide: 3.4, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    const W = foldedWing(ctx, [-14, 0.6], [35, 22], 16.6, {
      prim: '#2a2624', primFringe: 'rgba(150,130,110,0.6)',
      sec: '#2e2a28', secFringe: 'rgba(150,130,110,0.6)',
      tert: '#24211f', tertFringe: 'rgba(160,140,120,0.6)',
      great: '#1f1d1d', greatFringe: 'rgba(110,104,100,0.6)',
      median: '#1d1c1c', medianFringe: 'rgba(110,104,100,0.5)',
      lesser: black, lesserLine: 'rgba(110,104,110,0.4)',
      edge: 'rgba(8,8,10,0.6)',
    }, { nPrim: 4, nSec: 4, primProj: 0.26, seed: 2724 });
    // つばさの 白い もよう（次列かざきりの ねもと。三角に 見える）
    RAW.shape(ctx, [W.A(0.36, -0.34), W.A(0.5, -0.3), W.A(0.56, -0.16), W.A(0.5, -0.06), W.A(0.38, -0.1)], '#f8f8f4', 'rgba(60,56,54,0.5)', 0.3);
    beak(ctx,
      [[-36.6, -18.8], [-40.6, -17.8], [-44.2, -15.8, 1], [-40.6, -15.9], [-36.6, -15.8]],
      [[-36.6, -15.8], [-40.6, -15.9], [-44, -15.7, 1], [-40.4, -14.4], [-36.8, -13.8]],
      '#24221f', '#2e2a26', '#100e0c', { nostril: [-38.4, -17.4, 0.6, 0.35] });
    birdEye(ctx, -29.6, -18, 2.2, { iris: '#1e140c', rim: 'rgba(96,96,104,0.7)' });
  },
};

// ---------- モズ（オス。えだの 先に とまる。真横・左むき） ----------
// 資料の 数字: 全長 20cm。あたまが 大きく まるい（しっぽを のぞく からだの 1/3）。しっぽは 長い（全長の 45%）。くちばしは みじかく 太く、先が かぎに まがる。
// 色: あたまの てっぺん〜うなじは オレンジがかった ちゃいろ。目を とおる 太い くろい 帯、その 上に ほそい 白い まゆ。せなかは はいいろ。
// つばさは くろく、初列かざきりの ねもとに 白い もよう（オス）。しっぽは くろっぽい。のどは 白、わきは オレンジがかった うす茶、おなかの まんなかは 白っぽい。
// くちばし・あしは くろ
const SHRIKE_BODY = [
  { e: [-24, -18, 14.8, 13.6] },
  { c: [-22, -11, 13.4, -10, -2, 14.6] },
  { e: [-6, 4, 18, 19, 0.3] },
  { c: [-8, -5, 13, 16, 9, 7.4] },
  { c: [1, 12, 11, 16, 14, 4.6] },
  { e: [0, 21, 6, 4.4] },
];
const shrike = {
  group: 'shrike', level: 2, similar: ['redstart', 'sparrow', 'bulbul'],
  box: [-48, -34, 13, 64],
  draw(ctx) {
    const edge = '#3e3228';
    const black = '#1a1a1c';
    const leg = '#34302c';
    const legE = '#100e0c';
    const Q = pose(0, 0.6);
    const { shape, within, stroke, patch, furFlow, feather, foldedWing, tailFan, beak, birdEye, body: keep } = posed(Q);
    const body = keep(blob(Q.parts(SHRIKE_BODY), { k: 5, step: 0.8 }));
    // みじかい くいの てっぺんに とまる。あしは みじかく、足は ならんで つかむ
    const hip = Q.P([0, 21.6]);
    const fy = hip[1] + 6;
    perch(ctx, hip[0] + 0.6, fy + 1, hip[0] + 1, fy + 15, 6.4, 6.8, 2731, { stops: ['#a08a6a', '#7c6a50', '#5a4c3a'] });
    RAW.shape(ctx, [[hip[0] - 5.8, fy + 1, 1], [hip[0] + 0.6, fy - 0.8], [hip[0] + 7, fy + 1, 1], [hip[0] + 0.6, fy + 2.8]], '#b8a482', 'rgba(50,36,22,0.7)', 0.4);
    legAt(ctx, [hip[0] + 4.4, hip[1] - 0.6], [hip[0] + 5.4, fy + 0.4], '#26221f', legE, { size: 4.6, w: 2.1, bend: 1.4, back: false, rings: 2 });
    legAt(ctx, hip, [hip[0] - 0.6, fy + 0.6], leg, legE, { size: 5, w: 2.3, bend: 1.4, rings: 2 });
    // しっぽ（長い。ま下より すこし うしろへ）
    tailFan(ctx, [14.6, 11], 0.7, 39, 6.2, 4, '#2c2826', 'rgba(10,10,12,0.7)', { fan: 0.06, tip: 0.7, fringe: 'rgba(150,130,110,0.6)', lens: [0.86, 0.95, 1, 0.94] });
    shape(ctx, body, lgrad(ctx, -20, -10, 10, 26, ['#f8f4ea', '#ece4d4', '#d6ccb8']), null);
    // わき（オレンジがかった うす茶）
    patch(ctx, body, [[-20, 0], [-6, 4], [10, 8], [20, 13], [12, 20], [-4, 18], [-18, 10]], '#e6a460', 3);
    // せなか〜こし（はいいろ）
    patch(ctx, body, [[-12, -10], [-6, -22], [8, -19], [22, 0], [26, 13], [16, 11], [8, 2], [-6, -2]], '#8a8e94', 1.6);
    // あたまの てっぺん〜うなじ（オレンジがかった ちゃいろ）
    patch(ctx, body, [[-39.6, -22], [-36, -29.6], [-25, -33], [-12, -30], [-6, -20], [-8, -10], [-12.6, -12], [-16, -18], [-24, -22.4], [-32, -22.4]], '#c8742e', 0.8);
    // 白い まゆ（くろい 帯の 上の ほそい 線）
    patch(ctx, body, [[-39.4, -21.6], [-32, -23.4], [-24, -23.2], [-16, -19], [-12.6, -13.6], [-14, -13], [-17.4, -17.6], [-24.4, -21.4], [-32, -21.6], [-39.4, -20]], '#f6f2ea', 0.3);
    // 目を とおる 太い くろい 帯（くちばしの ねもと → ほお）
    patch(ctx, body, [[-39.6, -20.4], [-32, -21.6], [-24.4, -21.2], [-17.4, -17.4], [-13.4, -12.6], [-15.4, -9.6], [-21, -12.6], [-27, -15], [-33, -15.6], [-39.6, -15.4]], black, 0.3);
    within(ctx, body, () => {
      furFlow(ctx, [[-30, -6], [-14, -2], [6, 10], [14, 22], [-6, 22], [-26, 12]], 100, 2.6, (x, y) => 0.9 + (y - 6) * 0.02, 'rgba(150,120,80,0.3)', 2732, 0.28);
      furFlow(ctx, [[-35, -24], [-26, -31], [-12, -28], [-7, -14], [-16, -19]], 50, 2, 0.5, 'rgba(100,46,10,0.3)', 2733, 0.26);
    });
    volume(ctx, body, { dark: 0.1, wide: 3.4, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    const W = foldedWing(ctx, [-13, 0.6], [25, 19], 16, {
      prim: '#1e1c1c', primFringe: 'rgba(150,130,110,0.6)',
      sec: '#222020', secFringe: 'rgba(170,150,130,0.7)',
      tert: '#262322', tertFringe: 'rgba(190,170,150,0.75)',
      great: '#222020', greatFringe: 'rgba(170,150,130,0.7)',
      median: '#2c2a2a', medianFringe: 'rgba(150,140,130,0.6)',
      lesser: '#5a5c60', lesserLine: 'rgba(20,20,24,0.45)',
      edge: 'rgba(8,8,10,0.6)',
    }, { nPrim: 4, nSec: 4, primProj: 0.24, seed: 2734 });
    // つばさの 白い もよう（初列かざきりの ねもと。オス）
    RAW.shape(ctx, [W.A(0.4, -0.2), W.A(0.5, -0.24), W.A(0.56, -0.12), W.A(0.52, -0.02), W.A(0.42, -0.04)], '#f8f8f4', 'rgba(60,56,54,0.5)', 0.3);
    // くちばし（みじかく 太い。先が かぎに まがる）
    const upper = [[-37.8, -21.6], [-42.2, -21], [-45.8, -18.8], [-46.8, -14.6, 1], [-44.6, -16.8], [-37.8, -17]];
    beak(ctx, upper,
      [[-37.8, -17], [-44.4, -16.8], [-44.8, -15.4], [-41.8, -14.2], [-38, -14]],
      lgrad(ctx, -40, -22, -40, -16, ['#3a3836', '#1c1a1a']), '#2a2828', '#0c0a0a', { nostril: [-40, -19.6, 0.7, 0.4], shine: [[-39.6, -20.6], [-43.8, -19.4]] });
    birdEye(ctx, -29, -18.4, 2.1, { iris: '#22160e', rim: 'rgba(110,110,116,0.7)' });
  },
};

// ---------- ヒヨドリ（えだに とまる。真横・左むき） ----------
// 資料の 数字: 全長 27.5cm。ほっそりして 長い。しっぽは 全長の 45%。あたまは 小さく、てっぺんの 羽が ぼさぼさ。くちばしは ほそく とがり あたまの 2/3。あしは みじかい。
// 色: あたまと くびは あおみの はいいろに ぎんいろの すじ。目の うしろ下に くり色の ほおの もよう。せなか・つばさ・しっぽは こい はいいろがかった ちゃいろ。
// むねは はいいろに 白い 点、おなかは うすい。くちばしは くろ、あしは こい ちゃいろ
const BULBUL_BODY = [
  { e: [-27, -17, 10.6, 9.8] },
  { c: [-25, -14, 8.6, -14, -5, 11.4] },
  { e: [-5, 3, 22, 14.4, 0.3] },
  { c: [-9, -4, 11.4, 22, 11, 6.6] },
  { c: [4, 11, 9.6, 23, 15, 4.4] },
  { e: [4, 18.6, 5.4, 4] },
];
const bulbul = {
  group: 'bulbul', level: 2, similar: ['starling', 'bushWarbler', 'azureMagpie'],
  box: [-63, -31, 36, 76],
  draw(ctx) {
    const edge = '#3a3632';
    const grey = '#8a929c';
    const leg = '#4a4038';
    const legE = '#1c1612';
    const Q = pose(0, 0.46);
    const { shape, within, stroke, patch, furFlow, feather, foldedWing, tailFan, beak, birdEye, body: keep } = posed(Q);
    const body = keep(blob(Q.parts(BULBUL_BODY), { k: 5, step: 0.8 }));
    const hip = Q.P([3, 18.6]);
    const fy = hip[1] + 9.5;
    const py = (x) => fy + (x - hip[0]) * 0;
    perch(ctx, hip[0] - 50, py(hip[0] - 50) + 3.8, hip[0] + 40, py(hip[0] + 40) + 3.8, 3.8, 3, 2741);
    legAt(ctx, [hip[0] + 6.5, hip[1] - 0.8], [hip[0] + 5.5, py(hip[0] + 5.5)], '#3a322c', legE, { size: 6.9559999999999995, w: 2.3000000000000003, bend: 2, back: false });
    legAt(ctx, hip, [hip[0] - 1, py(hip[0] - 1)], leg, legE, { size: 7.4, w: 2.5, bend: 2 });
    // しっぽ（長い。下へ たれる）
    tailFan(ctx, [21, 12], 0.66, 54, 6.2, 4, '#57524c', 'rgba(26,22,18,0.7)', { fan: 0.05, tip: 0.8, fringe: 'rgba(150,144,134,0.7)', lens: [0.95, 1, 1, 0.96] });
    // あたまの ぼさぼさの 羽（てっぺん〜うなじ。みじかく とがる。ねもとは あたまの 中）
    {
      const r = seeded(2742);
      for (let k = 0; k < 11; k++) {
        const t = k / 10;
        const a0 = -2.0 + t * 1.9;
        const bx = -27 + Math.cos(a0) * 8.4;
        const by = -17 + Math.sin(a0) * 7.8;
        const a = a0 + 0.55 + (r() - 0.5) * 0.3;
        const len = 3.6 + Math.sin(Math.PI * t) * 2 + r() * 1.4;
        feather(ctx, [bx, by], [bx + Math.cos(a) * len, by + Math.sin(a) * len], 1.8, grey, 'rgba(50,54,60,0.7)', { tip: 0.1, base: 0.9, ew: 0.25 });
      }
    }
    shape(ctx, body, lgrad(ctx, -20, -14, 10, 24, ['#9aa0a8', '#8a9098', '#a4a6a8']), null);
    // せなか〜こし（こい はいいろがかった ちゃいろ）
    patch(ctx, body, [[-14, -8], [-8, -17], [10, -15], [30, 2], [34, 14], [22, 12], [8, 2], [-6, -2]], '#6a645c', 2);
    // おなか（うすい）
    patch(ctx, body, [[-10, 12], [6, 12], [22, 13], [24, 18], [10, 22], [-8, 21]], 'rgba(206,204,198,0.8)', 2.4);
    // ほおの くり色の もよう（目の うしろ下）
    patch(ctx, body, [[-27.6, -14.6], [-24, -16], [-20.4, -14.4], [-19.4, -11.2], [-22.4, -9.4], [-26, -10.4], [-28, -12.4]], '#7e4428', 0.6);
    within(ctx, body, () => {
      const r = seeded(2743);
      // あたま・くびの ぎんいろの すじ
      for (let k = 0; k < 34; k++) {
        const x = -36 + r() * 22;
        const y = -25 + r() * 20;
        if (Math.hypot(x + 24, y + 12.6) < 4.8) continue;
        stroke(ctx, [[x, y], [x + 2.4 + r() * 1.4, y + 1 + r()]], 'rgba(226,232,240,0.7)', 0.4 + r() * 0.3, false);
      }
      // むねの 白い 点（羽の 先が 白い。ふぞろいに）
      for (let k = 0; k < 40; k++) {
        const x = -24 + r() * 26;
        const y = -3 + r() * 20;
        if (y < 2 - (x + 24) * 0.1 && x > -8) continue;
        const l = 1.2 + r() * 1.2;
        stroke(ctx, [[x, y], [x + l * 0.6, y + l]], 'rgba(244,244,240,0.85)', 0.7 + r() * 0.5, false);
      }
      furFlow(ctx, [[-10, 12], [22, 13], [22, 19], [0, 21]], 30, 2.4, 0.5, 'rgba(120,118,112,0.35)', 2744, 0.28);
    });
    volume(ctx, body, { dark: 0.1, wide: 3.4, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    foldedWing(ctx, [-13, 0.6], [35, 20], 16.6, {
      prim: '#4a453f', primFringe: 'rgba(160,152,140,0.7)',
      sec: '#504a44', secFringe: 'rgba(166,158,146,0.75)',
      tert: '#565049', tertFringe: 'rgba(170,162,150,0.75)',
      great: '#5c564e', greatFringe: 'rgba(166,158,146,0.7)',
      median: '#625c54', medianFringe: 'rgba(166,158,146,0.6)',
      lesser: '#6a645c', lesserLine: 'rgba(30,26,22,0.45)',
      edge: 'rgba(26,22,18,0.6)',
    }, { nPrim: 4, nSec: 4, primProj: 0.22, seed: 2745 });
    // くちばし（ほそく とがる。くろ）
    beak(ctx,
      [[-36.6, -19], [-42, -17.8], [-50, -14.6, 1], [-42, -15.6], [-36.6, -15.8]],
      [[-36.6, -15.8], [-42, -15.6], [-49.6, -14.5, 1], [-42, -13.8], [-36.8, -13.2]],
      '#24221f', '#2e2a26', '#100e0c', { nostril: [-39, -17.4, 0.8, 0.35], shine: [[-38.4, -18.2], [-44, -16.6]] });
    birdEye(ctx, -30.6, -17.6, 1.9, { iris: '#5a2416', rim: 'rgba(20,16,14,0.85)' });
  },
};

// ---------- オナガ（えだに とまる。真横・左むき） ----------
// 資料の 数字: 全長 37cm。しっぽは 全長の 半分より すこし 長く、外の 羽ほど みじかい（だんだんに なる）。からだは ほっそり。くちばしは あたまの 半分。
// 色: くろい ぼうし（目の 下・うなじまで）。のどと くびの よこは 白。せなかは うすい はいいろがかった ちゃいろ。つばさと しっぽは うすい みずいろ。
// しっぽの まんなかの 羽の 先は 白い。下面は うすい はいいろがかった 白。くちばし・あしは くろ
const ONAGA_BODY = [
  { e: [-25, -16, 10.6, 9.6] },
  { e: [-6, 2, 21, 12.6, 0.24] },
  { c: [-10, -4, 10.6, 22, 8, 6.4] },
  { c: [2, 9.6, 8.6, 22, 12, 4.2] },
  { e: [3, 15.6, 5.2, 4] },
];
const azureMagpie = {
  group: 'crow', level: 2, similar: ['jay', 'crow', 'wagtail', 'magpie'],
  box: [-47, -29, 104, 31],
  draw(ctx) {
    const edge = '#4a4a50';
    const black = '#19191d';
    const blue = '#8cb6de';
    const leg = '#34302c';
    const legE = '#100e0c';
    const Q = pose(0, -0.22);
    const { shape, within, stroke, patch, furFlow, feather, foldedWing, tailFan, beak, birdEye, body: keep } = posed(Q);
    const body = keep(blob(Q.parts(ONAGA_BODY), { k: 5, step: 0.8 }));
    const hip = Q.P([2.4, 15.6]);
    const fy = hip[1] + 11;
    const py = (x) => fy + (x - hip[0]) * 0;
    perch(ctx, hip[0] - 48, py(hip[0] - 48) + 3.8, hip[0] + 62, py(hip[0] + 62) + 3.8, 3.8, 3, 2751);
    legAt(ctx, [hip[0] + 6.5, hip[1] - 0.8], [hip[0] + 5.5, py(hip[0] + 5.5)], '#26221f', legE, { size: 7.332, w: 2.3000000000000003, bend: 2, back: false });
    legAt(ctx, hip, [hip[0] - 1, py(hip[0] - 1)], leg, legE, { size: 7.8, w: 2.5, bend: 2 });
    // しっぽ（とても 長い。まんなか＝上の 羽が いちばん 長く 先が 白い。外の 羽ほど みじかい）
    tailFan(ctx, [20, 8], 0.34, 76, 6.4, 4, blue, 'rgba(40,60,90,0.65)', { fan: 0.035, tip: 0.8, fringe: 'rgba(200,224,246,0.9)', shaft: 'rgba(70,100,140,0.45)', colors: ['#96bee4', blue, '#84aed6', '#7ca6ce'], lens: [1, 0.84, 0.68, 0.52], tipCol: '#f8f8f6', tipLen: 0.09 });
    shape(ctx, body, lgrad(ctx, -20, -12, 10, 20, ['#f6f4f0', '#e6e2dc', '#cec8c0']), null);
    // せなか〜こし（うすい はいいろがかった ちゃいろ）
    patch(ctx, body, [[-13, -9], [-7, -18], [10, -14], [30, 0], [33, 11], [22, 9], [8, 2], [-6, -2]], '#b0a69c', 2);
    // くろい ぼうし（目の 下・うなじまで）
    patch(ctx, body, [[-38.6, -13.4], [-37.6, -24], [-26, -28], [-14, -25.6], [-8, -17], [-9, -9.6], [-15, -11.6], [-23, -12.2], [-31, -12.6]], black, 0.5);
    within(ctx, body, () => {
      stroke(ctx, [[-33, -22], [-25, -25.4], [-16, -23]], 'rgba(120,130,190,0.3)', 1.8);
      furFlow(ctx, [[-30, -6], [-14, -2], [6, 8], [14, 18], [-6, 18], [-26, 10]], 90, 2.4, 0.8, 'rgba(140,136,130,0.3)', 2752, 0.28);
    });
    volume(ctx, body, { dark: 0.1, wide: 3.4, light: 0.08 });
    shape(ctx, body, null, edge, 0.5);
    // つばさ（うすい みずいろ。初列かざきりの 内がわは くろっぽい）
    foldedWing(ctx, [-13, 0.6], [34, 15.6], 15, {
      prim: '#5a708c', primFringe: 'rgba(200,226,248,0.95)',
      sec: '#7aa4cc', secFringe: 'rgba(206,228,248,0.95)',
      tert: '#84aed6', tertFringe: 'rgba(210,230,248,0.95)',
      great: blue, greatFringe: 'rgba(214,232,250,0.9)',
      median: '#94bce2', medianFringe: 'rgba(218,236,250,0.85)',
      lesser: '#9cc2e6', lesserLine: 'rgba(50,80,120,0.4)',
      edge: 'rgba(40,60,90,0.55)',
    }, { nPrim: 4, nSec: 4, primProj: 0.22, seed: 2753 });
    beak(ctx,
      [[-35.6, -18.6], [-40.6, -17.8], [-45.4, -14.8, 1], [-40.6, -15.2], [-35.6, -15.2]],
      [[-35.6, -15.2], [-40.6, -15.2], [-45, -14.7, 1], [-40.4, -13.2], [-35.8, -12.6]],
      '#24221f', '#2e2a26', '#0c0a0a', { shine: [[-37.4, -17.8], [-42, -16.4]] });
    birdEye(ctx, -29.4, -17.4, 1.9, { iris: '#22160e', rim: 'rgba(110,110,126,0.7)' });
  },
};

// ---------- カケス（えだに とまる。真横・左むき） ----------
// 資料の 数字: 全長 33cm（キジバトくらい）。ずんぐりして あたまは 大きく まるい。しっぽは 全長の 4わり。くちばしは 太く あたまの 半分。
// 色: 本州の ものは あたまの てっぺんが 白くて くろい すじ（ごましお）。目の まわりと くちばしの ねもとから 下へ くろい ひげの もよう。のどは 白。
// からだは ぶどう色がかった ちゃいろ。つばさは くろく、かどに あお・くろ・白の こまかい しま、次列かざきりに 白い もよう。こしは 白、しっぽは くろ。
// くちばしは こい はいいろ、目は 白っぽい、あしは もも色がかった ちゃいろ
const JAY_BODY = [
  { e: [-25, -17, 13.6, 12.4] },
  { e: [-21, -25, 8.6, 6], k: 3 },
  { c: [-23, -11, 12, -11, -2, 15] },
  { e: [-5, 4, 24.6, 19, 0.26] },
  { c: [-10, -5, 14, 24, 9, 9] },
  { c: [3, 13, 12, 25, 14, 5.6] },
  { e: [4, 21, 7.4, 5.6] },
];
const jay = {
  group: 'crow', level: 2, similar: ['azureMagpie', 'crow', 'bulbul'],
  box: [-49, -33, 71, 41],
  draw(ctx) {
    const edge = '#4a362e';
    const black = '#1b1a1c';
    const leg = '#b88a74';
    const legE = '#5a3a2a';
    const Q = pose(0.04, -0.27);
    const { shape, within, stroke, patch, furFlow, feather, foldedWing, tailFan, beak, birdEye, body: keep } = posed(Q);
    const body = keep(blob(Q.parts(JAY_BODY), { k: 5, step: 0.8 }));
    const hip = Q.P([3, 21.4]);
    const fy = hip[1] + 13;
    const py = (x) => fy + (x - hip[0]) * 0;
    perch(ctx, hip[0] - 50, py(hip[0] - 50) + 5.6, hip[0] + 58, py(hip[0] + 58) + 5.6, 5.6, 4.8, 2761);
    legAt(ctx, [hip[0] + 8, hip[1] - 0.8], [hip[0] + 7, py(hip[0] + 7)], '#9a705c', legE, { size: 8.836, w: 2.9440000000000004, bend: 3, back: false });
    legAt(ctx, hip, [hip[0] - 1, py(hip[0] - 1)], leg, legE, { size: 9.4, w: 3.2, bend: 3 });
    // しっぽ（くろ。先は 四角い）
    tailFan(ctx, [26, 10], 0.34, 36, 8.8, 4, '#222022', 'rgba(6,6,8,0.75)', { fan: 0.07, tip: 0.85, fringe: 'rgba(110,110,130,0.5)', lens: [0.95, 1, 1, 0.96] });
    // からだ: 下地は ぶどう色がかった ちゃいろ
    shape(ctx, body, lgrad(ctx, -20, -14, 10, 26, ['#c09a8a', '#b08878', '#9a7262']), null);
    // おなかの 下（うすい）・こし（白）
    patch(ctx, body, [[-4, 16], [10, 15], [24, 13], [26, 18], [10, 24], [-4, 24]], 'rgba(232,216,204,0.75)', 2.4);
    patch(ctx, body, [[19, -3], [28, 2], [31, 10], [24, 9], [18, 3]], '#f8f6f2', 1);
    // のど（白）
    patch(ctx, body, [[-37.6, -13.6], [-31, -12.6], [-25, -8], [-24, -2.6], [-30, -1.6], [-35.6, -6]], '#f6f2ec', 1.2);
    // あたまの てっぺん（白くて くろい すじ: ごましお）
    const crown = [[-38, -20.6], [-36, -27.4], [-28, -31], [-18, -32], [-10, -26], [-17, -21.6], [-25, -23], [-32, -21.6]];
    patch(ctx, body, crown, '#efeae2', 0.8);
    within(ctx, body, () => within(ctx, crown, () => {
      const r = seeded(2762);
      for (let k = 0; k < 22; k++) {
        const x = -36 + r() * 22;
        const y = -29.6 + r() * 7;
        stroke(ctx, [[x, y], [x + 2.2 + r() * 1.6, y + 0.3 + r() * 0.7]], 'rgba(26,24,26,0.85)', 0.55 + r() * 0.45, false);
      }
    }));
    // くろい ひげの もよう（くちばしの ねもとから ほおの 下へ）と 目の まわりの くろ
    patch(ctx, body, [[-38, -16], [-33, -16.4], [-28, -13.6], [-25.6, -9.4], [-28.6, -8], [-33, -11.4], [-37.8, -13.4]], black, 0.4);
    patch(ctx, body, [[-33.6, -19.4], [-30, -21.2], [-26.6, -19.6], [-27, -17], [-31, -16.4], [-33.6, -17.4]], 'rgba(30,26,28,0.75)', 0.6);
    within(ctx, body, () => furFlow(ctx, [[-26, -4], [-10, -2], [8, 8], [14, 22], [-6, 22], [-24, 12]], 110, 2.6, 0.8, 'rgba(110,70,56,0.28)', 2763, 0.28));
    volume(ctx, body, { dark: 0.1, wide: 3.6, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // つばさ（くろ）
    const W = foldedWing(ctx, [-13, 1.6], [36, 17.6], 17.6, {
      prim: '#1e1c1e', primFringe: 'rgba(170,170,180,0.6)',
      sec: '#222022', secFringe: 'rgba(120,120,134,0.5)',
      tert: '#2a2424', tertFringe: 'rgba(150,100,80,0.6)',
      great: '#1f1d1f', greatFringe: 'rgba(110,110,126,0.5)',
      median: '#8a6a5c', medianFringe: 'rgba(190,160,146,0.6)',
      lesser: '#a8806e', lesserLine: 'rgba(70,40,30,0.4)',
      edge: 'rgba(6,6,8,0.6)',
    }, { nPrim: 4, nSec: 4, primProj: 0.22, seed: 2764 });
    // 次列かざきりの 白い もよう
    RAW.shape(ctx, [W.A(0.44, -0.26), W.A(0.6, -0.22), W.A(0.64, -0.1), W.A(0.56, -0.04), W.A(0.45, -0.07)], '#f8f8f4', 'rgba(40,40,46,0.5)', 0.3);
    // つばさの かどの あお・くろ・白の こまかい しま（羽 1まいごとに しまが すこし ずれる）
    {
      const r = seeded(2765);
      for (let i = 0; i < 5; i++) {
        const v0 = -0.2 + i * 0.07;
        const quad = [W.A(0.17, v0 - 0.46), W.A(0.4, v0 - 0.36), W.A(0.4, v0 - 0.27), W.A(0.17, v0 - 0.37)];
        RAW.shape(ctx, quad, '#3f8ee0', null);
        RAW.within(ctx, quad, () => {
          const off = r() * 0.02;
          for (let u = 0.175 + off; u < 0.4; u += 0.03 + r() * 0.008) {
            RAW.stroke(ctx, [W.A(u, v0 - 0.5), W.A(u, v0 - 0.2)], 'rgba(14,16,30,0.9)', 0.55, false);
            RAW.stroke(ctx, [W.A(u + 0.012, v0 - 0.5), W.A(u + 0.012, v0 - 0.2)], 'rgba(226,240,255,0.85)', 0.35, false);
          }
        });
        RAW.shape(ctx, quad, null, 'rgba(10,14,30,0.6)', 0.25);
      }
    }
    // くちばし（太い。こい はいいろ）
    beak(ctx,
      [[-37.4, -20.4], [-42.6, -19.6], [-47.6, -16, 1], [-42, -16.2], [-37.4, -16.2]],
      [[-37.4, -16.2], [-42, -16.2], [-47.2, -15.8, 1], [-42, -13.6], [-37.6, -13]],
      lgrad(ctx, -42, -21, -42, -16, ['#4a4a50', '#2a2a2e']), '#34343a', '#0e0e12', { nostril: [-39.6, -18.6, 0.8, 0.4], shine: [[-39, -19.6], [-43.6, -18]] });
    birdEye(ctx, -30.2, -18.6, 2.1, { iris: '#d6d0de', pupil: 0.5, rim: 'rgba(14,12,14,0.9)' });
  },
};

// ---------- ツバメ（でんせんに とまる。真横・左むき） ----------
// 資料の 数字: 全長 約17cm。あたまは 小さく 平たく、くびは ほとんど 見えない。くちばしは とても 小さい（あたまの 1/4）で はばが ひろい。
// あしは とても みじかい。つばさは 長く、たたむと 先が こうさする。しっぽは からだの 半分で ふかく 2つに われ、外の 羽（オス）は つばさの 先より 下へ のびる。
// でんせんに からだを 45ど ほど 立てて とまる。
// 色: 上面は つやの ある あおぐろ。おでこと のどは あかちゃいろ。のどの 下に ほそい あおぐろの 帯。むね〜おなかは 白。
// くちばしは くろ、あしは くろっぽい
const SWALLOW_BODY = [
  { e: [-12, -22, 10.6, 9] },
  { e: [2, 5, 20, 12.4, 1.0] },
  { c: [-3, -15, 10, 12, 14, 7] },
  { e: [-3, 6, 11.4, 13.4] },
  { e: [4.6, 21, 4.6, 3.6] },
];
const swallow = {
  group: 'swallow', level: 1, similar: ['wagtail', 'bluetail', 'kingfisher'],
  box: [-40, -34, 46, 62],
  draw(ctx) {
    const edge = '#2a2e3e';
    const navy = '#1f2b4c';
    const red = '#a8432a';
    const body = blob(SWALLOW_BODY, { k: 5, step: 0.8 });
    // でんせん（ほそい ケーブル。すこし たるむ）
    stroke(ctx, [[-38, 26], [3, 27.6], [44, 26.4]], '#3a3a40', 1.7);
    stroke(ctx, [[-38, 25.6], [3, 27.2], [44, 26]], 'rgba(170,170,180,0.5)', 0.4);
    // しっぽの 外の 長い 羽（2本。むこうの 1本は すこし みじかく くらい）と まんなかの みじかい 羽
    feather(ctx, [13, 19], [36, 55], 2.6, '#18223e', 'rgba(8,10,20,0.7)', { tip: 0.05, base: 0.9, bend: -1.4 });
    tailFan(ctx, [13, 19], 0.98, 20, 5, 3, '#1c2644', 'rgba(8,10,20,0.7)', { fan: 0.1, tip: 0.6, fringe: 'rgba(90,110,170,0.6)', tipCol: 'rgba(240,240,240,0.9)', tipLen: 0.1 });
    feather(ctx, [12, 20], [29, 59], 2.8, navy, 'rgba(8,10,20,0.7)', { tip: 0.05, base: 0.9, bend: 1.2, fringe: 'rgba(90,110,170,0.6)' });
    // からだ: 下地は 白
    shape(ctx, body, lgrad(ctx, -18, -10, 4, 24, ['#fdfdfb', '#f0f0ec', '#d8d8d2']), null);
    // 上面（あおぐろ）: あたま（ほおまで）・せなか〜こし
    patch(ctx, body, [[-23, -19.6], [-22, -26], [-17, -30.4], [-8, -32], [0, -28], [6, -18], [12, -6], [18, 10], [19, 24], [12, 18], [6, 4], [0, -8], [-5, -13.6], [-10, -16.6], [-16, -18.6]], navy, 0.8);
    // のどの 下の あおぐろの 帯
    patch(ctx, body, [[-13.6, -5], [-8, -9.6], [-3, -10.6], [-0.6, -5], [-6, -1.6], [-12.6, -2.6]], navy, 0.6);
    // おでこ・のどの あかちゃいろ
    patch(ctx, body, [[-23, -23.4], [-20.6, -28.4], [-16.4, -27.6], [-17, -24], [-21, -22.2]], red, 0.4);
    patch(ctx, body, [[-22.6, -19.4], [-16, -18.8], [-10, -16.4], [-6, -11], [-9.6, -7], [-16, -9], [-21, -13.6]], red, 0.5);
    within(ctx, body, () => {
      // あおい つや
      stroke(ctx, [[-14, -29], [-4, -28], [4, -18]], 'rgba(90,120,220,0.35)', 2.4);
      stroke(ctx, [[5, -12], [11, 2], [15, 14]], 'rgba(90,120,220,0.3)', 2.6);
      furFlow(ctx, [[-14, -2], [-2, 0], [4, 12], [4, 22], [-8, 20], [-14, 8]], 60, 2.4, 1.1, 'rgba(150,150,150,0.3)', 2772, 0.28);
    });
    volume(ctx, body, { dark: 0.1, wide: 3.2, light: 0.1 });
    shape(ctx, body, null, edge, 0.5);
    // つばさ（長い。先は しっぽの まんなかを こえて こうさする）: むこうの つばさの 先を 先に 描く
    feather(ctx, [8, 14], [29, 45], 4, '#141c34', 'rgba(8,10,20,0.7)', { tip: 0.15, base: 0.9 });
    foldedWing(ctx, [-8, -6], [22, 46], 11.6, {
      prim: '#18203a', primFringe: 'rgba(90,110,170,0.55)',
      sec: '#1a2440', secFringe: 'rgba(96,116,180,0.6)',
      tert: '#1c2846', tertFringe: 'rgba(100,122,190,0.6)',
      great: '#1e2a4a', greatFringe: 'rgba(100,122,190,0.6)',
      median: navy, medianFringe: 'rgba(106,128,196,0.55)',
      lesser: '#22305a', lesserLine: 'rgba(120,140,210,0.45)',
      edge: 'rgba(6,8,18,0.65)',
    }, { nPrim: 5, nSec: 3, nGreat: 6, nMedian: 5, primProj: 0.5, seed: 2773 });
    // 足（とても みじかい。でんせんを つかむ）
    shank(ctx, [3.4, 22], [3.6, 25.4], 1.9, 1.7, '#3a3632', '#14120f', { rings: 0 });
    perchFoot(ctx, 3.6, 25.2, 5, '#3a3632', '#14120f', { drop: 0.3 });
    // くちばし（とても 小さい。くろ）
    beak(ctx,
      [[-21.8, -23], [-24.6, -22], [-27, -20.5, 1], [-24.6, -20.4], [-21.8, -20.5]],
      [[-21.8, -20.5], [-24.6, -20.4], [-26.8, -20.4, 1], [-24.4, -19.4], [-22, -19]],
      '#24221f', '#2e2a26', '#0c0a0a');
    birdEye(ctx, -16.2, -22.8, 1.7, { iris: '#1e140c', rim: 'rgba(110,120,160,0.7)' });
  },
};

export const SPECIES = {
  swallow,
  bushWarbler,
  bulbul,
  shrike,
  azureMagpie,
  jay,
  redstart,
  variedTit,
};

export const MARK_POINTS = {
  swallow: [[-15, -13.6], [30, 52], [6, -12], [-8, 8]],
  bushWarbler: [[0, -12], [-28, -20.6], [43, 3], [2.8, 26]],
  bulbul: [[-27, -26], [-23.6, -12.6], [44, 28], [-14, 6]],
  shrike: [[-24, -17], [-44, -18], [-22, -28], [9, 8]],
  azureMagpie: [[-25, -22], [14, 4], [88, 33], [-16, 6]],
  jay: [[-4, -4], [-26, -27], [-31, -12.4], [-10, 14]],
  redstart: [[-22, -27], [-28, -8], [-4, 16], [8, 6]],
  variedTit: [[-8, 16], [-24, -13], [-20, -27], [10, 8]],
};
// しせいを かえた 種類は、印の 点も 同じ ように 置きなおす（点は スズメと 同じ 向きで 決めて ある）
const POSES = {
  bushWarbler: pose(-0.14, -0.3),
  variedTit: pose(-1.45, -0.6),
  redstart: pose(0.04, 0.74),
  shrike: pose(0, 0.6),
  bulbul: pose(0, 0.46),
  azureMagpie: pose(0, -0.22),
  jay: pose(0.04, -0.27),
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = POSES[id] ? pts.map((p) => POSES[id].P(p).map(r2)) : pts;
