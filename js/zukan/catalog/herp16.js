// catalog/herp16.js — はちゅうるい・りょうせいるいの ずかん画（v0.55.0 で 足した 20種の うち 4種: リュウキュウヤマガメ・キボシイシガメ・
// ベッコウサンショウウオ・クロサンショウウオ）。きまりは catalog/herp.js の 先頭。
// この 4種は 写真で 体の 比（あたま・どう・しっぽ・あし・目）を はかってから 形を 決めた。はかった 数は 種類ごとの コメントに 書く
// （文の 資料だけで 描いた 絵は「ほんものに 見えない」と なんども もどって きた ため）。写真は 見くらべる ためだけに つかい、形は なぞらない。

import {
  PI, ell, shape, stroke, disc, oval, within, vgrad, lgrad, rgrad, seeded, volume, blob, snake, trace,
} from '../draw.js';

// ---------- 立体を 紙に うつす 部品 ----------
// ななめ上から 見る こうらや からだは、目分量で 描くと もようが まるみから うく。u ＝ 前(-)→うしろ(+)、v ＝ むこう(-)→てまえ(+)、h ＝ 高さ で 持って、
// カメラの むき（az ＝ 前へ まわりこむ 角度、el ＝ 見おろす 角度）で うつす（herp13.js の camera と 同じ 考え）
function camera(az, el, s = 1, ox = 0, oy = 0) {
  const [ca, sa] = [Math.cos((az * PI) / 180), Math.sin((az * PI) / 180)];
  const [ce, se] = [Math.cos((el * PI) / 180), Math.sin((el * PI) / 180)];
  const P = (u, v, h = 0) => [ox + s * (u * ca + v * sa), oy + s * ((v * ca - u * sa) * se - h * ce)];
  const J = (list) => list.map(([u, v, h, r]) => [...P(u, v, h), r * s]);
  // 面の むき（nu, nv, nh）が こちらを むいて いるか
  const facing = (nu, nv, nh) => (nv * ca - nu * sa) * ce + nh * se;
  return { P, J, s, ca, sa, facing };
}
// かたちの 計算（こうらの 立体・とけあう りんかく）は 重いので、はじめて 描く ときに 1回だけ。
// ファイルを 読みこんだ ときに 4種ぶん まとめて すると、ずかんを ひらく ときに 待たせる
function once(make) {
  let v = null;
  return () => (v ??= make());
}
// おなじ 色の 小さな かけらを まとめて 1回で ぬる（1つずつ ぬると おそい）
function fillAll(ctx, list, color) {
  ctx.beginPath();
  for (const pts of list) trace(ctx, pts, true);
  ctx.fillStyle = color;
  ctx.fill();
}
const lerp = (a, b, t) => a + (b - a) * t;
const mix2 = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
// 色の だんだん（stops を t ＝ 0〜1 で よむ）
function ramp(stops, t) {
  const x = Math.max(0, Math.min(0.9999, t)) * (stops.length - 1);
  const i = Math.floor(x);
  const [a, b] = [hex(stops[i]), hex(stops[i + 1])];
  return `rgb(${a.map((q, k) => Math.round(lerp(q, b[k], x - i))).join(',')})`;
}
// 点を こまかく ならす（折れ目を まるく）
function smoothLine(list, cut = 6, pass = 6) {
  const D = list[0].length;
  let c = [];
  list.forEach((a, i) => {
    const b = list[i + 1];
    if (!b) { c.push(a); return; }
    for (let k = 0; k < cut; k++) c.push(a.map((q, j) => lerp(q, b[j], k / cut)));
  });
  for (let q = 0; q < pass; q++) c = c.map((p, i) => (i === 0 || i === c.length - 1 ? p : Array.from({ length: D }, (_, j) => (c[i - 1][j] + 2 * p[j] + c[i + 1][j]) / 4)));
  return c;
}
// 芯 [x, y, 半径] から、ひとつづきの 帯の りんかくを 作る（関節ごとに つつを つなぐと ひざ・ひじに だんが 出る）
function tube(joints, opt = {}) {
  const c = smoothLine(joints, opt.cut ?? 7, opt.pass ?? 7);
  const n = c.length;
  const up = [];
  const dn = [];
  const at = [];
  c.forEach(([x, y, r], i) => {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    up.push([x + nx * r, y + ny * r]);
    dn.push([x - nx * r, y - ny * r]);
    at.push([nx, ny]);
  });
  // t ＝ 0〜1（芯に そって）、k ＝ -1〜1（帯の はば）の 点
  const on = (t, k) => {
    const x = Math.max(0, Math.min(n - 1.001, t * (n - 1)));
    const i = Math.floor(x);
    const f = x - i;
    const [px, py, r] = c[i].map((q, j) => lerp(q, c[i + 1][j], f));
    const [nx, ny] = mix2(at[i], at[i + 1], f);
    return [px + nx * r * k, py + ny * r * k];
  };
  return { c, up, dn, at, on, pts: [...up, ...dn.slice().reverse()] };
}
// ふぞろいな まだらの 形
function patch(cx, cy, rx, ry, rot, rnd, n = 9, amp = 0.3) {
  const [c, s] = [Math.cos(rot), Math.sin(rot)];
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * PI * 2 + rnd() * 0.3;
    const k = 1 + (rnd() - 0.5) * 2 * amp;
    const [x, y] = [Math.cos(a) * rx * k, Math.sin(a) * ry * k];
    return [cx + x * c - y * s, cy + x * s + y * c];
  });
}
// 芯に そった 先の ほそい すじ
const streak = (spine, w, n = 12) => snake(spine, w, n).outline;
// 地面の かげ（ごく うすく。クイズの かげの 絵では こさが 4ばいに なる）
const groundShadow = (ctx, x, y, rx, ry, a = 0.13) => {
  for (const k of [1, 0.86, 0.72]) shape(ctx, ell(x, y, rx * k, ry * k, 28), `rgba(60,48,34,${a / 3})`, null);
};
// つめ（根もとが 太く、先へ まがって とがる）
function nail(ctx, [x, y], ang, len, w, color, edge, bend = 0.3) {
  const [c, s] = [Math.cos(ang), Math.sin(ang)];
  const at = (a, b) => [x + a * c - b * s, y + a * s + b * c];
  shape(ctx, [at(-len * 0.15, -w / 2), at(len * 0.5, -w * 0.4 + bend * w), [...at(len, bend * w * 1.6), 1], at(len * 0.45, w * 0.5 + bend * w * 0.4), at(-len * 0.15, w / 2)], color, edge, 0.35);
}

// カメの あし 1本: 関節 [u, v, h, 半径] の 列の 先に、ゆび tips [u, v] を ひとつづきの りんかくで つける。
// つつの はしに つめだけ さすと、ふでの 先や パイプに 見えた
function limbForm(cam, joints, tips, { r = 1.9 } = {}) {
  const T = tube(cam.J(joints));
  const wr = T.c[T.c.length - 1];
  const ends = tips.map(([u, v]) => cam.P(u, v, 1.4));
  const toe = ends.map(([x, y]) => ({ c: [lerp(wr[0], x, 0.2), lerp(wr[1], y, 0.2), wr[2] * 0.5, x, y, r], k: 1.2 }));
  const pts = blob([{ p: T.pts }, { e: [wr[0], wr[1], wr[2], wr[2] * 0.96], k: 2 }, ...toe], { step: 0.6, k: 2 });
  const claws = ends.map(([x, y]) => { const ang = Math.atan2(y - wr[1], x - wr[0]); return { at: [x, y], ang, bend: x < wr[0] ? -0.25 : 0.25 }; });
  const gaps = ends.slice(1).map((e, i) => [mix2(wr, mix2(e, ends[i], 0.5), 0.55), mix2(wr, mix2(e, ends[i], 0.5), 0.98)]);
  const ys = pts.map((q) => q[1]);
  const lowSide = T.dn[8][1] > T.up[8][1] ? T.dn : T.up;
  return { ...T, pts, claws, gaps, under: lowSide, y0: Math.min(...ys), y1: Math.max(...ys) };
}
// ひふの こまかい うろこ（下の ふちだけの 小さな 弧を ならべる。明るい 点を ちらすと ぬれた 砂に 見えた）
function skinScales(ctx, T, n, m, r, color, seed, t0 = 0, t1 = 1) {
  const rnd = seeded(seed);
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.35;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const [x, y] = T.on(lerp(t0, t1, (i + (j % 2) * 0.5 + (rnd() - 0.5) * 0.3) / n), -0.92 + (1.84 * (j + (rnd() - 0.5) * 0.3)) / (m - 1));
      const q = r * (0.8 + rnd() * 0.4);
      ctx.moveTo(x + q, y);
      ctx.ellipse(x, y, q, q * 0.8, 0, 0, PI * 1.15);
    }
  }
  ctx.stroke();
}
// まえあしの 大きな うろこ（ふちは くろっぽく、まんなかに 色）。rows ＝ [芯に そった 位置, はばの 位置, 大きさ]
function bigScales(ctx, T, rows, r0, [dark, core], seed) {
  const rnd = seeded(seed);
  within(ctx, T.pts, () => {
    for (const [t, k, s] of rows) {
      const [x, y] = T.on(t, k);
      const [x2, y2] = T.on(Math.min(1, t + 0.05), k);
      const a = Math.atan2(y2 - y, x2 - x);
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const q = r0 * s;
      // 先が 下で すこし とがった ひらたい うろこ
      const plate = (m, sh) => [[-0.9, -0.55], [-0.2, -0.95], [0.7, -0.62], [1.2, 0.05], [0.66, 0.7], [-0.25, 0.92], [-0.95, 0.5]].map(([e, f]) => {
        const [u, v] = [(e * m + sh + (rnd() - 0.5) * 0.14) * q, (f * m + (rnd() - 0.5) * 0.14) * q];
        return [x + u * c - v * d, y + u * d + v * c];
      });
      const o = plate(1, 0);
      shape(ctx, o, dark, 'rgba(12,4,2,0.85)', 0.4);
      const inner = plate(0.72, 0.1);
      shape(ctx, inner, core, null);
      ctx.globalAlpha = 0.5;
      shape(ctx, plate(0.4, -0.1), rnd() < 0.5 ? dark : core, null);
      ctx.globalAlpha = 1;
      stroke(ctx, [o[0], o[1], o[2]], 'rgba(255,214,190,0.3)', 0.35);
    }
  });
}

