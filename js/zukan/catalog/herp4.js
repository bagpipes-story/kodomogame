// catalog/herp4.js — はちゅうるい・りょうせいるいの ずかん画 その3（v0.26.0）: カメ 4種・ワニ 2種・イモリ／サンショウウオ 2種。
// なかま（GROUPS）と タブ（ORDERS）は herp.js。registry.js が herp.js〜herp5.js を 1つに まとめる。
// きまり: かわいさより「その種類だと 見分けられる」こと（見分けポイント = i18n/zukan/herp.js の marks の とおりに 描く）。
// 組み方は OKを もらって いる 近い 種類から（別冊05 §3.2）:
//   カメ ← たんすいの ニホンイシガメ・ニホンスッポン（fresh4.js。上から 見た 絵なので、こうらは よこから 見た 形を 作りなおし、
//          あしの つめ・みずかき・もようの 描き方を もらった）、
//   ワニ ← どうぶつの イリエワニ（animal4.js。うろこの でっぱり・口の 歯）と トカゲの からだ（herp2.js の blob の 組み方）、
//   イモリ・サンショウウオ ← たんすいの アカハライモリ・オオサンショウウオ・オタマジャクシ（fresh4.js。からだ・あし・ひれ）。
// 真横から（左むき）。からだは blob の ひとつづきの りんかく、むこうがわの あしは 先に こい 色で 描く。口は とじて おだやかに。

import {
  PI, ell, shape, stroke, trace, disc, oval, within, vgrad, lgrad, rgrad, seeded, bbox,
  volume, mEye, blob, chain, resample, limb, sprinkle,
} from '../draw.js';
import { groundShadow, claw, pebbles } from './dino.js';

// ---------- 部品（この ファイルだけ） ----------

// ふちの ある 太い 線（ゆび など。fresh4.js の tube と 同じ）: まず ふちの 色で 太く、その 上に 中の 色
function tube(ctx, pts, w, fill, edge, ew = 0.35) {
  stroke(ctx, pts, edge, w + ew * 2);
  stroke(ctx, pts, fill, w);
}

// むこうがわの あし（blob の all: true の 形）を こい 色で ぬる
function farFill(ctx, parts, fill, edge, k = 2.2, step = 0.6) {
  for (const s of blob(parts, { k, step, all: true })) shape(ctx, s, fill, edge, 0.45);
}

// しっぽ・くびの ような ながい 部分を、なめらかな 芯（resample）と 太さの 列から blob の 部品に する（herp2.js と 同じ 作り）。
// chain だと 関節ごとに 小さな こぶが 出るので、こまかく 区切って つなぎめの とけあう はばを 小さく する（k1）。
function tailParts(spine, widths, { n = 16, k0 = 3, k1 = 0.4 } = {}) {
  const c = resample(spine, n);
  const wAt = (t) => {
    const x = t * (widths.length - 1);
    const i = Math.min(widths.length - 2, Math.floor(x));
    return widths[i] + (widths[i + 1] - widths[i]) * (x - i);
  };
  const out = [];
  for (let i = 0; i < n - 1; i++) {
    const r0 = wAt(i / (n - 1)) / 2;
    const r1 = Math.max(0.15, wAt((i + 1) / (n - 1)) / 2);
    out.push({ c: [c[i][0], c[i][1], r0, c[i + 1][0], c[i + 1][1], r1], k: i === 0 ? k0 : k1 });
  }
  return out;
}

// ふぞろいな まだら（形 pts の 中。大きさ・むき・かたちを そろえない）。where(x, y) が false の 場所には おかない
function blotches(ctx, pts, n, [rx0, rx1], [ry0, ry1], color, seed, where = null) {
  const rnd = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  within(ctx, pts, () => {
    let k = 0;
    let tries = 0;
    while (k < n && tries < n * 20) {
      tries++;
      const x = x0 + rnd() * (x1 - x0);
      const y = y0 + rnd() * (y1 - y0);
      if (where && !where(x, y)) continue;
      k++;
      const rx = rx0 + rnd() * (rx1 - rx0);
      const ry = ry0 + rnd() * (ry1 - ry0);
      const rot = (rnd() - 0.5) * 1.2;
      const e = ell(x, y, rx, ry, 9, rot).map(([px, py]) => [px + (rnd() - 0.5) * rx * 0.45, py + (rnd() - 0.5) * ry * 0.45]);
      shape(ctx, e, color, null);
    }
  });
}

// 芯に そった 帯（すじ もよう）の 形。spine = 芯、w = 芯の 点ごとの はば（はしは ほそく）。wob = ふちの ゆらぎ（ふぞろいに する）
function bandShape(spine, w, { n = 20, wob = 0, seed = 1 } = {}) {
  const c = resample(spine, n);
  const rnd = seeded(seed);
  const wAt = (t) => {
    const x = t * (w.length - 1);
    const i = Math.min(w.length - 2, Math.floor(x));
    return w[i] + (w[i + 1] - w[i]) * (x - i);
  };
  const up = [];
  const dn = [];
  for (let i = 0; i < n; i++) {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l;
    const ny = (b[0] - a[0]) / l;
    const h = wAt(i / (n - 1)) / 2;
    const j1 = 1 + (rnd() - 0.5) * wob;
    const j2 = 1 + (rnd() - 0.5) * wob;
    up.push([c[i][0] - nx * h * j1, c[i][1] - ny * h * j1]);
    dn.push([c[i][0] + nx * h * j2, c[i][1] + ny * h * j2]);
  }
  return [...up, ...dn.reverse()];
}

// 等高線（地図の 高さの 線と 同じ）: 0〜W × 0〜H の はんいで 高さ F(x, y) が level に なる 線を、こまかい 目（cell）で しらべて
// つないだ 線の 列に する。skip(x, y) が true の ところは 線を 切る。かえす 線は [点の 列, level の 番号]。
// 目の へりごとに 番号を つけて、となりの 目と 同じ 点を 共有する（文字の かぎで つなぐより ずっと はやい）
function isolines(F, W, H, cell, levels, skip = null) {
  const NX = Math.max(2, Math.round(W / cell));
  const NY = Math.max(2, Math.round(H / cell));
  const gx = W / NX;
  const gy = H / NY;
  const val = new Float64Array((NX + 1) * (NY + 1));
  for (let yi = 0; yi <= NY; yi++) for (let xi = 0; xi <= NX; xi++) val[yi * (NX + 1) + xi] = F(xi * gx, yi * gy);
  const V = (xi, yi) => val[yi * (NX + 1) + xi];
  const EH = NX * (NY + 1); // よこの へりの 数（たての へりは その あと）
  const out = [];
  levels.forEach((lv, li) => {
    const pt = new Map(); // へりの 番号 → 点
    const adj = new Map(); // へりの 番号 → つながる へり
    const edgePt = (id, x0, y0, x1, y1, v0, v1) => {
      if (!pt.has(id)) {
        const f = (v0 - lv) / (v0 - v1);
        pt.set(id, [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f]);
      }
      return id;
    };
    const link = (a, b) => {
      const [p, q] = [pt.get(a), pt.get(b)];
      if (skip && skip((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) return;
      if (!adj.has(a)) adj.set(a, []);
      if (!adj.has(b)) adj.set(b, []);
      adj.get(a).push(b);
      adj.get(b).push(a);
    };
    for (let yi = 0; yi < NY; yi++) {
      for (let xi = 0; xi < NX; xi++) {
        const v0 = V(xi, yi);
        const v1 = V(xi + 1, yi);
        const v2 = V(xi + 1, yi + 1);
        const v3 = V(xi, yi + 1);
        const lo = Math.min(v0, v1, v2, v3);
        const hi = Math.max(v0, v1, v2, v3);
        if (lv < lo || lv >= hi) continue;
        const x0 = xi * gx;
        const y0 = yi * gy;
        const ids = [];
        // 上・右・下・左の へり
        if ((v0 < lv) !== (v1 < lv)) ids.push(edgePt(yi * NX + xi, x0, y0, x0 + gx, y0, v0, v1));
        if ((v1 < lv) !== (v2 < lv)) ids.push(edgePt(EH + yi * (NX + 1) + xi + 1, x0 + gx, y0, x0 + gx, y0 + gy, v1, v2));
        if ((v2 < lv) !== (v3 < lv)) ids.push(edgePt((yi + 1) * NX + xi, x0 + gx, y0 + gy, x0, y0 + gy, v2, v3));
        if ((v3 < lv) !== (v0 < lv)) ids.push(edgePt(EH + yi * (NX + 1) + xi, x0, y0 + gy, x0, y0, v3, v0));
        for (let h = 0; h + 1 < ids.length; h += 2) link(ids[h], ids[h + 1]);
      }
    }
    // つなぐ（はしの 点から さきに たどり、のこりは とじた わ）
    const seen = new Set();
    const trail = (start) => {
      const line = [pt.get(start)];
      seen.add(start);
      let prev = -1;
      let cur = start;
      for (;;) {
        const nx = adj.get(cur).find((j) => j !== prev && !seen.has(j));
        if (nx === undefined) {
          if (adj.get(cur).includes(start) && line.length > 2 && prev !== start) line.push(pt.get(start));
          break;
        }
        seen.add(nx);
        line.push(pt.get(nx));
        prev = cur;
        cur = nx;
      }
      return line;
    };
    for (const [id, a] of adj) if (a.length === 1 && !seen.has(id)) out.push([trail(id), li]);
    for (const id of adj.keys()) if (!seen.has(id)) out.push([trail(id), li]);
  });
  return out;
}

// ---------- カメの こうら（よこから・すこし 上から 見る） ----------
// こうらを「前後に のびた だえんの ドーム」と 考えて、すこし 上から 見た 形を 計算する。
// こうらの 上の 点は (u, f) で 表す: u = 前の はし(0) → うしろの はし(1)、f = せなかの まんなか(0) → てまえの ふち(+π/2)、むこうの ふち(−π/2)。
// 板の さかい・すじ（キール）・もようを (u, f) で 決めて 画面に うつすので、もようが ドームの まるみに そって まがり、
// むこうがわの かくれる ところは 描かない（よこから 描いた 絵に 板の 線を 手で 引くと、ドームに 見えず 平らな 板に 見えた ため）。
// x0・L = こうらの 前の はしの x と 長さ、base = ふち（へり）の 高さ、Wm = いちばん ひろい ところの はばの 半分、Hm = ふちからの 高さ、
// uh = いちばん 高い ところ、p = 上から 見た だえんの かどの まるさ、q = よこから 見た ドームの まるさ、e = 小さいほど 上が 平ら（はこがた）、
// tilt = 上から 見る 角度（度）、keels = もりあがった すじ [{ f, w, h, at, lo }]（at を 書くと 板ごとの こぶに なる）、frontLift・rearLift = ふちの 前・うしろの そりあがり
function shellModel({ x0, L, base, Wm, Hm, uh = 0.45, p = 2.2, q = 2, e = 0.7, tilt = 14, keels = [], frontLift = 0, rearLift = 0 }) {
  const th = (tilt * PI) / 180;
  const ct = Math.cos(th);
  const st = Math.sin(th);
  const W = (u) => Wm * Math.max(0, 1 - Math.abs(2 * u - 1) ** p) ** (1 / p);
  const H = (u) => {
    const d = Math.min(1, u < uh ? (uh - u) / uh : (u - uh) / (1 - uh));
    return Hm * Math.max(0, 1 - d ** q) ** (1 / q);
  };
  // 板ごとに もりあがる すじ（板の まんなかで 高く、さかいで ひくい）。at = 板の さかいの u、lo = さかいでの 高さの わりあい
  const knob = (u, at, lo) => {
    for (let i = 0; i < at.length - 1; i++) if (u >= at[i] && u <= at[i + 1]) return lo + (1 - lo) * Math.sin((PI * (u - at[i])) / (at[i + 1] - at[i]));
    return lo;
  };
  const B = (u) => base - frontLift * Math.max(0, 1 - u / 0.3) ** 2 - rearLift * Math.max(0, (u - 0.7) / 0.3) ** 2;
  const hgt = (u, f) => {
    const c = Math.max(0, Math.cos(f));
    let h = H(u) * c ** e;
    for (const k of keels) h += k.h * Math.exp(-(((f - k.f) / k.w) ** 2)) * Math.min(1, H(u) / (Hm * 0.5)) * (k.at ? knob(u, k.at, k.lo ?? 0.5) : 1);
    return h;
  };
  const P = (u, f) => [x0 + u * L, B(u) - hgt(u, f) * ct + W(u) * Math.sin(f) * st];
  // 上の りんかく（いちばん 上に 見える 点の f）を u ごとに しらべる。
  // 線を 描く たびに しらべると おそい（クサガメで 100ms を こえた）ので、はじめに u の 表を 作って あいだは 直線で おぎなう
  const NF = 64;
  const fsil0 = (u) => {
    let best = 0;
    let by = Infinity;
    for (let i = 0; i <= NF; i++) {
      const f = -PI / 2 + (PI * i) / NF;
      const y = P(u, f)[1];
      if (y < by) { by = y; best = f; }
    }
    return best;
  };
  const NT = 160;
  const ftab = Array.from({ length: NT + 1 }, (_, i) => fsil0(i / NT));
  const fsil = (u) => {
    const x = Math.max(0, Math.min(1, u)) * NT;
    const i = Math.min(NT - 1, Math.floor(x));
    return ftab[i] + (ftab[i + 1] - ftab[i]) * (x - i);
  };
  const NU = 56;
  const us = [];
  for (let i = 0; i <= NU; i++) us.push((1 - Math.cos((PI * i) / NU)) / 2);
  const top = us.map((u) => P(u, fsil0(u)));
  const bot = us.map((u) => P(u, PI / 2));
  const outline = [...top, ...bot.slice(1, -1).reverse()];
  const vis = (u, f) => f >= fsil(u) - 0.02;
  // (u, f) の 列を こまかく して 画面の 点に（とじた 形 = closed）
  const dens = (uvs, n = 6, closed = true) => {
    const out = [];
    const m = uvs.length;
    for (let i = 0; i < (closed ? m : m - 1); i++) {
      const a = uvs[i];
      const b = uvs[(i + 1) % m];
      for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }
    if (!closed) out.push(uvs[m - 1]);
    return out;
  };
  const poly = (uvs, n = 6) => dens(uvs, n).map(([u, f]) => P(u, f));
  // 線（見える ところだけ）
  const seam = (ctx, uvs, color, w, n = 8) => {
    let run = [];
    for (const [u, f] of dens(uvs, n, false)) {
      if (vis(u, f)) run.push(P(u, f));
      else {
        if (run.length > 1) stroke(ctx, run, color, w);
        run = [];
      }
    }
    if (run.length > 1) stroke(ctx, run, color, w);
  };
  return { P, W, H, B, hgt, fsil, vis, outline, top, bot, poly, seam, dens, x0, L };
}

// みずかきの ある あし（よこから・すこし 上から）。wrist = 手くび、ang = ゆびの むき（度。180 = 左＝前、0 = 右＝うしろ）、
// n 本の ゆびを spread（度）の はばで 扇に ひろげ、じめんに ねた ゆびは 上から 見て ひらたく つぶす（flat）。
// ゆびの 先の あいだに みずかき（うすい まく。ふちは ゆびの あいだで へこむ）、先に するどい つめ
function webFoot(ctx, wrist, ang, len, n, spread, fill, edge, { flat = 0.42, w = 1.6, web = null, nail = '#2a2418', clawLen = 2.4, lens = null, scal = 0.56, reach = 0.86, webEdge = edge } = {}) {
  const [x, y] = wrist;
  const tips = [];
  for (let i = 0; i < n; i++) {
    const a = ((ang + (i / (n - 1) - 0.5) * spread) * PI) / 180;
    const L = len * (lens ? lens[i] : 1);
    tips.push([x + Math.cos(a) * L, y + Math.sin(a) * L * flat + (1 - Math.abs(Math.cos(a))) * 0.3, a]);
  }
  // みずかき（ゆびの 先の 少し 手前まで。あいだで へこむ）
  if (web) {
    const pts = [[x, y]];
    for (let i = 0; i < n; i++) {
      const [tx, ty] = tips[i];
      pts.push([x + (tx - x) * reach, y + (ty - y) * reach]);
      if (i < n - 1) {
        const [ux, uy] = tips[i + 1];
        pts.push([x + ((tx + ux) / 2 - x) * scal, y + ((ty + uy) / 2 - y) * scal]);
      }
    }
    shape(ctx, pts, web, webEdge, 0.35);
  }
  for (const [tx, ty, a] of tips) {
    tube(ctx, [[x, y], [x + (tx - x) * 0.55, y + (ty - y) * 0.55 + 0.2], [tx, ty]], w, fill, edge, 0.3);
    if (clawLen > 0) claw(ctx, [tx, ty], Math.atan2(ty - y, tx - x), clawLen, w * 0.62, nail, 'rgba(16,12,8,0.75)', Math.cos(a) < 0 ? -0.3 : 0.3);
  }
}

// ---------- アカミミガメ（よこから・左むき・あたまを 出して あるく） ----------
// 資料の 数字: こうら 20〜28cm。こうらは ひくい だえんの ドーム（高さは 長さの 3わり ちょっと）で、うしろの ふちが すこし ぎざぎざ。
// あたまは こうらの 長さの 5ぶんの1 くらい。目の うしろに あかい もよう（ながい だえん。ここが 名前の もと）。
// あたま・くび・あしは こい みどりに きいろい すじ が たくさん。こうらは みどり〜オリーブで、板ごとに きいろい すじと ふち。
// あしは 太く、ゆびの あいだに みずかき、まえあしは 5本・うしろあしは 4本の するどい つめ。あるく ときは こうらを じめんから もちあげる
const SLIDER = (() => {
  const G = 26;
  const S = shellModel({ x0: -48, L: 114, base: 9, Wm: 42, Hm: 30, uh: 0.44, p: 2.1, q: 1.7, e: 0.6, tilt: 13, frontLift: 2.2, rearLift: 1.4 });
  // あし（てまえの まえあしは 前へ ふみだし、うしろあしは うしろへ けりだす。むこうの あしは その ぎゃく）。太く みじかい
  const nearF = [[-30, 9, 8], [-40.6, 15.6, 6.4], [-45.6, 22.4, 4.6]];
  const farF = [[-22, 8, 6.6], [-19, 15.6, 5.2], [-22, 22.6, 3.8]];
  const nearH = [[38, 9, 9], [48.4, 16, 7], [53.4, 22.6, 5]];
  const farH = [[32, 8, 7.6], [28, 15.4, 5.8], [25, 22.6, 4.2]];
  return {
    G, S, nearF, farF, nearH, farH,
    // 板の ならび: せなかの 板（5まい）・よこの 板（4まい）・ふちの 板（12まい）。fV = せなかと よこの 板の さかい、fM = よこと ふちの 板の さかい
    plates: { fV: 0.44, fM: 1.36, vU: [0.05, 0.22, 0.4, 0.58, 0.76, 0.95], cU: [0.06, 0.29, 0.51, 0.73, 0.94], mU: Array.from({ length: 13 }, (_, i) => 0.02 + (0.96 * i) / 12) },
    skin: [
      { e: [6, 10, 46, 10] }, // こうらの 中の からだ（見えない。くび・あしを つなぐ）
      // くび（こうらの 前の 下から 前へ。すこし 上へ。あたまと 同じ くらい 太い）
      ...tailParts([[-38, 9], [-50, 5.4], [-60, 0.6], [-68, -3.4]], [18, 15, 13, 12], { n: 9, k0: 5, k1: 0.6 }),
      { e: [-76.6, -6.4, 10, 7, -0.08], k: 4 }, // あたま（まるく ふかい）
      { e: [-85.6, -6, 6, 5.6, -0.04], k: 3.4 }, // はなさき（みじかく にぶい）
      { e: [-79, -2.4, 9.4, 4.2, -0.04], k: 3 }, // あご
      ...chain(nearF, 3),
      { e: [-47.6, 23.8, 5, 2.4, 0], k: 2 }, // まえあしの てのひら
      ...chain(nearH, 3.4),
      { e: [55, 24, 5.2, 2.4, 0], k: 2 }, // うしろあしの 足の うら
      // しっぽ（みじかい。こうらの うしろから 下へ）
      ...tailParts([[56, 12], [63, 15], [70, 18.6]], [9, 6, 1.6], { n: 8, k0: 3, k1: 0.4 }),
    ],
    far: [...chain(farF, 2.6), { e: [-23.6, 23.8, 4, 2.2, 0], k: 2 }, ...chain(farH, 3), { e: [24.6, 24, 4.4, 2.2, 0], k: 2 }],
  };
})();
// アカミミガメの こうらの きいろい 線（形は きまって いるので はじめの 1回だけ 計算して とっておく）。
// きいろの もようは ほそい 線（はば 0.55〜1.45）を たくさん。1本ずつ ほそい くろの ふちどりが ある。
// よこの 板には「まんなかの たての すじ」と、そのまわりを 板の 形に そって まわる ほそい 線（ところどころ 小さな わや 枝わかれ）。
// （太い 線を 2〜4本 おくと ひらがな・かんじの 字に、手で わを かさねると 的や 迷路・「回」の 字に 見えた）
// 線の 長さ
const plen = (pl) => {
  let L = 0;
  for (let j = 1; j < pl.length; j++) L += Math.hypot(pl[j][0] - pl[j - 1][0], pl[j][1] - pl[j - 1][1]);
  return L;
};
// 線の はじめから s0〜s1 の 長さの ところだけ を 切りだす
function cutArc(pl, s0, s1) {
  const out = [];
  let acc = 0;
  for (let j = 1; j < pl.length; j++) {
    const [ax, ay] = pl[j - 1];
    const [bx, by] = pl[j];
    const l = Math.hypot(bx - ax, by - ay);
    const lerp = (s) => { const f = l ? (s - acc) / l : 0; return [ax + (bx - ax) * f, ay + (by - ay) * f]; };
    if (acc + l >= s0 && acc <= s1) {
      if (!out.length) out.push(lerp(Math.max(s0, acc)));
      if (acc + l <= s1) out.push([bx, by]);
      else { out.push(lerp(s1)); break; }
    }
    acc += l;
  }
  return out;
}
// よこの 板 1まいの まわりの ほそい 線（板の 中の 座標: x = 前→うしろ 0〜SW、y = 上→下 0〜SH。sx(y) = まんなかの すじの x）。
// 等高線（さかいと すじからの きょり）を そのまま 引くと、板ごとに 大きな わが かさなって「0」「D」「◎」「回」の 字に 見えた。
// そこで「流れの 線」に する: 線は 等高線の むきに すすみながら、場所ごとに すこし 内・外へ ずれる（ずれる むきは ゆるい なみ）ので
// わに ならず、うずを まいたり となりの 線に 合流したり する。となりの 線に dtest まで 近づいたら、その 線に つないで おわる
// （はしが みどりの 中で ぽつんと おわらない）。線と 線の あいだは だいたい dsep（ゆびの もんの ような こまかい 網）
function costalLines(SW, SH, sx, tTop, tBot, r, { dsep = 2, dtest = 1.05, h = 0.35 } = {}) {
  const kk = 1.6;
  const db = (x, y) => -kk * Math.log(Math.exp(-x / kk) + Math.exp(-(SW - x) / kk) + Math.exp(-y / kk) + Math.exp(-(SH - y) / kk));
  const F = (x, y) => Math.min(db(x, y), Math.abs(x - sx(y)) + 0.6);
  const p = [r() * 6, r() * 6, r() * 6, r() * 6];
  const drift = (x, y) => 0.5 * Math.sin(x * 0.33 + y * 0.21 + p[0]) + 0.3 * Math.sin(-x * 0.19 + y * 0.43 + p[1]);
  const dir = (x, y) => {
    const e = 0.3;
    let gx = F(x + e, y) - F(x - e, y);
    let gy = F(x, y + e) - F(x, y - e);
    const l = Math.hypot(gx, gy);
    if (l < 1e-4) return null;
    gx /= l;
    gy /= l;
    const a = drift(x, y);
    const c = Math.cos(a);
    const sn = Math.sin(a);
    return [-gy * c + gx * sn, gx * c + gy * sn];
  };
  // 近くの 点を はやく さがす ための ます目（1ますに その 中の 点と 線の 番号）
  const G = dsep;
  const NX = Math.ceil(SW / G) + 1;
  const grid = new Map();
  const put = (x, y, id, idx) => {
    const k = Math.floor(x / G) + Math.floor(y / G) * NX;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push([x, y, id, idx]);
  };
  // (x, y) から rad いないで いちばん 近い 点。自分の 線（id）の 点は、線に そって idx の 近い（すぐ うしろの）ものを のぞく
  const near = (x, y, rad, id = -9, idx = 0) => {
    let best = null;
    let bd = rad;
    const cx = Math.floor(x / G);
    const cy = Math.floor(y / G);
    for (let j = cy - 1; j <= cy + 1; j++) {
      for (let i = cx - 1; i <= cx + 1; i++) {
        for (const q of grid.get(i + j * NX) ?? []) {
          if (q[2] === id && Math.abs(q[3] - idx) * h < 7) continue;
          const d = Math.hypot(q[0] - x, q[1] - y);
          if (d < bd) { bd = d; best = q; }
        }
      }
    }
    return best;
  };
  const inside = (x, y) => Math.min(x, SW - x, y, SH - y) > 0.8;
  // まんなかの すじ（id = -1）
  for (let k = 0; k <= 60; k++) { const y = (tTop + (tBot - tTop) * (k / 60)) * SH; put(sx(y), y, -1, 0); }
  const lines = [];
  // 種から 1方向に すすむ（sgn = ±1。idx は 種から +1, +2 … または −1, −2 …）。合流先に ついたら その 点を たして おわる
  const run = (x0, y0, sgn, id) => {
    const pts = [];
    let x = x0;
    let y = y0;
    let prev = null;
    for (let n = 1; n < 200; n++) {
      let d = dir(x, y);
      if (!d) break;
      if (prev ? d[0] * prev[0] + d[1] * prev[1] < 0 : sgn < 0) d = [-d[0], -d[1]];
      let d2 = dir(x + d[0] * h * 0.5, y + d[1] * h * 0.5);
      if (!d2) break;
      if (d2[0] * d[0] + d2[1] * d[1] < 0) d2 = [-d2[0], -d2[1]];
      x += d2[0] * h;
      y += d2[1] * h;
      prev = d2;
      if (!inside(x, y)) { pts.push([x, y]); break; }
      const hit = near(x, y, dtest, id, n * sgn);
      if (hit) { pts.push([x, y], [hit[0], hit[1]]); break; }
      pts.push([x, y]);
      put(x, y, id, n * sgn);
    }
    return pts;
  };
  const seeds = [];
  for (let k = 1; k < 12; k++) {
    const y = (tTop + (tBot - tTop) * (k / 12)) * SH;
    seeds.push([sx(y) - dsep, y], [sx(y) + dsep, y]);
  }
  while (seeds.length) {
    const [x, y] = seeds.splice(Math.floor(r() * Math.min(seeds.length, 4)), 1)[0];
    if (!inside(x, y) || near(x, y, dsep * 0.95)) continue;
    const id = lines.length;
    put(x, y, id, 0);
    const fwd = run(x, y, 1, id);
    const back = run(x, y, -1, id);
    const pl = [...back.reverse(), [x, y], ...fwd];
    if (plen(pl) < 3) {
      // みじかい 線は すてる（ます目からも のぞく）
      for (const list of grid.values()) for (let j = list.length - 1; j >= 0; j--) if (list[j][2] === id) list.splice(j, 1);
      continue;
    }
    lines.push(pl);
    // 次の 種: 線の よこ dsep の ところ
    for (let k = 2; k < pl.length - 2; k += 4) {
      const [ax, ay] = pl[k - 1];
      const [bx, by] = pl[k + 1];
      const l = Math.hypot(bx - ax, by - ay) || 1;
      const nx = -(by - ay) / l;
      const ny = (bx - ax) / l;
      seeds.push([pl[k][0] + nx * dsep, pl[k][1] + ny * dsep], [pl[k][0] - nx * dsep, pl[k][1] - ny * dsep]);
    }
  }
  return lines.map((pl) => [pl, 0.55]);
}

let sliderLines = null;
function sliderPattern() {
  if (sliderLines) return sliderLines;
  const S = SLIDER.S;
  const { fV, fM, vU, cU, mU } = SLIDER.plates;
  const rnd = seeded(4412);
  const lines = [];
  const add = (pts, w) => { if (pts.length > 1) lines.push([pts, w]); };
  const fs = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
  // よこの 板 i の 中の 点（s = 前(0)→うしろ(1)、t = 上(0)→下(1)）。前後の さかいは 下ほど すこし 前へ（さかいの 線と 同じ）
  const at = (i, s, t) => S.P(cU[i] + (cU[i + 1] - cU[i]) * s - 0.02 * t, fV + (fM - fV) * t);
  for (let i = 0; i < 4; i++) {
    const r = seeded(4460 + i * 7);
    const a0 = at(i, 0, 0.5);
    const a1 = at(i, 1, 0.5);
    const b0 = at(i, 0.5, 0);
    const b1 = at(i, 0.5, 1);
    const SW = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]); // 板の はば（絵の 単位）
    const SH = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]); // 板の 高さ
    // まんなかの たての すじ（ゆるく うねる。上の さかいの 近くで 2つに わかれるか、とちゅうで きえる）
    const sc0 = 0.4 + r() * 0.2;
    const ph = [r() * 6, r() * 6];
    const sc = (t) => sc0 + 0.035 * Math.sin(5 * t + ph[0]) + 0.02 * Math.sin(11 * t + ph[1]) - 0.04 * t;
    const fork = r() < 0.6;
    const tTop = fork ? 0 : 0.08 + r() * 0.1;
    const tBot = r() < 0.7 ? 1 : 0.9;
    const midT = fs(12).map((k) => tTop + (tBot - tTop) * k);
    add(midT.map((t) => at(i, sc(t), t)), 1.05);
    add(midT.filter((t) => t > 0.28 && t < 0.75).map((t) => at(i, sc(t), t)), 1.45);
    if (fork) {
      const tf = 0.18 + r() * 0.1;
      const ds = (r() < 0.5 ? -1 : 1) * (0.12 + r() * 0.06);
      add([at(i, sc(tf), tf), at(i, sc(tf) + ds * 0.5, tf * 0.45), at(i, sc(tf) + ds, 0)], 0.75);
    }
    for (const [pl, w] of costalLines(SW, SH, (y) => sc(y / SH) * SW, tTop, tBot, r)) add(pl.filter((_, j) => j % 2 === 0 || j === pl.length - 1).map(([x, y]) => at(i, x / SW, y / SH)), w);
  }
  // せなかの 板: ほそく うねる たての すじ（前→うしろ）と、左右 こうごに みじかい 小えだ（見える ところだけ）
  const addUF = (uvs, w) => {
    let run = [];
    for (const [u, f] of S.dens(uvs, 4, false)) {
      if (S.vis(u, f)) run.push(S.P(u, f));
      else { add(run, w); run = []; }
    }
    add(run, w);
  };
  for (let i = 0; i < 5; i++) {
    const u0 = vU[i] + 0.03 + rnd() * 0.02;
    const u1 = vU[i + 1] - 0.02 - rnd() * 0.03;
    const fm = 0.16 + rnd() * 0.06;
    const ph2 = rnd() * 6;
    const midL = fs(8).map((k) => [u0 + (u1 - u0) * k, fm + 0.05 * Math.sin(k * 7 + ph2)]);
    addUF(midL, 0.75);
    const k1 = 2 + Math.floor(rnd() * 3);
    const [bu, bf] = midL[k1];
    addUF([[bu, bf], [bu + 0.025, bf + 0.11], [bu + 0.04 + rnd() * 0.02, fV]], 0.6);
    if (rnd() < 0.7) {
      const [cu, cf] = midL[k1 + 2 + Math.floor(rnd() * 2)];
      addUF([[cu, cf], [cu + 0.02, cf - 0.1], [cu + 0.035, cf - 0.18]], 0.55);
    }
  }
  // ふちの 板: 板ごとに 下の ふちに そった きいろい へりと、きいろい たての すじ（はば・長さを ふぞろいに。ところどころ ない）
  // （板ごとに 長さ・太さ・本数を かえる。同じ すじを ならべると くしの 歯や バーコードに 見えた）
  // 下の へりは こうらの ふちに ぴったり（ふちから はなすと べつの 棒に 見えた）。たての すじは 下の へりに つける 板と
  // すこし 手前で とめる 板を まぜる（どの 板も へりに つけると 「⊥」の 字が ならんで 見えた）
  const low = (u, up) => { const [x, y] = S.P(u, PI / 2); return [x, y - up]; };
  for (let i = 0; i < 12; i++) {
    const kind = rnd();
    const ua = mU[i] + 0.005 + rnd() * 0.006;
    const ub = mU[i + 1] - 0.005 - rnd() * 0.006;
    add(fs(6).map((k) => low(ua + (ub - ua) * k, 0.8 + 0.12 * Math.sin(k * 2 + i))), [1.1, 1.3][i % 2]);
    if (kind < 0.12) continue;
    const um = mU[i] + (mU[i + 1] - mU[i]) * (0.3 + rnd() * 0.4);
    const w = [0.8, 1, 1.2][Math.floor(rnd() * 3)];
    const top = fM + 0.025 + rnd() * 0.045; // （f は ふちの 近くで 画面の 高さが 大きく かわるので、はばを せまく）
    const end = rnd() < 0.55 ? 1 : 1.9 + rnd() * 0.5; // 下の へりに つける か、手前で とめる か
    const lean = (rnd() - 0.5) * 0.008;
    const p0 = S.P(um, top);
    const p2 = low(um + lean, end);
    const p1 = [(p0[0] + p2[0]) / 2 + lean * 40, (p0[1] + p2[1]) / 2];
    add(kind < 0.3 ? [p1, p2] : [p0, p1, p2], w);
  }
  sliderLines = lines;
  return lines;
}

const redEaredSlider = {
  group: 'pondSlider', level: 1, similar: ['reevesTurtle'],
  box: [-93, -24, 74, 29],
  draw(ctx) {
    const T = SLIDER;
    const S = T.S;
    const edge = '#1a1e0e';
    const skin = '#4e5e2c';
    const farC = '#36421e';
    const yel = '#e2cc48';
    const red = '#d6301e';
    groundShadow(ctx, -62, 68, T.G + 0.2);
    // むこうがわの あし（こい 色）と ゆび（みずかき・つめ）
    webFoot(ctx, [-25, 23.6], 194, 7, 5, 64, farC, edge, { web: '#2e3818', w: 1.5, clawLen: 2.4 });
    webFoot(ctx, [27, 23.8], 346, 7, 4, 54, farC, edge, { web: '#2e3818', w: 1.6, clawLen: 2.2 });
    farFill(ctx, T.far, farC, edge, 2.6);
    // てまえの ゆび（まえ 5本・うしろ 4本。ゆびの あいだに ひろい みずかき）
    // みずかきは ひふより あかるく すこし すきとおる 色に して、ゆびの あいだの まくが 面に 見える ように する
    webFoot(ctx, [-49, 24], 184, 12.5, 5, 104, skin, edge, { web: 'rgba(186,200,122,0.9)', w: 1.15, clawLen: 2.6, flat: 0.62, lens: [0.78, 0.95, 1, 0.94, 0.8], scal: 0.8, reach: 0.94 });
    webFoot(ctx, [58, 24.2], 354, 11.8, 4, 86, skin, edge, { web: 'rgba(186,200,122,0.9)', w: 1.2, clawLen: 2.4, flat: 0.62, lens: [0.84, 1, 0.96, 0.82], scal: 0.8, reach: 0.94 });
    // ひふ（くび・あたま・あし・しっぽ を ひとつづきに）
    const body = blob(T.skin, { k: 4, step: 0.7 });
    shape(ctx, body, vgrad(ctx, -14, 26, ['#56662e', skin, '#3e4c22']), null);
    within(ctx, body, () => {
      // あたまと くびの きいろい すじ（すじの まわりは こい ふち。はばを ふぞろいに）
      const stripe = (sp, w, seed, col = yel) => {
        const b = bandShape(sp, w, { wob: 0.35, seed });
        shape(ctx, b, null, 'rgba(20,24,10,0.55)', 0.9);
        shape(ctx, b, col, null);
      };
      // 目の 下から あごへ（いちばん 太い）・あごの 下・あたまの 上・くびの よこ
      stripe([[-90, -2.6], [-84, -1.2], [-77, -0.6], [-70, 1.4], [-60, 5.6], [-50, 10]], [0.8, 2.4, 2.8, 2.8, 2.6, 2.2], 4401);
      stripe([[-84, 1.6], [-77, 2.8], [-68, 5.6], [-58, 10], [-50, 13.6]], [0.8, 1.8, 2.2, 2.2, 2], 4402);
      stripe([[-82, -11.4], [-76, -12], [-70, -10], [-62, -6.4], [-52, -1.6], [-44, 2]], [0.4, 1.4, 1.8, 2, 1.8, 1.4], 4403);
      stripe([[-68, -2.4], [-60, -0.6], [-52, 3], [-44, 6.4]], [0.6, 1.5, 1.7, 1.4], 4404);
      // あしの きいろい すじ（まえあしの 前の ふち・うしろあし・しっぽ）
      stripe([[-33, 11], [-40, 15.6], [-45.4, 21.6]], [1.4, 1.9, 1.4], 4406);
      stripe([[-37, 12], [-44, 17.6], [-49, 22.6]], [0.9, 1.3, 0.8], 4407);
      stripe([[42, 12], [49, 16.6], [53, 22]], [1.4, 1.9, 1.3], 4408);
      stripe([[58, 13.4], [65, 16.4], [70.6, 19]], [1.2, 1.2, 0.4], 4409);
      // 目の うしろの あかい もよう（ながい だえん。まわりに こい ふち）
      const patch = [[-76.6, -6.6], [-73, -9], [-67, -9.4], [-61, -8.4], [-56.6, -6.4], [-58, -4.2], [-63, -3.8], [-69, -4.2], [-74.4, -4.6]];
      shape(ctx, patch, null, 'rgba(20,24,10,0.6)', 1);
      shape(ctx, patch, lgrad(ctx, -77, -9, -57, -4, ['#e44428', red, '#b82416']), null);
    });
    pebbles(ctx, body, 4410, { dens: 60, r: 0.45, light: 'rgba(240,240,200,0.18)', dark: 'rgba(20,24,10,0.2)' });
    volume(ctx, body, { dark: 0.2, wide: 3, light: 0.1 });
    shape(ctx, body, null, edge, 0.55);
    // 口（とじて おだやか。くちばしの 先は すこし へこむ）・はなの あな・目（まるい ひとみ）。
    // 口の 線は まっすぐ よこに（うしろの はしを 上げると わらった 口に 見えた）
    stroke(ctx, [[-91.4, -3.6], [-89, -2.9], [-84, -2.7], [-78.6, -2.6], [-75, -2.6]], 'rgba(16,20,8,0.85)', 0.65);
    disc(ctx, -90.6, -8.6, 0.6, '#141808');
    mEye(ctx, -81.4, -8.2, 2.5, { iris: '#c8c050', pupil: 'round', pr: 0.5, ring: 'rgba(16,20,8,0.9)' });
    stroke(ctx, [[-83.2, -10.4], [-81.4, -11.2], [-79.6, -10.4]], 'rgba(16,20,8,0.35)', 0.5);
    // むねと おなかの こうら（ふちの 下の きいろい 帯。こい まだら）
    const bridge = [[-32, 15], [-20, 16.6], [0, 17.6], [20, 17.4], [32, 15.6], [33, 18.6], [20, 20.6], [0, 21.2], [-20, 20.4], [-31, 18.4]];
    shape(ctx, bridge, vgrad(ctx, 15, 21, ['#c8b450', '#a89238']), edge, 0.5);
    blotches(ctx, bridge, 6, [1.2, 2.4], [0.7, 1.2], 'rgba(40,36,14,0.55)', 4411);
    // こうら
    const sh = S.outline;
    shape(ctx, sh, lgrad(ctx, -20, -30, 20, 20, ['#768a3c', '#566a2a', '#384618']), null);
    within(ctx, sh, () => {
      const { fV, fM, vU, cU, mU } = T.plates;
      // きいろい 線: ふち（こい 色）→ きいろ の じゅんに、はばごとに まとめて 1回で ぬる
      // （線ごとに ふちと きいろを かさねると あとの 線の ふちが 前の 線を 切る。まとめて ぬると かさなった ところも こく ならない）
      const lines = sliderPattern();
      const paint = (extra, color) => {
        const groups = new Map();
        for (const [pts, w] of lines) {
          if (!groups.has(w)) groups.set(w, []);
          groups.get(w).push(pts);
        }
        for (const [w, list] of groups) {
          ctx.beginPath();
          for (const pts of list) trace(ctx, pts, false);
          ctx.strokeStyle = color;
          ctx.lineWidth = w + extra;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
      };
      paint(0.7, 'rgba(18,24,8,0.8)');
      paint(0, yel);
      // 板の さかい（こい 線）
      const line = 'rgba(22,26,10,0.85)';
      const fs = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
      S.seam(ctx, fs(30).map((t) => [0.04 + t * 0.92, fV]), line, 0.7);
      S.seam(ctx, fs(30).map((t) => [0.04 + t * 0.92, -fV]), line, 0.7);
      S.seam(ctx, fs(30).map((t) => [0.02 + t * 0.96, fM]), line, 0.7);
      for (const u of vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.01, 0], [u, fV]], line, 0.7);
      for (const u of cU.slice(1, -1)) S.seam(ctx, [[u, fV], [u - 0.02, fM]], line, 0.7);
      for (const u of mU.slice(1, -1)) S.seam(ctx, [[u, fM], [u, PI / 2]], line, 0.6);
    });
    volume(ctx, sh, { dark: 0.24, wide: 5, light: 0.14 });
    shape(ctx, sh, null, edge, 0.6);
  },
};