// ---------- カメの こうら（立体） ----------
// 上から 見た 形（ながまる）の 上に 高さを のせた 立体。板（せなか 5・よこ 4ずつ・ふち 11ずつ）の さかいも 上から 見た 位置で 決めて うつす。
// これで どの 向きから 見ても、板・もよう・すじ・光が 同じ まるみに のる。
// L ＝ 長さ、W ＝ はばの 半分、egg ＝ うしろが 太い わりあい、H ＝ ふちから てっぺんまで、nf・nb・ns ＝ 前・うしろ・よこの 落ち方（大きいほど てっぺんが ひらたい）、
// rim(x) ＝ ふちの 高さ（x ＝ 前 -1〜うしろ 1）、ridge(u, v, x) ＝ せなかの すじなどの もりあがり、saw(i) ＝ ふちの 板の とがりの 大きさ（i ＝ 0 前〜10 うしろ）、
// flare ＝ ふちが 外へ そる 強さ（0 だと ふちの 板が まっすぐな かべに なり、ヘルメットに 見えた）
function carapace(cam, { L, W, egg = 0.06, p = 2.4, H, nf = 5, nb = 2.6, ns = 2.6, m = 0.8, rim, ridge = () => 0, saw = () => 0, flare = 0, margin = 0.85, vert, cost, wide = [0.27, 0.36] }) {
  const a = L / 2;
  const rho = (u, v) => ((Math.abs(u) / a) ** p + (Math.abs(v) / (W * (1 + (egg * u) / a))) ** p) ** (1 / p);
  const edgeV = (u, r = 1) => Math.max(0, r ** p - (Math.abs(u) / a) ** p) ** (1 / p) * W * (1 + (egg * u) / a);
  const z = (u, v) => {
    const r = Math.min(1, rho(u, v));
    const eu = (Math.abs(u) / a) ** 2;
    const ev = (Math.abs(v) / W) ** 2;
    const k = eu + ev > 1e-6 ? eu / (eu + ev) : 0.5;
    const n = lerp(ns, u < 0 ? nf : nb, k);
    const x = u / a;
    return rim(x) + H * ((1 - r ** n) ** m - flare * 4 * r ** 8 * (1 - r ** 4)) + ridge(u, v, x) * Math.min(1, (1 - r) * 5);
  };
  const P = (u, v) => cam.P(u, v, z(u, v));
  const rimAt = (th, r = 1) => { // th ＝ 0（まえ）→ 1（うしろ）を てまえ まわりで。r ＝ 内がわ〜ふち
    const ang = PI * (1 - th);
    let R = a;
    for (let i = 0; i < 6; i++) R /= rho(Math.cos(ang) * R, Math.sin(ang) * R);
    return [Math.cos(ang) * R * r, Math.sin(ang) * R * r];
  };
  // ふちを 長さで 等分する（角度で 等分すると、よこの 板だけ ながく なる）
  const arc = [0];
  for (let i = 1; i <= 200; i++) arc.push(arc[i - 1] + Math.hypot(...[0, 1].map((k) => rimAt(i / 200)[k] - rimAt((i - 1) / 200)[k])));
  const thAt = (t) => {
    const s = t * arc[200];
    const i = Math.max(1, arc.findIndex((q) => q >= s));
    return (i - 1 + (s - arc[i - 1]) / (arc[i] - arc[i - 1] || 1)) / 200;
  };
  const U = (s) => (s - 0.5) * L;
  const seg = (A, B, n = 6) => Array.from({ length: n }, (_, i) => mix2(A, B, i / n));
  const poly = (list, n) => list.flatMap((A, i) => seg(A, list[(i + 1) % list.length], n));
  // せなかの 板の よこの ふち（板の さかいで せまく、よこの 板の さかいで ひろい ジグザグ）
  // いちばん 前と うしろの はしは、ふちの 板の 線の 上に おく（はみだすと、前で 線が からまって 見えた）
  const [w0, w1] = wide;
  const edgeU = (v, sd) => { let u = 0; for (let q = a / 2; q > 0.02; q /= 2) if (rho(sd * (u + q), v) < margin) u += q; return sd * u; };
  const [wF, wB] = [w0 * 1.3 * W, w0 * 1.05 * W];
  const Z = [[edgeU(wF, -1), wF], [U(vert[0]), w0 * W], ...[0, 1, 2].flatMap((i) => [[U(cost[i][0]), w1 * W], [U(vert[i + 1]), w0 * W]]), [edgeU(wB, 1), wB]];
  const V = [0, 1, 3, 5, 7, 8];
  const C = [2, 4, 6];
  const flip = (list, sd) => list.map(([u, v]) => [u, v * sd]);
  const plates = [];
  for (let i = 0; i < 5; i++) {
    const side = Z.slice(V[i], V[i + 1] + 1);
    const cap = (w, sd) => [0.66, 0.33, 0, -0.33, -0.66].map((k) => [edgeU(k * w, sd), k * w]);
    const back = i === 4 ? cap(wB, 1) : [];
    const front = i === 0 ? cap(wF, -1).reverse() : [];
    plates.push({ kind: 'vert', i, plan: poly([...side, ...back, ...flip(side, -1).reverse(), ...front], 4), hub: [lerp(side[0][0], side[side.length - 1][0], 0.62), 0] });
  }
  const lowLine = (s0, s1) => Array.from({ length: 14 }, (_, i) => { const u = lerp(s0, s1, i / 13); return [u, edgeV(u, margin)]; });
  for (const sd of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const topA = i === 0 ? 0 : C[i - 1];
      const topB = i === 3 ? Z.length - 1 : C[i];
      const s0 = i === 0 ? Z[0][0] : U(cost[i - 1][1]);
      const s1 = i === 3 ? Z[8][0] : U(cost[i][1]);
      const top = Z.slice(topA, topB + 1);
      const bot = lowLine(s0, s1).filter(([, v]) => v > 0);
      const plan = [...poly([...top, bot[bot.length - 1]], 6).slice(0, -6), ...bot.slice().reverse(), ...seg(bot[0], top[0], 6).slice(1)];
      const mu = (top[0][0] + top[top.length - 1][0]) / 2;
      plates.push({ kind: 'cost', i, sd, plan: flip(plan, sd), hub: [mu + L * 0.03, sd * W * 0.52] });
    }
    for (let i = 0; i < 11; i++) {
      const [t0, t1] = [0.022 + (i / 11) * 0.978, 0.022 + ((i + 1) / 11) * 0.978].map(thAt);
      const out = Array.from({ length: 9 }, (_, k) => { const q = k / 8; return rimAt(lerp(t0, t1, q), 1 + saw(i) * (q < 0.78 ? (q / 0.78) ** 1.5 : (1 - q) / 0.22)); });
      const inn = Array.from({ length: 7 }, (_, k) => rimAt(lerp(t1, t0, k / 6), margin));
      const mid = rimAt(lerp(t0, t1, 0.8), 0.93);
      plates.push({ kind: 'marg', i, sd, plan: flip([...out, ...inn], sd), out: flip(out, sd), hub: [mid[0], mid[1] * sd] });
    }
  }
  const nu = thAt(0.022);
  const nuch = [rimAt(nu, margin), rimAt(nu), rimAt(0), [rimAt(nu)[0], -rimAt(nu)[1]], [rimAt(nu, margin)[0], -rimAt(nu, margin)[1]]];
  plates.push({ kind: 'nuchal', i: 0, sd: 0, plan: poly(nuch, 2), hub: rimAt(0, 0.93) });
  for (const q of plates) q.pts = q.plan.map(([u, v]) => P(u, v));
  // むこうから てまえへ 描く 順
  const rank = (q) => (q.sd === -1 ? (q.kind === 'marg' ? 0 : 1) : q.sd === 1 ? (q.kind === 'marg' ? 5 : 4) : q.kind === 'nuchal' ? 2 : 3);
  plates.sort((x, y) => rank(x) - rank(y));
  // もりあがった すじの むこうに かくれる ところ（カメラの ほうへ すこしずつ すすみ、面の ほうが 高ければ 見えない）。
  // しらべないと、すじの うらの たにが すじの 上に 重なって、すじが 立って 見えない
  const tanE = cam.facing(0, 0, 1) / cam.facing(-cam.sa, cam.ca, 0);
  const hidden = (u, v) => {
    const h0 = z(u, v) + 0.25;
    for (let k = 1.5; k < 14; k += 1.7) if (z(u - cam.sa * k, v + cam.ca * k) > h0 + k * tanE) return true;
    return false;
  };
  // 光と かげの マス目（せなかの 面の むきと 光の むきから 明るさを 出し、90だんに 分ける。1だんずつ まとめて ぬるので はやい）
  const nU = 50;
  const nV = 28;
  const l = [-0.4, 0.34, 0.85];
  const grid = [];
  const us = Array.from({ length: nU + 1 }, (_, i) => -a * Math.cos((PI * i) / nU) * 0.9995);
  const node = us.map((u) => Array.from({ length: nV + 1 }, (_, j) => { const v = -edgeV(u) * Math.cos((PI * j) / nV); return [u, v, P(u, v)]; }));
  for (let i = 0; i < nU; i++) {
    for (let j = 0; j < nV; j++) {
      const q = [node[i][j], node[i + 1][j], node[i + 1][j + 1], node[i][j + 1]];
      const u = q.reduce((s, e) => s + e[0], 0) / 4;
      const v = q.reduce((s, e) => s + e[1], 0) / 4;
      const d = 1.4;
      const gu = (z(u + d, v) - z(u - d, v)) / (2 * d);
      const gv = (z(u, v + d) - z(u, v - d)) / (2 * d);
      const nn = Math.hypot(gu, gv, 1);
      if (cam.facing(-gu, -gv, 1) < -0.02 || (v < W * 0.4 && hidden(u, v))) continue;
      // マス目の あいだに すきまの 線が 見えない ように、1マスずつ すこし 大きく する
      const [mx, my] = [0, 1].map((k) => q.reduce((s, e) => s + e[2][k], 0) / 4);
      const big = q.map(([, , [x, y]]) => { const w = Math.hypot(x - mx, y - my) || 1; return [x + ((x - mx) / w) * 0.55, y + ((y - my) / w) * 0.55]; });
      grid.push({ q: big, t: Math.max(0, (-gu * l[0] - gv * l[1] + l[2]) / nn), u, v });
    }
  }
  // りんかく: 上は 立体の いちばん 上（たての 列ごとに さがす）、下は てまえの ふち
  const side = (sd) => plates.filter((q) => q.kind === 'marg' && q.sd === sd).sort((x, y) => x.i - y.i).flatMap((q) => q.out.slice(0, -1).map(([u, v], k) => P(u, v)));
  const far = Array.from({ length: 60 }, (_, i) => { const [u, v] = rimAt(1 - (i + 1) / 61); return P(u, -v); }); // むこうがわは とがらせない（てまえの 線と まざる）
  const ring = [P(...rimAt(0)), ...side(1), P(...rimAt(1)), ...far];
  const ends = Array.from({ length: 241 }, (_, i) => { const [u, v] = rimAt(Math.abs(i / 120 - 1)); return P(u, i < 120 ? v : -v); });
  const x0 = Math.min(...ends.map((e) => e[0]));
  const x1 = Math.max(...ends.map((e) => e[0]));
  const top = [];
  for (let i = 1; i < 90; i++) {
    const X = x0 + ((1 - Math.cos((PI * i) / 90)) / 2) * (x1 - x0);
    let best = Infinity;
    for (let k = 0; k <= 90; k++) {
      const v = -W * 1.1 + (k / 90) * W * 2.2;
      const u = ((X - cam.P(0, 0)[0]) / cam.s - v * cam.sa) / cam.ca;
      if (rho(u, v) > 1) continue;
      best = Math.min(best, P(u, v)[1]);
    }
    if (best < Infinity) top.push([X, best]);
  }
  // いちばん 左から てまえを とおって いちばん 右までの ふち
  const i0 = ring.reduce((b, q, i) => (q[0] < ring[b][0] ? i : b), 0);
  const i1 = ring.reduce((b, q, i) => (q[0] > ring[b][0] ? i : b), 0);
  const near = i0 <= i1 ? ring.slice(i0, i1 + 1) : [...ring.slice(i0), ...ring.slice(0, i1 + 1)];
  const outline = [...top, ...near.slice().reverse()];
  // こちらを むいて いる ところだけの 線（むこうがわの 面の 線が すけない ように、とちゅうで 切る）
  const seen = (u, v) => {
    const d = 1.2;
    return cam.facing(-(z(u + d, v) - z(u - d, v)) / (2 * d), -(z(u, v + d) - z(u, v - d)) / (2 * d), 1) > 0.03 && (v > W * 0.4 || !hidden(u, v));
  };
  const shown = ([u, v]) => seen(u * 0.98, v * 0.98) || (rho(u, v) > 0.8 && cam.facing(u / (a * a), v / (W * W), 0) > 0);
  // 見えるかどうかは 板の 点ごとに 1回だけ しらべて おぼえて おく（年輪の たびに しらべると おもい）
  for (const q of plates) q.vis = q.plan.map(shown);
  const line = (ctx, plan, color, width, vis = null) => {
    ctx.beginPath();
    let on = false;
    const n = plan.length;
    for (let i = 0; i < (vis ? n + 1 : n); i++) {
      const ok = !vis || vis[i % n];
      if (ok) ctx[on ? 'lineTo' : 'moveTo'](...P(...plan[i % n]));
      on = ok;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = width > 0.6 ? 'round' : 'butt'; // ほそい 線は はしを まるめても 見えない（まるめると おそい）
    ctx.lineJoin = width > 0.6 ? 'round' : 'bevel';
    ctx.stroke();
  };
  // 面に はった まるい 点（さか道では 上から 見た 形を ちぢめて、面の 上で まるく なる ように する）
  const spot = (u, v, r, rnd) => {
    const d = 1;
    const gu = (z(u + d, v) - z(u - d, v)) / (2 * d);
    const gv = (z(u, v + d) - z(u, v - d)) / (2 * d);
    return Array.from({ length: 12 }, (_, i) => {
      const t = (i / 12) * PI * 2;
      const [c, e] = [Math.cos(t), Math.sin(t)];
      const q = (r * (0.97 + rnd() * 0.06)) / Math.hypot(1, gu * c + gv * e);
      return P(u + c * q, v + e * q);
    });
  };
  return { seen, line, spot, a, W, P, z, plates, grid, top, near, outline, rimAt, thAt, edgeV, U, cam };
}
// こうらの 地を ぬる（tone(t, u, v) ＝ 明るさ 0〜1 → 色の だん 0〜1）
function paintDome(ctx, S, stops, tone = (t) => t, steps = 90) {
  shape(ctx, S.outline, ramp(stops, 0.4), null); // ふちの とがりの ぶん（マス目は ふちの 内がわまで しか ない）
  const bins = Array.from({ length: steps }, () => []);
  for (const g of S.grid) bins[Math.max(0, Math.min(steps - 1, Math.floor(tone(g.t, g.u, g.v) * steps)))].push(g.q);
  bins.forEach((list, i) => {
    if (!list.length) return;
    ctx.beginPath();
    for (const q of list) {
      ctx.moveTo(q[0][0], q[0][1]);
      for (let k = 1; k < 4; k++) ctx.lineTo(q[k][0], q[k][1]);
      ctx.closePath();
    }
    ctx.fillStyle = ramp(stops, (i + 0.5) / steps);
    ctx.fill();
  });
}