// ---------- クサガメ（よこから・左むき・すこし 上から 見て あるく） ----------
// 資料の 数字: こうら 18〜25cm。こうらは ひくい だえんの ドームで、たての もりあがった すじ（キール）が 3本（まんなかと 左右）。
// 3本 ぜんぶ 見える ように、ほかの カメより すこし 上から 見た すがたに した（真横だと むこうがわの すじが かくれる）。
// あたまは 大きめ（こうらの 5ぶんの1 より すこし 大きい）。あたまと くびの よこに きみどり〜きいろの くねくねした すじ と てん。
// 目の うしろに あかい もようは ない（アカミミガメとの ちがい）。こうらは こげちゃ（としを とると くろっぽい）、ひふは くろっぽい はいいろ
const REEVES = (() => {
  const G = 28;
  const S = shellModel({
    x0: -44, L: 108, base: 2, Wm: 34, Hm: 24, uh: 0.46, p: 2.2, q: 1.8, e: 0.62, tilt: 32, frontLift: 1.6, rearLift: 1.2,
    keels: [{ f: 0, w: 0.1, h: 2.2, at: [0.04, 0.22, 0.4, 0.58, 0.77, 0.96] }, { f: 0.56, w: 0.1, h: 2.6, at: [0.06, 0.29, 0.51, 0.73, 0.94] }, { f: -0.56, w: 0.1, h: 3, at: [0.06, 0.29, 0.51, 0.73, 0.94], lo: 0.35 }],
  });
  // あし（アカミミガメと ぎゃくの ふみだし: てまえの まえあしは うしろ、うしろあしは 前）
  const nearF = [[-26, 10, 7.6], [-28, 18, 6], [-33, 24.6, 4.4]];
  const farF = [[-30, 4, 6.4], [-39, 11, 5], [-44, 17.6, 3.6]];
  const nearH = [[36, 10, 8.4], [33, 18.6, 6.6], [28, 25, 4.8]];
  const farH = [[40, 3, 7], [49, 10, 5.4], [53, 17, 4]];
  return {
    G, S, nearF, farF, nearH, farH,
    skin: [
      { e: [8, 8, 44, 12] }, // こうらの 中の からだ（見えない）
      // くび（前へ すこし 上へ。太い）
      ...tailParts([[-34, 8], [-44, 3], [-52, -2.4], [-60, -6.4]], [19, 16, 14.6, 14], { n: 9, k0: 5, k1: 0.6 }),
      { e: [-70, -9, 11.6, 8, -0.06], k: 4 }, // あたま（大きく まるい）
      { e: [-80.4, -8.6, 6.4, 6.4, 0], k: 3.6 }, // はなさき（みじかく にぶい）
      { e: [-72.6, -4.4, 10.6, 4.8, -0.02], k: 3 }, // あご
      ...chain(nearF, 3),
      { e: [-35, 26.2, 5, 2.4, 0], k: 2 }, // まえあしの てのひら
      ...chain(nearH, 3.4),
      { e: [26.4, 26.6, 5.2, 2.4, 0], k: 2 }, // うしろあしの 足の うら
      ...tailParts([[54, 12], [62, 16], [68, 21]], [8, 5, 1], { n: 8, k0: 3, k1: 0.4 }), // しっぽ（みじかい）
    ],
    far: [...chain(farF, 2.6), { e: [-45.6, 19, 4, 2.2, 0], k: 2 }, ...chain(farH, 3), { e: [55, 18.4, 4.4, 2.2, 0], k: 2 }],
  };
})();
const reevesTurtle = {
  group: 'pondTurtle', level: 2, similar: ['redEaredSlider', 'alligatorSnappingTurtle', 'ryukyuLeafTurtle'],
  box: [-88, -30, 70, 31],
  draw(ctx) {
    const T = REEVES;
    const S = T.S;
    const edge = '#16120c';
    const skin = '#4a4a3a';
    const farC = '#2e2e24';
    const lime = '#c4d860';
    groundShadow(ctx, -56, 62, T.G + 0.2);
    // むこうがわの あし（こい 色。すこし 上から 見るので 足は てまえより 上に ある）
    webFoot(ctx, [-46, 18.6], 192, 7, 5, 60, farC, edge, { web: '#26261c', w: 1.5, clawLen: 2.4 });
    webFoot(ctx, [57, 18.6], 352, 7, 4, 50, farC, edge, { web: '#26261c', w: 1.6, clawLen: 2.2 });
    farFill(ctx, T.far, farC, edge, 2.6);
    webFoot(ctx, [-36.6, 26.6], 190, 9, 5, 70, skin, edge, { web: '#5e5e4a', w: 1.9, clawLen: 3, flat: 0.5 });
    webFoot(ctx, [24, 26.8], 186, 9.2, 4, 60, skin, edge, { web: '#5e5e4a', w: 2, clawLen: 2.6, flat: 0.5 });
    // ひふ
    const body = blob(T.skin, { k: 4, step: 0.7 });
    shape(ctx, body, vgrad(ctx, -18, 28, ['#55554a', skin, '#36362a']), null);
    within(ctx, body, () => {
      // あたまと くびの よこの きみどりの くねくね もよう（ふとさ・まがりを ふぞろいに。ところどころ 切れて 点に なる）
      const rnd = seeded(4421);
      const wavy = (x0, y0, x1, y1, amp, per, w, seed) => {
        const r = seeded(seed);
        const pts = [];
        const n = 14;
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const ph = t * per * PI * 2 + r() * 0.6;
          pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(ph) * amp * (0.7 + r() * 0.5)]);
        }
        const ws = pts.map((_, i) => w * (0.75 + r() * 0.5) * (i === 0 || i === n ? 0.5 : 1));
        const b = bandShape(pts, ws, { n: 36, wob: 0.3, seed: seed + 7 });
        shape(ctx, b, null, 'rgba(16,14,8,0.5)', 0.8);
        shape(ctx, b, lime, null);
      };
      // 目の うしろから くびへ（3本）・あごの 下（2本）
      wavy(-69, -10.6, -36, 0, 1.1, 2.2, 2, 4422);
      wavy(-75, -5.2, -38, 6.4, 1.2, 2.6, 2.2, 4423);
      wavy(-79, -2, -56, 2.6, 0.8, 1.4, 1.7, 4424);
      wavy(-63, -14.6, -42, -6.6, 0.9, 1.6, 1.6, 4425);
      wavy(-57, 4.4, -38, 11, 1, 1.6, 1.8, 4426);
      // こまかい てん（すじの あいだ）
      for (let i = 0; i < 12; i++) {
        const x = -70 + rnd() * 28;
        const y = -8 + (x + 70) * 0.3 + rnd() * 12;
        shape(ctx, ell(x, y, 0.7 + rnd() * 0.7, 0.5 + rnd() * 0.5, 8, rnd() * PI), lime, null);
      }
      // あしの うろこの すじ
      for (const J of [T.nearF, T.nearH]) {
        for (let k = 0; k < 4; k++) {
          const t = 0.2 + k * 0.2;
          const x = J[0][0] + (J[2][0] - J[0][0]) * t;
          const y = J[0][1] + (J[2][1] - J[0][1]) * t + 2;
          stroke(ctx, [[x - 3, y - 0.6], [x, y + 0.4], [x + 3, y - 0.4]], 'rgba(16,14,8,0.35)', 0.5);
        }
      }
    });
    pebbles(ctx, body, 4427, { dens: 60, r: 0.45, light: 'rgba(230,230,210,0.16)', dark: 'rgba(16,14,8,0.2)' });
    volume(ctx, body, { dark: 0.2, wide: 3, light: 0.1 });
    shape(ctx, body, null, edge, 0.55);
    // 口・はなの あな・目（こうさいは うすい きみどり。目の うしろは もようの ない はいいろ）
    // 口の 線は まっすぐ よこに、うしろで ほんの すこし 下がる（うしろの はしを 上げると わらった 口に 見えた）
    stroke(ctx, [[-85.8, -6.2], [-82.6, -5.3], [-77, -5], [-71, -4.9], [-66.8, -4.7]], 'rgba(12,10,6,0.85)', 0.65);
    disc(ctx, -85.4, -11.8, 0.6, '#12100a');
    mEye(ctx, -75.6, -11.8, 2.7, { iris: '#b8c070', pupil: 'round', pr: 0.5, ring: 'rgba(12,10,6,0.9)' });
    stroke(ctx, [[-77.5, -14.3], [-75.6, -15.1], [-73.7, -14.3]], 'rgba(12,10,6,0.35)', 0.5);
    // こうら（こげちゃ。板ごとに すこし あかるい まんなかと 年輪の すじ）
    const sh = S.outline;
    shape(ctx, sh, lgrad(ctx, -20, -36, 20, 24, ['#6a5238', '#4a3824', '#2a1e12']), null);
    within(ctx, sh, () => {
      const rnd = seeded(4428);
      const fV = 0.3;
      const fM = 1.34;
      const vU = [0.04, 0.22, 0.4, 0.58, 0.77, 0.96];
      const cU = [0.06, 0.29, 0.51, 0.73, 0.94];
      const mU = [];
      for (let i = 0; i <= 12; i++) mU.push(0.02 + (0.96 * i) / 12);
      // 板の まんなかを すこし あかるく、ふちへ くらく（板ごとの ふくらみ）と、年輪の すじ
      // 板ごとの 年輪（板の 形に そった かどの まるい わ。ゆがませて そろえない）
      const scute = (u0, u1, f0, f1, seed) => {
        const r = seeded(seed);
        const um = (u0 + u1) / 2 + (r() - 0.5) * 0.02;
        const fm = (f0 + f1) / 2 + (r() - 0.5) * 0.04;
        for (const [s, col] of [[0.88, 'rgba(120,94,62,0.16)'], [0.6, 'rgba(130,104,70,0.16)'], [0.32, 'rgba(146,116,80,0.18)']]) {
          const du = ((u1 - u0) / 2) * s;
          const df = ((f1 - f0) / 2) * s;
          const pts = [];
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * PI * 2;
            const c = Math.cos(a);
            const sn = Math.sin(a);
            const j = 1 + (r() - 0.5) * 0.12;
            pts.push([um + du * Math.sign(c) * Math.abs(c) ** 0.5 * j, fm + df * Math.sign(sn) * Math.abs(sn) ** 0.5 * j]);
          }
          shape(ctx, S.poly(pts, 2), col, 'rgba(24,16,8,0.18)', 0.35);
        }
      };
      let sd = 4430;
      for (let i = 0; i < 5; i++) scute(vU[i] + 0.01, vU[i + 1] - 0.01, -fV + 0.03, fV - 0.03, sd++);
      for (let i = 0; i < 4; i++) {
        scute(cU[i] + 0.01, cU[i + 1] - 0.01, fV + 0.03, fM - 0.03, sd++);
        scute(cU[i] + 0.01, cU[i + 1] - 0.01, -fM + 0.03, -fV - 0.03, sd++);
      }
      // 板の さかい
      const line = 'rgba(14,10,6,0.9)';
      const fs = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
      for (const f of [fV, -fV, fM, -fM]) S.seam(ctx, fs(30).map((t) => [0.03 + t * 0.94, f]), line, 0.7);
      for (const u of vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.01, 0], [u, fV]], line, 0.7);
      for (const u of cU.slice(1, -1)) {
        S.seam(ctx, [[u, fV], [u - 0.02, fM]], line, 0.7);
        S.seam(ctx, [[u, -fV], [u - 0.02, -fM]], line, 0.7);
      }
      for (const u of mU.slice(1, -1)) S.seam(ctx, [[u, fM], [u, PI / 2]], line, 0.6);
      // 3本の もりあがった すじ（キール）: 板の さかいを またいで 1本に つづく 線（上がわに 光、下がわに かげ）。
      // 光は 板の まんなかで すこし ふくらみ、さかいで すこし よわまる。すじは まっすぐに そろえず、すこし うねらせる
      // （板ごとに 切って 明るい 線に すると、樽の 板や バーコードの ような 点線に 見えた ため）
      const kr = seeded(4434);
      for (const [fk, us] of [[-0.56, cU], [0, vU], [0.56, cU]]) {
        const a = fk === 0 ? 0.05 : 0.07;
        const b = fk === 0 ? 0.95 : 0.93;
        const off = fk < 0 ? 0.075 : 0; // むこうがわの すじは りんかくの すぐ 内がわに 見える（てまえへ ずらす）
        const ph = [kr() * 6, kr() * 6];
        const pts = fs(40).map((t) => {
          const u = a + (b - a) * t;
          return [u, fk + off + 0.012 * Math.sin(t * 9 + ph[0]) + 0.008 * Math.sin(t * 23 + ph[1])];
        });
        S.seam(ctx, pts.map(([u, f]) => [u, f + 0.05]), 'rgba(16,10,4,0.55)', 1.9);
        S.seam(ctx, pts.map(([u, f]) => [u, f - 0.005]), 'rgba(138,108,72,0.7)', 1.2);
        // 板の まんなかの ふくらみ（光を すこし 強く）
        for (let i = 0; i < us.length - 1; i++) {
          const m0 = us[i] + (us[i + 1] - us[i]) * 0.22;
          const m1 = us[i + 1] - (us[i + 1] - us[i]) * 0.22;
          S.seam(ctx, pts.filter(([u]) => u > m0 && u < m1).map(([u, f]) => [u, f - 0.01]), 'rgba(168,136,94,0.5)', 1.1);
        }
      }
      sprinkle(ctx, sh, 120, 0.4, 'rgba(160,130,90,0.25)', 4429);
    });
    volume(ctx, sh, { dark: 0.26, wide: 5, light: 0.12 });
    shape(ctx, sh, null, edge, 0.6);
  },
};

// ---------- ガラパゴスゾウガメ（ドーム型。よこから・左むき・あしを のばして 立ち、くびを 前へ 上へ のばす） ----------
// 資料の 数字: こうら 80〜130cm、200kg を こえる ことも。ドーム型の こうらは 高く まるい（高さは 長さの 6わり ちかく）。
// 板は 大きく、年輪の すじが はっきり。色は くろっぽい はいいろ〜こげちゃ。くびは ながく、のばすと こうらの 半分ちかく。
// あたまは こうらに くらべて 小さく、はなさきは まるい。あしは ゾウの ような 太い はしら で、まえあしの 前は 大きな うろこ。
// 足の 先は まるい つつで、みじかく にぶい つめ（まえ 5本・うしろ 4本）。ひふは はいいろで しわが 多い
const TORTOISE = (() => {
  const G = 40;
  const S = shellModel({ x0: -40, L: 104, base: 12, Wm: 42, Hm: 54, uh: 0.48, p: 2.2, q: 2.1, e: 0.85, tilt: 10, frontLift: 11, rearLift: 5 });
  // あし（ゾウの ような はしら。ゆっくり あるく: てまえの まえあしは 前へ、うしろあしは うしろへ。むこうの あしは その ぎゃく）。
  // あしの 上は こうらの ふちの 下に もぐる（4本の はしらの 上に こうらを のせた 「テーブル」に 見えない ように、
  // あしの あいだと うしろには こうらの 下の からだ（おなかの こうらと しわの ある ひふ）を 描く）
  const nearF = [[-24, 8, 10.4], [-31, 23, 9], [-35, 35.4, 8.4]];
  const farF = [[-14, 6, 9], [-17, 23, 8], [-19, 34.6, 7.6]];
  const nearH = [[42, 10, 12], [49, 24, 10.4], [51, 35.4, 9.6]];
  const farH = [[32, 8, 10.4], [34, 23.6, 9], [34.6, 34.6, 8.4]];
  return {
    G, S, nearF, farF, nearH, farH,
    skin: [
      { e: [12, 10, 44, 8] }, // こうらの 中の からだ（見えない）
      // くび（ながく 太い。前へ 上へ のびて、先で すこし 下へ）
      ...tailParts([[-30, 6], [-46, -4], [-60, -14], [-72, -22], [-80, -26]], [24, 17, 14, 12.4, 11.6], { n: 12, k0: 6, k1: 0.6 }),
      { e: [-84.6, -28, 8.6, 6.4, 0.06], k: 3.4 }, // あたま（小さく、上は ひらたい）
      { e: [-90.6, -27, 4.6, 5.4, 0], k: 2.6 }, // はなさき（まるく にぶい）
      { e: [-86, -23.8, 7, 3.4, 0.06], k: 2.4 }, // あご
      ...chain(nearF, 4),
      { e: [-36, 40.2, 9.6, 2.8, 0], k: 2.6 }, // まえあしの 足（太い つつで、うらは たいら）
      ...chain(nearH, 4),
      { e: [51.2, 40.2, 10.8, 2.8, 0], k: 2.6 }, // うしろあしの 足
      ...tailParts([[54, 14], [57, 17.4], [58.6, 20]], [6.6, 4.4, 2], { n: 6, k0: 3, k1: 0.4 }), // しっぽ（みじかく、こうらの 下から すこし 出る）
      // 足の うらを じめんの 線で たいらに 切る（かどは まるく）。まるい 底が 1点で じめんに つくと 風船の ような 長ぐつに 見えた
      { p: [[-60, 42.8], [70, 42.8], [70, 60], [-60, 60]], cut: true, k: 2.4 },
    ],
    far: [...chain(farF, 3.6), { e: [-20, 38.6, 8.2, 2.6, 0], k: 2.4 }, ...chain(farH, 3.6), { e: [33.6, 38.6, 9.2, 2.6, 0], k: 2.4 }, { p: [[-40, 41], [60, 41], [60, 60], [-40, 60]], cut: true, k: 2.2 }],
    // こうらの 下の からだ（あしの あいだと うしろに 見える。おなかの こうらの へりと、あしの つけねの しわの ある ひふ）
    under: [
      { e: [9, 19, 40, 10.4, 0] },
      { e: [-20, 22, 11, 8, 0.25], k: 4 }, // まえあしの うしろの ひふの ふくろ
      { e: [34, 22, 12, 8, -0.2], k: 4 }, // うしろあしの 前の ひふの ふくろ
    ],
  };
})();
const galapagosTortoise = {
  group: 'tortoise', level: 1, similar: ['reevesTurtle', 'redFootTortoise'],
  box: [-96, -43, 66, 45],
  draw(ctx) {
    const T = TORTOISE;
    const S = T.S;
    const edge = '#1c1a16';
    const skin = '#7a776c';
    const farC = '#4c4a42';
    const nail = '#3a362c';
    groundShadow(ctx, -52, 66, T.G + 0.4);
    // にぶい つめ: みじかく まるい ドーム（とがった かぎづめに しない）。足の 前 下の ふちに そって ならべ、根もとは 足の 中に うめる
    // （足の 下に ならべると 小石に、かさねて つきださせると 棒に 見えた）。foot = 足の だえん [cx, cy, rx, ry]、angs = ふちの 角度（度）
    const nails = (foot, angs, sz, col = nail) => {
      const [cx, cy, rx, ry] = foot;
      for (const deg of angs) {
        const th = (deg * PI) / 180;
        const px = cx + rx * Math.cos(th);
        const py = cy + ry * Math.sin(th);
        let nx = Math.cos(th) / rx;
        let ny = Math.sin(th) / ry;
        const nl = Math.hypot(nx, ny);
        nx /= nl;
        ny /= nl;
        const tx = -ny;
        const ty = nx;
        const a = sz * 0.55;
        const h = sz * 0.6;
        const Q = (t, n) => [px + tx * t + nx * n, py + ty * t + ny * n];
        shape(ctx, [Q(-a, -0.5), Q(-a * 0.92, h * 0.55), Q(-a * 0.4, h * 0.95), Q(a * 0.3, h), Q(a * 0.88, h * 0.6), Q(a, -0.5)], col, 'rgba(16,12,8,0.7)', 0.35);
        stroke(ctx, [Q(-a * 0.55, h * 0.45), Q(0, h * 0.78)], 'rgba(255,250,236,0.25)', sz * 0.14);
      }
    };
    // むこうがわの あし（こい 色）。こうらの 下の 帯より 下の 見える ところに、下へ たるむ しわを 2〜3本と うろこの あと
    // （しわを あしの 上に おくと 帯に かくれて、見える ところが のっぺりした 灰色の ふくろに 見えた）
    for (const L of blob(T.far, { k: 3.6, step: 0.6, all: true })) {
      shape(ctx, L, farC, null);
      const [lx0, , lx1, ly1] = bbox(L);
      const r = seeded(Math.round(lx0 * 10));
      within(ctx, L, () => {
        for (const [dy, a] of [[-10.4, 0.55], [-7.6, 0.5], [-4.8, 0.42]]) {
          const y = ly1 + dy + (r() - 0.5) * 0.6;
          const x0 = lx0 + 0.6 + r() * 2;
          const x1 = lx1 - 0.6 - r() * 2;
          const pts = [[x0, y - 0.5], [(x0 + x1) / 2 + (r() - 0.5) * 2, y + 0.8 + r() * 0.5], [x1, y - 0.3]];
          stroke(ctx, pts, `rgba(22,20,16,${a})`, 0.7);
          stroke(ctx, pts.map(([x, yy]) => [x, yy + 0.75]), 'rgba(150,146,134,0.16)', 0.5);
        }
        for (let k = 0; k < 6; k++) {
          const x = lx0 + 2 + r() * (lx1 - lx0 - 4);
          const y = ly1 - 9 + r() * 6;
          stroke(ctx, [[x - 1.3, y], [x, y + 0.6], [x + 1.3, y]], 'rgba(28,26,22,0.32)', 0.45);
        }
        ctx.fillStyle = vgrad(ctx, ly1 - 4, ly1, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.25)']);
        ctx.fillRect(lx0 - 2, ly1 - 4, lx1 - lx0 + 4, 5);
      });
      shape(ctx, L, null, edge, 0.45);
    }
    nails([-20, 38, 8, 2.2], [176, 158, 141], 1.9, '#2e2a22');
    nails([33.6, 38, 9, 2.2], [174, 154], 2, '#2e2a22');
    // こうらの 下の からだ（むこうの あしの 上を かくす。上は こうらの かげで くらく、あしの つけねに しわ）
    const under = blob(T.under, { k: 4, step: 0.7 });
    shape(ctx, under, vgrad(ctx, 14, 30, ['#24211d', '#3e3b34', '#45413a']), null);
    within(ctx, under, () => {
      const r = seeded(4444);
      // おなかの こうらの へり（下の ふちに そった こい 帯）
      stroke(ctx, [[-16, 26.6], [0, 28.4], [16, 28.6], [30, 27]], 'rgba(30,27,22,0.6)', 2.6);
      // あしの つけねの しわ（こうらの ふちから あしへ たれさがる ひふの ひだ。長さ・まがり・間を ふぞろいに）
      for (const [cx, cy, dir] of [[-27, 22, 1], [41, 22, -1]]) {
        for (let k = 0; k < 4; k++) {
          const rr = 5.5 + k * 2.6 + r() * 1.4;
          const a0 = -0.2 - r() * 0.5;
          const len = 0.8 + r() * 0.7;
          const pts = [];
          for (let j = 0; j <= 5; j++) {
            const a = a0 + (j / 5) * len;
            pts.push([cx + Math.cos(a) * rr * dir, cy + Math.sin(a) * rr * 0.8 + (r() - 0.5) * 0.3]);
          }
          stroke(ctx, pts, 'rgba(20,18,14,0.4)', 0.55 + r() * 0.2);
          stroke(ctx, pts.map(([x, y]) => [x + 0.4 * dir, y + 0.5]), 'rgba(170,164,150,0.16)', 0.5);
        }
      }
      pebbles(ctx, under, 4445, { dens: 60, r: 0.5, light: 'rgba(200,196,184,0.14)', dark: 'rgba(20,18,14,0.22)' });
    });
    shape(ctx, under, null, edge, 0.5);
    // ひふ（くび・あたま・あし を ひとつづきに）
    const body = blob(T.skin, { k: 5, step: 0.8 });
    shape(ctx, body, vgrad(ctx, -34, 44, ['#88857a', skin, '#625f56']), null);
    within(ctx, body, () => {
      // くびの しわ（たるんだ ひふの ひだ。長さ・むき・間を ふぞろいに。ところどころ つながったり 切れたり する）
      const rnd = seeded(4441);
      const neck = resample([[-34, 4], [-46, -4], [-60, -14], [-72, -22], [-79, -25.6]], 40);
      for (let i = 2; i < 38; i++) {
        if (rnd() < 0.42) continue;
        const [x, y] = neck[i];
        const [x2, y2] = neck[i + 1];
        const l = Math.hypot(x2 - x, y2 - y) || 1;
        const tx = (x2 - x) / l;
        const ty = (y2 - y) / l;
        const nx = -ty;
        const ny = tx;
        const half = i < 16 ? 9.4 - i * 0.12 : 7;
        const c0 = -half * (0.45 + rnd() * 0.6);
        const c1 = half * (0.3 + rnd() * 0.75);
        const tilt = (rnd() - 0.5) * 0.24;
        const bend = -(1 + rnd() * 1.4);
        const P = (c, k) => [x + nx * c + tx * (c * tilt + k), y + ny * c + ty * (c * tilt + k)];
        const fold = [P(c0, 0), P((c0 + c1) / 2, bend), P(c1, 0)];
        stroke(ctx, fold, 'rgba(36,34,28,0.62)', 0.7 + rnd() * 0.35);
        stroke(ctx, fold.map(([px, py]) => [px + tx * 0.9, py + ty * 0.9]), 'rgba(206,202,190,0.38)', 0.6);
      }
      const rimY = (x) => {
        let best = S.bot[0];
        for (const q of S.bot) if (Math.abs(q[0] - x) < Math.abs(best[0] - x)) best = q;
        return best[1];
      };
      // まえあしの 大きな うろこ（かわらの ように かさなり、はしは 前 下を むく。色は あしと 同じで、ふちの かげと 光だけ）。
      // 下の 列から 描いて、上の うろこが 下の うろこの つけねに かぶさる
      const scales = (J, seed) => {
        const r = seeded(seed);
        const rows = [];
        for (let row = 0; row < 7; row++) {
          const y = rimY(J[0][0] - 8) + 3 + row * 3.1;
          const seg = y < J[1][1] ? 0 : 1;
          const t = (y - J[seg][1]) / (J[seg + 1][1] - J[seg][1]);
          const ax = J[seg][0] + (J[seg + 1][0] - J[seg][0]) * t;
          const rr = J[seg][2] + (J[seg + 1][2] - J[seg][2]) * t;
          rows.push([y, ax, rr, row]);
        }
        const a = 0.45;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        for (const [y0, ax, rr, row] of rows.reverse()) {
          for (const c of row % 2 ? [-0.9, -0.42, 0.04] : [-0.7, -0.22]) {
            const x = ax + rr * c + (r() - 0.5) * 0.8;
            const y = y0 + (r() - 0.5) * 0.8;
            const w = 2.5 + r() * 0.9;
            const h = 1.9 + r() * 0.6;
            const Q = (u, v) => [x + u * ca - v * sa, y + u * sa + v * ca];
            const pl = [Q(-w, -h * 0.3), Q(-w * 0.92, h * 0.4), Q(-w * 0.45, h * 0.92), Q(w * 0.25, h), Q(w * 0.85, h * 0.55), Q(w, -h * 0.1), Q(w * 0.5, -h * 0.75), Q(-w * 0.4, -h * 0.8)];
            const free = [Q(-w * 0.95, h * 0.1), Q(-w * 0.8, h * 0.62), Q(-w * 0.3, h * 0.98), Q(w * 0.35, h * 0.96), Q(w * 0.88, h * 0.45)];
            stroke(ctx, free.map(([px, py]) => [px - 0.25, py + 0.55]), 'rgba(24,22,18,0.28)', 1.2);
            shape(ctx, pl, '#7e7b70', null);
            stroke(ctx, free, 'rgba(28,26,22,0.5)', 0.5);
            stroke(ctx, [Q(-w * 0.62, h * 0.1), Q(-w * 0.2, -h * 0.35), Q(w * 0.45, -h * 0.32)], 'rgba(226,222,210,0.32)', 0.5);
          }
        }
      };
      scales(T.nearF, 4442);
      // うしろあしの しわ（よこの しわが ならぶ ゾウの あしの ような ひふ）
      for (const J of [T.nearH]) {
        const y0 = rimY(J[0][0] + 4);
        for (let k = 0; k < 5; k++) {
          const y = y0 + 3.4 + k * 3.6 + rnd() * 0.8;
          const cx = J[1][0] + (y - J[1][1]) * 0.12;
          stroke(ctx, [[cx - 8.6 + rnd() * 2.4, y], [cx - 1.6, y + 1.2 + rnd()], [cx + 7.4 - rnd() * 2.4, y - 0.4]], 'rgba(40,38,32,0.42)', 0.6);
        }
      }
      // あしが こうらの 下へ もぐる ところの ひふの しわ（ふちに そって 弓なりに 2〜3本）と、足くびの しわ
      for (const [x, n] of [[-30, 3], [47, 2]]) {
        const y0 = rimY(x);
        for (let k = 0; k < n; k++) {
          const y = y0 + 1.6 + k * 1.9;
          stroke(ctx, [[x - 9 + k, y + 0.8], [x - 3, y - 0.2 + rnd() * 0.4], [x + 3, y + 0.2], [x + 8.6 - k, y + 1.2]], 'rgba(36,34,28,0.5)', 0.6);
          stroke(ctx, [[x - 7 + k, y + 1.6], [x, y + 1.1], [x + 6 - k, y + 1.8]], 'rgba(206,202,190,0.22)', 0.5);
        }
      }
      for (const [x, y] of [[-35.4, 32.6], [51.6, 32.8]]) stroke(ctx, [[x - 8, y], [x, y + 1.4], [x + 8, y - 0.2]], 'rgba(40,38,32,0.45)', 0.6);
      // こうらの ふちの 下の かげ（あしと くびは こうらの 下に もぐって いる）
      const rim = S.bot.map(([x, y]) => [x, y + 2.2]);
      stroke(ctx, rim, 'rgba(10,9,8,0.28)', 6);
      stroke(ctx, rim, 'rgba(10,9,8,0.3)', 2.6);
    });
    // つぶは 見える ひふ（くび・あたま・あし）の はんいだけに まく（からだ ぜんたいの はこに まくと こうらの 下に かくれる ぶんまで 描いて、
    // 30ms を こえた）
    within(ctx, body, () => {
      for (const [R, sd] of [[[[-100, -38], [-62, -38], [-26, -4], [-26, 12], [-100, 12]], 4443], [[[-50, 8], [-18, 8], [-18, 42], [-50, 42]], 4446], [[[34, 8], [66, 8], [66, 42], [34, 42]], 4447]]) {
        pebbles(ctx, R, sd, { dens: 100, r: 0.5, light: 'rgba(230,226,214,0.2)', dark: 'rgba(30,28,24,0.22)' });
      }
    });
    volume(ctx, body, { dark: 0.2, wide: 4, light: 0.12 });
    shape(ctx, body, null, edge, 0.6);
    // てまえの あしの つめ（まえ 5本 のうち 4本・うしろ 4本 のうち 3本 が 見える）
    // （足の うらは じめんで たいらなので、つめは 足の 前の かどに ならべ、じめんより 下へ 出さない）
    nails([-36, 39.4, 9.4, 2.6], [182, 166, 151, 137], 2.5, '#4e473a');
    nails([51.2, 39.4, 10.6, 2.6], [180, 163, 147], 2.7, '#4e473a');
    // 口（とじて おだやか。くちばしの 先は まるい）・はなの あな・目
    // 口の 線は うしろで すこし 下がる（わらい顔に しない）。くちばしの 先は 下へ すこし かぶさる
    stroke(ctx, [[-94.6, -24.2], [-92.2, -23.3], [-88, -23.1], [-84, -23], [-81, -22.7]], 'rgba(20,18,14,0.85)', 0.6);
    stroke(ctx, [[-94.8, -26.6], [-95, -24.4], [-94, -23.6]], 'rgba(20,18,14,0.5)', 0.5);
    disc(ctx, -94, -29.2, 0.55, '#1a1812');
    // あたまの 上の 大きな うろこの さかい
    within(ctx, body, () => {
      for (const l of [[[-91, -32.4], [-88.4, -33.6], [-85, -34.2]], [[-85.6, -34.4], [-84.4, -31.8]], [[-82, -34], [-78.6, -33.2], [-77, -31]], [[-89.2, -33.2], [-91.6, -30.6]]]) stroke(ctx, l, 'rgba(36,34,28,0.45)', 0.5);
    });
    mEye(ctx, -87.6, -29.4, 1.8, { iris: '#3a2e20', pupil: 'round', pr: 0.6, ring: 'rgba(20,18,14,0.9)' });
    stroke(ctx, [[-89.1, -31.6], [-87.6, -32.2], [-86.1, -31.7]], 'rgba(20,18,14,0.35)', 0.6);
    // こうら（たかい ドーム。大きな 板に 年輪）
    const sh = S.outline;
    shape(ctx, sh, lgrad(ctx, -10, -40, 30, 20, ['#5a5448', '#3a362e', '#221f1a']), null);
    within(ctx, sh, () => {
      const fV = 0.4;
      const fM = 1.42;
      const vU = [0.03, 0.2, 0.39, 0.6, 0.8, 0.97];
      const cU = [0.05, 0.28, 0.5, 0.73, 0.95];
      const mU = [];
      for (let i = 0; i <= 11; i++) mU.push(0.02 + (0.96 * i) / 11);
      // 板ごとの 年輪（板の 形に そった わ。外へ いくほど 間が せまい。ゆがませて そろえない）
      const rings = (u0, u1, f0, f1, seed, small = false) => {
        const r = seeded(seed);
        const um = (u0 + u1) / 2 + (r() - 0.5) * 0.02;
        const fm = (f0 + f1) / 2 + (r() - 0.5) * 0.05;
        shape(ctx, S.poly([[u0, f0], [u1, f0], [u1, f1], [u0, f1]], 8), 'rgba(110,100,84,0.14)', null);
        for (const sc of small ? [0.8, 0.45] : [0.92, 0.8, 0.66, 0.5, 0.34]) {
          const du = ((u1 - u0) / 2) * sc;
          const df = ((f1 - f0) / 2) * sc;
          const pts = [];
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * PI * 2;
            const c = Math.cos(a);
            const sn = Math.sin(a);
            const j = 1 + (r() - 0.5) * 0.1;
            pts.push([um + du * Math.sign(c) * Math.abs(c) ** 0.45 * j, fm + df * Math.sign(sn) * Math.abs(sn) ** 0.45 * j]);
          }
          const P2 = S.poly(pts, small ? 1 : 2);
          shape(ctx, P2, null, 'rgba(14,12,10,0.4)', 0.45);
          if (!small) shape(ctx, P2.map(([px, py]) => [px + 0.25, py + 0.35]), null, 'rgba(170,160,140,0.2)', 0.4);
        }
        // 板の まんなか（年輪の 中心）は すこし あかるく ざらざら
        shape(ctx, S.poly(ell(um, fm, (u1 - u0) * 0.12, (f1 - f0) * 0.12, 10), 1), 'rgba(140,128,108,0.18)', null);
      };
      let sd = 4450;
      for (let i = 0; i < 5; i++) rings(vU[i] + 0.008, vU[i + 1] - 0.008, -fV + 0.02, fV - 0.02, sd++);
      for (let i = 0; i < 4; i++) rings(cU[i] + 0.008, cU[i + 1] - 0.008, fV + 0.02, fM - 0.02, sd++);
      for (let i = 0; i < 11; i++) rings(mU[i] + 0.004, mU[i + 1] - 0.004, fM + 0.02, PI / 2, sd++, true);
      // 板の さかい（ふかい みぞ）
      const line = 'rgba(10,9,8,0.9)';
      const fs = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
      for (const f of [fV, -fV, fM]) S.seam(ctx, fs(30).map((t) => [0.02 + t * 0.96, f]), line, 0.9);
      for (const u of vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.01, 0], [u, fV]], line, 0.9);
      for (const u of cU.slice(1, -1)) S.seam(ctx, [[u, fV], [u - 0.02, fM]], line, 0.9);
      for (const u of mU.slice(1, -1)) S.seam(ctx, [[u, fM], [u, PI / 2]], line, 0.8);
      sprinkle(ctx, sh, 200, 0.45, 'rgba(150,140,120,0.22)', 4449);
    });
    volume(ctx, sh, { dark: 0.28, wide: 6, light: 0.16 });
    shape(ctx, sh, null, edge, 0.7);
  },
};