// ---------- リュウキュウヤマガメ（すこし 上から・左むき・くびを のばして 森の じめんを あるく） ----------
// 写真 04・10・11・12・14 で はかった 比（こうらの 長さ ＝ 1）: こうらの はば 0.75。よこから 見た こうらの 高さは 0.31（12）〜0.35（04）で、
// 絵は 0.35。はじめは 0.43 の まるい 山で、リクガメの たまごがたの こうらに 見えた。てっぺんは まえから 3わり〜6わり5ぶで ほとんど たいら、うしろは 3わり5ぶを
// かけて まっすぐ さがる。前の ふちは よこの ふちより 0.1 高い。こうらと おなかの あいだの くろい かべ 0.08・その 下の きいろい ふち 0.03。
// 見えて いる くびと あたま 0.27、あたまの 高さ 0.165、目（こうさい）の 直径 0.052・まぶたまで 0.075。
// まんなかの すじは 板ごとに うしろの はしが いちばん 高く、そこで 1だん おちる。だから よこから 見た せなかの 線は 3〜4だんに でこぼこする（04・11・12）。
// よこの すじは まんなかから はばの 5わりの ところ。くろい くさびは 2まいめ・3まいめ・4まいめの 板の 前の はしに ひろく つき、うしろへ とがる（10・11・12）。
// うしろの ふちの とがりは 写真では よわい（0.02〜0.03）ので、ひくく まるい かどを うしろの 5まいだけに つける。
// - クサガメも すじが 3本 あるので、こちらは 赤ちゃいろの ひくい こうらと、赤い かお・大きな 赤い うろこの まえあしで 分ける
const LEAF = once(() => {
  const cam = camera(-10, 15.5);
  const L = 128;
  const W = 47;
  const kv = (x) => 0.5 * W * (1 - 0.18 * x * x); // よこの すじの 位置（前と うしろで すこし よる）
  // 板の うしろの はしへ いくほど もりあがり、はしで すとんと おちる（だんだんの せなか）
  const knob = (x, e) => {
    const s = x / 2 + 0.5;
    if (s < e[0] || s > e[e.length - 1]) return 0;
    let i = 0;
    while (i < e.length - 2 && s >= e[i + 1]) i++;
    const f = (s - e[i]) / (e[i + 1] - e[i]);
    return f < 0.86 ? 0.3 + 0.7 * (f / 0.86) ** 1.3 : 0.3 + 0.7 * ((1 - f) / 0.14) ** 0.8;
  };
  const midE = [0.05, 0.275, 0.48, 0.665, 0.83, 0.97];
  const sideE = [0.1, 0.38, 0.57, 0.755, 0.93];
  const S = carapace(cam, {
    L, W, egg: 0.05, p: 2.2, H: 25.4, nf: 3, nb: 2.1, ns: 2.1, m: 0.98, margin: 0.88, flare: 0.045,
    rim: (x) => 21 + (x < 0 ? 11 * Math.abs(x) ** 3 : -1.5 * x ** 4),
    vert: [0.275, 0.48, 0.665, 0.83], cost: [[0.37, 0.39], [0.57, 0.565], [0.75, 0.76]], wide: [0.25, 0.35],
    saw: (i) => [0, 0, 0, 0.008, 0.016, 0.026, 0.042, 0.058, 0.06, 0.048, 0.034][i],
    ridge: (u, v, x) => {
      const mid = 5.8 * knob(x, midE) * Math.max(0, 1 - Math.abs(v) / 6.5) * Math.min(1, (1 - Math.abs(x)) * 5);
      const side = 4.6 * (0.35 + 0.65 * knob(x, sideE)) * Math.max(0, 1 - Math.abs(Math.abs(v) - kv(x)) / 11) * Math.max(0, 1 - Math.abs(x) ** 4 * 1.6);
      return mid + side;
    },
  });
  return { cam, S, kv, midE, sideE };
});
// くび・あたまは よこから 見た 形で 描く（はなさきは まるく すこし 前へ、うわくちばしは 下へ 小さく かぎに まがる。きりおとした はなさきだと ブタの はなに 見えた）。
// 目の 中心を 原点に した 位置
const LEAF_HEAD = [-84.5, -28.5];
const LEAF_BODY = once(() => {
  const { cam } = LEAF();
  const at = (list) => list.map(([x, y, ...r]) => [x + LEAF_HEAD[0], y + LEAF_HEAD[1], ...r]);
  return {
    at,
    // まえあしの ゆびは 5本（手前は 5本 見える）、うしろあしは 4本。かたは こうらの 前の すみの 下、ひじで まがって すねを 前へ つく
    nearF: limbForm(cam, [[-30, 26, 19, 7.4], [-47, 38, 17, 8.8], [-58, 46, 11, 7.2], [-60, 50, 4.4, 5.6]], [[-68, 32], [-75.4, 39], [-78, 48], [-74, 57.4], [-65.6, 63]], { r: 1.5 }),
    farF: limbForm(cam, [[-50, -10, 15, 8.6], [-68, -14, 13, 7.6], [-79, -17, 7.6, 5.9], [-84, -18, 3.6, 4.7]], [[-91.6, -26], [-95.6, -22], [-96, -16.4], [-93, -11], [-88, -8]], { r: 1.6 }),
    nearH: limbForm(cam, [[30, 24, 20, 8.4], [45, 35, 15.4, 9.6], [57, 41, 9.6, 7.4], [64, 43, 4.6, 5.5]], [[74, 37], [77.4, 42], [76, 48], [70, 52]], { r: 1.8 }),
    head: at([
      [-17, -2.2], [-15.8, -4.4], [-12.6, -5.5], [-8.4, -6], [-4, -7.2], [0.6, -7.9], [5, -7.2], [10.6, -5.6], [18, -4.2], [28, -2.6], [42, 1],
      [46, 12], [40, 20], [30, 24.4], [19, 24], [11, 21], [5, 17.6], [-1, 15], [-7, 13.4], [-11, 11.4], [-13.4, 8.7], [-14.6, 8.1], [-15.6, 7], [-16, 4.6], [-16, 2], [-16.9, 0],
    ]),
    tail: tube(cam.J([[52, 0, 15, 3.4], [62, -2, 13, 2.3], [69, -4, 11, 1.3], [75, -6, 9.4, 0.4]])),
  };
});
// あしの 明るさ（左上から）と うろこ。shade ＝ こうらの かげが おちる つけねの こさ
function scalyLimb(ctx, F, tones, edge, { seed, claw, r = 1.05, line = 'rgba(16,6,4,0.55)', glint = 'rgba(210,160,136,0.2)' }) {
  for (const c of F.claws) nail(ctx, c.at, c.ang, 5, 2.4, claw, edge, c.bend);
  shape(ctx, F.pts, vgrad(ctx, F.y0, F.y1, tones), null);
  within(ctx, F.pts, () => {
    skinScales(ctx, F, 18, 8, r * 1.1, line, seed);
    skinScales(ctx, F, 10, 6, r * 0.8, glint, seed + 1);
    for (const [a, b] of F.gaps) stroke(ctx, [a, b], 'rgba(10,4,2,0.6)', 0.6);
    for (const [w, a] of [[9, 0.12], [6, 0.12], [3.4, 0.14], [1.6, 0.14]]) stroke(ctx, F.under, `rgba(0,0,0,${a})`, w);
  });
  shape(ctx, F.pts, null, edge, 0.6);
}
// 地面の だ円（カメラの むきに あわせた かげ。足の 高さに とどかないと、カメが ういて 見えた）
const floorShadow = (ctx, cam, u, v, ru, rv, a = 0.13) => {
  for (let i = 0; i < 11; i++) shape(ctx, ell(0, 0, ru * (1 - i * 0.04), rv * (1 - i * 0.04), 20).map(([x, y]) => cam.P(u + x, v + y, 0)), `rgba(60,48,34,${a / 11})`, null);
};
const ryukyuLeafTurtle = {
  group: 'pondTurtle', level: 3, similar: ['boxTurtle', 'reevesTurtle', 'spottedTurtle'],
  box: [-101, -50, 82, 25],
  draw(ctx) {
    const { S, cam } = LEAF();
    const B = LEAF_BODY();
    const edge = '#1c0e0a';
    const skin = ['#75503f', '#553a2e', '#2e1c15'];
    const red = '#d8472a';
    floorShadow(ctx, cam, 0, 16, 78, 42);
    // むこうの まえあし（からだの かげで くらい）
    scalyLimb(ctx, B.farF, ['#3a251d', '#38241c', '#231510'], edge, { seed: 16002, claw: '#9a8a74' });
    bigScales(ctx, B.farF, [[0.56, -0.5, 0.9], [0.66, -0.1, 1], [0.72, -0.62, 0.9], [0.8, -0.24, 0.8], [0.88, -0.6, 0.7]], 2.5, ['#30190f', '#8a3820'], 16031);
    // しっぽ
    shape(ctx, B.tail.pts, lgrad(ctx, 56, 0, 80, 0, ['#4a221a', '#a84a30']), edge, 0.5);
    leafBelly(ctx, S, cam, edge);
    // うしろあし
    scalyLimb(ctx, B.nearH, skin, edge, { seed: 16005, claw: '#cdbfa6' });
    bigScales(ctx, B.nearH, [[0.7, 0.7, 0.76], [0.8, 0.3, 0.7], [0.84, 0.76, 0.7]], 2, ['#3a2018', '#7a3826'], 16033);
    leafHead(ctx, B, edge, red);
    // まえあし（こうらの 前の すみの 下から 出て、ひじで まがる）。かたと うわうでは はいちゃいろの こまかい うろこで、
    // 赤い 大きな うろこは すねの 前の 面の 12まいだけ（あしぜんぶを 赤い うろこで うめると まつかさに 見えた）
    scalyLimb(ctx, B.nearF, skin, edge, { seed: 16003, claw: '#d8ccb2' });
    bigScales(ctx, B.nearF, [
      [0.4, -0.78, 0.7], [0.46, -0.36, 0.66], [0.5, -0.82, 0.86], [0.55, 0.06, 0.62], [0.57, -0.4, 0.96], [0.62, -0.84, 0.86],
      [0.67, -0.02, 0.82], [0.69, -0.46, 0.96], [0.75, -0.84, 0.72], [0.78, -0.1, 0.78], [0.82, -0.52, 0.72], [0.9, -0.2, 0.56],
    ], 3.2, ['#34190f', '#b23c22'], 16035);
    // うでの つけねは くろい かべの かげへ きえる（つけねの ふちを 見せると、さしこんだ つつに 見えた）
    within(ctx, B.nearF.pts, () => { ctx.fillStyle = lgrad(ctx, -40, 0, -27, 3, ['rgba(20,12,9,0)', 'rgba(20,12,9,0.95)']); ctx.fillRect(-42, -30, 24, 40); });
    within(ctx, B.nearH.pts, () => { ctx.fillStyle = lgrad(ctx, 45, 2, 34, -4, ['rgba(20,12,9,0)', 'rgba(20,12,9,0.95)']); ctx.fillRect(20, -30, 30, 44); });
    // こうらの 下の かげ
    for (const [w, a] of [[8, 0.12], [5, 0.16], [2.6, 0.2]]) for (const F of [B.nearF, B.nearH]) within(ctx, F.pts, () => stroke(ctx, S.near, `rgba(0,0,0,${a})`, w));
    // こうら
    paintDome(ctx, S, ['#200d08', '#40180d', '#662a15', '#8a401f', '#a9592b', '#c67c3e', '#e6ae74'], (t, u, v) => t * 1.16 - 0.2 + 0.03 * Math.sin(u * 0.19 + 1.3 * Math.sin(v * 0.21)));
    within(ctx, S.outline, () => leafPlates(ctx, S, LEAF()));
    shape(ctx, S.outline, null, '#2a120c', 0.8);
  },
};
// こうらと おなかの あいだ: くろい かべ（板の さかいは ほそい うすい 線）、ふちの うらの だいだいの しみ、いちばん 下に きいろい おなかの ふち
function leafBelly(ctx, S, cam, edge) {
  const N = 20;
  const low = Array.from({ length: N + 1 }, (_, i) => { const q = i / N; return cam.P(lerp(-62, 54, q), 33 * Math.sin(PI * lerp(0.05, 0.93, q)) ** 0.5, 4.4 + 6 * Math.abs(q * 2 - 1) ** 3); });
  const rim = S.near.slice(6, -6).map(([x, y], i, l) => [lerp(x, 0, 0.02), y - 3 - 2 * Math.abs((i / l.length) * 2 - 1) ** 6]);
  const wall = [...rim, ...low.slice().reverse()];
  shape(ctx, wall, vgrad(ctx, -12, 4, ['#0f0806', '#1a100c', '#2a1a12']), edge, 0.5);
  within(ctx, wall, () => {
    for (const q of S.plates) {
      if (q.kind !== 'marg' || q.sd < 0 || q.i < 2 || q.i > 8) continue;
      const a = S.P(...q.out[1]);
      const b = S.P(...q.out[6]);
      // だいだいの しみは ふちの うらに、うしろへ ほそく
      shape(ctx, [[a[0], a[1] - 1], [b[0], b[1] - 1], [lerp(a[0], b[0], 0.7), b[1] + 1.8], [lerp(a[0], b[0], 0.3), a[1] + 3.2]], '#b04a1c', null);
      stroke(ctx, [[a[0], a[1]], [a[0] + 0.6, a[1] + 4.4], [a[0] + 2, a[1] + 9]], 'rgba(150,120,96,0.45)', 0.4);
    }
  });
  const plas = [...low, ...low.map(([x, y], i) => [x, y - 2.4 - 1.8 * Math.sin((i / N) * PI)]).reverse()];
  shape(ctx, plas, vgrad(ctx, -3, 6, ['#a06a1e', '#e8b444', '#c0842a']), 'rgba(30,14,6,0.8)', 0.5);
}
function leafHead(ctx, B, edge, red) {
  const [hx, hy] = LEAF_HEAD;
  const { head, at } = B;
  shape(ctx, head, lgrad(ctx, hx - 4, hy - 8, hx + 8, hy + 28, ['#6c4434', '#4c2c22', '#2c1812', '#1e100b']), null);
  const rnd = seeded(16011);
  within(ctx, head, () => {
    // くびの 赤い まだら: 目の うしろから こうらへ ながれるが、くろい ひふで ちぎれて 長さも 太さも ばらばら（11・12・02）。
    // つづいた 4本の すじに すると、アメリカの ニシキガメに 見えた
    const lanes = [[-3.6, -0.14, 5.4], [1.8, 0.1, 5.6], [7.4, 0.36, 5], [12.4, 0.52, 4.2], [17, 0.62, 3]];
    lanes.forEach(([y0, k, w], j) => {
      for (let x = 7 + (j % 2) * 3; x < 42;) {
        const l = 4 + rnd() * 7;
        const y = y0 + (x - 7) * (k * 0.5) + (rnd() - 0.5) * 1.6;
        const r = w * (0.22 + rnd() * 0.2);
        shape(ctx, patch(hx + x + l / 2, hy + y, l / 2, r, k * 0.4 + (rnd() - 0.5) * 0.3, rnd, 12, 0.24), rnd() < 0.7 ? red : '#e4683a', null);
        x += l * (0.8 + rnd() * 0.6);
      }
    });
    // くろい ちぎれめと、うろこの つぶ
    for (let i = 0; i < 40; i++) {
      const x = rnd() * 34;
      shape(ctx, patch(hx + 8 + x, hy - 4 + x * 0.22 + rnd() * (17 + x * 0.3), 0.5 + rnd() * 1.6, 0.35 + rnd() * 0.6, 0.1 + rnd() * 0.5, rnd, 7, 0.3), 'rgba(30,14,10,0.8)', null);
    }
    for (let i = 0; i < 44; i++) {
      const x = rnd() * 32;
      disc(ctx, hx + 8 + x, hy + x * 0.24 + rnd() * (17 + x * 0.24), 0.2 + rnd() * 0.26, 'rgba(255,176,146,0.4)');
    }
    // のどの 赤い つぶ
    for (const [x, y, q] of [[-7, 12.2, 1], [-3.4, 13.4, 1.2], [1, 14.6, 1.1], [5, 16.4, 1], [9.4, 19, 0.9]]) shape(ctx, patch(hx + x, hy + y, q * 1.7, q * 0.8, 0.3, rnd, 8, 0.3), '#c9502f', null);
  });
  volume(ctx, head, { dark: 0.16, wide: 3.4, light: 0.1 });
  within(ctx, head, () => {
    const h = at;
    // はなすじ: はなさきから 目の 上を とおって うしろへ ぬける 赤い すじ
    shape(ctx, streak(h([[-17, -2.8], [-12.6, -4], [-8, -4.8], [-4, -6.4], [1, -7.2], [6, -5.4], [10.6, -3.2]]), [1.8, 2.2, 1.6, 1, 1, 1.4, 0.4]), red, null);
    // はなの あなから 目の 下へ くろい おび。ふちは ぼそぼそ
    shape(ctx, h([[-17.4, -1.4], [-13, -1.8], [-8.6, -2.6], [-6, -1], [-5, 3], [-1, 5.4], [3.4, 5.4], [6, 7], [2, 8], [-4, 6.8], [-9, 5.4], [-13, 4], [-15, 1.6], [-17.4, 1]]), 'rgba(30,15,11,0.92)', null);
    // はなの 下の 赤い ところと、つの色の くちばし
    shape(ctx, h([[-17.4, 1], [-14.6, 1.6], [-12.6, 3], [-13, 5], [-15, 5], [-17.4, 4.6]]), '#c84a30', null);
    shape(ctx, h([[-17.4, 4.4], [-14.4, 4.8], [-11, 5.6], [-6, 6.8], [-1, 8], [-1.6, 9.2], [-7, 8.6], [-12, 8.6], [-15, 9], [-17.4, 8]]), '#a8785a', null);
    // 下あごの だいだい
    shape(ctx, h([[-14.6, 9], [-11, 9], [-6, 9.4], [-4.4, 10.8], [-8, 12], [-12, 12]]), '#cc7444', null);
    stroke(ctx, h([[-15.2, 8], [-12, 8.5], [-7, 8.5], [-1.4, 9.2], [3.6, 8.8]]), 'rgba(18,6,4,0.95)', 0.65);
    // 目の うしろの 赤い まだら
    shape(ctx, h([[5.6, -1.6], [9, -0.6], [13, 1], [11.6, 2.8], [8, 2.4], [5.4, 1.4]]), red, null);
    shape(ctx, h([[1.6, 8.8], [5, 7.6], [9, 9.4], [12, 12], [8.4, 11.8], [5, 10.6]]), '#e0603a', null);
  });
  shape(ctx, head, null, edge, 0.7);
  disc(ctx, hx - 15.6, hy - 1.5, 0.55, '#0c0404');
  // 目: まぶたの わは はだと 近い 赤ちゃで ほそく（あかるく ふとい わに すると、めがねや おどろいた 目に 見えた）
  shape(ctx, at([[-4.9, 0.4], [-3.9, -3.6], [0, -5.1], [3.9, -3.7], [4.8, 0], [3.7, 3.5], [0, 4.6], [-3.7, 3.4]]), rgrad(ctx, hx - 1.4, hy - 2.6, 7, ['#a0664e', '#6f3f30', '#3c1f18']), 'rgba(22,10,6,0.65)', 0.4);
  naturalEye(ctx, hx - 0.1, hy, 3.3, { iris: ['#4e3a22', '#b89c5e'], pr: 0.54 });
  // 上まぶたが 目玉の 上に すこし かぶさる
  shape(ctx, at([[-3.9, -0.7], [-3, -3], [0, -4.1], [3, -3.2], [3.9, -0.5], [2.1, -1.9], [-0.2, -2.4], [-2.3, -1.9]]), '#6c3e30', 'rgba(22,10,6,0.7)', 0.35);
}
// 目: こい ふち・上が くらい こうさい・まるい ひとみ・小さな 光（白い わは 入れない）
function naturalEye(ctx, x, y, r, { iris, pr = 0.5, ring = '#140a08', ry = r } = {}) {
  oval(ctx, x, y, r, ry, ring);
  oval(ctx, x, y + r * 0.04, r * 0.84, ry * 0.84, vgrad(ctx, y - ry, y + ry, iris));
  disc(ctx, x, y, r * pr, '#080504');
  disc(ctx, x - r * 0.24, y - r * 0.3, r * 0.17, 'rgba(255,255,255,0.92)');
}
function leafPlates(ctx, S, { kv, midE, sideE }) {
  const rnd = seeded(16041);
  const uAt = (s) => (s - 0.5) * S.a * 2;
  // おちばの ような しみ（板の 目に そって 大きさは ばらばら）
  for (let i = 0; i < 44; i++) {
    const u = (rnd() * 2 - 1) * 58;
    const v = rnd() * 40;
    const [x, y] = S.P(u, Math.min(v, S.edgeV(u, 0.94)));
    shape(ctx, patch(x, y, 2 + rnd() * 5, 0.8 + rnd() * 1.6, -0.2 + rnd() * 0.5, rnd, 9, 0.35), rnd() < 0.62 ? 'rgba(56,18,8,0.2)' : 'rgba(255,186,104,0.14)', null);
  }
  for (const q of S.plates) {
    if (q.sd < 0) continue;
    const [hu, hv] = q.hub;
    const ringAt = (k, wob) => q.plan.map(([u, v]) => { const w = k + (rnd() - 0.5) * wob; return [lerp(hu, u, w), lerp(hv, v, w)]; });
    if (q.kind === 'cost') {
      // 年輪から ふちへ むかう ほそい すじ
      for (let i = 0; i < q.plan.length; i += 2) S.line(ctx, [0.35, 0.6, 0.93].map((k) => [lerp(hu, q.plan[i][0], k), lerp(hv, q.plan[i][1], k)]), 'rgba(80,28,8,0.24)', 0.4);
    }
    if (q.kind !== 'marg') [0.93, 0.85, 0.76, 0.66, 0.55, 0.43].forEach((k, i) => {
      S.line(ctx, ringAt(k, 0.012), 'rgba(66,24,8,0.3)', 0.45, q.vis);
      if (i % 2) S.line(ctx, ringAt(k - 0.02, 0.012), 'rgba(255,206,142,0.2)', 0.4, q.vis);
    });
    if (q.kind === 'nuchal') continue; // 前の ふちの まんなかは ほそく つぶれて 見えるので、線を かさねない
    S.line(ctx, q.plan, 'rgba(50,20,10,0.3)', 1.3, q.vis);
    S.line(ctx, q.plan, 'rgba(46,18,8,0.8)', 0.5, q.vis);
  }
  // よこの すじ: こうらの 前から うしろまで つづく あかるい 峰と、その 下の かげ。峰は 板の うしろの はしで 1だん おちる
  const E = sideE.map(uAt);
  const under = [];
  for (let i = 0; i <= 24; i++) { const u = lerp(E[0] + 2, E[4] - 2, i / 24); under.push(S.P(u, kv(u / S.a) + 4.4)); }
  for (const w of [8, 6, 4, 2]) stroke(ctx, under, 'rgba(50,16,6,0.09)', w);
  for (let i = 0; i < 4; i++) {
    const at = (t, d) => { const u = lerp(E[i], E[i + 1], t); return S.P(u, kv(u / S.a) + d); };
    // くろい くさび: 前の はしが ひろく、うしろへ とがる。下の ふちは ぼそぼそ
    if (i) {
      const n = [0, 0.66, 0.6, 0.5][i];
      const jag = () => (rnd() - 0.5) * 1.4;
      shape(ctx, [at(0.02, 0.5), at(n * 0.5, 0.4), at(n, 0.6), at(n * 0.8, 3 + jag()), at(n * 0.62, 5 + jag()), at(n * 0.46, 8.4 + jag()), at(n * 0.34, 9.6), at(0.06, 5.6 + jag())], 'rgba(28,14,11,0.88)', null);
      for (let k = 0; k < 4; k++) stroke(ctx, [at(n * (0.1 + k * 0.17), 1), at(n * (0.18 + k * 0.13), 5.6)], 'rgba(170,140,120,0.22)', 0.35);
    }
    for (const [w, c] of [[2.8, 0.14], [1.7, 0.24], [0.9, 0.4]]) shape(ctx, streak([at(0.03, -0.9), at(0.4, -1), at(0.76, -1), at(0.99, -0.8)], [0.4, w * 0.8, w * 1.1, 0.3]), `rgba(255,212,152,${c * [1, 1, 0.9, 0.6][i]})`, null);
  }
  // まんなかの すじ: 板の うしろの こぶの てまえが くろっぽく、いただきは あかるい（04・11・12）
  const M = midE.map(uAt);
  for (let i = 0; i < 5; i++) {
    const at = (t, d) => S.P(lerp(M[i], M[i + 1], t), d);
    if (i) shape(ctx, [at(0.16, 1.4), at(0.5, 1), at(0.86, 0.9), at(0.84, 3.6), at(0.52, 4.4 + rnd()), at(0.3, 3.4)], `rgba(34,15,10,${[0, 0.5, 0.72, 0.72, 0.6][i]})`, null);
    for (const [w, c] of [[1.6, 0.3], [0.8, 0.5]]) shape(ctx, streak([at(0.06, 0.5), at(0.45, 0.4), at(0.88, 0.3)], [0.4, w, w * 0.6]), `rgba(255,206,146,${c * (i > 3 ? 0.6 : 1)})`, null);
  }
  // ふちの 板の うしろの すみの くろい しみと、ふちの うすい オレンジ
  for (const q of S.plates) {
    if (q.kind !== 'marg' || q.sd < 0 || q.i < 2) continue;
    const [t0, t1] = [0.022 + (q.i / 11) * 0.978, 0.022 + ((q.i + 1) / 11) * 0.978].map(S.thAt);
    const at = (t, r) => S.P(...S.rimAt(lerp(t0, t1, t), r));
    const w = 0.24 + rnd() * 0.26;
    shape(ctx, [at(0.02, 0.9), at(0.02, 0.975), at(w * 0.6, 0.965), at(w, 0.96 - rnd() * 0.02), at(w * 0.5, 0.92)], 'rgba(34,14,8,0.55)', null);
  }
  for (const [w, a] of [[4, 0.14], [2.6, 0.26], [1.5, 0.46]]) stroke(ctx, S.near, `rgba(240,170,90,${a})`, w, true);
}