// こうらの とがった でっぱり（ワニガメ）: こうらの 上の (u, f) に 立つ ピラミッド。てっぺんは こうらの 面に 垂直に 立ち、すこし うしろへ たおれる。
// 前がわの 面を あかるく、うしろ・下の 面を くらく ぬって、かどの ある でっぱりに 見せる。du・df = 足もとの 大きさ、h = 高さ
function shellSpike(ctx, S, u, f, du, df, h, tone, edge, lean = 0.35) {
  const base = [[u - du, f], [u, f - df], [u + du, f], [u, f + df]].map(([a, b]) => S.P(a, b));
  const c = S.P(u, f);
  // てっぺん: 上へ のびる（よこの 列は こうらの 面が かたむく ぶん ひくく 見える）。すこし うしろへ たおれる
  const tip = [c[0] + h * lean, c[1] - h * (0.55 + 0.45 * Math.cos(f))];
  const [a, b, cc, d] = base;
  shape(ctx, [a, b, cc, d], tone[1], null);
  shape(ctx, [a, b, tip], tone[0], edge, 0.35);
  shape(ctx, [b, cc, tip], tone[1], edge, 0.35);
  shape(ctx, [cc, d, tip], tone[2], edge, 0.35);
  shape(ctx, [d, a, tip], tone[1], edge, 0.35);
}

// ---------- ワニガメ（よこから・左むき・すこし 上から 見て、川の そこを あるく） ----------
// 資料の 数字: こうら 70cm くらい（80cm に なる ことも）。カメの なかまで いちばん 重い ほう。
// こうらには 板ごとに とがった でっぱりが 3れつ（まんなかと 左右）。うしろの ふちは のこぎりの よう。こうらは でこぼこの こい ちゃいろ。
// あたまは とても 大きく（こうらの 3ぶんの1 ちかく）、三角に 近い。くちばしは 上も 下も 先が かぎの ように まがる（口は とじて いる）。
// 目は あたまの よこに あり、まわりに 小さな ひらひらの とげ。しっぽは ながく 太く、上に 小さな でっぱりの 列。あしは 太く 大きな つめ
const SNAPPER = (() => {
  const G = 24;
  const HEAD = [
    [-60, -14.6], [-68, -17], [-76, -16.8], [-84, -14], [-90, -10.4], [-94.4, -6.8], [-96.8, -6.4], [-97.2, -2.8], [-97.9, 1.2], [-98, 5],
    [-96.6, 10.4], // 上の くちばしの かぎの 先（あごの 前で あごの 高さまで 下へ まがる）
    [-95.4, 8.2], [-94.4, 5.2], // 下の くちばしの 先（上へ すこし とがって、かぎの うしろに おさまる）
    [-93, 6.4], [-91.6, 8.6], [-86, 10], [-76, 11], [-66, 10.4], [-58, 7.4],
  ];
  const cU = [0.07, 0.29, 0.51, 0.73, 0.94];
  const vU = [0.04, 0.22, 0.4, 0.58, 0.77, 0.96];
  const S = shellModel({ x0: -46, L: 94, base: 4, Wm: 36, Hm: 20, uh: 0.42, p: 2.4, q: 1.7, e: 0.7, tilt: 24, frontLift: 2, rearLift: 1 });
  const nearF = [[-30, 8, 7.6], [-39, 14.4, 6.2], [-44, 21, 4.6]];
  const farF = [[-24, 3, 6.6], [-20, 10.4, 5.2], [-23, 16.6, 4]];
  const nearH = [[30, 9, 8.4], [37.6, 15, 6.6], [42, 21.4, 4.8]];
  const farH = [[26, 3, 7.2], [22, 10, 5.6], [19, 16.8, 4.2]];
  // しっぽ（ながく 太い。じめんへ おりて、先は ほそく とがる）
  const tail = [[40, 8], [54, 11], [68, 14.6], [82, 18], [96, 20.4]];
  const tailW = [14, 11, 8.6, 6.6, 4.8, 3.2, 1.6, 0.4];
  return {
    G, S, cU, vU, nearF, farF, nearH, farH, tail, tailW, HEAD,
    skin: [
      { e: [0, 8, 44, 10] }, // こうらの 中の からだ
      ...tailParts([[-40, 6], [-50, 3], [-58, 0]], [22, 23, 24], { n: 6, k0: 5, k1: 0.8 }), // くび（みじかく 太い）
      { e: [-58, -3, 9, 12, 0], k: 6 }, // くびの 上（あたまの うしろに なめらかに つなぐ）
      // あたま（大きく、上の ふちは うしろから はなさきへ まっすぐ 下がる。上の くちばしは 下へ かぎの ように まがって とがる）
      { p: HEAD, k: 2 },
      { e: [-70, -3, 11, 11, 0], k: 4 }, // ほお（あたまの うしろの ふくらみ）
      ...chain(nearF, 3),
      { e: [-46, 22.2, 5.4, 2.4, 0], k: 2 },
      ...chain(nearH, 3.4),
      { e: [44.6, 22.6, 5.6, 2.4, 0], k: 2 },
      ...tailParts(tail, tailW, { n: 18, k0: 5, k1: 0.4 }),
    ],
    far: [...chain(farF, 2.6), { e: [-25, 17.8, 4.4, 2.2, 0], k: 2 }, ...chain(farH, 3), { e: [16.6, 18, 4.6, 2.2, 0], k: 2 }],
  };
})();
const alligatorSnappingTurtle = {
  group: 'snapping', level: 2, similar: ['reevesTurtle'],
  box: [-98, -28, 96, 28],
  draw(ctx) {
    const T = SNAPPER;
    const S = T.S;
    const edge = '#16120c';
    const skin = '#5a5040';
    const farC = '#3a3428';
    const nail = '#2a2218';
    groundShadow(ctx, -66, 92, T.G + 0.2);
    // むこうの あしの ゆび・つめ と あし
    webFoot(ctx, [-25.6, 18], 194, 6, 5, 56, farC, edge, { web: '#302a20', w: 1.6, clawLen: 2.8, nail });
    webFoot(ctx, [14.6, 18.4], 190, 6, 4, 50, farC, edge, { web: '#302a20', w: 1.7, clawLen: 2.6, nail });
    farFill(ctx, T.far, farC, edge, 2.6);
    webFoot(ctx, [-48.6, 22.6], 190, 8, 5, 66, skin, edge, { web: '#6a604c', w: 2.1, clawLen: 3.6, nail, flat: 0.5 });
    webFoot(ctx, [47, 23], 352, 8.4, 4, 60, skin, edge, { web: '#6a604c', w: 2.2, clawLen: 3.4, nail, flat: 0.5 });
    // ひふ
    const body = blob(T.skin, { k: 4, step: 0.75 });
    shape(ctx, body, vgrad(ctx, -18, 26, ['#665c4a', skin, '#3e3628']), null);
    within(ctx, body, () => {
      // くちばし（つのの ような ちゃいろの 面。上の くちばしは かぎの 先ほど こい。下の くちばしは すこし あかるい）
      const upperBeak = [[-100, -4.6], [-95.6, -4.6], [-91.6, -2.8], [-88.4, -0.2], [-85.4, 2], [-82, 3.4], [-82, 4.3], [-88, 3.8], [-92.6, 3.8], [-94.4, 5], [-95.2, 8.4], [-96.2, 11.4], [-100, 11.4]];
      shape(ctx, upperBeak, lgrad(ctx, -97, 9, -85, -1, ['#3a3022', '#4a3f2c', '#6e6046', '#8a7a5a']), null);
      stroke(ctx, [[-95.6, -4.6], [-91.6, -2.8], [-88.4, -0.2], [-85.4, 2], [-82, 3.4]], 'rgba(30,24,16,0.35)', 0.5);
      stroke(ctx, [[-96.8, -2.6], [-96.6, 1.6], [-96, 5.6], [-96.4, 8.6]], 'rgba(230,214,176,0.32)', 0.9);
      const lowerBeak = [[-95, 4.6], [-92.6, 4.2], [-88, 4.2], [-85.6, 5], [-87.6, 7.8], [-91.6, 9], [-94, 7.6]];
      shape(ctx, lowerBeak, lgrad(ctx, -95, 5, -86, 8, ['#5a4e38', '#7a6c50', 'rgba(122,108,80,0)']), null);
      // あたまの でこぼこ（大きな まだら と こまかい いぼ）
      blotches(ctx, body, 18, [1.2, 2.6], [0.8, 1.8], 'rgba(30,24,16,0.22)', 4461, (x, y) => x < -60 && x > -88 && y < 9);
      pebbles(ctx, ell(-76, -2, 16, 12, 20), 4467, { dens: 260, r: 0.55, light: 'rgba(220,206,170,0.22)', dark: 'rgba(20,16,10,0.3)' });
      // しっぽの よこの こぶの 列（てまえがわ）。ふちの 線は 引かず、上を あかるく 下に 小さな かげだけ
      // （まるい わで かこむと びょうや あわの ように 見えた）。大きさ・間を ふぞろいに、ところどころ ぬける
      const r = seeded(4462);
      const tc = resample(T.tail, 30);
      for (let i = 2; i < 27; i += 2) {
        if (i === 8 || i === 18 || r() < 0.08) continue;
        const [x, y] = tc[i];
        const w = (T.tailW[Math.floor((i / 29) * 7)] ?? 1) / 2;
        const rr = (0.6 + r() * 0.8) * (0.7 + w * 0.08);
        const cx = x + (r() - 0.5) * 1.2;
        const cy = y - w * (0.25 + r() * 0.2);
        oval(ctx, cx + rr * 0.15, cy + rr * 0.45, rr * 1.1, rr * 0.55, 'rgba(20,16,10,0.28)', null);
        oval(ctx, cx, cy, rr * 1.15, rr * 0.85, 'rgba(112,100,78,0.75)', null);
        oval(ctx, cx - rr * 0.2, cy - rr * 0.3, rr * 0.6, rr * 0.35, 'rgba(200,186,150,0.28)', null);
      }
      // あしの うろこの すじ
      for (const J of [T.nearF, T.nearH]) {
        for (let k = 0; k < 4; k++) {
          const t = 0.25 + k * 0.2;
          const x = J[0][0] + (J[2][0] - J[0][0]) * t;
          const y = J[0][1] + (J[2][1] - J[0][1]) * t + 1.6;
          stroke(ctx, [[x - 3.4, y - 0.6], [x, y + 0.5], [x + 3.4, y - 0.4]], 'rgba(20,16,10,0.4)', 0.55);
        }
      }
    });
    pebbles(ctx, body, 4463, { dens: 120, r: 0.5, light: 'rgba(220,206,170,0.2)', dark: 'rgba(20,16,10,0.26)' });
    volume(ctx, body, { dark: 0.22, wide: 3.4, light: 0.1 });
    shape(ctx, body, null, edge, 0.6);
    // しっぽの 上の のこぎりの ような でっぱり（ふちから 上へ。高さ・間を ふぞろいに）
    {
      const tc = resample(T.tail, 120);
      const r = seeded(4468);
      for (let t = 10; t < 106; t += 8 * (0.8 + r() * 0.4)) {
        const i = Math.round(t);
        const [x, y] = tc[i];
        const w = (T.tailW[Math.floor((i / 119) * 7)] ?? 1) / 2;
        const h = (1.2 + w * 0.32) * (0.75 + r() * 0.5);
        const b = 1.3 + r() * 0.5;
        shape(ctx, [[x - b, y - w + 0.6], [x + 0.4, y - w - h, 1], [x + b + 0.2, y - w + 0.8]], '#4e4636', edge, 0.35);
      }
    }
    // 口（とじて いる。かぎの 先から 目の うしろまで ながい）・はなの あな・目（まわりに ひらひらの 小さな とげ）
    // 口の 線は うしろへ ゆるく 下がる（わらい顔に しない）。下の くちばしの 先も 上へ まがって 上の かぎに おさまる
    stroke(ctx, [[-94.6, 5.2], [-92.6, 3.8], [-88, 3.8], [-82, 4.3], [-75, 5.4], [-68, 6.6], [-64, 7.6]], 'rgba(14,10,6,0.85)', 0.7);
    disc(ctx, -95, -5.7, 0.62, '#120e08');
    const ex = -84;
    const ey = -9;
    // 目の まわりの ひらひら: ひふと 同じ 色の 小さな ふぞろいの こぶ（ふちの 線なし。むき・長さを そろえない）
    {
      const r = seeded(4469);
      for (let k = 0; k < 7; k++) {
        const a = ((k + r() * 0.6) / 7) * PI * 2;
        const l = 0.6 + r() * 0.8;
        const d = 2.5 + l * 0.5;
        const cx = ex + Math.cos(a) * d;
        const cy = ey + Math.sin(a) * d;
        oval(ctx, cx + 0.15, cy + 0.3, l * 0.75, 0.55, 'rgba(20,16,10,0.22)', null, 0, a);
        oval(ctx, cx, cy, l * 0.75, 0.55 + r() * 0.2, '#6e624c', null, 0, a);
      }
    }
    mEye(ctx, ex, ey, 2.3, { iris: '#7a5a2a', pupil: 'round', pr: 0.45, ring: 'rgba(14,10,6,0.9)' });
    // こうら（でこぼこの こい ちゃいろ）
    const sh = S.outline;
    shape(ctx, sh, lgrad(ctx, -20, -30, 20, 20, ['#5e4c34', '#44362a', '#2a2018']), null);
    within(ctx, sh, () => {
      const fV = 0.42;
      const fM = 1.32;
      const line = 'rgba(14,10,6,0.85)';
      const fs = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
      for (const f of [fV, -fV, fM]) S.seam(ctx, fs(30).map((t) => [0.03 + t * 0.94, f]), line, 0.8);
      for (const u of T.vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.01, 0], [u, fV]], line, 0.8);
      for (const u of T.cU.slice(1, -1)) {
        S.seam(ctx, [[u, fV], [u - 0.02, fM]], line, 0.8);
        S.seam(ctx, [[u, -fV], [u - 0.02, -fM]], line, 0.8);
      }
      for (let i = 1; i < 12; i++) S.seam(ctx, [[0.02 + (0.96 * i) / 12, fM], [0.02 + (0.96 * i) / 12, PI / 2]], line, 0.7);
      // でこぼこの はだ（大きな まだら と つぶ）
      blotches(ctx, sh, 50, [2, 5], [1.4, 3], 'rgba(20,14,8,0.22)', 4464);
      blotches(ctx, sh, 30, [1.4, 3.6], [1, 2], 'rgba(130,110,80,0.18)', 4465);
      pebbles(ctx, sh, 4466, { dens: 110, r: 0.5, light: 'rgba(200,180,140,0.16)', dark: 'rgba(14,10,6,0.24)' });
    });
    volume(ctx, sh, { dark: 0.24, wide: 5, light: 0.12 });
    shape(ctx, sh, null, edge, 0.6);
    // うしろの ふちの のこぎり（ふちの 板が うしろで 上へ まがる ところだけ。うしろ むきに とがる）
    {
      const c = S.P(0.5, 0.4);
      for (const u of [0.905, 0.94, 0.972]) {
        const a = S.P(u - 0.012, PI / 2);
        const b = S.P(u + 0.012, PI / 2);
        const m = S.P(u, PI / 2);
        let nx = b[1] - a[1];
        let ny = -(b[0] - a[0]);
        const l = Math.hypot(nx, ny) || 1;
        nx /= l;
        ny /= l;
        if ((m[0] - c[0]) * nx + (m[1] - c[1]) * ny < 0) { nx = -nx; ny = -ny; }
        const h = 2.4 + (u - 0.9) * 10;
        const tip = [m[0] + (nx * 0.6 + 0.8) * h, m[1] + ny * 0.6 * h, 1];
        shape(ctx, [[a[0] - nx * 0.6, a[1] - ny * 0.6], tip, [b[0] - nx * 0.6, b[1] - ny * 0.6]], '#34291e', edge, 0.4);
      }
    }
    // 3れつの とがった でっぱり（むこうの 列 → まんなか → てまえ の じゅん。前の 板ほど 高い）
    const tone = ['#7a6648', '#4e3e2c', '#2a2016'];
    // でっぱりは 板ごとの 前後に ながい もりあがり（いちばん 高い ところは 板の うしろより）。高さ・はばを 1つずつ かえる
    // （細い 円すいを そろえて ならべると おもちゃの とげとげ こうらに 見えた）
    const vis = (u, f) => S.vis(u, f);
    const kr = seeded(4470);
    const jit = () => 0.85 + kr() * 0.3;
    for (let i = 0; i < 4; i++) {
      const u = (T.cU[i] + T.cU[i + 1]) / 2 + 0.02;
      const h = (4.8 - i * 0.45) * jit();
      const du = 0.095 * jit();
      if (vis(u, -0.72)) shellSpike(ctx, S, u, -0.72, du, 0.17, h, tone, edge, 0.6);
    }
    for (let i = 0; i < 5; i++) {
      const u = (T.vU[i] + T.vU[i + 1]) / 2 + 0.02;
      shellSpike(ctx, S, u, 0, 0.09 * jit(), 0.18, (6.5 - i * 0.7) * jit(), tone, edge, 0.6);
    }
    for (let i = 0; i < 4; i++) {
      const u = (T.cU[i] + T.cU[i + 1]) / 2 + 0.02;
      shellSpike(ctx, S, u, 0.72, 0.095 * jit(), 0.17, (4.8 - i * 0.45) * jit(), tone, edge, 0.6);
    }
  },
};

// ---------- ワニの 部品 ----------
// 芯（[x, y] の 列）に そって、t（0〜1）の ところの 点と 下むきの 法線
function spineAt(c, t) {
  const n = c.length;
  const x = t * (n - 1);
  const i = Math.min(n - 2, Math.floor(x));
  const f = x - i;
  const p = [c[i][0] + (c[i + 1][0] - c[i][0]) * f, c[i][1] + (c[i + 1][1] - c[i][1]) * f];
  const dx = c[i + 1][0] - c[i][0];
  const dy = c[i + 1][1] - c[i][1];
  const l = Math.hypot(dx, dy) || 1;
  return [p, -dy / l, dx / l, dx / l, dy / l];
}

// せなかの かたい うろこ（よろいの 板）の 列: 芯 top（せなかの 線）から 下へ d の ところに、ふぞろいな 四角い 板を ならべ、
// まんなかに すじの もりあがり（上に 光・下に かげ）。t0〜t1 = ならべる はんい、step = 板の 間（芯の 長さの わりあい）
// rough = 板の 形・大きさを もっと ふぞろいに し、まんなかの すじを 中ほどが 高い とがった もりあがりに、
// ふちの 線を うすく して 下に かげを おとす（かどの まるい 四角を ならべると キーボードの キーに 見えた）
function scuteRow(ctx, top, t0, t1, step, d, w, h, fill, edge, seed, knob = 'rgba(200,196,170,0.3)', rough = 0) {
  const c = resample(top, 60);
  const r = seeded(seed);
  for (let t = t0; t < t1; t += step * (0.85 + r() * 0.3)) {
    const [p, nx, ny, tx, ty] = spineAt(c, t);
    const cx = p[0] + nx * d;
    const cy = p[1] + ny * d;
    const ww = w * (0.85 + r() * 0.3) * (1 + (r() - 0.5) * rough);
    const hh = h * (0.85 + r() * 0.3) * (1 + (r() - 0.5) * rough);
    const P = (a, b) => [cx + tx * a + nx * b, cy + ty * a + ny * b];
    if (rough) {
      const j = () => (r() - 0.5) * rough * 0.5;
      const pl = [P(-ww, -hh * (0.5 + j())), P(-ww * (0.5 + j()), -hh), P(ww * (0.3 + j()), -hh * (1 + j() * 0.5)), P(ww, -hh * (0.4 + j())), P(ww * (0.95 + j() * 0.3), hh * 0.6), P(ww * (0.4 + j()), hh), P(-ww * (0.6 + j()), hh * (0.9 + j() * 0.3)), P(-ww * (1 + j() * 0.3), hh * 0.5)];
      stroke(ctx, [P(-ww * 0.85, hh * 0.9), P(0, hh * 1.25), P(ww * 0.85, hh * 0.85)], 'rgba(0,0,0,0.32)', Math.max(0.6, hh * 0.6));
      shape(ctx, pl, fill, edge, 0.3);
      // まんなかの すじ（前から うしろへ のびる もりあがり。上に 光・下に かげ）
      stroke(ctx, [P(-ww * 0.72, -hh * 0.16), P(-ww * 0.05, -hh * 0.3), P(ww * 0.7, -hh * 0.2)], knob, Math.max(0.45, hh * 0.3));
      stroke(ctx, [P(-ww * 0.65, hh * 0.3), P(0, hh * 0.12), P(ww * 0.6, hh * 0.28)], 'rgba(0,0,0,0.26)', Math.max(0.35, hh * 0.26));
      continue;
    }
    shape(ctx, [P(-ww, -hh * 0.6), P(-ww * 0.6, -hh), P(ww * 0.6, -hh * 0.95), P(ww, -hh * 0.5), P(ww * 0.92, hh * 0.7), P(ww * 0.5, hh), P(-ww * 0.6, hh * 0.95), P(-ww * 0.95, hh * 0.6)], fill, edge, 0.35);
    stroke(ctx, [P(-ww * 0.6, -hh * 0.15), P(ww * 0.6, -hh * 0.2)], knob, Math.max(0.5, hh * 0.45));
    stroke(ctx, [P(-ww * 0.6, hh * 0.35), P(ww * 0.6, hh * 0.3)], 'rgba(0,0,0,0.3)', Math.max(0.4, hh * 0.3));
  }
}