// ---------- キボシイシガメ（ななめ前の 上から・からだは 左てまえ・くびを もちあげて あるく） ----------
// 写真 01・03・04・05・08・11・13・14 で はかった 比（こうらの 長さ ＝ 1）: こうらの はば 0.73。見える こうらの 長さ ÷ 高さは、まよこ（11）で 2.15、
// 上から（04・13）で 1.7。絵は 2.1。はじめは ふちの 板が まっすぐな たかい かべ（こうらの 高さの 0.27）に なり、ヘルメットに 見えたので、
// ふちの 板を 0.17 まで ひくくし、外へ すこし そらせた。すじは なく、てっぺんから ふちまで まるい。
// はなさきから 目 0.11、あたまの 高さ 0.15、くびの 太さは あたまの 1.1ばい（04・11）、こうさいの 直径 0.047（オレンジの ちゃいろ、まるい ひとみ）。
// 点は まるく（ふちの 板でも まるい）、直径 0.015〜0.04 で、板 1まいに 0〜6こ、ふちの 板に 0〜2こ。見える 点は 40こ くらい（04）。板の まんなかには そろわない。
// しっぽは こうらの 下から 0.1 だけ 見えて、すこし たれる（02・07）。
// あしの 前と うちがわ・くびの つけねの ひふ・こうらの うらが オレンジ。まよこから 見ると かくれるので、ななめ前から 見る
// - ほかの カメは みんな まよこなので、この むきは この 種類だけ。点は 立体の 面に はるので、ふちの ほうは ほそく つぶれる
// - 点を 板ごとに 同じ 数・同じ 大きさに すると プリントの もように 見えた。数も 大きさも ばらばらに し、かさなりだけ さける
// - あたまを 下げると、むこうの まえあしが あごから はえて 見えたので、くびを もちあげて あいだを あける
const SPOT = once(() => {
  const cam = camera(30, 25, 1, 0, 0);
  const S = carapace(cam, {
    L: 122, W: 44, egg: 0.07, p: 2.2, H: 33, nf: 2.4, nb: 2.3, ns: 2.3, m: 0.86, flare: 0.075, margin: 0.882,
    rim: (x) => 14 + (x < 0 ? 4 * Math.abs(x) ** 3 : 0.6 * x ** 3),
    vert: [0.25, 0.44, 0.63, 0.81], cost: [[0.34, 0.33], [0.535, 0.53], [0.72, 0.74]], wide: [0.24, 0.37],
  });
  // 点: 板の 中の どこかに。まえに 置いた 点に ちかすぎる ときは 置きなおす
  const rnd = seeded(16203);
  const dots = [];
  const count = { vert: [4, 6, 3, 5, 3], cost: [5, 7, 4, 3], marg: [1, 1, 2, 1, 1, 2, 1, 1, 0, 2, 1] };
  for (const q of S.plates) {
    const n = q.kind === 'nuchal' ? 0 : count[q.kind][(q.i + (q.sd < 0 ? 3 : 0)) % count[q.kind].length];
    const c = q.plan.reduce((m, e) => [m[0] + e[0] / q.plan.length, m[1] + e[1] / q.plan.length], [0, 0]);
    for (let k = 0; k < n; k++) {
      for (let tr = 0; tr < 12; tr++) {
        const e = q.plan[Math.floor(rnd() * q.plan.length)];
        const f = q.kind === 'marg' ? rnd() * 0.5 : 0.12 + Math.sqrt(rnd()) * 0.66;
        const [u, v] = [lerp(c[0], e[0], f), lerp(c[1], e[1], f)];
        const r = (q.kind === 'marg' ? 1.25 : 1) + rnd() ** 1.5 * 1.3;
        if (dots.some((d) => Math.hypot(d[0] - u, d[1] - v) < 4 + d[2] + r)) continue;
        dots.push([u, v, r]);
        break;
      }
    }
  }
  return { cam, S, dots };
});
const SPOT_HEAD = [-77, -21];
const SPOT_BODY = once(() => {
  const { cam } = SPOT();
  const at = (list) => list.map(([x, y, ...r]) => [x + SPOT_HEAD[0], y + SPOT_HEAD[1], ...r]);
  return {
    at,
    nearF: limbForm(cam, [[-30, 24, 14, 8.6], [-46, 38, 14, 8.6], [-56, 46, 10, 6.8], [-61, 50, 4.4, 5.2]], [[-71, 43], [-74, 48.6], [-73, 55], [-68, 60], [-61.6, 62]], { r: 1.6 }),
    farF: limbForm(cam, [[-42, -20, 9.6, 6.8], [-56, -32, 13, 7.6], [-66, -38, 7.6, 5.9], [-70, -40, 3.8, 4.7]], [[-79, -48], [-82.6, -43], [-81.6, -37], [-77, -32.4], [-71.6, -30.6]], { r: 1.6 }),
    nearH: limbForm(cam, [[34, 28, 16, 7.6], [45, 38, 12.4, 9], [51, 47, 8, 6.8], [55, 52, 3.8, 5.3]], [[50, 62], [56, 65.4], [62.8, 64], [67, 59]], { r: 1.8 }),
    // くびは あたまと ほとんど 同じ 太さで、ふちの 下へ はいる（太い くびは ウナギに 見えた）
    head: at([
      [-13, -3.4], [-10.4, -5.4], [-6, -6.4], [-1, -7.4], [4.4, -7], [10, -4.6], [16, -0.6], [23, 4.6], [32, 9.4], [42, 12],
      [46, 19], [38, 23.6], [28, 23.4], [19.6, 20.4], [12.6, 16.6], [6, 13], [-1, 11.2], [-7, 9.8], [-11, 7], [-13, 3.4], [-13.8, 0],
    ]),
    // しっぽは あしの うえから はっきり つきでる 太さと 長さに（みじかい とげだと、はなれた かけらに 見えた。07）
    tail: tube(cam.J([[50, 8, 7, 4], [60, 9, 6, 3], [69, 11, 4, 1.8], [78, 15, 2.2, 0.4]])),
  };
});
const spottedTurtle = {
  group: 'pondSlider', level: 3, similar: ['starTortoise', 'redFootTortoise', 'ryukyuLeafTurtle'],
  box: [-97, -48, 97, 45],
  draw(ctx) {
    const { S, cam, dots } = SPOT();
    const B = SPOT_BODY();
    const edge = '#0c0a0a';
    const black = ['#3c3a3e', '#26252a', '#121114'];
    const orange = ['#f6a04a', '#e87428', '#b04c14'];
    const horny = { seed: 0, claw: '#4c4440', line: 'rgba(0,0,0,0.6)', glint: 'rgba(190,196,206,0.16)' };
    floorShadow(ctx, cam, -2, 14, 72, 46);
    shape(ctx, B.tail.pts, vgrad(ctx, -26, -10, black), edge, 0.5);
    // むこうの まえあし: うちがわが こちらを むくので オレンジ、そとの ふちと ゆびは くろい
    scalyLimb(ctx, B.farF, black, edge, { ...horny, seed: 16210 });
    orangeSide(ctx, B.farF, 0.9, -0.5, 16240);
    // おなかの こうら（オレンジ。前の ふちは くびの 下に 見える）と、こうらの うらがわ
    const low = Array.from({ length: 33 }, (_, i) => { const a = PI * (1.12 - (i / 32) * 1.1); return cam.P(-2 + 54 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8, 31 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7, 3.4); });
    shape(ctx, [...S.near.slice(6, -6).map(([x, y]) => [x * 0.98, y - 4]), ...low.slice(1, -2).reverse()], vgrad(ctx, -6, 20, ['#2a120a', '#7a3412']), null);
    shape(ctx, [...low, ...low.map(([x, y]) => [x + 1, y - 4]).reverse()], vgrad(ctx, 0, 24, orange), 'rgba(40,14,4,0.7)', 0.5);
    scalyLimb(ctx, B.nearH, black, edge, { ...horny, seed: 16212 });
    const rnd = seeded(16221);
    const legDots = (F, list) => list.forEach(([t, k, r]) => shape(ctx, patch(...F.on(t, k), r, r * 0.86, 0.4, rnd, 10, 0.07), '#f0a02c', 'rgba(60,24,4,0.6)', 0.3));
    legDots(B.nearH, [[0.44, 0.2, 1.1], [0.52, -0.4, 0.8], [0.6, 0.3, 0.9], [0.7, -0.2, 1], [0.8, 0.4, 0.7], [0.9, -0.1, 0.7]]);
    // くびの つけねの ひふ（オレンジ。くびと あしの あいだ）
    spotHead(ctx, B, edge);
    // てまえの まえあし: 前の 面が オレンジ、そとがわに くろい うろこ
    scalyLimb(ctx, B.nearF, black, edge, { ...horny, seed: 16214 });
    orangeSide(ctx, B.nearF, -0.96, 0.46, 16242);
    within(ctx, B.nearH.pts, () => { ctx.fillStyle = lgrad(ctx, 58, -4, 47, -4, ['rgba(8,7,9,0)', 'rgba(8,7,9,0.9)']); ctx.fillRect(30, -40, 40, 50); });
    legDots(B.nearF, [[0.42, 0.76, 1], [0.6, 0.8, 0.8], [0.74, 0.76, 0.8]]);
    for (const [w, a] of [[9, 0.14], [6, 0.18], [3, 0.24]]) for (const F of [B.nearF, B.nearH]) within(ctx, F.pts, () => stroke(ctx, S.near, `rgba(0,0,0,${a})`, w));
    within(ctx, B.head, () => { for (const [w, a] of [[9, 0.14], [6, 0.18], [3, 0.24]]) stroke(ctx, S.near, `rgba(0,0,0,${a})`, w); });
    // こうら（ぬれた つや）
    paintDome(ctx, S, ['#030405', '#07090b', '#0d0f13', '#14181d', '#1e242b', '#2f3741', '#525d69'], (t) => t * 1.1 - 0.16);
    within(ctx, S.outline, () => {
      for (const q of S.plates) {
        const at = (k) => q.plan.map(([u, v]) => [lerp(q.hub[0], u, k), lerp(q.hub[1], v, k)]);
        if (q.kind !== 'marg') for (const k of [0.95, 0.9, 0.84]) S.line(ctx, at(k), `rgba(150,160,172,${0.05 + (k - 0.8) * 0.6})`, 0.35, q.vis);
        S.line(ctx, q.plan, 'rgba(0,0,0,0.5)', 1.3, q.vis);
        S.line(ctx, q.plan, 'rgba(158,168,176,0.5)', 0.4, q.vis);
      }
      // 空の 光（よこの 板に 1つ、せなかに 1つ。ふちは ぼんやり）
      for (const [u, v, r, a] of [[-16, 22, 24, 0.36], [-34, 2, 18, 0.2], [22, 27, 17, 0.14]]) {
        const [x, y] = S.P(u, v);
        ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(226,236,248,${a})`, `rgba(214,226,242,${a * 0.42})`, `rgba(214,226,242,${a * 0.12})`, 'rgba(214,226,242,0)']);
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (const [u, v, r] of dots) if (S.seen(u, v)) shape(ctx, S.spot(u, v, r, rnd), rnd() < 0.7 ? '#fac01e' : '#f5a51c', 'rgba(120,66,6,0.7)', 0.3);
    });
    shape(ctx, S.outline, null, '#060606', 0.8);
  },
};
// あしの オレンジの 面: k0 ＝ その 側の ふち、k1 ＝ くろい うろこへ かわる ところ。さかいは うろこの 形で ぎざぎざに する
function orangeSide(ctx, F, k0, k1, seed) {
  const rnd = seeded(seed);
  const ts = Array.from({ length: 15 }, (_, i) => 0.06 + (i / 14) * 0.9);
  within(ctx, F.pts, () => {
    const face = [...ts.map((t) => F.on(t, k0 * 1.2)), ...ts.slice().reverse().map((t, i) => F.on(t, k1 + (i % 2 ? 0.16 : -0.12) + (rnd() - 0.5) * 0.16 - (t > 0.85 ? (t - 0.85) * 4 * Math.sign(k1 - k0) : 0)))];
    shape(ctx, face, lgrad(ctx, ...F.on(0.5, k0), ...F.on(0.5, k1), ['#d8621e', '#f28a38', '#e87428']), null);
    skinScales(ctx, F, 20, 9, 1.1, 'rgba(120,40,8,0.4)', seed + 1);
    for (const [w, a] of [[5, 0.1], [2.6, 0.14]]) stroke(ctx, F.under, `rgba(0,0,0,${a})`, w);
  });
  // オレンジの 上に ばらばらに のる くろい うろこ（そとがわほど おおい）
  const rows = [];
  for (let i = 0; i < 30; i++) {
    const [t, q] = [0.22 + rnd() * 0.74, rnd() ** 0.6];
    const k = lerp(k0, k1, 0.2 + q * 0.95);
    if (rows.every(([a, b]) => Math.hypot((a - t) * 7, b - k) > 0.42)) rows.push([t, k, 0.5 + q * 0.6]);
  }
  bigScales(ctx, F, rows, 1.9, ['#141214', '#302c32'], seed + 2);
  shape(ctx, F.pts, null, '#0c0a0a', 0.6);
}
function spotHead(ctx, B, edge) {
  const [hx, hy] = SPOT_HEAD;
  const { head, at } = B;
  const rnd = seeded(16230);
  shape(ctx, head, vgrad(ctx, hy - 8, hy + 24, ['#3e3c42', '#232126', '#0e0c0e']), null);
  within(ctx, head, () => {
    // のどと くびの オレンジ（くろい ひふが あみに のこる）
    for (const [l, w, c] of [
      [[[6.6, -1.4], [11, -0.6], [15, 0.8]], [1, 3.4, 0.8], '#f08a2c'],
      [[[5, 4.4], [10, 4.4], [16, 6.6], [22, 9]], [1.2, 3.6, 3, 0.8], '#ee7f2a'],
      [[[2, 9], [8, 9.8], [15, 12.6], [24, 16]], [1.4, 2.8, 2.8, 1], '#e8752a'],
      [[[18, 1.4], [26, 4], [34, 7]], [0.8, 2.6, 0.8], '#ee8a30'],
      [[[24, 10], [32, 13], [42, 15]], [0.8, 2.8, 1.6], '#e06c24'],
      [[[12, 15], [22, 19], [34, 20]], [0.6, 1.8, 1], '#d8621e'],
    ]) shape(ctx, streak(at(l), w), c, 'rgba(40,14,4,0.5)', 0.3);
    for (let i = 0; i < 46; i++) shape(ctx, patch(hx + 4 + rnd() * 36, hy - 1 + rnd() * 20, 0.5 + rnd() * 1.1, 0.4 + rnd() * 0.6, rnd() * PI, rnd, 7, 0.3), i < 34 ? 'rgba(20,14,16,0.85)' : 'rgba(246,160,60,0.7)', null);
    // あたまの 上の 小さな きいろい 点
    for (const [x, y, q] of [[-3, -5.8, 0.7], [1.6, -5.6, 0.9], [5.6, -4.8, 0.8], [9.4, -4, 0.9], [13.4, -2.6, 0.7], [17.6, -1.6, 0.9], [22, -0.4, 0.7]]) shape(ctx, patch(hx + x, hy + y, q * 1.2, q * 0.8, 0.1, rnd, 8, 0.2), '#f8bc24', null);
  });
  volume(ctx, head, { dark: 0.18, wide: 3, light: 0.1 });
  within(ctx, head, () => {
    // くびの かわの たるんだ しわ（こうらの ふちに そって 3本）。ふちの 下は かげに きえる
    for (const [a, w] of [[[[19, 1.6], [21, 9], [19, 16], [15.4, 19]], 0.8], [[[24, 5], [26, 12], [24, 19], [20.6, 21]], 0.9], [[[29, 8], [31, 14], [29.6, 20], [27, 23]], 1]]) {
      stroke(ctx, at(a), 'rgba(6,4,6,0.6)', w);
      stroke(ctx, at(a.map(([x, y]) => [x - 1.1, y])), 'rgba(170,150,150,0.16)', 0.7);
    }
    // はなさきから あごへ つづく つのの 色（うすい オレンジちゃいろ）
    shape(ctx, at([[-16, -2.6], [-11.4, -3], [-8, -1.4], [-5, 1.6], [-1, 4], [3, 5], [3.6, 6.4], [1, 8], [-2, 9.4], [-6, 13], [-16, 10]]), lgrad(ctx, hx, hy - 3, hx, hy + 11, ['#c98044', '#e8a862', '#c47a3e']), null);
    for (let i = 0; i < 16; i++) disc(ctx, hx - 11 + rnd() * 14, hy + 2.4 + rnd() * 7, 0.25 + rnd() * 0.35, 'rgba(70,30,12,0.55)');
    stroke(ctx, at([[-13.8, 4], [-10.6, 4.9], [-6, 5.3], [-1, 6.1], [4, 6.9]]), 'rgba(40,14,6,0.9)', 0.65);
  });
  shape(ctx, head, null, edge, 0.7);
  disc(ctx, hx - 11.9, hy - 1.8, 0.5, '#1a0a06');
  // 目（まわりは くろい ひふ。上まぶたが すこし かぶさる）
  oval(ctx, hx - 0.2, hy - 0.4, 4.1, 3.9, '#17141a', 'rgba(120,120,130,0.35)', 0.4);
  naturalEye(ctx, hx - 0.3, hy - 0.2, 3, { iris: ['#5a2406', '#d87c26'], pr: 0.62 });
  shape(ctx, at([[-3.7, -0.8], [-2.6, -3], [0, -3.7], [2.6, -2.9], [3.3, -0.6], [1.6, -1.9], [-0.4, -2.3], [-2.4, -1.8]]), '#1c191e', null);
}

// ---------- サンショウウオの 部品 ----------
// ぬれた はだの まるみ: からだの 芯に そった 帯を、はばを すこしずつ せまくしながら うすく 11かい かさねる（だんを 見せない。20かいに すると 1かいが うすすぎて、色の はしたが たまり 赤や みどりに かたよった）。
// kc ＝ 帯の まんなか（-1〜1）、kw ＝ はばの 半分、t0〜t1 ＝ からだの どこからどこまで
function sheen(ctx, T, kc, kw, rgb, alpha, { t0 = 0, t1 = 1, steps = kw < 0.4 ? 7 : 11 } = {}) {
  ctx.fillStyle = `rgba(${rgb},${alpha / steps})`;
  const N = 16; // ほそい 帯は 7だんでも さかいが 見えない。点と だんを へらして 描く 時間を みじかく する
  for (let q = 1; q <= steps; q++) {
    const w = kw * (1 - (q - 1) / steps);
    const trim = ((t1 - t0) * 0.16 * (q - 1)) / steps;
    const at = (i, sd) => {
      const x = i / N;
      return T.on(lerp(t0 + trim, t1 - trim, x), kc + sd * w * Math.sin(PI * Math.min(1, Math.max(0, x))) ** 0.45);
    };
    ctx.beginPath();
    for (let i = 0; i <= N; i++) ctx[i ? 'lineTo' : 'moveTo'](...at(i, -1));
    for (let i = N; i >= 0; i--) ctx.lineTo(...at(i, 1));
    ctx.closePath();
    ctx.fill();
  }
}
// ぬれた はだの 小さな きらめき: みじかく するどい 光を、わきばらの みぞで とぎらせながら ならべる（写真 05・09）。
// ながい 白い 帯や まるい ぼんやりした 光だと、ゴムや プラスチックの おもちゃに 見えた。list ＝ [芯の 位置, はばの 位置, 長さ, 太さ]
function glints(ctx, T, list, rgb = '255,252,248') {
  for (const [t, k, l, w] of list) {
    const line = (m) => { const [a, b] = [T.on(t - 0.5 * l * m, k), T.on(t + 0.5 * l * m, k - 0.03)]; return [a, mix2(a, b, 0.4), mix2(a, b, 0.7), b]; };
    shape(ctx, streak(line(1.5), [0.1, w * 2.4, w * 2, 0.1], 8), `rgba(${rgb},0.16)`, null);
    shape(ctx, streak(line(1), [0.1, w, w * 0.8, 0.1], 8), `rgba(${rgb},0.82)`, null);
  }
}
// 手・足: 手首 [x, y, 半径] から ゆび。つめが なく、つけねが 太く 先へ ほそく なって まるい（イモリ・サンショウウオの なかま。まえ 4本・うしろ 5本）。
// 同じ 太さの みじかい くいに すると、ゴムの 手ぶくろに 見えた
const softToes = ([x, y, r], tips, w = 1.1) => [
  { e: [x, y, r * 1.14, r], k: 2 },
  ...tips.flatMap(([a, b], i) => {
    // すこし まがった 2ふし
    const m = [lerp(x, a, 0.62) + (i - 1.5) * 0.12, lerp(y, b, 0.62) - 0.35];
    return [{ c: [lerp(x, a, 0.2), lerp(y, b, 0.2), w * 1.3, ...m, w * 0.98], k: 0.9 }, { c: [...m, w * 0.98, a, b, w * 0.62], k: 0.3 }];
  }),
];
// ぬれた まるい 目: ぜんたいが くろく、下に うすい うつりこみ、左上に 小さな 光
function wetEye(ctx, x, y, r, skin, rim) {
  disc(ctx, x, y, r * 1.24, skin, rim, 0.4);
  disc(ctx, x, y, r, rgrad(ctx, x - r * 0.2, y + r * 0.5, r * 1.5, ['#4a3e40', '#17110f', '#070505']), '#050303', 0.4);
  oval(ctx, x - r * 0.34, y - r * 0.4, r * 0.24, r * 0.18, 'rgba(255,255,255,0.92)', null, 0, -0.5);
}

// ---------- ベッコウサンショウウオ（ななめ上から・からだを S字に まげて ふせる） ----------
// 写真 05・20・24・25・28 で はかった 比（はなさき〜うしろあしの つけね ＝ 1）: あたま 0.26、あたまの はば 0.17、どうの いちばん 太い はば 0.19、
// くび 0.15、しっぽ 0.75（24・28 で 0.64、05 で 0.85）、目の 直径 0.05（はなさきから あたまの 3わりの ところで 横へ とびだす）。
// あしの 長さ 0.21。太さは どうの はばの 0.33（うわうで・もも）→ 0.23（ひじ・ひざから 先）で、ひじと ひざは 90〜110度に まがる
// （はじめは 0.45 の 太い つつで、ゴムの あしに 見えた）。むこうの あしは せなかの りんかくの うしろから 出る。
// しっぽの 先は とがらず、ひらたい へらの ように まるい（24・25・28）。
// 黄色い まだらは ぎざぎざの かけらが つながって えだわかれし（いちばん 長い もので どうの はばの 半分）、あいだに こまかい 点が まざる。せなかと しっぽの 上に おおく、わきばらと あたまは すくない
// - ファイアサラマンダーの 大きな きいろい もように ならない ように、1つを 小さく 数を おおくする
// - ほかの サンショウウオは みんな まよこなので、上から 見て からだを まげる
const BEKKO = once(() => {
  const spine = [[-72, 5, 8], [-61, 0.4, 8.1], [-52, -4.4, 9], [-39, -11, 10.2], [-22, -16.4, 11.2], [-2, -16.4, 11.2], [15, -9, 10], [27, 1.6, 9], [40, 12, 7.8], [55, 18.4, 7], [70, 16.6, 6.6], [81, 8, 5.7], [88, -3, 3.6], [91, -11, 1.3]]; // しっぽの 先は ほそく（まるいと ゆびさきに 見えた。24・25・28）
  const T = tube(spine, { cut: 6, pass: 8 });
  const nearF = tube([[-49, -1, 6.4], [-43, 6.4, 4.3], [-37, 12.6, 3.7], [-44, 17.6, 3], [-50, 20.4, 2.6]], { pass: 4 });
  const farF = tube([[-42, -10, 6], [-37, -20, 4.2], [-31.6, -26.4, 3.5], [-38.6, -30.4, 2.8], [-43.6, -31.8, 2.4]], { pass: 4 });
  const nearH = tube([[17, -2, 7.4], [9.6, 5.4, 4.9], [2, 11.4, 4.1], [7, 18, 3.2], [9.4, 21.4, 2.7]], { pass: 4 });
  const farH = tube([[18, -9, 6.6], [27.4, -13.6, 4.4], [35.4, -18.6, 3.7], [31, -26, 2.9], [30, -29.6, 2.5]], { pass: 4 });
  const end = (L) => L.c[L.c.length - 1];
  const head = [
    { e: [-79, 7.6, 14.6, 10.4, -0.26], k: 7 },
    { e: [-87, 10.4, 8, 7.8, -0.26], k: 5 },
    { e: [-85, 0.8, 3.3, 2.9], k: 2.4 },
  ];
  const far = [
    [farF, [[-51, -28.4], [-52.6, -32.6], [-49.4, -36.4], [-43.6, -37.8]]],
    [farH, [[22.6, -29.6], [22.8, -34.4], [27, -38], [32.6, -38], [37.4, -34.4]]],
  ].map(([L, toes]) => [L, blob([{ p: L.pts }, ...softToes(end(L), toes, 0.95)], { step: 0.6, k: 2.4 })]);
  const all = blob([
    { p: T.pts }, { e: [spine[13][0], spine[13][1], 1.3, 1.3], k: 1 }, ...head,
    { p: nearF.pts, k: 4 }, ...softToes(end(nearF), [[-58, 17.4], [-59.8, 22], [-56.8, 26.6], [-50.8, 28.4]], 1),
    { p: nearH.pts, k: 4.6 }, ...softToes(end(nearH), [[0.6, 21.4], [1.4, 26.6], [6, 30.4], [12.2, 30.4], [17.4, 26.4]], 1),
  ], { step: 0.7, k: 3 });
  // まだら: からだの 面の 上（t ＝ 前から うしろ、f ＝ せなかの まんなかからの 角度）で、かけらを かさねながら つなぎ、ぎざぎざの しまに する。
  // 場所は 黄金比の ずらしで ちらす（きめうちの 乱数の つづきの 数を そのまま つかうと、2れつの 線に ならんで 見えた）。
  // はなれた かけらだけだと 紙ふぶきを まいた ように 見えたので、3つに 1つは 長く つないで えだを 出し、あいだに こまかい 点を まぜる
  const rnd = seeded(16301);
  const flecks = [];
  const walk = (t, f, a, n, r, c, turn) => {
    const path = [];
    for (let k = 0; k < n; k++) {
      flecks.push([t, f, r * (0.7 + rnd() * 0.6) * (1 - 0.3 * Math.max(0, t - 0.6)), rnd() * PI, c]);
      path.push([t, f, a]);
      a += (rnd() - 0.5) * turn;
      t += Math.cos(a) * 0.0082;
      f += Math.sin(a) * 0.125;
    }
    return path;
  };
  const N = 205;
  for (let i = 0; i < N; i++) {
    const x = ((i * 0.61803 + 0.1) % 1) * 2 - 1;
    const t = 0.03 + ((i + 0.5 + (rnd() - 0.5) * 2) / N) * 0.95;
    const f = x * 1.3 + (rnd() - 0.5) * 0.3;
    if (f < -0.5 && rnd() < 0.5) continue; // わきばらの 下は すくない
    const a = (rnd() - 0.5) * 1.6 + (rnd() < 0.5 ? PI : 0);
    const kind = (i * 0.7549) % 1; // 長い・みじかい・点の わりふり（i の あまりで 分けると、長い ものが 1か所に かたまった）
    if (kind < 0.36) {
      const p = walk(t, f, a, 4 + Math.floor(rnd() * 6), 0.78, i % 7, 1.7);
      const b = p[Math.floor(p.length / 2)];
      walk(b[0], b[1], b[2] + (rnd() < 0.5 ? 1.3 : -1.3), 1 + Math.floor(rnd() * 3), 0.64, i % 7, 1.6);
    } else walk(t, f, a, kind < 0.7 ? 1 + Math.floor(rnd() * 3) : 1, kind < 0.7 ? 0.7 : 0.4, i % 7, 2.4);
  }
  return { T, all, far, near: [nearF, nearH], flecks };
});
const bekkoSalamander = {
  group: 'hynobiid', level: 3, similar: ['fireSalamander', 'blackSalamander', 'hakoneSalamander'],
  box: [-96, -38, 97, 35],
  draw(ctx) {
    const { T, all, far, near, flecks } = BEKKO();
    const edge = '#160c0d';
    const rnd = seeded(16311);
    const gold = (c) => (c < 2 ? '#c98a22' : c < 5 ? '#d99d2a' : '#e4ae39');
    // あしの 小さな 点（もも・うわうでに 5〜6こ。05・28）
    const legFlecks = (L, n) => {
      for (let i = 0; i < n; i++) shape(ctx, patch(...L.on(0.2 + (i / n) * 0.42 + rnd() * 0.05, (rnd() - 0.5) * 1.1), 0.5 + rnd() * 0.5, 0.35 + rnd() * 0.3, rnd() * PI, rnd, 7, 0.3), gold(i), null);
    };
    // ぬれた 地面に おちる かげ（からだに そった 細い 形だけ）
    ctx.save();
    ctx.translate(0.8, 1.8);
    for (const L of [all, far[0][1], far[1][1]]) shape(ctx, L, 'rgba(50,40,44,0.12)', null);
    ctx.restore();
    // むこうの あし（せなかの りんかくの うしろ）
    for (const [L, pts] of far) {
      shape(ctx, pts, lgrad(ctx, 0, -40, 0, -12, ['#4e3336', '#3a2427', '#241416']), null);
      within(ctx, pts, () => { sheen(ctx, L, -0.3, 0.7, '160,112,116', 0.22, { t0: 0.2 }); legFlecks(L, 4); });
      volume(ctx, pts, { dark: 0.14, wide: 2, light: 0.03 });
      shape(ctx, pts, null, edge, 0.6);
    }
    shape(ctx, all, lgrad(ctx, -20, -46, 10, 38, ['#5a3a3c', '#452b2d', '#321c1f']), null);
    within(ctx, all, () => {
      for (const L of near) {
        sheen(ctx, L, 0, 0.9, '160,112,116', 0.28, { t0: 0.1, steps: 7 });
        sheen(ctx, L, L.dn[8][1] > L.up[8][1] ? 0.9 : -0.9, 0.7, '14,6,8', 0.4);
      }
      // どうから しっぽ: 下がわを くらく、せなかの 左上を あかるく
      const lowK = -1; // tube の k は 進む むきの 右がわが ＋。右へ のびる 芯では 上が ＋
      sheen(ctx, T, lowK, 1.1, '16,6,10', 0.6);
      sheen(ctx, T, 0.45, 0.7, '176,124,130', 0.3);
      // わきばらの うすい たての みぞ
      for (let i = 0; i < 12; i++) {
        const t = 0.2 + i * 0.027;
        stroke(ctx, [T.on(t, 0.2), T.on(t - 0.003, -0.4), T.on(t - 0.002, -0.96)], 'rgba(12,4,8,0.3)', 0.7);
      }
      // しっぽの うしろ 3ぶんの 1は ひらたい: 上と 下に うすい ふち、あいだは まるみを つけない
      for (const k of [0.62, -0.62]) stroke(ctx, Array.from({ length: 14 }, (_, i) => T.on(0.66 + i * 0.025, k * (0.9 + i * 0.01))), 'rgba(14,4,8,0.3)', 0.8);
      for (const k of [0.86, -0.86]) sheen(ctx, T, k, 0.2, '170,132,138', 0.34, { t0: 0.64, t1: 1.02 });
      // 黄色い まだら
      const heap = [[], [], []];
      for (const [t, f, r, rot, c] of flecks) {
        const [x, y] = T.on(t, Math.sin(f + 0.16));
        const [x2, y2] = T.on(Math.min(1, t + 0.01), Math.sin(f + 0.16));
        heap[c < 2 ? 0 : c < 5 ? 1 : 2].push(patch(x, y, r * 1.2, r * 0.92 * Math.max(0.45, Math.cos(f)), Math.atan2(y2 - y, x2 - x) - rot, rnd, 6, 0.24));
      }
      heap.forEach((list, i) => fillAll(ctx, list, gold(i * 2.5)));
      for (let i = 0; i < 40; i++) {
        const [x, y] = [-89 + rnd() * 24, 1 + rnd() * 15];
        shape(ctx, patch(x, y, 0.4 + rnd() * 0.8, 0.35 + rnd() * 0.45, rnd() * PI, rnd, 7, 0.3), rnd() < 0.5 ? '#c8871e' : '#dda028', null);
      }
      near.forEach((L) => legFlecks(L, 6));
    });
    volume(ctx, all, { dark: 0.2, wide: 2.6, light: 0.05 });
    within(ctx, all, () => {
      // ぬれた つや: せなかの 上に みじかい きらめき（みぞの ところで とぎれる）
      glints(ctx, T, [
        [0.155, 0.56, 0.02, 0.6], [0.186, 0.6, 0.014, 0.5], [0.232, 0.54, 0.018, 0.7], [0.259, 0.58, 0.019, 0.85], [0.286, 0.6, 0.02, 0.95], [0.313, 0.58, 0.018, 0.9], [0.34, 0.55, 0.018, 0.8],
        [0.367, 0.56, 0.014, 0.6], [0.43, 0.5, 0.016, 0.6], [0.47, 0.54, 0.01, 0.45], [0.56, 0.44, 0.02, 0.5], [0.6, 0.48, 0.012, 0.4], [0.7, 0.3, 0.016, 0.4], [0.8, 0.36, 0.012, 0.35],
      ]);
      for (const L of near) glints(ctx, L, [[0.42, -0.1, 0.09, 0.5], [0.6, 0.1, 0.07, 0.45]]);
      for (const [a, b, w] of [[[-91.6, 6.4], [-90, 5], 0.8], [[-88.4, 4.4], [-87.4, 4], 0.5], [[-79, 1.6], [-76, 0.6], 0.8], [[-73.4, 0.4], [-72, 0.2], 0.5], [[-79, 10.2], [-77.2, 9.8], 0.6]]) shape(ctx, streak([a, mix2(a, b, 0.5), b], [0.1, w, 0.1], 7), 'rgba(255,250,250,0.8)', null);
      // 口: てまえの はなさきから 目の 下の うしろまで
      stroke(ctx, [[-94.4, 12.6], [-91, 14.8], [-86.6, 15.8], [-80, 16.6], [-74, 17.2]], 'rgba(10,4,6,0.6)', 0.6);
    });
    shape(ctx, all, null, edge, 0.65);
    for (const [x, y] of [[-92.6, 8], [-91.6, 12]]) disc(ctx, x, y, 0.4, '#0c0506');
    wetEye(ctx, -85.6, 0, 2.3, '#4a2f34', 'rgba(16,8,10,0.6)');
    wetEye(ctx, -83, 11, 2.8, '#4a2f34', 'rgba(16,8,10,0.6)');
  },
};

// ---------- クロサンショウウオ（よこから・左むき・むねを もちあげて のしのし あるく） ----------
// 写真 05・06・07・09・13 で はかった 比（はなさき〜うしろあしの つけね ＝ 1）: あたま 0.27（のどの ひだまで）、くび 0.13、どうの 高さ 0.2、
// しっぽ 0.85（つけねの 太さ 0.15、まんなかから 先は たてに ひらたく 高さ 0.15 が つづき、先は まるい）、まえあし 0.27・うしろあし 0.26、目の 直径 0.055。
// あたまの 高さ ÷ 長さ ＝ 0.55（07 で 0.45、05 で 0.53、09 で 0.6）。目から くびまでは たいらで、はなさきへ 35度くらいで ひくく さがり、いちばん 高い ところは 目の うしろの あごの かど。
// はじめは 0.7 の まるい 玉で、赤ちゃんの きょうりゅうや アザラシに 見えた。目は あたまの 上の 線から すこし はみだし、むこうの 目も 小さな こぶで 見える（05・07・09）。
// ゆびは ほそながく、うしろあしの いちばん 長い ゆびで どうの 高さの 0.33（05・09・13）
// - トウキョウサンショウウオは ひくく まっすぐ ねそべり、よこの みぞが 目じるし。こちらは むねを もちあげ、ながい あしで からだを うかせ、
//   高い しっぽを ゆるく くねらせる。みぞは ごく うすく する
const BLACK_G = 32; // 地面の 高さ
// すがたごとに せぼねと あしの 関節を かえる（あたまの 形は 同じ。2まいめは しっぽを ひくく のばし、あしの 前後を いれかえる）
function blackForm({ spine, nearF, farF, nearH, farH, toes }) {
  const T = tube(spine, { cut: 6, pass: 7 });
  const [nf, ff, nh, fh] = [nearF, farF, nearH, farH].map((q) => tube(q, { pass: 5 }));
  const end = (L) => L.c[L.c.length - 1];
  const [tx, ty, tr] = spine[spine.length - 1];
  const head = [
    { e: [-79, -8.6, 13, 7.5, 0.05], k: 5 },
    { e: [-89.4, -8, 6.4, 5.2, 0.12], k: 5 },
    { e: [-74, -6.4, 7, 7.8, 0], k: 4 },
    { e: [-85.6, -13.8, 3.6, 2.9], k: 2 },
    { e: [-90.6, -13, 2.5, 2.3], k: 1.4 },
  ];
  const foot = [softToes(end(nf), toes[0]), softToes(end(ff), toes[1], 1), softToes(end(nh), toes[2]), softToes(end(fh), toes[3], 1)];
  // りんかくは ここで 1回だけ もとめて おく（描く たびに もとめると おもい）
  const leg = (L, toe) => [L, blob([{ p: L.pts }, ...toe], { step: 0.6, k: 2.4 })];
  return {
    T,
    far: [leg(ff, foot[1]), leg(fh, foot[3])],
    near: [leg(nf, foot[0]), leg(nh, foot[2])],
    all: blob([{ p: T.pts }, { e: [tx, ty, tr, tr], k: 1 }, ...head, { p: nf.pts, k: 5 }, ...foot[0], { p: nh.pts, k: 5 }, ...foot[2]], { step: 0.7, k: 3 }),
  };
}
// しっぽの 先は、ひらたいまま ほそく とがらせる（まるく おわると ゆびさきに 見えた。06・07・13）
const BLACK = once(() => blackForm({
  spine: [[-79, -8.6, 6], [-70, -5.6, 7.8], [-60, -1.4, 8.6], [-50, 3, 9.4], [-32, 7.8, 10.9], [-10, 9.8, 10.9], [9, 11, 9.8], [24, 13, 8.4], [40, 17, 7.9], [56, 20, 8.4], [71, 18.4, 8.6], [82, 12, 7.8], [91.6, 2.4, 4.5], [96.6, -5.6, 1.4]],
  nearF: [[-45, 5, 6.8], [-43, 16.4, 5.2], [-54, 24, 3.7], [-60, 28, 3]],
  farF: [[-46, 8, 6], [-30, 17.6, 4.8], [-28, 25, 3.4], [-30, 28.2, 2.7]],
  nearH: [[13, 12, 7.8], [0.6, 20, 5.8], [8, 27, 3.7], [7.4, 29, 3]],
  farH: [[12, 13, 7], [22.6, 20.6, 4.9], [27, 26.4, 3.4], [29, 28.4, 2.7]],
  toes: [
    [[-70, 24.6], [-73, 29], [-70, 33.6], [-62.4, 35.6]],
    [[-39.6, 25.6], [-42, 29.6], [-38.4, 33.2], [-31, 34]],
    [[-1.6, 26.8], [-5.4, 31], [-3, 35.4], [5, 37], [13.6, 34.8]],
    [[20.4, 30.4], [25, 33.4], [32.6, 34.6], [39.4, 32.8], [40.6, 28.4]],
  ],
}));
const BLACK_POND = once(() => blackForm({
  spine: [[-79, -8.6, 6], [-70, -5.6, 7.8], [-60, -1.4, 8.6], [-50, 3, 9.4], [-32, 8.6, 10.9], [-10, 12, 10.9], [9, 13, 9.8], [24, 14, 8.6], [40, 16.6, 8], [56, 17, 8.4], [70, 13, 8.4], [80, 7.6, 7.4], [89, 1.6, 4.3], [94.6, -3.4, 1.4]],
  nearF: [[-45, 5, 6.8], [-33.6, 16, 5.2], [-39, 25, 3.7], [-43, 28.4, 3]],
  farF: [[-50, 7, 6], [-55, 18, 4.8], [-65, 24.6, 3.4], [-69.6, 27.2, 2.7]],
  nearH: [[13, 14, 7.8], [22, 23, 5.8], [30, 27, 3.7], [33.6, 28.6, 3]],
  farH: [[17, 14, 7], [5.6, 21.4, 5], [-1.6, 26.6, 3.4], [-5, 28.4, 2.7]],
  toes: [
    [[-53, 24.6], [-56, 29.6], [-52.4, 34], [-44.6, 35.8]],
    [[-78.4, 23], [-81.6, 27.6], [-78, 31.6], [-70.6, 32.8]],
    [[25.4, 33.4], [30.6, 36.6], [38.6, 36.6], [45, 33], [45.4, 27.8]],
    [[-14, 25.6], [-17.4, 29.6], [-14.6, 33.2], [-7.4, 34.4], [0.6, 32.8]],
  ],
}));
const blackSalamander = {
  group: 'hynobiid', level: 3, similar: ['bekkoSalamander', 'hakoneSalamander'],
  box: [-96, -17, 103, 42],
  draw(ctx) {
    groundShadow(ctx, -14, BLACK_G + 0.6, 66, 2.2, 0.14);
    paintBlack(ctx, BLACK());
  },
};
// wet ＝ ぬれた きらめき（空気の 中だけ。水の 中では 出ないので、せなかに ひろい やわらかな 水いろの 光を おく）
function paintBlack(ctx, { T, far, near, all }, wet = true) {
  const edge = '#0f0d0a';
  for (const [F, L] of far) {
    shape(ctx, L, vgrad(ctx, 8, 34, ['#1d1a14', '#332e26', '#3c372f']), edge, 0.55);
    within(ctx, L, () => sheen(ctx, F, 0.3, 0.5, '150,146,136', 0.16, { t0: 0.4 }));
  }
  shape(ctx, all, vgrad(ctx, -22, 30, ['#51422f', '#3d3123', '#2c2319', '#3c342a']), null);
  const rnd = seeded(16401);
  within(ctx, all, () => {
    sheen(ctx, T, 0.5, 0.62, '158,132,98', 0.3, { t1: 0.72, steps: 9 });
    sheen(ctx, T, -0.62, 0.8, '8,6,4', 0.5, { t1: 0.86 });
    sheen(ctx, T, -1, 0.34, '148,142,132', 0.4, { t0: 0.04, t1: 0.56 }); // おなかは うすい はいいろ
    // ごく うすい みぞ
    for (let i = 0; i < 11; i++) {
      const t = 0.17 + i * 0.03;
      stroke(ctx, [T.on(t, 0.3), T.on(t + 0.004, -0.3), T.on(t + 0.003, -0.74)], 'rgba(6,4,2,0.2)', 0.8);
    }
    // ひらたい しっぽ: うしろ 半分は 上と 下に ひれの ような うすい ふちが つき、あいだは まるみの かげを つけずに たいらに
    sheen(ctx, T, 0, 0.6, '112,88,62', 0.3, { t0: 0.58, t1: 1.06, steps: 6 });
    for (const k of [0.66, -0.66]) stroke(ctx, Array.from({ length: 17 }, (_, i) => T.on(0.6 + i * 0.025, k * (0.86 + i * 0.012))), 'rgba(6,4,2,0.36)', 0.9);
    sheen(ctx, T, 0.92, 0.26, '156,140,108', 0.5, { t0: 0.58, t1: 1.03 });
    sheen(ctx, T, -0.92, 0.26, '126,114,92', 0.44, { t0: 0.6, t1: 1.03 });
    const heap = [[], []];
    for (let i = 0; i < 170; i++) {
      const [x, y] = T.on(rnd(), Math.sin(rnd() * 2.6 - 1.1));
      heap[i % 2].push(patch(x, y, 0.35 + rnd() * 0.5, 0.3 + rnd() * 0.3, rnd() * PI, rnd, 6, 0.3));
    }
    heap.forEach((list, i) => fillAll(ctx, list, i ? 'rgba(168,150,104,0.4)' : 'rgba(8,6,4,0.4)'));
    for (let i = 0; i < 46; i++) disc(ctx, -94 + rnd() * 30, -15 + rnd() * 15, 0.25 + rnd() * 0.3, rnd() < 0.5 ? 'rgba(168,150,104,0.4)' : 'rgba(8,6,4,0.4)');
    // あごの うしろの ふくらみの ひだと、くびの つけねの ひだ
    stroke(ctx, [[-70, -11], [-66.6, -6.6], [-67.4, -0.6], [-70.4, 3]], 'rgba(6,4,2,0.4)', 0.9);
    stroke(ctx, [[-68.8, -10.4], [-65.4, -6.2], [-66.2, -0.6]], 'rgba(160,150,124,0.24)', 0.8);
  });
  // てまえの あし: つけねは からだに とけこませ、ひじ・ひざから 先だけ ふちを 見せる
  for (const [L, limb] of near) {
    const [a, b] = [L.c[Math.round(L.c.length * 0.16)], L.c[Math.round(L.c.length * 0.52)]];
    within(ctx, all, () => {
      shape(ctx, limb, lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(74,64,52,0)', 'rgba(74,64,52,0.5)', '#4a4134']), null);
      within(ctx, limb, () => {
        sheen(ctx, L, 0.4, 0.6, '176,170,158', 0.3, { t0: 0.36 });
        sheen(ctx, L, -0.8, 0.6, '8,6,4', 0.4, { t0: 0.38 });
      });
      for (const side of [L.up, L.dn]) stroke(ctx, side.slice(Math.round(side.length * 0.3)), 'rgba(10,8,6,0.55)', 0.6);
    });
  }
  volume(ctx, all, { dark: 0.16, wide: 2.8, light: 0.04 });
  within(ctx, all, () => {
    if (wet) {
      glints(ctx, T, [
        [0.14, 0.62, 0.016, 0.5], [0.168, 0.6, 0.018, 0.65], [0.198, 0.62, 0.02, 0.8], [0.228, 0.62, 0.02, 0.9], [0.258, 0.6, 0.021, 0.95], [0.288, 0.62, 0.018, 0.8], [0.318, 0.6, 0.018, 0.7], [0.348, 0.62, 0.012, 0.5],
        [0.43, 0.6, 0.02, 0.6], [0.47, 0.62, 0.014, 0.5], [0.53, 0.58, 0.022, 0.6], [0.575, 0.6, 0.012, 0.4], [0.7, 0.84, 0.026, 0.4], [0.76, 0.84, 0.014, 0.35],
      ], '250,250,244');
      for (const [a, b, w] of [[[-79.6, -13.6], [-75.6, -13.4], 1], [[-74.4, -13], [-72.6, -12.6], 0.6], [[-94, -9.6], [-92.6, -10.8], 0.6], [[-82, -8.4], [-80.4, -8], 0.5]]) shape(ctx, streak([a, mix2(a, b, 0.5), b], [0.1, w, 0.1], 7), 'rgba(250,250,244,0.8)', null);
      for (const [L] of near) glints(ctx, L, [[0.5, 0.3, 0.1, 0.5]], '250,250,244');
    } else sheen(ctx, T, 0.5, 0.42, '176,206,210', 0.36, { t0: 0.02, t1: 0.96 });
    // 口: はなさきの 下から 目の うしろまで ほとんど まっすぐ
    stroke(ctx, [[-95.6, -7], [-91.6, -5.6], [-86, -4.6], [-80, -3.8], [-74.6, -3]], 'rgba(6,4,2,0.75)', 0.65);
    stroke(ctx, [[-94.6, -5.8], [-90.4, -4.2], [-84.4, -3.2]], 'rgba(170,160,136,0.3)', 0.6);
  });
  shape(ctx, all, null, edge, 0.7);
  disc(ctx, -94.2, -10, 0.45, '#060403');
  // むこうの 目は 上の 線から のぞく こぶだけ、てまえの 目は 上の 線を すこし こえる
  oval(ctx, -90.8, -13.8, 1.7, 1.4, '#0b0807', 'rgba(8,6,4,0.7)', 0.4, 0.2);
  disc(ctx, -91.3, -14.4, 0.32, 'rgba(255,255,255,0.75)');
  wetEye(ctx, -85.4, -13.8, 2.55, '#3f392e', 'rgba(8,6,4,0.7)');
}

// ---------- クロサンショウウオ 2まいめ（いけの なかの しろい たまごの ふくろ） ----------
// 写真 01・02・03・10・11 で はかった 比: ふくろ 1つの はば ÷ 長さ ＝ 0.4〜0.5 で ふっくら。まんなかが いちばん 太く、バナナ（アケビの み）の ように まがり、
// はなれた はしは ほそく なるが、さきは まるい（03・10・11。とがらせると ニンニクや バナナに 見えた）。ぎゅうにゅうの ような 白で 中は 見えず、かげは うすい きみどりがかった はいいろ（10・11）。まわりに 透明な ゼリーの うすい そうが ある。
// メス 1ぴきで 2つ 1くみ、かたほうの はしで 水の 中の えだに つく。ふくろの 長さは おとなの 体の 4わりくらいなので、サンショウウオを 同じ 大きさの めもりで よこに おく
// - たての しわや むらさきがかった かげ・こい ふち線を つけると、おった 布・つぼみ・紙の あかりに 見えた。しわは 入れず、やわらかい まるみだけに する
// - 2つを 左右に ひらくと、サンショウウオの つばさや チョウに 見えた。2つとも 同じ むきに まげて ならべ、からだから はなして 右よりに つるす。
//   おくに うすい 3つめを おくと、かたほうだけで 「2つで 1くみ」が わからなく なったので おかない
// - 白い 紙の 上では 白い ふくろが 消えるので、いけの 水の 色を うしろに ひく
const SAC = once(() => {
  const sac = (joints) => {
    const T = tube(joints, { cut: 8, pass: 10 });
    const outer = tube(joints.map(([x, y, r], i) => [x, y, r + (i === 0 ? 0.8 : 2.6)]), { cut: 8, pass: 10 });
    const [x, y, q] = joints[joints.length - 1];
    const cap = (t, w) => blob([{ p: t.pts }, { e: [x, y, q + w, q + w], k: 1.5 }], { step: 0.6 });
    return { T, pts: cap(T, 0.3), jelly: cap(outer, 2.6) };
  };
  return [
    sac([[36, -46, 0.8], [43.6, -39.4, 7], [49.6, -28, 11.2], [51, -15, 11.8], [49, -4.6, 9.6], [47, 1.4, 7], [46, 4, 5.4]]),
    sac([[33, -46, 0.8], [25.6, -41.4, 6.4], [18, -32, 11], [14, -19, 12], [11.6, -8.6, 9.8], [9.4, -2.4, 7.2], [8.4, 0.2, 5.6]]),
  ];
});
// ふくろ 1つ: ゼリーの うすい そう → 白い ふくろ。線は 引かず、ふちへ むかって うすい きみどりの はいいろに しずむ まるみだけで 見せる
function paintSac(ctx, { T, pts, jelly }) {
  shape(ctx, jelly, 'rgba(228,242,238,0.3)', null);
  within(ctx, jelly, () => { for (const [w, a] of [[3.4, 0.1], [2, 0.14], [0.9, 0.3]]) shape(ctx, jelly, null, `rgba(250,255,252,${a})`, w); });
  // ゼリーに ついた 小さな ごみ（10・11。すきとおった そうが あると わかる）
  for (const [t, k, r] of [[0.2, 1.24, 0.5], [0.34, 1.16, 0.4], [0.48, 1.17, 0.6], [0.66, 1.2, 0.4], [0.3, -1.18, 0.5], [0.46, -1.17, 0.4], [0.62, -1.2, 0.55]]) { const [x, y] = T.on(t, k); oval(ctx, x, y, r * 1.3, r * 0.7, 'rgba(96,82,54,0.6)', null, 0, t * 9); }
  shape(ctx, pts, '#f3f6ee', null);
  within(ctx, pts, () => {
    const q = T.on(0.5, 1);
    const p = T.on(0.5, -1);
    const under = q[0] + q[1] > p[0] + p[1] ? 1 : -1; // 右下が かげ
    sheen(ctx, T, under, 1.2, '134,152,128', 0.5, { steps: 16 });
    sheen(ctx, T, under * 1.05, 0.5, '120,140,122', 0.3, { steps: 9 });
    sheen(ctx, T, -under * 1.05, 0.4, '168,184,164', 0.3);
    for (const [w, a] of [[5, 0.07], [3.4, 0.08], [2, 0.1], [1, 0.14]]) shape(ctx, pts, null, `rgba(126,146,126,${a})`, w);
    sheen(ctx, T, -under * 0.28, 0.5, '255,255,255', 0.7, { t0: 0.14, t1: 0.86, steps: 12 });
  });
}
const eggSacs = {
  box: [-93, -58, 92, 55],
  draw(ctx) {
    const rnd = seeded(16501);
    // いけの 水（ふちは ゆるく まがり、上が あかるい）
    const pond = [[-88, -22], [-78, -42], [-58, -49], [-30, -55], [4, -53], [34, -57.4], [62, -55], [80, -46], [87, -26], [85, -4], [87.4, 18], [80, 38], [58, 48], [30, 50], [2, 52], [-30, 50], [-62, 48], [-84, 37], [-93.4, 14], [-90, -4]];
    shape(ctx, pond, vgrad(ctx, -57, 52, ['#c3dcdc', '#9cc0c2', '#7da6a6', '#7d9a8e']), 'rgba(90,130,132,0.6)', 0.7);
    within(ctx, pond, () => {
      // さしこむ 光と、そこの どろ
      for (const [x, w] of [[-56, 13], [-20, 8], [62, 11]]) shape(ctx, [[x, -57, 1], [x + w, -57, 1], [x + w - 22, 50, 1], [x - 26, 50, 1]], 'rgba(255,255,255,0.1)', null);
      for (const [y, a] of [[30, 0.18], [33, 0.2], [36, 0.24]]) shape(ctx, [[-94, y + 2], [-60, y], [-20, y + 2.4], [20, y - 0.6], [60, y + 1.8], [88, y - 1], [88, 53, 1], [-94, 53, 1]], `rgba(96,84,58,${a})`, null);
      for (let i = 0; i < 60; i++) disc(ctx, -92 + rnd() * 180, 36 + rnd() * 14, 0.4 + rnd() * 1, rnd() < 0.5 ? 'rgba(60,50,34,0.4)' : 'rgba(214,204,170,0.4)');
      // しずんだ おちば
      for (const [x, y, a, b, rot, c] of [[62, 41, 11, 4, -0.12, '#8a5a34'], [-14, 43, 9, 3.2, 0.2, '#7a5636']]) {
        const [k, q] = [Math.cos(rot), Math.sin(rot)];
        const at = (u, v) => [x + u * a * k - v * b * q, y + u * a * q + v * b * k];
        shape(ctx, [[...at(-1, 0), 1], at(-0.4, -0.86), at(0.3, -0.8), [...at(1.06, -0.06), 1], at(0.4, 0.8), at(-0.4, 0.84)], c, 'rgba(48,30,16,0.8)', 0.5);
        stroke(ctx, [at(-1.2, 0.04), at(0, 0.02), at(0.96, -0.04)], 'rgba(48,30,16,0.6)', 0.6);
      }
    });
    within(ctx, pond, () => groundShadow(ctx, -10, 45, 58, 2.6, 0.3));
    // サンショウウオ（同じ めもりで すこし 小さく）
    ctx.save();
    ctx.translate(0, 17);
    ctx.scale(0.88, 0.88);
    paintBlack(ctx, BLACK_POND(), false);
    ctx.restore();
    // えだ（水の 絵の わくから はみださない。右は わくの 外へ つづく）
    const twig = tube([[96, -47, 2.7], [80, -47.4, 2.5], [66, -47.6, 2.3], [48, -48, 2.1], [34, -46, 1.9], [16, -46.4, 1.5], [0, -48.4, 0.9], [-9, -49.6, 0.4]]);
    const side = tube([[56, -47.8, 1.5], [49, -51.2, 1], [44, -53, 0.4]]);
    within(ctx, pond, () => {
      for (const L of [side, twig]) {
        shape(ctx, L.pts, vgrad(ctx, -56, -42, ['#8a6a48', '#5e432c', '#3a281a']), '#2c1d12', 0.5);
        sheen(ctx, L, 0.3, 0.4, '220,190,150', 0.3);
      }
    });
    shape(ctx, pond, null, 'rgba(90,130,132,0.6)', 0.7);
    for (const q of SAC()) paintSac(ctx, q);
    // つけね: ゼリーが えだを くるりと つつむ（ひもで むすんだ ように しない）
    const grip = blob([{ e: [34.4, -46, 6, 4.4] }, { c: [32, -45, 3, 27.6, -42.6, 3.4] }, { c: [37, -45, 3, 41, -42, 3.6] }], { step: 0.6, k: 6 });
    shape(ctx, grip, 'rgba(236,246,241,0.42)', null);
    oval(ctx, 32.6, -48, 1.8, 0.7, 'rgba(255,255,255,0.8)', null, 0, -0.3);
    // 小さな あわ
    for (const [x, y, q] of [[-58, -36, 1.3], [-54, -41, 0.8], [-66, -20, 1]]) disc(ctx, x, y, q, 'rgba(255,255,255,0.4)', 'rgba(255,255,255,0.85)', 0.4);
  },
};

export const SPECIES = { ryukyuLeafTurtle, spottedTurtle, bekkoSalamander, blackSalamander };
export const MARK_POINTS = {
  ryukyuLeafTurtle: [[-97.4, -33], [51, -8.4], [-3.8, -47], [-5.6, -20.4]],
  spottedTurtle: [[17, -10.7], [-87, -15.2], [-28, 19.6], [10, -36]],
  bekkoSalamander: [[-20, -20], [22, 0], [-83, 11], [66, 17]],
  blackSalamander: [[-18, 6], [66, 19], [-85.4, -13.8], [-57, 25.6]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

blackSalamander.alt = { ...eggSacs, marks: [[0, -16, 26], [1, 52, 31], [2, -75.2, 4.9], [3, 20.6, 37]] };