// しっぽの 上の たての うろこの 板（とさか）。板を 1まいずつ わで かこんで しっぽの 上に のせると、つけねに 線と すきまが でき、
// しっぽに 玉を 通した ように 見えた。そこで とさかは「しっぽの りんかくの 上の ふちを のこぎりの 歯に かえた もの」として 作る:
// 歯は うしろへ すこし たおれた とがった 三角で、となりの 歯と つけねで つながり、りんかくは ひとつづきの まま。
// topAt = りんかく pts の x での いちばん 上の y（歯の 谷を りんかくの 上に ぴったり おく ため）
function topAt(pts, x) {
  let best = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j];
    const [bx, by] = pts[i];
    if ((ax <= x) !== (bx <= x)) best = Math.min(best, ay + ((by - ay) * (x - ax)) / (bx - ax));
  }
  return best;
}
// x0〜x1 に 歯を ならべた 点の 列（谷 → 歯の 先 → 谷 …。谷と 先は かど）と、歯ごとの すじの 光の 線を かえす。
// gap = はじめの 歯の はば（しっぽの 先ほど せまく）、h = [はじめの 高さ, おわりの 高さ]
function crestTeeth(body, x0, x1, gap, h, seed) {
  const r = seeded(seed);
  const pts = [[x0, topAt(body, x0), 1]];
  const keels = [];
  for (let x = x0; ;) {
    const k = Math.min(1, (x - x0) / (x1 - x0));
    let g = gap * (1 - 0.42 * k) * (0.92 + r() * 0.16);
    // さいごの 歯は x1 で おわる（しっぽの 先より うしろに 出すと りんかくが ない）
    if (x + g > x1) {
      if (x1 - x < g * 0.6) break;
      g = x1 - x;
    }
    const a = [x, topAt(body, x)];
    const b = [x + g, topAt(body, x + g)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const tx = (b[0] - a[0]) / l;
    const ty = (b[1] - a[1]) / l;
    const hh = (h[0] + (h[1] - h[0]) * k) * (0.88 + r() * 0.24);
    const lean = 0.05 + r() * 0.07;
    // u = 歯の まんなかから うしろへ（歯の はばの わりあい）、v = 上へ（高さの わりあい）
    const P = (u, v) => [(a[0] + b[0]) / 2 + tx * u * l + ty * v * hh, (a[1] + b[1]) / 2 + ty * u * l - tx * v * hh];
    pts.push(P(-0.22, 0.56), [...P(lean, 1), 1], P(0.31, 0.47), [b[0], b[1], 1]);
    keels.push([P(-0.3, 0.2), P(lean - 0.07, 0.8)]);
    x += g;
  }
  return { pts, keels };
}
// からだの りんかく body の 上の ふちの うち、歯の 列 teeth の はんいを 歯に おきかえた 新しい りんかく（body は かえない）
function withCrest(body, teeth) {
  const xa = teeth[0][0];
  const xb = teeth[teeth.length - 1][0];
  const n = body.length;
  const on = body.map(([x, y]) => x > xa && x < xb && y <= topAt(body, x) + 1e-3);
  // いちばん 長い ひとつづきの 区間（上の ふち）を さがす
  let best = null;
  for (let s = 0; s < n; s++) {
    if (!on[s] || on[(s - 1 + n) % n]) continue;
    let e = s;
    while (on[(e + 1) % n] && (e + 1) % n !== s) e = (e + 1) % n;
    const len = (e - s + n) % n;
    if (!best || len > best[2]) best = [s, e, len];
  }
  if (!best) return body;
  const [s, e] = best;
  const fwd = body[s][0] < body[e][0];
  const out = [];
  for (let i = (e + 1) % n; i !== s; i = (i + 1) % n) out.push(body[i]);
  return [...out, ...(fwd ? teeth : teeth.slice().reverse())];
}
// むこうがわの 列の とさか（からだより 先に 描き、つけねは からだに かくれる）。てまえの 歯の 谷から すこし のぞく
function farCrest(ctx, body, { pts, keels }, dx, dy, fill, edge, ew) {
  const sh = (p) => [p[0] + dx, p[1] + dy, ...p.slice(2)];
  const xs = pts.map((p) => p[0]);
  const back = [];
  for (let x = Math.max(...xs); x > Math.min(...xs); x -= 3) back.push([x + dx, topAt(body, x) + 3]);
  back.push([Math.min(...xs) + dx, topAt(body, Math.min(...xs)) + 3]);
  shape(ctx, [...pts.map(sh), ...back], fill, edge, ew);
  for (const kl of keels) stroke(ctx, kl.map(sh), 'rgba(200,200,170,0.16)', 0.45);
}

// とさかの 形は きまって いるので 1回だけ 計算して とっておく（りんかくの 点が 多く、毎回 しらべると おそい）
const crestStore = new Map();
function crestMemo(key, make) {
  if (!crestStore.has(key)) crestStore.set(key, make());
  return crestStore.get(key);
}

// ---------- アメリカアリゲーター（真横・左むき・あしを よこに はりだして ひくく 立つ） ----------
// 資料の 数字: オス 3.4〜4.6m。全長を 1と すると あたま 0.13、どう 0.35、しっぽ 0.5。
// くちは はばが ひろく、先が まるい U の 字（イリエワニより みじかく 太い）。口を とじると 上の あごが 下の あごに かぶさり、
// 下の 歯は かくれる（上の 歯の 先が すこし 見える だけ）。目と はなの あなは あたまの 上に もりあがる。
// からだは くろっぽい（おなかは うすい クリーム色）。くびの うしろに 大きな うろこの かたまり、せなかに かたい うろこの 板が 何れつも ならび、
// しっぽの 上は 2れつの とさかが とちゅうから 1れつに なる。あしは よこに はりだし、まえあしの ゆび 5本・うしろあし 4本（みずかき）
const GATOR = (() => {
  const G = 22;
  const nearF = [[-54, 4, 5.4], [-50, 11.6, 4.2], [-55, 18.4, 3.2]];
  const farF = [[-48, 2, 4.6], [-43, 9, 3.6], [-46, 15.4, 2.8]];
  const nearH = [[-12, 5, 7.6], [-1, 11, 5.4], [-8, 18.6, 3.6]];
  const farH = [[-6, 3, 6.4], [5, 8.4, 4.6], [1, 15.4, 3.2]];
  // せなかの 線（芯）と しっぽ
  const back = [[-64, -5.4], [-52, -7.6], [-38, -9.6], [-22, -10], [-8, -8.6]];
  const tail = [[-8, 0], [12, 2.6], [34, 6], [56, 9.6], [78, 12], [97, 13]];
  const tailW = [19, 15.6, 12.6, 10, 7.8, 5.8, 4, 2.6, 1.2, 0.4];
  return {
    G, nearF, farF, nearH, farH, back, tail, tailW,
    body: [
      { e: [-73, -3.6, 9.4, 6.6, -0.06] }, // あたまの うしろ
      // はなづら（みじかく 太く、先まで あつみが ある。上の 線は 先へ あまり 下がらない。イリエワニの ような くさび形に しない）
      { c: [-89.4, -1.4, 5.6, -74, -3.6, 6.8], k: 3 },
      // はなさき（ふかく、前は ほぼ たてに 切った ような かどの まるい 四角。とがらせない）
      { e: [-91.8, -0.6, 4.2, 5.8, 0], k: 2.4 },
      { e: [-92.2, -4.2, 3.8, 3, 0], k: 1.8 }, // はなの あなの もりあがり（前の 上の かどを うめて 四角っぽく）
      { c: [-89.6, 2.8, 2.8, -68, 3, 5.4], k: 2.4 }, // 下の あご（上の あごより すこし うしろで、上の あごの ふちの 下に かくれる）
      { e: [-73.6, -9.4, 3.6, 2.4, 0], k: 2 }, // 目の もりあがり
      { c: [-66, -1, 7.8, -50, 0, 10], k: 4 }, // くび
      { e: [-30, 0.6, 28, 10.6, 0] }, // どう
      ...tailParts(tail, tailW, { n: 22, k0: 8, k1: 0.4 }),
      ...chain(nearF, 3),
      { e: [-57.6, 19.6, 4, 1.8, 0], k: 2 },
      ...chain(nearH, 3.4),
      { e: [-11.6, 19.8, 4.6, 1.8, 0], k: 2 },
    ],
    far: [...chain(farF, 2.4), { e: [-48.4, 16.6, 3.4, 1.6, 0], k: 2 }, ...chain(farH, 2.8), { e: [-2, 16.8, 4, 1.6, 0], k: 2 }],
  };
})();
const americanAlligator = {
  group: 'alligator', level: 1, similar: ['gharial'],
  box: [-98, -15, 98, 25],
  draw(ctx) {
    const A = GATOR;
    const edge = '#0c0d0a';
    const black = '#2c2e26';
    const farC = '#1c1d18';
    const nail = '#1a1a14';
    groundShadow(ctx, -66, 40, A.G + 0.2);
    // むこうの あし（こい 色）と ゆび
    webFoot(ctx, [-49, 16.8], 194, 4.6, 5, 70, farC, edge, { w: 1.2, clawLen: 1.6, nail });
    webFoot(ctx, [-3, 17], 200, 5.6, 4, 60, farC, edge, { web: '#16170f', w: 1.3, clawLen: 1.6, nail });
    farFill(ctx, A.far, farC, edge, 2.4);
    // しっぽの とさか（はじめは 2れつ、とちゅうから 1れつ）: てまえの 列は からだの りんかくに ふくめ、
    // むこうがわの 列は てまえの 列の うしろに すこし ずれて 見える
    const C = crestMemo('gator', () => {
      const b0 = blob(A.body, { k: 4, step: 0.7 });
      const near = crestTeeth(b0, -7, 94, 4.2, [3.1, 1.8], 4478);
      return { body: withCrest(b0, near.pts), near, b0, far: crestTeeth(b0, -5, 44, 4.2, [2.8, 1.9], 4471) };
    });
    farCrest(ctx, C.b0, C.far, 1.6, -1.2, '#1e1f1a', edge, 0.45);
    // てまえの ゆび（まえ 5本・うしろ 4本で みずかき）
    webFoot(ctx, [-59.6, 20], 196, 5.6, 5, 80, black, edge, { w: 1.4, clawLen: 1.8, nail, flat: 0.5 });
    webFoot(ctx, [-14.6, 20.2], 198, 7, 4, 66, black, edge, { web: '#3a3c30', w: 1.6, clawLen: 1.8, nail, flat: 0.5 });
    // からだ
    const body = C.body;
    shape(ctx, body, vgrad(ctx, -12, 20, ['#30322a', black, '#3a3c30', '#4a4a3c']), null);
    within(ctx, body, () => {
      // おなか・あごの 下の クリーム色（よこから 見える ところだけ。ふちは ぼかす）
      const belly = [[-92, 4.6], [-84, 5.2], [-70, 6.4], [-58, 8.6], [-44, 10.4], [-26, 10.8], [-12, 10.4], [4, 9], [24, 11], [44, 13.4], [64, 15], [84, 15.4], [98, 14.4], [98, 22], [-96, 22]];
      shape(ctx, belly, '#cfc7a4', null);
      shape(ctx, belly, null, 'rgba(60,60,44,0.5)', 2.2);
      // おなかの よこの うろこの すじ
      for (let x = -64; x < 90; x += 2.6) stroke(ctx, [[x, 9], [x + 0.3, 20]], 'rgba(90,86,64,0.4)', 0.35, false);
      // あしの 外がわは からだと 同じ くろっぽい 色（おなかの 色を かぶせない）
      for (const part of [[...chain(A.nearF, 3), { e: [-57.6, 19.6, 4, 1.8, 0], k: 2 }], [...chain(A.nearH, 3.4), { e: [-11.6, 19.8, 4.6, 1.8, 0], k: 2 }]]) {
        const L = blob(part, { k: 3, step: 0.6 });
        shape(ctx, L, vgrad(ctx, 2, 22, ['#2c2e26', '#34362c']), null);
      }
      // わきの 四角い うろこ: 列ごとに 1まいずつ（たての 線は 1列の 高さだけ。となりの 列とは 半まい ずらす れんが づみ）。
      // うろこ 1まいの 下と うしろの ふちに うすい かげ、上に かすかな 光（長い 線で 引くと さくや まどの こうしに 見えた）
      const r = seeded(4472);
      const rows = [0.3, 0.45, 0.6, 0.75, 0.9];
      const yAt = (x, f) => {
        const top = x < -8 ? -9 + Math.abs(x + 30) * 0.06 : -8 + (x + 8) * 0.1;
        const bot = x < -8 ? 10 : 10 + (x + 8) * 0.045;
        return top + (bot - top) * f;
      };
      const shade = []; // [x0, y0, x1, y1, x2, y2]
      const shine = []; // [x0, y0, x1, y1]
      for (let k = 0; k < rows.length - 1; k++) {
        let x = -48 + (k % 2) * 1.8 + r() * 1.2;
        while (x < 92) {
          const w = 2.9 + r() * 1.4;
          const x1 = x + w;
          const ya = yAt(x, rows[k]) + (r() - 0.5) * 0.5;
          const yb = yAt(x, rows[k + 1]) + (r() - 0.5) * 0.5;
          const yb1 = yAt(x1, rows[k + 1]) + (r() - 0.5) * 0.5;
          if (r() > 0.08) {
            // 下の ふち → うしろの ふち（1まいぶん。はしは すこし あける）
            shade.push([x + 0.3, yb - 0.1, x1 - 0.2, yb1 - 0.2 + (r() - 0.5) * 0.3, x1 - 0.1 + (r() - 0.5) * 0.4, yAt(x1, rows[k]) + 0.4 + r() * 0.4]);
            shine.push([x + 0.6, ya + 0.55, x1 - 0.8, ya + 0.5 + (r() - 0.5) * 0.3]);
          }
          x = x1;
        }
      }
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const [a, b, c, d, e, f] of shade) {
        ctx.moveTo(a, b);
        ctx.lineTo(c, d);
        ctx.lineTo(e, f);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.26)';
      ctx.lineWidth = 0.4;
      ctx.stroke();
      ctx.beginPath();
      for (const [a, b, c, d] of shine) {
        ctx.moveTo(a, b);
        ctx.lineTo(c, d);
      }
      ctx.strokeStyle = 'rgba(200,200,170,0.1)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
      // しっぽの うすい おび（おとなは かすか。間と はばを ふぞろいに）
      for (const [x, w] of [[20, 4], [33, 3], [45, 4.4], [58, 3.2], [69, 3.8], [80, 2.6], [89, 3]]) {
        const y0 = 2 + (x - 20) * 0.1;
        shape(ctx, [[x, y0 - 8], [x + w, y0 - 7.6], [x + w - 1, y0 + 6], [x - 1.2, y0 + 6]], 'rgba(120,118,90,0.16)', null);
      }
      // あたまの でこぼこ
      sprinkle(ctx, [[-98, -8], [-64, -12], [-62, 6], [-98, 6]], 110, 0.45, 'rgba(0,0,0,0.4)', 4473);
      // はなづらの 上の ひろい 面: あたまを すこし こちらへ かたむけて、上の 面（はばの ひろい U の 字の 板）を 見せる。
      // 面の 下の ふち（上の 面と よこの 面の かど）は はなづらの 高さの 半分 ちかくまで さげ、前の はしは 大きく まるく
      // まわって 上の りんかくに つづく（面が せまいと よこから 見た はなづらが くさび形に 見えた）
      const plane = [[-64, -16], [-64, -7.4], [-70, -6], [-76, -4.8], [-82, -3.8], [-87.4, -3], [-91.4, -2.6], [-93.6, -3], [-94.8, -4.2], [-95, -5.8], [-94.2, -7.2], [-92, -9], [-80, -16]];
      shape(ctx, plane, lgrad(ctx, -95, -5, -64, -9, ['rgba(184,184,152,0.46)', 'rgba(164,164,134,0.34)', 'rgba(150,150,120,0.1)']), null);
      const rim = plane.slice(1, 11);
      stroke(ctx, rim.map(([x, y]) => [x - (x < -92 ? 0.6 : 0), y + (x < -92 ? 0.3 : 0.9)]), 'rgba(0,0,0,0.32)', 1.6);
      stroke(ctx, rim, 'rgba(214,214,184,0.34)', 0.6);
      // 面の まんなかの まるみの 光（はばが ひろく、上が まるい）
      stroke(ctx, [[-72, -9.4], [-80, -8], [-87, -6.9], [-92.4, -6.2]], 'rgba(210,210,180,0.2)', 1.8);
      // 上の あごの ふちが 下の あごに かぶさる かげ
      stroke(ctx, [[-94.6, 2.4], [-90, 2.8], [-84, 3.2], [-78, 3.8], [-71, 4.2]], 'rgba(0,0,0,0.38)', 1.6);
    });
    pebbles(ctx, body, 4474, { dens: 80, r: 0.45, light: 'rgba(200,200,170,0.14)', dark: 'rgba(0,0,0,0.3)' });
    volume(ctx, body, { dark: 0.16, wide: 3, light: 0.08 });
    // とさかの 歯ごとの すじ（前の 面の 光）
    for (const kl of C.near.keels) stroke(ctx, kl, 'rgba(200,200,170,0.2)', 0.5);
    shape(ctx, body, null, edge, 0.6);
    // くびの うしろの 大きな うろこ（4まい）と せなかの よろいの 板（3れつ。ずらして ならべる）
    // くびの うしろの うろこは 前後に ながい だえんで、まんなかに すじ（キール）。黒い わで かこまず、上の すじに 光、下に かげ
    // （まるい 板に 黒い わを つけると ボタンや びょうに 見えた）
    for (const [x, y, sz, rot] of [[-62.2, -7, 1.12, -0.1], [-58.5, -7.7, 0.92, -0.14], [-62.6, -4, 0.86, -0.06], [-58.8, -4.6, 1.06, -0.12]]) {
      const rx = 1.6 * sz;
      const ry = 1 * sz;
      oval(ctx, x + 0.2, y + 0.6, rx * 1.05, ry * 0.85, 'rgba(0,0,0,0.34)', null, 1, rot);
      oval(ctx, x, y, rx, ry, '#373930', 'rgba(8,8,6,0.3)', 0.25, rot);
      stroke(ctx, [[x - rx * 0.75, y - ry * 0.2], [x - rx * 0.05, y - ry * 0.34], [x + rx * 0.7, y - ry * 0.26]], 'rgba(204,204,174,0.36)', 0.5);
    }
    // いちばん 上の 列は せなかの りんかくから すこし はみ出して、せなかの 線を でこぼこに する
    scuteRow(ctx, A.back, 0.5, 0.96, 0.085, 6.4, 1.3, 1, '#30322a', 'rgba(8,8,6,0.35)', 4477, 'rgba(200,196,170,0.32)', 0.4);
    scuteRow(ctx, A.back, 0.38, 1, 0.07, 3.6, 1.5, 1.2, '#32342b', 'rgba(8,8,6,0.35)', 4476, 'rgba(200,196,170,0.32)', 0.4);
    scuteRow(ctx, A.back, 0.3, 1, 0.065, 0.6, 1.6, 1.3, '#34362d', 'rgba(8,8,6,0.4)', 4475, 'rgba(200,196,170,0.32)', 0.4);
    // 口: 上の あごの ふちが 下の あごに かぶさる（なみうつ ふち）。上の 歯の 先が すこし だけ 見える。下の 歯は 見えない
    const lip = [[-95.6, 1.4], [-93, 2], [-89, 1.7], [-85, 2.2], [-80, 2.7], [-75, 2.9], [-70, 3.1], [-66.6, 3.4]];
    for (const [x, y, l] of [[-92.2, 2, 1.1], [-87.6, 1.8, 0.9], [-84.4, 2.3, 1.2], [-79, 2.8, 0.8], [-73.6, 3, 0.9]]) {
      shape(ctx, [[x - 0.55, y - 0.2], [x, y + l, 1], [x + 0.55, y - 0.2]], '#ece6d0', 'rgba(40,38,30,0.6)', 0.2);
    }
    stroke(ctx, lip, '#080806', 0.8);
    // はなの あな・目（たてに ほそい ひとみ。まぶたの 上の ほねの でっぱり）
    oval(ctx, -93.2, -5.6, 1, 0.55, '#050504', null);
    mEye(ctx, -73.8, -9, 1.8, { iris: '#8a8a3c', pupil: 'slit', pr: 0.55, ring: 'rgba(8,8,6,0.9)' });
    stroke(ctx, [[-75.6, -10.8], [-73.8, -11.6], [-72, -10.8]], 'rgba(8,8,6,0.35)', 0.6);
  },
};

// ---------- インドガビアル（オス。真横・左むき・あしを よこに はりだして ひくく ふせる） ----------
// 資料の 数字: オス 3〜6m。くちは とても ほそながく ぼうの よう（あたまの はばの 3〜5ばいの 長さ）。
// くちの ふちに ほそく とがった 歯が 100本ちかく ならび、口を とじても 上と 下の 歯が かみあって 外へ 見える。
// オスの はなさきには まるい こぶ（ガーラ。つぼの ような 形）。目は あたまの 上に もりあがる。
// からだは オリーブがかった はいいろ（おなかは うすい クリーム色）で、せなかと しっぽに こい おび。あしは みじかく 弱い。うしろあしに みずかき。
// あしが 弱く、りくでは おなかを じめんに つけて すごす ことが 多いので、おなかを ふせて あしを よこに ひろげた すがた（アリゲーターは あしで 立つ）
const GHARIAL = (() => {
  const G = 12;
  // てまえの まえあしは ひじを うしろ 上へ まげ（Z の 字）、手を 前へ。うしろあしは ひざを 前へ、足を うしろへ のばす
  const nearF = [[-44, 1.6, 3], [-33, 5.4, 2.2], [-38.6, 9.8, 1.7]];
  const farF = [[-34, 1, 3.6], [-27.6, 3.4, 2.8], [-30, 7.6, 2.2]];
  const nearH = [[6, 1.6, 4], [-3.4, 6.2, 2.8], [8, 9.8, 2]];
  const farH = [[8, 1.6, 5], [18, 3, 3.8], [22.6, 7, 2.6]];
  const back = [[-52, -6.4], [-40, -8.4], [-24, -9.4], [-8, -9.4], [6, -8]];
  const tail = [[4, 0.4], [22, 2.6], [42, 5], [62, 6.4], [80, 6.6], [97, 5.6]];
  const tailW = [17, 14, 11.4, 9, 7, 5.2, 3.6, 2.4, 1.2, 0.4];
  return {
    G, nearF, farF, nearH, farH, back, tail, tailW,
    body: [
      { e: [-58, -3.4, 8.4, 6.4, -0.04] }, // あたまの うしろ（はばが ひろい）
      { e: [-60.6, -8.6, 3.2, 2.4, 0], k: 2 }, // 目の もりあがり
      { c: [-95, -0.4, 1.7, -64, -1.6, 4.8], k: 2.6 }, // 上の くち（ぼうの ように ほそながい）
      { c: [-94, 1.8, 1.3, -60, 2.6, 4.4], k: 1.6 }, // 下の くち
      { e: [-94.2, 0.4, 3, 2.6, 0], k: 1.4 }, // はなさき（すこし ふくらむ）
      { e: [-93, -3.6, 3.4, 3.2, 0], k: 1.8 }, // オスの はなさきの こぶ（ガーラ。つぼの ような ふくらみ。りんかくは からだと ひとつづき）
      { c: [-52, -1.6, 7, -38, -0.4, 9.2], k: 4 }, // くび
      { e: [-18, 1.2, 26, 9, 0] }, // どう（おなかを じめんに つける）
      { e: [-20, 6, 22, 4.4, 0], k: 4 }, // じめんに おしつけられて ひらたく なった おなか
      ...tailParts(tail, tailW, { n: 22, k0: 8, k1: 0.4 }),
    ],
    legs: [
      [...chain(nearF, 1.4), { e: [-40.6, 10.8, 2.8, 1.2, 0], k: 1.2 }],
      [...chain(nearH, 1.6), { e: [11, 10.9, 3.6, 1.2, 0], k: 1.2 }],
    ],
    far: [...chain(farF, 2.2), { e: [-32.2, 8.6, 3, 1.3, 0], k: 1.6 }, ...chain(farH, 2.6), { e: [25, 8.2, 3.6, 1.3, 0], k: 1.6 }],
  };
})();
const gharial = {
  group: 'gavial', level: 3, similar: ['americanAlligator'],
  box: [-98, -13, 98, 15],
  draw(ctx) {
    const A = GHARIAL;
    const edge = '#1e2016';
    const skin = '#7c7e5c';
    const farC = '#55573e';
    const nail = '#2a2a1e';
    groundShadow(ctx, -56, 70, A.G - 0.6);
    // むこうの あし
    webFoot(ctx, [-33.4, 8.6], 192, 3.8, 5, 70, farC, edge, { w: 1, clawLen: 1.2, nail });
    webFoot(ctx, [27, 8.2], 352, 5, 4, 60, farC, edge, { web: '#4a4c34', w: 1.1, clawLen: 1.2, nail });
    farFill(ctx, A.far, farC, edge, 2.2);
    // しっぽの とさか（アリゲーターと 同じ 作り。てまえの 列は からだの りんかくに ふくめる）
    const C = crestMemo('gharial', () => {
      const b0 = blob(A.body, { k: 4, step: 0.6 });
      const near = crestTeeth(b0, 5, 94, 4, [2.8, 1.6], 4487);
      return { body: withCrest(b0, near.pts), near, b0, far: crestTeeth(b0, 6, 42, 4, [2.6, 1.9], 4481) };
    });
    farCrest(ctx, C.b0, C.far, 1.4, -1.2, '#4a4c36', edge, 0.45);
    // てまえの ゆび（まえ 5本・うしろ 4本で みずかき）

    // からだ
    const body = C.body;
    shape(ctx, body, vgrad(ctx, -12, 18, ['#6a6c4c', skin, '#8a8a68', '#a4a282']), null);
    within(ctx, body, () => {
      // おなか・あごの 下の うすい クリーム色
      const belly = [[-96, 2.2], [-80, 3], [-64, 4.4], [-50, 6.6], [-36, 8.4], [-20, 9], [-4, 8.6], [10, 7.6], [26, 8.6], [46, 9.8], [66, 10.6], [86, 9.6], [98, 8.4], [98, 14], [-98, 14]];
      shape(ctx, belly, '#d8d4b0', null);
      shape(ctx, belly, null, 'rgba(90,90,60,0.4)', 1.8);
      // せなかと しっぽの こい おび（はば・間・かたむきを ふぞろいに。下は ぼやける）
      const r = seeded(4482);
      for (let x = -40 + r() * 4; x < 92; x += 7 + r() * 6) {
        const w = 2 + r() * 3;
        const y0 = x < 4 ? -9 : -8 + (x - 4) * 0.12;
        const y1 = x < 4 ? -1 + r() * 4 : y0 + 5 + r() * 4;
        const lean = (r() - 0.5) * 3;
        const a = x < 10 ? 0.16 : 0.26;
        shape(ctx, [[x, y0 - 2], [x + w, y0 - 2], [x + w * 0.8 + lean + (r() - 0.5), y1], [x + w * 0.4 + lean, y1 + 1], [x + lean - 0.6, y1 - r() * 2]], `rgba(50,52,32,${a})`, null);
      }
      // わきの うろこの すじ（うろこ 1まいごとの みじかい 線）
      ctx.beginPath();
      for (let x = -40; x < 92; ) {
        const w = 3 + r() * 1.4;
        const top = x < 4 ? -8.4 + Math.abs(x + 18) * 0.04 : -7.4 + (x - 4) * 0.12;
        const bot = x < 4 ? 8.4 : 8.6 + (x - 4) * 0.05;
        ctx.moveTo(x, top + 4);
        ctx.lineTo(x + 0.4, bot);
        for (const f of [0.4, 0.6, 0.8]) {
          const y = top + (bot - top) * f + (r() - 0.5) * 0.8;
          ctx.moveTo(x, y);
          ctx.lineTo(x + w, y + (r() - 0.5) * 0.4);
        }
        x += w;
      }
      ctx.strokeStyle = 'rgba(40,40,24,0.28)';
      ctx.lineWidth = 0.35;
      ctx.stroke();
      // こぶ（ガーラ）の 色: すこし こい オリーブがかった ちゃいろを、ふちを ぼかして のせる（わで かこむと 先に くっつけた 玉に 見えた）
      ctx.fillStyle = rgrad(ctx, -93.4, -4.6, 5.2, ['rgba(120,104,70,0.9)', 'rgba(98,86,58,0.75)', 'rgba(98,86,58,0)']);
      ctx.fillRect(-99, -10, 12, 12);
      ctx.fillStyle = rgrad(ctx, -94.2, -5.6, 2.2, ['rgba(220,210,170,0.35)', 'rgba(220,210,170,0)']);
      ctx.fillRect(-97, -8, 6, 5);
      sprinkle(ctx, [[-98, -6], [-52, -12], [-50, 4], [-98, 4]], 80, 0.4, 'rgba(40,40,24,0.4)', 4483);
    });
    pebbles(ctx, body, 4484, { dens: 70, r: 0.45, light: 'rgba(240,240,210,0.16)', dark: 'rgba(30,30,18,0.22)' });
    volume(ctx, body, { dark: 0.16, wide: 3, light: 0.1 });
    for (const kl of C.near.keels) stroke(ctx, kl, 'rgba(230,230,200,0.24)', 0.5);
    shape(ctx, body, null, edge, 0.55);
    // てまえの あし（からだの よこに かさなる。つけねは からだと 同じ 色で ぼかして とけこませる）と ゆび
    webFoot(ctx, [-42, 10.8], 190, 4.8, 5, 80, skin, edge, { w: 1.2, clawLen: 1.4, nail, flat: 0.45 });
    webFoot(ctx, [14, 10.8], 354, 6.4, 4, 66, skin, edge, { web: '#9a9c78', w: 1.4, clawLen: 1.4, nail, flat: 0.45 });
    for (const [part, J] of [[A.legs[0], A.nearF], [A.legs[1], A.nearH]]) {
      const L = blob(part, { k: 1.8, step: 0.45 });
      shape(ctx, L, vgrad(ctx, 0, 12, ['#86886a', skin, '#6e7052']), null);
      const [x, y, r] = J[0];
      within(ctx, L, () => {
        sprinkle(ctx, L, 30, 0.4, 'rgba(40,40,24,0.35)', 4489);
        ctx.fillStyle = rgrad(ctx, x, y, r * 2, ['#7c7e5c', '#7c7e5c', 'rgba(124,126,92,0)']);
        ctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
      });
      // ふちの 線は つけねの まわりでは 引かない（からだから はえて いる ように）
      let run = [];
      for (const q of [...L, L[0]]) {
        if (Math.hypot(q[0] - x, q[1] - y) > r * 1.7) run.push(q);
        else {
          if (run.length > 1) stroke(ctx, run, 'rgba(30,30,18,0.7)', 0.5);
          run = [];
        }
      }
      if (run.length > 1) stroke(ctx, run, 'rgba(30,30,18,0.7)', 0.5);
    }
    // せなかの うろこの 板（2れつ）
    scuteRow(ctx, A.back, 0.36, 1, 0.07, 0.6, 1.4, 1.1, '#727454', 'rgba(30,30,18,0.55)', 4485, 'rgba(230,230,200,0.3)');
    scuteRow(ctx, A.back, 0.42, 0.98, 0.08, 3.4, 1.3, 1, '#70724f', 'rgba(30,30,18,0.5)', 4486, 'rgba(230,230,200,0.28)');
    // ほそい 歯（上の 歯は 下へ、下の 歯は 上へ。かみあって くちの ふちから 外へ 出る。ならびは すこし ふぞろい）
    const r = seeded(4488);
    const toothC = '#f2eedc';
    const toothE = 'rgba(60,56,40,0.7)';
    // 歯は 前へ すこし かたむく（はなさきに ちかいほど 外へ ひらく）
    for (let x = -94.6; x < -63; x += 1.4 + r() * 0.6) {
      const yl = 1 + (x + 94) * 0.02;
      const l = 1.8 + r() * 1;
      const lean = -0.5 - (x < -86 ? 0.4 : 0);
      shape(ctx, [[x - 0.28, yl - 0.6], [x + lean, yl + l, 1], [x + 0.28, yl - 0.6]], toothC, toothE, 0.15);
    }
    for (let x = -93.8 + r() * 0.5; x < -64; x += 1.4 + r() * 0.6) {
      const yl = 1.4 + (x + 94) * 0.02;
      const l = 1.6 + r() * 1;
      const lean = -0.45 - (x < -86 ? 0.4 : 0);
      shape(ctx, [[x - 0.26, yl + 0.6], [x + lean, yl - l, 1], [x + 0.26, yl + 0.6]], toothC, toothE, 0.15);
    }
    // 口の 線（まっすぐ）
    stroke(ctx, [[-96.6, 1], [-90, 1.2], [-80, 1.4], [-70, 1.6], [-63, 2], [-58, 2.6]], 'rgba(20,20,12,0.9)', 0.6);
    // はなの あな（こぶの 上）・目（あたまの 上に もりあがる。たて長の ひとみ）
    oval(ctx, -93, -6.1, 0.9, 0.45, '#1a160c', null);
    mEye(ctx, -60.6, -8.4, 1.7, { iris: '#a8a050', pupil: 'slit', pr: 0.55, ring: 'rgba(20,20,12,0.9)' });
    stroke(ctx, [[-62.2, -10.1], [-60.6, -10.8], [-59, -10.1]], 'rgba(20,20,12,0.35)', 0.55);
  },
};

// ---------- イモリ・サンショウウオの 部品 ----------
// ほそい ゆび（じめんの 上に 扇形に ひろげる。fresh4.js の アカハライモリの toes を もとに、ゆびの 先を まるく した）
// taper = ゆびの 先の はば（0 なら 同じ 太さの つつ）。ゆびの 長さは まんなかが いちばん 長く、はしほど みじかい
// shine = ゆびの 先の つやの 光の 色（なければ 描かない）
function thinToes(ctx, base, n, ang, spread, len, w, fill, edge, { flat = 0.5, tip = 0, taper = 0, shine = null } = {}) {
  const [x, y] = base;
  for (let i = 0; i < n; i++) {
    const a = ((ang + (i / (n - 1) - 0.5) * spread) * PI) / 180;
    const L = len * (0.66 + 0.34 * Math.sin((PI * (i + 0.5)) / n)) * (0.95 + 0.05 * Math.sin(i * 2.3));
    const t = [x + Math.cos(a) * L, y + Math.sin(a) * L * flat];
    const pts = [[x, y], [x + (t[0] - x) * 0.55, y + (t[1] - y) * 0.55 + 0.15], t];
    if (taper > 0) shape(ctx, bandShape(resample(pts, 8), [w, w * 0.9, w * 0.62, taper], { n: 10 }), fill, edge, 0.28);
    else tube(ctx, pts, w, fill, edge, 0.28);
    if (tip > 0) disc(ctx, t[0], t[1], tip, fill, edge, 0.28);
    if (shine) disc(ctx, t[0] - Math.cos(a) * w * 0.15, t[1] - w * 0.2, w * 0.18, shine);
  }
}

// ---------- ウーパールーパー（メキシコサンショウウオ。白い すがた（リューシスティック）。よこから・左むき・水の そこに 立つ） ----------
// 資料の 数字: 10〜25cm。おとなに なっても オタマジャクシの ような えらと ひれが のこる。
// あたまは 大きく ひらたく、はばが ひろい（全長の 5ぶんの1 ほど）。くちは あたまの はば いっぱいに ひろい（わらい顔に 見えやすいので、口の はしを 上げない）。
// あたまの うしろの よこに ふさふさの えらが 3本ずつ（えの まわりに こまかい ひだ）。目は 小さく まぶたが なく、白い すがたでは くろい。
// ひれは せなかの まえの ほうから しっぽの 先まで つづき、しっぽの 下にも ある。あしは ほそく みじかく、まえあしの ゆび 4本・うしろあし 5本
const AXO = (() => {
  const G = 21;
  const nearF = [[-56, 5, 3.2], [-60.6, 12.4, 2.4], [-58, 19, 1.8]];
  const farF = [[-50, 4, 2.8], [-47, 11, 2.2], [-50, 17.4, 1.6]];
  const nearH = [[-8, 5, 4], [-2, 12.4, 2.8], [-8.6, 19, 2]];
  const farH = [[-2, 4, 3.4], [5, 10.6, 2.4], [1, 17.4, 1.8]];
  const tail = [[0, 0.4], [24, 0.6], [48, -0.4], [72, -1.6], [96, -2.6]];
  const tailW = [15, 12.6, 10, 7.6, 5.2, 3, 1.4, 0.4];
  return {
    G, nearF, farF, nearH, farH, tail, tailW,
    body: [
      { e: [-77, -1.6, 15, 11.8, 0] }, // あたま（大きく まるい。みじかい）
      { e: [-86.4, 0.4, 7.6, 9, 0], k: 4 }, // はなさき（にぶく まるい）
      { e: [-78, 4.6, 13.6, 6.6, 0], k: 4 }, // あご（ひろい）
      ...chain([[-64, -0.6, 9.8], [-40, 0, 9.6], [-16, 0.4, 9.2], [2, 0.4, 7.6]], 5), // どう（あたまより すこし ほそい）
      ...tailParts(tail, tailW, { n: 18, k0: 6, k1: 0.4 }),
      ...chain(nearF, 2.2),
      { e: [-58.6, 19.6, 2.6, 1.3, 0], k: 1.4 },
      ...chain(nearH, 2.6),
      { e: [-9.4, 19.6, 3, 1.3, 0], k: 1.4 },
    ],
    far: [...chain(farF, 2), { e: [-50.6, 18.2, 2.4, 1.2, 0], k: 1.3 }, ...chain(farH, 2.2), { e: [0.4, 18.2, 2.6, 1.2, 0], k: 1.3 }],
    // せびれ（せなかの まえから しっぽの 先まで）と しりびれ（しっぽの 下）
    fin: [
      [-52, -7], [-42, -11.4], [-26, -12.4], [-8, -12.8], [10, -13], [28, -14], [46, -14], [62, -12.4], [78, -9.2], [92, -4.8], [98, -2.6, 1],
      [92, 1.8], [80, 5.4], [62, 9], [42, 11], [24, 10.8], [8, 8], [1, 4], [-40, 0],
    ],
    // えら（つけね、むき（度）、長さ）。上の えらほど 上へ 立つ
    // 3本を 扇に ひろげる（いちばん 下の えらは うしろ 下へ のびて、のどの 線より 下に 出る）。
    // 3本とも 上へ 立てると 1つの とさかに 見えて 3本と 数えられなかった
    gills: [[[-63.4, -8], -60, 20], [[-63, -2.5], -28, 22], [[-62.6, 3], 8, 19]],
  };
})();
// えら 1本: つけね → 先へ ゆるく まがる え（ピンク）と、えの 上と うしろに ならぶ こまかい ひだ（あかい ふさ）
function gill(ctx, base, deg, len, w, stalk, fringe, edge, seed, scale = 1, baseSkin = null) {
  const r = seeded(seed);
  const a = (deg * PI) / 180;
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const b = a + t * 0.35; // 先へ いくほど うしろへ ねる
    pts.push([base[0] + Math.cos(b) * len * t, base[1] + Math.sin(b) * len * t]);
  }
  const c = resample(pts, 24);
  // ひだ（えの りょうがわに こまかく。先へ いくほど 長く、先の ほうへ ねる。長さ・むきを 1本ずつ かえて ふさふさに）。
  // つけねの ほうは ひだを 出さず、ピンクの え（じく）を 見せる
  const st = bandShape(c, [w, w * 0.8, w * 0.55, w * 0.3], { n: 16 });
  for (const [col, wid, k0] of [[fringe, 0.95 * scale, 0], [fringe.replace(/[\d.]+\)$/, '0.6)'), 0.65 * scale, 1]]) {
    ctx.beginPath();
    for (let i = 6 + k0; i < 24; i += 2) {
      const [x, y] = c[i];
      const [x2, y2] = c[Math.min(23, i + 1)];
      const l = Math.hypot(x2 - x, y2 - y) || 1;
      const tx = (x2 - x) / l;
      const ty = (y2 - y) / l;
      for (const sgn of [-1, 1]) {
        const fl = (1.3 + (i / 24) * 3.2 + r() * 1) * scale;
        const back = 0.45 + r() * 0.5;
        const mx = x + (-ty * sgn + tx * back * 0.5) * fl * 0.55;
        const my = y + (tx * sgn + ty * back * 0.5) * fl * 0.55;
        ctx.moveTo(x, y);
        ctx.lineTo(mx, my);
        ctx.lineTo(x + (-ty * sgn + tx * back) * fl, y + (tx * sgn + ty * back) * fl);
      }
    }
    ctx.strokeStyle = col;
    ctx.lineWidth = wid;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // え: ふちの 線は つけねの 近くでは 引かない（あたまから はえて いる ように。とじた ふちが あると 後から はった ように 見えた）
  shape(ctx, st, stalk, null);
  stroke(ctx, st.slice(3, st.length - 3), edge, 0.3);
  if (baseSkin) {
    ctx.fillStyle = rgrad(ctx, base[0] - w * 0.2, base[1], w * 1.1, [baseSkin, baseSkin.replace(/[\d.]+\)$/, '0)')]);
    ctx.fillRect(base[0] - w * 1.4, base[1] - w * 1.2, w * 2.4, w * 2.4);
  }
}
const axolotl = {
  group: 'moleSalamander', level: 1, similar: ['fireSalamander'],
  box: [-96, -32, 98, 25],
  draw(ctx) {
    const A = AXO;
    const edge = '#a07070';
    const skin = '#f6e2dc';
    const farC = '#e2c2bc';
    groundShadow(ctx, -66, 10, A.G + 0.2);
    // むこうがわの えら（すこし うしろ・上に ずれて 見える。こい 色）
    A.gills.forEach(([b, d, l], i) => gill(ctx, [b[0] + 2.5, b[1] - 1], d - 6, l * 0.86, 2.4, '#d87a8a', 'rgba(196,60,84,0.85)', 'rgba(140,50,60,0.6)', 4490 + i, 0.9));
    // ひれ（すきとおる。すじと ふちを うすく）
    const fin = A.fin;
    shape(ctx, fin, 'rgba(246,224,218,0.8)', 'rgba(170,120,116,0.6)', 0.45);
    within(ctx, fin, () => {
      const r = seeded(4496);
      ctx.beginPath();
      for (let x = -38; x < 96; x += 2.6 + r() * 0.8) {
        const yc = x < 0 ? -1 : -1 - x * 0.012;
        ctx.moveTo(x, yc);
        ctx.lineTo(x + 3, yc - 20);
        if (x > 2) {
          ctx.moveTo(x, yc);
          ctx.lineTo(x + 3, yc + 16);
        }
      }
      ctx.strokeStyle = 'rgba(190,140,136,0.22)';
      ctx.lineWidth = 0.35;
      ctx.stroke();
    });
    // むこうの あしと ゆび
    thinToes(ctx, [-52.6, 18.4], 4, 196, 80, 5.6, 1, farC, edge, { taper: 0.4 });
    thinToes(ctx, [-2, 18.4], 5, 190, 90, 6.2, 1, farC, edge, { taper: 0.4 });
    farFill(ctx, A.far, farC, edge, 2);
    // からだ（ピンクっぽい 白。すこし すきとおる 感じに、おなかと ふちを ピンクに）
    const body = blob(A.body, { k: 4, step: 0.7 });
    shape(ctx, body, vgrad(ctx, -14, 20, ['#fbece6', skin, '#f2cfca', '#eebcb8']), null);
    within(ctx, body, () => {
      // こまかい 金色の 点（白い すがたにも うすく ある）と、からだの よこの ろっ骨の すじ（コスタル溝）
      sprinkle(ctx, body, 160, 0.35, 'rgba(220,180,140,0.35)', 4497);
      for (let x = -52; x < -6; x += 3.6) stroke(ctx, [[x, -6], [x - 0.6, 0], [x + 0.2, 7]], 'rgba(200,140,136,0.3)', 0.6);
    });
    volume(ctx, body, { dark: 0.12, wide: 3.4, light: 0.16 });
    ctx.save();
    ctx.globalAlpha = 0.6;
    shape(ctx, body, null, 'rgba(232,150,150,0.5)', 2.2);
    ctx.restore();
    shape(ctx, body, null, edge, 0.5);
    // てまえの ゆび（ほそく 長い。まえ 4本・うしろ 5本。足の 前の はしから 出す）
    thinToes(ctx, [-60.4, 19.8], 4, 198, 86, 6.8, 1.2, skin, edge, { taper: 0.4 });
    thinToes(ctx, [-11.6, 19.8], 5, 192, 96, 7.4, 1.2, skin, edge, { taper: 0.4 });
    // てまえの えら（3本。ピンクの えに あかい ふさ）
    A.gills.forEach(([b, d, l], i) => gill(ctx, b, d, l, 3.4, '#f0a0ac', 'rgba(222,70,96,0.92)', 'rgba(150,60,70,0.7)', 4493 + i, 1, 'rgba(242,208,202,0.85)'));
    // ひろい 口（あたまの 前の はしから 目の 下の うしろまで。はしは 上げない）・はなの あな・小さな くろい 目
    stroke(ctx, [[-93.4, 2.6], [-90, 3.8], [-84, 4.4], [-77, 4.6], [-71.6, 5]], 'rgba(120,60,60,0.85)', 0.7);
    disc(ctx, -92.4, -2.4, 0.45, 'rgba(120,60,60,0.8)');
    disc(ctx, -82, -4.2, 1.7, '#151012', 'rgba(120,70,70,0.6)', 0.3);
    disc(ctx, -82.6, -4.8, 0.45, 'rgba(255,255,255,0.85)');
  },
};

// ---------- ファイアサラマンダー（よこから・左むき・じめんを あるく） ----------
// 資料の 数字: 15〜25cm。からだは ずんぐり 太く、しっぽは まるい つつ形で からだより すこし みじかい（ひれは ない）。
// つやの ある くろに、きいろ（ときに オレンジ）の ふぞろいな まだら・すじ。あたまは まるく、目は 大きく くろく とび出る。
// 目の うしろに 大きな ふくらみ（耳腺。どくを 出す ところ。きいろく、小さな あなが ならぶ）。せなかにも あなの 列。
// あしは 太く みじかく、まえあしの ゆび 4本・うしろあし 5本（ゆびは みじかく まるい）
const FIRE = (() => {
  const G = 24;
  const nearF = [[-50, 6, 5.6], [-56, 13.6, 4.4], [-53, 21, 3.4]];
  const farF = [[-42, 4, 4.8], [-38, 11.6, 3.8], [-41, 18.6, 3]];
  const nearH = [[2, 6, 6.4], [10, 13.4, 4.8], [4, 21, 3.6]];
  const farH = [[8, 4, 5.4], [17, 10.6, 4.2], [13, 18.6, 3.2]];
  // しっぽ（まるい つつ。じめんへ ゆるく おりて、先は すこし 上がる）
  const tail = [[10, 0], [30, 4], [50, 9.6], [68, 13.6], [84, 14.6], [97, 12.4]];
  const tailW = [19, 15.6, 12.6, 10, 7.6, 5.4, 3.4, 1.6, 0.4];
  return {
    G, nearF, farF, nearH, farH, tail, tailW,
    body: [
      { e: [-79, -3, 14, 10.6, 0.04] }, // あたま（まるく はばが ひろい）
      { e: [-88.4, -0.6, 6.6, 7.6, 0.1], k: 4 }, // はなさき（まるい）
      { e: [-78, 3, 12, 6.4, 0.04], k: 4 }, // あご
      { e: [-65, -8.4, 8.8, 6.2, 0.16], k: 3 }, // 目の うしろの ふくらみ（耳腺。あたまの 上に もりあがる）
      { c: [-66, -1, 11, -54, -1, 12.6], k: 5 }, // くび（太く みじかい）
      { e: [-22, -0.6, 34, 13, 0] }, // どう（ずんぐり 太い）
      ...tailParts(tail, tailW, { n: 18, k0: 7, k1: 0.4 }),
      ...chain(nearF, 3),
      { e: [-54.6, 22.2, 4.2, 2, 0], k: 2 },
      ...chain(nearH, 3.4),
      { e: [2.6, 22.2, 4.6, 2, 0], k: 2 },
    ],
    far: [...chain(farF, 2.6), { e: [-42.4, 19.8, 3.6, 1.8, 0], k: 1.8 }, ...chain(farH, 3), { e: [11.4, 19.8, 4, 1.8, 0], k: 1.8 }],
  };
})();
const fireSalamander = {
  group: 'newt', level: 3, similar: ['axolotl', 'bekkoSalamander'],
  box: [-96, -16, 96, 27],
  draw(ctx) {
    const F = FIRE;
    const edge = '#050505';
    const black = '#17171a';
    const farC = '#0c0c0e';
    const yel = '#f4c41a';
    groundShadow(ctx, -66, 92, F.G + 0.2);
    // むこうの あしと ゆび（みじかく まるい）
    // （ゆびの 先に べつの まるを かさねると 先に 灰色の ボタンが ついた 手ぶくろに 見えたので、つつの まるい はしだけに する）
    thinToes(ctx, [-45, 20.2], 4, 196, 80, 4.2, 1.6, farC, edge, { flat: 0.45 });
    thinToes(ctx, [8.4, 20.2], 5, 192, 90, 4.6, 1.6, farC, edge, { flat: 0.45 });
    farFill(ctx, F.far, farC, edge, 2.6);
    // からだ（つやの ある くろ）
    const body = blob(F.body, { k: 4, step: 0.7 });
    shape(ctx, body, vgrad(ctx, -16, 24, ['#24242a', black, '#101012', '#1c1c20']), null);
    within(ctx, body, () => {
      // きいろの もよう: せなかの 左右に ならぶ ふぞろいな まだらが ところどころ つながって すじに なる。
      // 1つずつ 形・大きさ・間を かえ、きっちり ならべない（バーコードに しない）
      const r = seeded(4501);
      // まだら 1つ: だえんの ふちを ゆるい なみで ゆがめる（かどの ない ふぞろいな 形）
      const patch = (cx, cy, rx, ry, rot, seed) => {
        const q = seeded(seed);
        const ph = [q() * 6, q() * 6, q() * 6];
        const am = [0.12 + q() * 0.12, 0.08 + q() * 0.1, 0.05 + q() * 0.06];
        const pts = [];
        for (let k = 0; k < 20; k++) {
          const a = (k / 20) * PI * 2;
          const m = 1 + am[0] * Math.sin(2 * a + ph[0]) + am[1] * Math.sin(3 * a + ph[1]) + am[2] * Math.sin(5 * a + ph[2]);
          const x = Math.cos(a) * rx * m;
          const y = Math.sin(a) * ry * m;
          pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
        }
        shape(ctx, pts, yel, null);
      };
      // あたま（目の 上・はなさき）と 耳腺（ぜんたいが きいろ）
      patch(-84, -9.4, 5.4, 2.6, -0.1, 4502);
      patch(-91.6, -4.6, 2.4, 1.8, 0.4, 4503);
      patch(-65, -8.6, 8.4, 5.4, 0.16, 4504);
      // せなかの 列（からだ・しっぽ）: ところどころ ながい すじ、ところどころ まるい まだら
      const spots = [
        [-50, -9.6, 5.6, 3, 0.1], [-38, -11, 3.4, 2.6, -0.2], [-28, -10.6, 7, 2.8, 0.05], [-13, -11, 3.6, 3, 0.3], [-3, -10, 5.4, 2.6, -0.1],
        [9, -7, 4, 3.2, 0.2], [20, -3.4, 6.4, 2.8, 0.3], [33, -0.4, 3.4, 2.4, 0.4], [44, 3.4, 5, 2.4, 0.35], [56, 7.6, 3.6, 2.2, 0.3], [67, 10, 4.6, 2, 0.15], [80, 11.6, 3, 1.8, 0], [90, 10.4, 2.6, 1.4, -0.2],
      ];
      spots.forEach(([x, y, rx, ry, rot], i) => patch(x + (r() - 0.5) * 2, y + (r() - 0.5) * 1.4, rx, ry, rot, 4510 + i));
      // わきの 小さな まだら（下の ほうは まばら）と あしの つけねの きいろ
      for (const [x, y, rx, ry] of [[-44, -1.6, 2.4, 1.6], [-20, 1.4, 3, 1.8], [-6, -3, 1.6, 1.2], [26, 6.6, 2, 1.4], [-56, 9.4, 2.6, 1.8], [6, 9.4, 3, 2], [-30, -4, 1.4, 1.1]]) {
        patch(x, y, rx, ry, r() * PI, 4530 + Math.round(x));
      }
      // 上うで・ももの きいろ（ほとんどの ファイアサラマンダーは あしの 上にも きいろが ある）
      patch(-54.6, 12.6, 2.6, 1.6, 2.1, 4540);
      patch(7.6, 13.2, 2.8, 1.7, 0.8, 4541);
      patch(-52.8, 17.4, 1.1, 0.9, 0.4, 4542);
      // 耳腺と せなかの あな（こい 点が 列に ならぶ）
      // 耳腺の まるい ふくらみ（上に 光、下に かげ）と あな
      ctx.fillStyle = rgrad(ctx, -67, -11.6, 8, ['rgba(255,250,210,0.55)', 'rgba(255,250,210,0)']);
      ctx.fillRect(-76, -18, 18, 12);
      stroke(ctx, [[-72, -4.6], [-66, -3], [-59.6, -4.4]], 'rgba(120,80,0,0.45)', 1.4);
      for (let i = 0; i < 10; i++) disc(ctx, -70.6 + i * 1.45 + r() * 0.5, -9.4 + Math.sin(i * 1.3) * 1.6 + r() * 0.8, 0.42, 'rgba(90,60,0,0.65)');
      for (let x = -48; x < 40; x += 4 + r() * 2) disc(ctx, x, -12.2 + Math.max(0, x + 10) * 0.12 + (x < -40 ? 1.4 : 0), 0.5, 'rgba(0,0,0,0.55)');
    });
    volume(ctx, body, { dark: 0.2, wide: 3, light: 0.06 });
    // つや（せなかに そって 白い 光の すじ。ぬれた はだ）
    within(ctx, body, () => {
      stroke(ctx, [[-88, -7.6], [-80, -11.6], [-70, -12], [-56, -11], [-40, -12.6], [-20, -12.8], [0, -11.6], [20, -7], [40, -2.4], [60, 3.6], [80, 7]], 'rgba(255,255,255,0.22)', 1.6);
    });
    shape(ctx, body, null, edge, 0.55);
    // てまえの ゆび（みじかく 太く、先は まるい。まえ 4本・うしろ 5本。足の 前の はしから 出す）
    // ふちは からだの りんかくと 同じ ほぼ 黒（灰色の ふちだと 黒い あしに 灰色の 手ぶくろを はめた ように 見えた）。先に つやの 小さな 光
    thinToes(ctx, [-57.6, 22.6], 4, 200, 100, 5.8, 2, '#1c1c20', 'rgba(6,6,8,0.9)', { flat: 0.5, shine: 'rgba(255,255,255,0.22)' });
    thinToes(ctx, [-1, 22.6], 5, 194, 110, 6.2, 2, '#1c1c20', 'rgba(6,6,8,0.9)', { flat: 0.5, shine: 'rgba(255,255,255,0.22)' });
    // 耳腺の ふくらみの かげ（下と うしろの ふち）
    within(ctx, body, () => stroke(ctx, [[-73, -4.4], [-66, -2.4], [-58.6, -3.6]], 'rgba(0,0,0,0.55)', 0.8));
    // 口（とじて おだやか）・はなの あな・大きな くろい 目（とび出る。まわりに きいろい まぶた）
    stroke(ctx, [[-94.6, 1.8], [-90, 3.2], [-84, 3.8], [-77, 4], [-72, 4.4]], 'rgba(0,0,0,0.9)', 0.7);
    disc(ctx, -93.6, -2.6, 0.5, '#000');
    disc(ctx, -82.6, -5.6, 3.4, '#2a2a30', 'rgba(0,0,0,0.9)', 0.4);
    disc(ctx, -82.6, -5.6, 2.8, rgrad(ctx, -83.6, -6.6, 3, ['#3a3a44', '#08080a']), null);
    disc(ctx, -83.6, -6.6, 0.75, 'rgba(255,255,255,0.85)');
  },
};

export const SPECIES = {
  redEaredSlider,
  reevesTurtle,
  galapagosTortoise,
  alligatorSnappingTurtle,
  americanAlligator,
  gharial,
  axolotl,
  fireSalamander,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  redEaredSlider: [[-66, -6.6], [-56, 6], [-4.4, -6], [-56, 25.6]],
  reevesTurtle: [[10, -20], [-52, -1], [-6, -4], [-66, -11]],
  galapagosTortoise: [[14, -28], [-62, -15], [-30, 30], [-50, -6]],
  alligatorSnappingTurtle: [[2, -18], [-72, -10], [-96, 3]],
  americanAlligator: [[-94, -1], [-84, 3], [-30, 2], [-30, -9]],
  gharial: [[-78, 0], [-86, 2], [-93.6, -3]],
  axolotl: [[-57, -12], [40, -11], [-82, -4], [-86, 4.4]],
  fireSalamander: [[-28, -9], [-65, -8], [-54, 14]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
