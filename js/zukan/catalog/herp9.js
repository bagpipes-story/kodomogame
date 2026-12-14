// catalog/herp9.js — はちゅうるい・りょうせいるいの ずかん画（v0.34.0 で 足した 10種: カメ 2・カエル 5・イモリ・サンショウウオ 3）。きまりは catalog/herp.js の 先頭。
// 組み方は OKを もらって いる 近い 種類から（herp4.js の クサガメ・アカミミガメ・ファイアサラマンダー、herp5.js・herp7.js の カエル、
// herp7.js の カミツキガメ・トウキョウサンショウウオ、たんすいの アカハライモリ）。
// その 種類の 体の 比（こうら・くび・あたま・あし・しっぽの 長さ）と すがたは 種類ごとに 決めなおした（色を かえた だけの 絵に しない）。
// とくに カエル 5種は 同じ 型を つかいまわさず、からだの 形と すわり方から かえて いる（ひらたく はりつく・いぼの ある すわり・
// 大きく がっしり・ほそく ひくく あるく・ねこぜ）。
// 真横から（左むき）。からだは blob の ひとつづきの りんかく、むこうがわの あしは 先に こい 色で 描く。口は とじて おだやかに。

import {
  PI, ell, shape, stroke, disc, within, vgrad, lgrad, rgrad, seeded, bbox,
  volume, mEye, blob, chain, resample, sprinkle, snake,
} from '../draw.js';
import { groundShadow, claw, pebbles } from './dino.js';

// ---------- 部品（herp4.js・herp5.js・herp7.js から うつした もの。あちらでは その ファイルだけの 部品なので ここに 同じ ものを おく） ----------

// ふちの ある 太い 線（herp4.js の tube と 同じ）
function tube(ctx, pts, w, fill, edge, ew = 0.35) {
  stroke(ctx, pts, edge, w + ew * 2);
  stroke(ctx, pts, fill, w);
}

// むこうがわの あし（blob の all: true の 形）を こい 色で ぬる（herp4.js の farFill と 同じ）
function farFill(ctx, parts, fill, edge, k = 2.2, step = 0.6) {
  for (const s of blob(parts, { k, step, all: true })) shape(ctx, s, fill, edge, 0.45);
}

// しっぽ・くびの ような ながい 部分を blob の 部品に する（herp4.js の tailParts と 同じ）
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

// ふぞろいな まだら（herp4.js の blotches と 同じ）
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

// 芯に そった 帯の 形（herp4.js の bandShape と 同じ）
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

// カメの こうら（よこから・すこし 上から 見る）。herp4.js の shellModel と 同じ（せつめいは herp4.js）
// sil = false は 形の 式（W・H・hgt）だけ ほしい とき（turnedShell）: 横から 見た りんかくの 表を 作らない（時間が かかる）
function shellModel({ x0, L, base, Wm, Hm, uh = 0.45, p = 2.2, q = 2, e = 0.7, tilt = 14, keels = [], frontLift = 0, rearLift = 0, sil = true }) {
  const th = (tilt * PI) / 180;
  const ct = Math.cos(th);
  const st = Math.sin(th);
  const W = (u) => Wm * Math.max(0, 1 - Math.abs(2 * u - 1) ** p) ** (1 / p);
  const H = (u) => {
    const d = Math.min(1, u < uh ? (uh - u) / uh : (u - uh) / (1 - uh));
    return Hm * Math.max(0, 1 - d ** q) ** (1 / q);
  };
  const knob = (u, at, lo) => {
    for (let i = 0; i < at.length - 1; i++) if (u >= at[i] && u <= at[i + 1]) return lo + (1 - lo) * Math.sin((PI * (u - at[i])) / (at[i + 1] - at[i]));
    return lo;
  };
  const B = (u) => base - frontLift * Math.max(0, 1 - u / 0.3) ** 2 - rearLift * Math.max(0, (u - 0.7) / 0.3) ** 2;
  const hgt = (u, f) => {
    const c = Math.max(0, Math.cos(f));
    let h = H(u) * c ** e;
    for (const k of keels) h += k.h * Math.exp(-(((f - k.f) / k.w) ** 2)) * Math.min(1, H(u) / (Hm * 0.5)) * (k.at ? knob(u, k.at, k.lo ?? 0.5) ** (k.pw ?? 1) : 1);
    return h;
  };
  const P = (u, f) => [x0 + u * L, B(u) - hgt(u, f) * ct + W(u) * Math.sin(f) * st];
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
  if (!sil) return { P, W, H, B, hgt, dens };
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
  const poly = (uvs, n = 6) => dens(uvs, n).map(([u, f]) => P(u, f));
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
  return { P, W, H, B, hgt, fsil, vis, outline, top, bot, poly, seam, dens, x0, L, us };
}

// みずかきの ある あし（herp4.js の webFoot と 同じ）
function webFoot(ctx, wrist, ang, len, n, spread, fill, edge, { flat = 0.42, w = 1.6, web = null, nail = '#2a2418', clawLen = 2.4, lens = null, scal = 0.56, reach = 0.86, webEdge = edge } = {}) {
  const [x, y] = wrist;
  const tips = [];
  for (let i = 0; i < n; i++) {
    const a = ((ang + (i / (n - 1) - 0.5) * spread) * PI) / 180;
    const L = len * (lens ? lens[i] : 1);
    tips.push([x + Math.cos(a) * L, y + Math.sin(a) * L * flat + (1 - Math.abs(Math.cos(a))) * 0.3, a]);
  }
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

// カメの あしの うろこ（あしの 芯 J に そって、よこに ながい うろこの へりを ならべる。上の ふちに 光・下に かげ）。
// （クサガメの「あしの うろこの すじ」を 2だんに した もの。陸を あるく カメは あしの 前の うろこが 大きく 見える）
function legScales(ctx, J, rows, w, seed, { dark = 'rgba(20,14,8,0.42)', light = 'rgba(240,226,200,0.2)' } = {}) {
  const r = seeded(seed);
  for (let k = 0; k < rows; k++) {
    const t = 0.15 + (0.75 * k) / Math.max(1, rows - 1);
    const seg = t < 0.5 ? 0 : 1;
    const tt = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    const a = J[seg];
    const b = J[seg + 1];
    const x = a[0] + (b[0] - a[0]) * tt;
    const y = a[1] + (b[1] - a[1]) * tt;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l;
    const ny = dx / l;
    for (const off of [-0.5, 0.05, 0.6]) {
      const hw = w * (0.32 + r() * 0.08);
      const cx = x + nx * off * w * 0.7 + (r() - 0.5) * 0.6;
      const cy = y + ny * off * w * 0.7 + (r() - 0.5) * 0.6;
      const arc = [[cx - nx * hw, cy - ny * hw], [cx + (dx / l) * hw * 0.55, cy + (dy / l) * hw * 0.55], [cx + nx * hw, cy + ny * hw]];
      stroke(ctx, arc, dark, 0.5);
      stroke(ctx, arc.map(([px, py]) => [px - (dx / l) * 0.5, py - (dy / l) * 0.5]), light, 0.4);
    }
  }
}

// ---------- カエルの 部品（herp5.js・herp7.js から うつした もの） ----------
// あしもとの うすい かげ（herp5.js の shadowAt と 同じ）
const shadowAt = (ctx, x, y, rx, ry) => shape(ctx, ell(x, y, rx, ry, 28), 'rgba(70,58,44,0.14)', null);
// 芯に そった 帯（herp5.js の bandOf と 同じ）
const bandOf = (spine, widths, n = 28) => snake(spine, widths, n).outline;
// ゆび（herp5.js の digits と 同じ。blunt = さきが ほそく なって まるく おわる）
function digits(ctx, base, tips, { w = 1.2, fill, edge, pad = 0, padFill = fill, bend = 0.12, blunt = false, taper = 0.53, bases = null }) {
  if (blunt) {
    const F = tips.map((t, i) => {
      const b = bases ? bases[i] : base;
      const dx = t[0] - b[0];
      const dy = t[1] - b[1];
      return bandOf([b, [b[0] + dx * 0.5 - dy * bend, b[1] + dy * 0.5 + dx * bend * 0.4], t], [w, w * (0.5 + taper * 0.49), w * taper], 14);
    });
    for (const f of F) shape(ctx, f, edge, edge, 0.6);
    for (const f of F) shape(ctx, f, fill, null);
    return;
  }
  for (const t of tips) {
    const dx = t[0] - base[0];
    const dy = t[1] - base[1];
    const mid = [base[0] + dx * 0.5 - dy * bend, base[1] + dy * 0.5 + dx * bend * 0.4];
    tube(ctx, [base, mid, t], w, fill, edge, 0.3);
  }
  for (const t of tips) {
    if (pad) disc(ctx, t[0], t[1], pad, padFill, edge, 0.35);
    else disc(ctx, t[0], t[1], w * 0.62, fill, edge, 0.3);
  }
}
// きゅうばんの ある 手・足（herp5.js の padFoot と 同じ。せつめいは herp5.js）。きゅうばんは ゆびの 先に つく（玉を じめんに ならべない）
function padFoot(ctx, palm, toes, { w = 1.5, fill, edge, padFill = fill, palmFill = fill, ew = 0.32, sole = 0.45, web = 0, webFill = null, shine = 'rgba(255,255,255,0.35)', crease = 'rgba(0,0,0,0.22)' }) {
  const [px, py, pr] = palm;
  let ax = 0;
  let ay = 0;
  for (const [tx, ty] of toes) {
    const L = Math.hypot(tx - px, ty - py);
    ax += (tx - px) / L;
    ay += (ty - py) / L;
  }
  const aL = Math.hypot(ax, ay);
  ax /= aL;
  ay /= aL;
  let qx = -ay;
  let qy = ax;
  const f0 = toes[0];
  const fl = toes[toes.length - 1];
  if ((fl[0] - f0[0]) * qx + (fl[1] - f0[1]) * qy < 0) {
    qx = -qx;
    qy = -qy;
  }
  const mid = (toes.length - 1) / 2;
  const T = toes.map(([tx, ty, r, bend = 0.1], i) => {
    const b = [px + ax * pr * 0.45 + qx * (i - mid) * sole, py + ay * pr * 0.45 + qy * (i - mid) * sole];
    const dx = tx - b[0];
    const dy = ty - b[1];
    const L = Math.hypot(dx, dy);
    const ux = dx / L;
    const uy = dy / L;
    const s = ux > 0 ? -1 : 1;
    const nx = -uy * s;
    const ny = ux * s;
    const k = [b[0] + dx * 0.52 + nx * bend * L, b[1] + dy * 0.52 + ny * bend * L];
    const len = Math.hypot(k[0] - b[0], k[1] - b[1]) + Math.hypot(tx - k[0], ty - k[1]);
    const N = 14;
    const ws = [];
    for (let j = 0; j < N; j++) {
      const d = (j / (N - 1)) * len;
      const toTip = len - d;
      const base = w * (1 - 0.15 * Math.min(1, d / Math.max(0.1, len - r * 1.7)));
      const t = Math.max(0, Math.min(1, (r * 1.7 - toTip) / (r * 1.1)));
      ws.push(base + (r * 1.5 - base) * t * t * (3 - 2 * t));
    }
    const band = bandOf([b, k, [tx, ty]], ws, 24);
    const kx = (tx - b[0]) / L;
    const ky = (ty - b[1]) / L;
    const cr = [[k[0] - ky * w * 0.42, k[1] + kx * w * 0.42], [k[0] + ky * w * 0.42, k[1] - kx * w * 0.42]];
    return { b, k, band, cr, tx, ty, r, ang: Math.atan2(dy, dx) };
  });
  if (web > 0) {
    const pts = [[px, py]];
    T.forEach((f, i) => {
      pts.push([f.b[0] + (f.k[0] - f.b[0]) * web * 1.6, f.b[1] + (f.k[1] - f.b[1]) * web * 1.6]);
      const n = T[i + 1];
      if (!n) return;
      const a = [f.b[0] + (f.k[0] - f.b[0]) * web, f.b[1] + (f.k[1] - f.b[1]) * web];
      const c = [n.b[0] + (n.k[0] - n.b[0]) * web, n.b[1] + (n.k[1] - n.b[1]) * web];
      pts.push([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]);
    });
    shape(ctx, pts, webFill ?? fill, edge, 0.3);
  }
  const pad = (f, grow, color) => {
    ctx.beginPath();
    ctx.ellipse(f.tx, f.ty, f.r + grow, f.r * 0.88 + grow, f.ang, 0, PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  for (const f of T) shape(ctx, f.band, edge, edge, ew * 2);
  for (const f of T) pad(f, ew, edge);
  for (const f of T) shape(ctx, f.band, fill, null);
  disc(ctx, px, py, pr, palmFill);
  for (const f of T) pad(f, 0, padFill);
  for (const f of T) stroke(ctx, f.cr, crease, 0.28);
  for (const f of T) disc(ctx, f.tx - f.r * 0.25, f.ty - f.r * 0.32, f.r * 0.34, shine);
}
// ふぞろいな まだらの 形（herp5.js の patch と 同じ）
function patch(cx, cy, rx, ry, rot, rnd, n = 9, amp = 0.3) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + rnd() * 0.3;
    const k = 1 + (rnd() - 0.5) * 2 * amp;
    const x = Math.cos(a) * rx * k;
    const y = Math.sin(a) * ry * k;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}
// あしの しま（herp5.js の crossBands と 同じ）
function crossBands(ctx, clip, segs, color, seed) {
  const rnd = seeded(seed);
  within(ctx, clip, () => {
    for (const [a, b, ts, w, ra, rb] of segs) {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const ang = Math.atan2(dy, dx) + PI / 2;
      for (const t of ts) {
        const x = a[0] + dx * t;
        const y = a[1] + dy * t;
        const tw = w * (0.75 + rnd() * 0.5);
        shape(ctx, patch(x, y, (ra + (rb - ra) * t) * (1 + rnd() * 0.15), tw * (0.42 + rnd() * 0.22), ang + (rnd() - 0.5) * 0.35, rnd, 12, 0.12), color, null);
      }
    }
  });
}
// みずかきの ある 足（ヤマアカガエルの 足と 同じ 作り）: ゆびは ながく 先が とがって おわり、みずかきは ゆびの なかほどまで（ゆびの あいだで くぼむ）
function webbedToes(ctx, foot, toes, { reach = 0.62, notch = 0.4, w = 1.1, fill, edge, webFill, webEdge, taper = 0.26 }) {
  const web = [foot];
  toes.forEach((t, i) => {
    web.push([foot[0] + (t[0] - foot[0]) * reach, foot[1] + (t[1] - foot[1]) * reach]);
    const n = toes[i + 1];
    if (n) web.push([foot[0] + ((t[0] + n[0]) / 2 - foot[0]) * notch, foot[1] + ((t[1] + n[1]) / 2 - foot[1]) * notch]);
  });
  shape(ctx, web, webFill, webEdge, 0.35);
  digits(ctx, foot, toes, { w, fill, edge, bend: 0.03, blunt: true, taper });
}

// ---------- イモリ・サンショウウオの 部品（herp4.js から うつした もの） ----------
// ほそい ゆび（herp4.js の thinToes と 同じ。taper = ゆびの 先の はば、shine = ゆびの 先の つや）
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

// イモリ・サンショウウオの ぬれた つや（v0.34.0 の 見なおし。名前を かくした 絵の テストで、つやの ない はだは トカゲに 見えた）:
// せなかに そった ほそい 光の すじと、あたま・わきの みじかい 光（からだの まるみに そわせる。だえんの 点に すると はがれた ペンキに 見えた）。
// line = 光の すじの 点、glints = みじかい 光の 線の 点の ならび
function wetShine(ctx, body, line, glints, a = 1) {
  within(ctx, body, () => {
    stroke(ctx, line, `rgba(255,255,255,${0.13 * a})`, 2.8);
    stroke(ctx, line, `rgba(255,255,255,${0.5 * a})`, 0.55);
    for (const g of glints) {
      stroke(ctx, g, `rgba(255,255,255,${0.16 * a})`, 1.6);
      stroke(ctx, g, `rgba(255,255,255,${0.55 * a})`, 0.5);
    }
  });
}
// 水たまりと 水の わ（イモリ・サンショウウオが ぬれた ところに いると わかる ように。v0.34.0 の 見なおし）。
// x0〜x1 = 水の はば、y = 水の 面の 高さ、rings = 手・足の まわりの 水の わ [x, y, はんけい]
function puddle(ctx, x0, x1, y, h, rings, seed) {
  const r = seeded(seed);
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const x = x0 + (x1 - x0) * t;
    pts.push([x, y - h * 0.5 * Math.sin(PI * t) ** 0.5 * (0.9 + r() * 0.2)]);
  }
  for (let i = 20; i >= 0; i--) {
    const t = i / 20;
    pts.push([x0 + (x1 - x0) * t, y + h * 0.5 * Math.sin(PI * t) ** 0.5 * (0.9 + r() * 0.2)]);
  }
  shape(ctx, pts, lgrad(ctx, 0, y - h / 2, 0, y + h / 2, ['rgba(170,204,220,0.55)', 'rgba(130,174,198,0.5)']), 'rgba(110,150,170,0.45)', 0.4);
  within(ctx, pts, () => {
    // 水の 面の 光（よこに ながい すじ）
    for (let i = 0; i < 5; i++) {
      const xa = x0 + (x1 - x0) * (0.05 + r() * 0.8);
      const ya = y - h * 0.3 + r() * h * 0.6;
      stroke(ctx, [[xa, ya], [xa + 6 + r() * 10, ya + 0.1]], 'rgba(255,255,255,0.5)', 0.45);
    }
    // 手・足の まわりの 水の わ（ひらたい だえん。2重）
    for (const [x, yy, rr] of rings) {
      for (const k of [1, 1.6]) shape(ctx, ell(x, yy, rr * k, rr * k * 0.26, 24), null, `rgba(255,255,255,${k > 1 ? 0.35 : 0.6})`, 0.4);
    }
  });
}
// ---------- セマルハコガメ（よこから・左むき・すこし 上から 見て、もりの じめんを あるく） ----------
// 資料の 数字: こうら 11〜17cm。こうらは とても 高い まるい ドーム（高さは 長さの 半分 ちかく。クサガメ・アカミミガメより ずっと 高い）で、
// まんなかが いちばん もりあがる。ふちは なめらか（ぎざぎざに しない）。色は こい くりいろ〜あかっぽい ちゃいろで、
// 板ごとに 成長の 中心が すこし あかるい こはくいろ、それを かこむ ほそい 年輪の すじ、板の さかいは こい
// （やえやまの ものには 大きな あかるい まだらが ある ことも あるが、絵に すると めいさいがらや パンの こげめに 見えた）。
// せなかの まんなかの すじ（キール）に そって あかるい クリームいろの きいろい すじ が 1本。
// あたまは 中くらいで なめらか: 上は はいいろ〜うすい みどり、目の うしろから あたまの よこを とおって くびへ あざやかな きいろい すじ。
// あごと のどは きいろっぽい。くちばしは すこし かぎ。あしは はいいろっぽい ちゃいろで うろこが あり、がっしりして つめが ある（みずかきは すこし）。
// しっぽは みじかい。おなかの こうら（ちょうつがいで とじる）は よこからは ほとんど 見えないので、ふちの 下に ほそく のぞかせる だけ
// こうらの 形（あるく 絵と とじた 絵で 同じ。高さ Hm は 長さ L の 4わり、ふちの 下の おなかの こうらを 入れて 半分 ちかく）。
// 上から 見る 角度は 28度（真横に ちかいと せなかの きいろい すじが りんかくに かさなって ふちの 光に 見えた）
const BOX_SHELL = { L: 100, Wm: 34, Hm: 38, uh: 0.5, p: 2.2, q: 1.8, e: 0.9, tilt: 28, keels: [{ f: 0, w: 0.09, h: 1.4 }] };
const BOX = (() => {
  const G = 30;
  const S = shellModel({ ...BOX_SHELL, x0: -42, base: 11, frontLift: 3, rearLift: 2.4 });
  // あし（てまえの まえあしは 前へ ふみだし、うしろあしは うしろへ けりだす。むこうの あしは その ぎゃく）
  const nearF = [[-29, 14, 7.6], [-38, 22, 6], [-41.6, 28.2, 4.6]];
  const farF = [[-21, 13, 6.4], [-19, 20.6, 5], [-22, 27, 3.8]];
  const nearH = [[39, 15, 8.6], [46.6, 22, 6.4], [49.6, 28.2, 4.8]];
  const farH = [[32, 14, 7.2], [28, 21, 5.4], [25.4, 27, 4.2]];
  return {
    G, S, nearF, farF, nearH, farH,
    plates: { fV: 0.34, fM: 1.3, vU: [0.04, 0.22, 0.41, 0.6, 0.78, 0.96], cU: [0.05, 0.28, 0.5, 0.72, 0.95], mU: Array.from({ length: 13 }, (_, i) => 0.02 + (0.96 * i) / 12) },
    skin: [
      { e: [8, 14, 44, 10] }, // こうらの 中の からだ（見えない）
      // くび（こうらの 前の 下から 前へ すこし 上へ。みじかく 太く、たるんだ ひふ）。あごの すぐ うしろで すこし ほそく する
      // （くびと あたまが 同じ 太さだと、ヘビや ウナギの ように 見えた。ほそく ながい くびは、こうらから ヘビが 顔を 出した ように 見えた）
      ...tailParts([[-34, 14], [-44, 9.8], [-52, 5], [-57.4, 1.2]], [17, 14.6, 12.6, 11.4], { n: 9, k0: 5, k1: 0.6 }),
      { e: [-65.2, -0.8, 8.8, 6.4, -0.06], k: 2.4 }, // あたま（くびより すこし ふかい。上は なだらか）
      { e: [-71.6, -0.2, 4.8, 4.4, -0.02], k: 2.4 }, // はなさき（みじかい）
      { e: [-66.4, 3.6, 8, 3.8, -0.03], k: 1.6 }, // あご（うしろの かどが くびの 下に すこし 出る）
      // うわくちばしの 先（ほんの すこし 下へ かぎに まがる）
      { p: [[-74.2, -1.2], [-76.6, 0.2], [-77.2, 2.6], [-76.4, 4.2], [-75.2, 4], [-74.2, 3]], k: 1 },
      ...chain(nearF, 3),
      { e: [-43.4, 29.4, 5.2, 2.2, 0], k: 2 }, // まえあしの 足の うら
      ...chain(nearH, 3.4),
      { e: [51, 29.4, 5.4, 2.2, 0], k: 2 },
      // しっぽ（みじかく、こうらの うしろの 下から 下うしろへ。先は とがる）。もも とは はなして、あいだに くぼみを のこす
      // （ながい しっぽを 上うしろへ むけ、ももと ひとつづきに すると、ひれや とげに 見えた）
      ...tailParts([[54.8, 16.2], [57, 19.2], [58.5, 22], [59.4, 24.4]], [6.4, 4.4, 2, 0.4], { n: 9, k0: 1, k1: 0.4 }),
    ],
    far: [...chain(farF, 2.6), { e: [-23.4, 28.2, 4.2, 2, 0], k: 2 }, ...chain(farH, 3), { e: [24.4, 28.2, 4.6, 2, 0], k: 2 }],
  };
})();

// セマルハコガメの こうら（あるく 絵と とじた 絵で 同じ ぬり方）。S = こうらの 形、P = 板の ならび。
// rim は とじた 絵だけ: 前の 口の まわりも つづく ふちの 板の 列（makeBoxClosed で 作る）。その ときは u ごとの ふちの 板を 描かない
function boxShell(ctx, S, P, edge, seed, { keel0 = 0.05, rim = null } = {}) {
  const { fV, fM, vU, cU, mU } = P;
  const sh = S.outline;
  // 地の 色は こい くりいろ〜あかっぽい ちゃいろ（上の ほうが すこし あかるい）
  shape(ctx, sh, lgrad(ctx, -20, -30, 30, 26, ['#74402a', '#5e341c', '#452612', '#2c170a']), null);
  within(ctx, sh, () => {
    // 板ごとの もよう: 板の まんなかより すこし 上うしろに あかるい こはくいろの ところ（成長の 中心）が あり、
    // そこを かこんで 板の 形に そった ほそい 年輪の すじが かさなる（ほんものの カメの 板の 見え方）。
    // 大きな オレンジの まだらに すると、めいさいがらや パンの こげめに 見えた ので、あかるさは 板の 中で だんだんに かえる だけ。
    // 年輪は 中心へ むかって すこし かたよる（同じ まんなかの わを かさねると、まとや スタンプに 見える）
    let sd = seed;
    const loop = (u0, u1, f0, f1, s, du, df, r) => {
      const hu = (u1 - u0) / 2;
      const hf = (f1 - f0) / 2;
      const cu = (u0 + u1) / 2 + du * hu * (1 - s);
      const cf = (f0 + f1) / 2 + df * hf * (1 - s);
      const pts = [];
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * PI * 2;
        const c = Math.cos(a);
        const sn = Math.sin(a);
        const j = 1 + (r() - 0.5) * 0.08;
        pts.push([cu + hu * s * Math.sign(c) * Math.abs(c) ** 0.62 * j, cf + hf * s * Math.sign(sn) * Math.abs(sn) ** 0.62 * j]);
      }
      return pts;
    };
    // 見えない うらがわの 点は ふちに よせる（よせないと、こうらの むこうの 板が てまえに おりかえして 見えた）
    const poly = (pts) => S.poly(S.fsil ? pts.map(([u, f]) => [u, Math.max(f, S.fsil(u))]) : pts, 2);
    const AREOLA = [[0.9, [146, 78, 38, 0.2]], [0.7, [164, 94, 46, 0.22]], [0.5, [184, 116, 58, 0.24]], [0.3, [200, 136, 74, 0.26]]];
    const scute = (u0, u1, f0, f1, du, df, { fills = AREOLA, rings = [0.88, 0.74, 0.6, 0.46] } = {}) => {
      const r = seeded(sd++);
      // 板ごとに 中心の いちと あかるさを すこし かえる（同じ 形が ならぶと、まどや シールの 列に 見える）
      const du2 = du + (r() - 0.5) * 0.3;
      const df2 = df + (r() - 0.5) * 0.24;
      const k = 0.75 + r() * 0.4;
      for (const [s, [cr, cg, cb, a]] of fills) shape(ctx, poly(loop(u0, u1, f0, f1, s, du2, df2, r)), `rgba(${cr},${cg},${cb},${(a * k).toFixed(3)})`, null);
      for (const s of rings) {
        const pts = loop(u0, u1, f0, f1, s, du2, df2, r);
        S.seam(ctx, [...pts, pts[0]], 'rgba(30,14,6,0.3)', 0.38, 2);
      }
    };
    // よこの 板（てまえ・むこう）。中心は 上うしろ（せなかの すじの がわ）
    for (let i = 0; i < 4; i++) {
      scute(cU[i] + 0.01, cU[i + 1] - 0.01, fV + 0.03, fM - 0.03, 0.3, -0.35);
      scute(cU[i] + 0.01, cU[i + 1] - 0.01, -fM + 0.03, -fV - 0.03, 0.3, 0.35);
    }
    // せなかの 板（中心は まんなか。あかるさは ひかえめ にして、きいろい すじが うきでる ように）
    for (let i = 0; i < 5; i++) scute(vU[i] + 0.01, vU[i + 1] - 0.01, -fV + 0.03, fV - 0.03, 0.25, 0, { fills: AREOLA.slice(0, 2), rings: [0.84, 0.66] });
    // ふちの 板（中心は 下の ふち よりに。ほそいので わは 2本）
    if (!rim) for (let i = 0; i < 12; i++) scute(mU[i] + 0.004, mU[i + 1] - 0.004, fM + 0.02, PI / 2, 0, 0.8, { fills: AREOLA.slice(0, 2), rings: [0.7] });
    // 板の さかい（こい 線）。さかいの きわは こい（ふとく うすい かげを 先に 引き、その 上に ほそい 線）
    const line = 'rgba(22,12,6,0.85)';
    const fs = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
    const fv0 = rim ? rim.fvStart : 0.03;
    const seams = (col, w, wm) => {
      // ながい 線は 点を 先に こまかく とって あるので、あいだを さらに こまかく しない（n = 2。描く 時間を へらす）
      for (const f of [fV, -fV]) S.seam(ctx, fs(30).map((t) => [fv0 + t * (0.97 - fv0), f]), col, w, 2);
      if (!rim) for (const f of [fM, -fM]) S.seam(ctx, fs(30).map((t) => [0.03 + t * 0.94, f]), col, w, 2);
      for (const u of vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.012, 0], [u, fV]], col, w);
      for (const u of cU.slice(1, -1)) {
        S.seam(ctx, [[u, fV], [u - 0.02, rim ? PI / 2 : fM]], col, w);
        S.seam(ctx, [[u, -fV], [u - 0.02, rim ? -PI / 2 : -fM]], col, w);
      }
      if (!rim) for (const u of mU.slice(1, -1)) S.seam(ctx, [[u, fM], [u, PI / 2]], col, wm);
    };
    seams('rgba(26,12,4,0.26)', 2.6, 1.8);
    seams(line, 0.7, 0.55);
    if (rim) boxRim(ctx, S, rim, line);
    // せなかの まんなかの きいろい すじ（キールの 上。はば 2.6 くらいの 面に して、ちいさな 絵でも 見える ように する）
    // すじの ふちは ぼかさず、下に こい かげ（もりあがりの きわ）
    const keel = fs(40).map((t) => [keel0 + t * (0.95 - keel0), 0]);
    S.seam(ctx, keel.map(([u, f]) => [u, f + 0.07]), 'rgba(24,12,4,0.5)', 3.4, 2);
    S.seam(ctx, keel, '#ecc852', 2.6, 2);
    S.seam(ctx, keel.map(([u, f]) => [u, f - 0.03]), 'rgba(255,244,200,0.55)', 0.9, 2);
  });
  volume(ctx, sh, { dark: 0.26, wide: 5, light: 0.05 });
  shape(ctx, sh, null, edge, 0.6);
}

// とじた 絵の ふちの 板の 列（前の 口の まわりも ぐるりと つづく 太い へり）。よこの 板の 下の はしと 板の さかいの 線を おおって 描く
function boxRim(ctx, S, R, line) {
  // ふちの 板の 列は 1まいめの ふちの 板と 同じ こい ちゃいろ
  shape(ctx, S.poly(R.band, 2), 'rgba(64,34,16,0.92)', null);
  for (const { pts, alpha, ring } of R.lights) {
    shape(ctx, pts, `rgba(168,98,50,${alpha.toFixed(3)})`, null);
    if (ring) stroke(ctx, [...pts, pts[0]], 'rgba(30,14,6,0.3)', 0.38);
  }
  for (const run of R.lip) stroke(ctx, run, 'rgba(236,196,140,0.26)', 0.9);
  // ふちの 列の 内がわの さかい と、板の さかい（ふちに 直角に わたる）
  for (const pts of R.seams) stroke(ctx, pts, 'rgba(22,12,6,0.7)', 0.6);
  for (const sg of [1, -1]) {
    S.seam(ctx, R.inner.map(([u, f]) => [u, f * sg]), line, 0.7, 3);
    // 1番目の せなかの 板と よこの 板の さかい（ふちから 上へ うしろへ）
    for (const [a, b] of R.front) S.seam(ctx, [[a[0], a[1] * sg], [b[0], b[1] * sg]], line, 0.7);
  }
}

const boxTurtle = {
  group: 'pondTurtle', level: 2, similar: ['reevesTurtle', 'redEaredSlider'],
  box: [-79, -30, 68, 31],
  draw(ctx) {
    const T = BOX;
    const S = T.S;
    const edge = '#1c120a';
    const skin = '#75674f';
    const farC = '#463c2c';
    const nail = '#2a2016';
    groundShadow(ctx, -54, 64, T.G + 0.2);
    // むこうがわの 足（こい 色。つめは しっかり、みずかきは ほとんど ない）と あし
    webFoot(ctx, [-24.6, 28.2], 194, 6.4, 5, 60, farC, edge, { w: 1.6, clawLen: 2.4, nail });
    webFoot(ctx, [22.6, 28.2], 192, 6.4, 4, 50, farC, edge, { w: 1.7, clawLen: 2.2, nail });
    farFill(ctx, T.far, farC, edge, 2.6);
    // おなかの こうら（こい ちゃいろ〜くろ。ふちは きいろ）: こうらの ふちの すぐ 下に ほそく のぞく
    const plas = [[-30, 19.6], [-14, 21.4], [4, 22.2], [22, 21.8], [36, 20], [36.6, 22.6], [22, 24.6], [4, 25], [-14, 24.4], [-29.4, 22.6]];
    shape(ctx, plas, vgrad(ctx, 19, 25, ['#2e2014', '#3a2a1a']), edge, 0.5);
    stroke(ctx, [[-29, 22.4], [-14, 24.1], [4, 24.7], [22, 24.3], [36, 22.4]], '#d8b850', 1.1);
    // てまえの 足（まえ 5本・うしろ 4本の つめ。ゆびは みじかく がっしり）
    webFoot(ctx, [-45.4, 29.2], 186, 8.6, 5, 70, skin, edge, { w: 2, clawLen: 2.8, flat: 0.5, nail, web: 'rgba(110,98,76,0.9)', scal: 0.42, reach: 0.6 });
    webFoot(ctx, [52.6, 29.2], 352, 8.4, 4, 60, skin, edge, { w: 2.1, clawLen: 2.6, flat: 0.5, nail, web: 'rgba(110,98,76,0.9)', scal: 0.42, reach: 0.6 });
    // ひふ（くび・あたま・あし・しっぽ を ひとつづきに）
    const body = blob(T.skin, { k: 4, step: 0.7 });
    shape(ctx, body, vgrad(ctx, -8, 30, ['#7e705a', skin, '#5a4e3a']), null);
    within(ctx, body, () => {
      // あたまの 上は はいいろっぽい うすい みどり（目の 上まで）
      shape(ctx, [[-79, -4], [-73, -5.6], [-67, -7.4], [-59, -6.6], [-52, -3], [-47, 1], [-42, 5.6], [-37, 4], [-48, -8], [-79, -10]], 'rgba(150,150,104,0.75)', null);
      // あごと のどは きいろっぽい（口の 線より 下。くびの 下がわへ つづく）
      shape(ctx, [[-79, 3.6], [-73, 3.7], [-67, 3.9], [-61, 4.6], [-56, 6], [-49, 9.6], [-42.6, 13.4], [-38, 16.2], [-36, 17.4], [-42, 19], [-58, 14], [-81, 10]], 'rgba(222,196,104,0.82)', null);
      // 目の うしろから くびへ のびる あざやかな きいろい すじ（ふとい 面。ふちは すこし こい）
      const st = bandShape([[-67.6, -3.2], [-62.4, -2.2], [-57, 0], [-51.4, 3.2], [-45.6, 6.6], [-40, 10]], [1.8, 3, 3.1, 3.2, 3, 2.4], { n: 26, wob: 0.18, seed: 9101 });
      shape(ctx, st, null, 'rgba(40,30,10,0.5)', 0.9);
      shape(ctx, st, lgrad(ctx, -67, -4, -40, 10, ['#f6dc50', '#f0cf3c', '#e2bc34']), null);
      // くびの つけねの たるんだ ひふの しわ（こうらの ふちの 前。ふぞろいな 長さで 2〜3本）
      for (const [x, y0, y1, bend] of [[-43.4, 5.6, 15.4, 0.9], [-46.8, 4, 12.6, 1.1], [-50.6, 3.6, 9.4, 0.7]]) {
        const fold = [[x, y0], [x - bend, (y0 + y1) / 2], [x + 0.2, y1]];
        stroke(ctx, fold, 'rgba(30,22,10,0.42)', 0.6);
        stroke(ctx, fold.map(([fx, fy]) => [fx - 0.7, fy]), 'rgba(240,226,190,0.22)', 0.5);
      }
      // あしの うろこ（まえあしの 前は 大きな うろこ）
      legScales(ctx, T.nearF, 4, 7, 9102);
      legScales(ctx, T.nearH, 4, 7.6, 9103);
    });
    pebbles(ctx, body, 9104, { dens: 70, r: 0.45, light: 'rgba(240,230,200,0.16)', dark: 'rgba(24,16,8,0.2)' });
    volume(ctx, body, { dark: 0.2, wide: 3, light: 0.1 });
    shape(ctx, body, null, edge, 0.55);
    // 口（とじて おだやか。まっすぐ よこに）・くちばしの 先（ほんの すこし かぎ）・はなの あな・目
    stroke(ctx, [[-75.4, 3.3], [-73, 3.3], [-69, 3.4], [-65, 3.5], [-60.6, 3.7]], 'rgba(20,14,6,0.85)', 0.65);
    stroke(ctx, [[-76, -1.2], [-76.6, 0.6], [-76.4, 2.4]], 'rgba(240,226,180,0.4)', 0.6);
    disc(ctx, -74.8, -1.8, 0.55, '#16100a');
    mEye(ctx, -69.6, -3.4, 2.4, { iris: '#a89040', pupil: 'round', pr: 0.5, ring: 'rgba(20,14,6,0.9)' });
    stroke(ctx, [[-71.6, -5.5], [-69.6, -6.3], [-67.6, -5.6]], 'rgba(20,14,6,0.4)', 0.5);
    // こうら
    boxShell(ctx, S, T.plates, edge, 9110);
  },
};

// 2まいめ: あたま・あし・しっぽを ひっこめて、おなかの こうらを はこの ように とじた ところ（1まいめと 同じ カメが 中に ひっこんだ すがた）。
// 真横からだと おなかの こうらは ふちの 下の ほそい 帯に しか 見えず、とじて いる ことが わからなかった（パンや まんじゅうにも 見えた）。
// そこで こうらを ななめ 前から 見る（あたまの がわを こちらへ 40度 まわし、13度 上から。62度 まで まわすと 前の 面ばかりに なり、
// ふたの きいろい へりが 絵の りんかくに なって ぼうしの つばに 見えた）。こうらの 色・板の ならび・せなかの きいろい すじは 1まいめと 同じ。
// ふた（おなかの こうらの 前の 部分）は こい 色に きいろい へり、下の はしに ちょうつがいの みぞ。こうらの ふちの 板の 列は 前の 口の
// まわりも ぐるりと つづき、ふたの すぐ 外がわに ぴったり かぶさる（ふたと その きいろい へりは ふちの 内がわに おさまる）。
// 名前を かくした 絵の テストで: ふたを 高く 大きく して 前を ほぼ たての 面に すると、こうらの 前を 切りおとした パン・ヘルメット・
// ロールケーキに 見えた。ふたは ドームの 下の ほうだけに して、前の 上は まるい ドームの まま ふたの 上へ かぶさる ように した。
// それでも なにも 出て いない こうらだけでは、2回の テストとも ヘルメット・ぼうしに 見えた ので、ふたを すこし あけて、すきまから
// 1まいめと 同じ あたま（目・きいろい すじ）が のぞく ところに した（ふたと ちょうつがいは そのまま 見える。makeBoxClosed の PEEK）

// こうらを ななめ 前から 見る 形。shellModel と 同じ 形の こうらを、たての じくの まわりに yaw だけ まわして（あたまの がわを こちらへ）、
// tilt だけ 上から 見る。cut(u) は 前の 口の 高さ: こうらの ドームの 形は そのままで、前の 下の かどを この 高さで 切りとる
// （ドームごと もち上げると、こうらの 前が そりかえって 見えた）。板の もようを boxShell で そのまま 描ける ように、
// shellModel と 同じ もの（P・vis・outline・poly・seam）を かえす（poly は 見えない うらがわの 点を 見える はしに よせる）
function turnedShell({ cx, base, yaw, tilt, cut, ...shp }) {
  const S0 = shellModel({ ...shp, x0: 0, base: 0, tilt: 0, sil: false });
  const cw = Math.cos(yaw);
  const sw = Math.sin(yaw);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  // u ごとに 切りとった あとの ふちの f（fc）。ドームの 高さが 口の 高さより ひくい 前の はし（u < u0）は こうらが ない
  const fcut = (u) => {
    const z = cut(u);
    if (S0.hgt(u, PI / 2) >= z) return PI / 2;
    if (S0.hgt(u, 0) <= z) return 0;
    let a = 0;
    let b = PI / 2;
    for (let k = 0; k < 16; k++) {
      const m = (a + b) / 2;
      if (S0.hgt(u, m) > z) a = m;
      else b = m;
    }
    return (a + b) / 2;
  };
  let u0 = 0;
  while (u0 < 0.3 && fcut(u0) === 0) u0 += 0.0025;
  const FC = Array.from({ length: 201 }, (_, i) => fcut(u0 + ((1 - u0) * i) / 200));
  // こうらの 上の 点（X = 前うしろ・Y = よこ（てまえが +）・Z = 高さ）と、それを 絵の 上に うつす 式。u は u0〜1 に のばして つかう
  const P3 = (u, f) => {
    const ue = u0 + (1 - u0) * Math.max(0, Math.min(1, u));
    const x = Math.max(0, Math.min(1, u)) * 200;
    const i = Math.min(199, Math.floor(x));
    const ph = f * ((FC[i] + (FC[i + 1] - FC[i]) * (x - i)) / (PI / 2));
    return [(ue - 0.5) * shp.L, S0.W(ue) * Math.sin(ph), S0.hgt(ue, ph)];
  };
  const proj = ([X, Y, Z]) => [cx + cw * X + sw * Y, base - Z * ct + (cw * Y - sw * X) * st];
  // u ごとに 見える f の はんい（lo〜hi）を 先に しらべて おく。こうらの 上の 点を 先に あみの 目に して おき、
  // 面の むきは となりの 目との さで 出す（点ごとに 4回 計算しなおすと、はじめて 描く ときに 時間が かかった）
  const NT = 100;
  const NF = 60;
  const grid = [];
  for (let i = 0; i <= NT; i++) {
    const u = Math.min(0.998, Math.max(0.002, i / NT));
    const row = [];
    for (let k = 0; k <= NF; k++) row.push(P3(u, -PI / 2 + (PI * k) / NF));
    grid.push(row);
  }
  // 面が こちらを むいて いるか（面の そとむきの むきと 見る むきの 内積が 正）
  const facing = (i, k) => {
    const a = grid[Math.min(NT, i + 1)][k];
    const b = grid[Math.max(0, i - 1)][k];
    const c = grid[i][Math.min(NF, k + 1)];
    const d = grid[i][Math.max(0, k - 1)];
    const du = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const df = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    const n = [du[1] * df[2] - du[2] * df[1], du[2] * df[0] - du[0] * df[2], du[0] * df[1] - du[1] * df[0]];
    return ct * (cw * n[1] - sw * n[0]) + st * n[2];
  };
  const lo = [];
  const hi = [];
  const seen = [];
  for (let i = 0; i <= NT; i++) {
    let fa = null;
    let fb = null;
    for (let k = 0; k <= NF; k++) {
      const f = -PI / 2 + (PI * k) / NF;
      if (facing(i, k) > 0) {
        if (fa === null) fa = f;
        fb = f;
      }
    }
    seen.push(fa !== null);
    lo.push(fa ?? lo[i - 1] ?? 0);
    hi.push(fb ?? hi[i - 1] ?? 0);
  }
  const at = (tab, u) => {
    const x = Math.max(0, Math.min(1, u)) * NT;
    const i = Math.min(NT - 1, Math.floor(x));
    return tab[i] + (tab[i + 1] - tab[i]) * (x - i);
  };
  const P = (u, f) => proj(P3(u, f));
  const vis = (u, f) => f >= at(lo, u) - 0.03 && f <= at(hi, u) + 0.03;
  // うしろの はしが むこうを むいて 見えない ときは、見える いちばん うしろ（uEnd）で りんかくを とじる
  // （u = 1 まで のばすと、見えない うしろの はしへ りんかくが くいこんだ）
  let iEnd = NT;
  while (iEnd > 1 && !seen[iEnd]) iEnd--;
  const uEnd = iEnd / NT;
  const NU = 64;
  const us = [];
  for (let i = 0; i <= NU; i++) us.push((uEnd * (1 - Math.cos((PI * i) / NU))) / 2);
  const top = us.map((u) => P(u, at(lo, u)));
  const bot = us.map((u) => P(u, at(hi, u)));
  const outline = [...top, ...bot.slice(1, -1).reverse()];
  const { dens } = S0;
  const poly = (uvs, n = 6) => dens(uvs, n).map(([u, f]) => P(u, Math.max(at(lo, u), Math.min(at(hi, u), f))));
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
  return { P, P3, proj, vis, outline, poly, seam, u0, S0, uEnd };
}

// とじた こうらの 形（ななめ 前から 見る 計算は すこし 時間が かかるので、2まいめを はじめて 描く ときに 1回だけ 作る。
// クイズなどで ずかんを 読みこむ だけの ときは 作らない）
let boxClosed = null;
function makeBoxClosed() {
  const L = BOX_SHELL.L;
  const zG = -3; // じめん（おなかの こうらの そこ。こうらの よこの ふちは 高さ 0）
  // ちょうつがい（おなかの こうらの ここより 前が ふた）と、ふたが もちあがる 角度。ふたを 30度 しか あげないと、ななめ 前からは
  // ふたが ほとんど 横から 見えて、こうらの 下の ほそい くさびに なった（ぼうしの つばに 見えた）。55度で ちょうつがいを うしろ（0.3）に
  // おくと ふたが ドームの てっぺん ちかくまで とどき、前が 切りおとした 面に 見えた。50度・0.25 で ふたは ドームの 下 半分ほど
  const uH = 0.25;
  const A = (50 * PI) / 180;
  const sinA = Math.sin(A);
  const cosA = Math.cos(A);
  const lidZ = (ue) => zG + ((uH - ue) * L * sinA) / cosA;
  // ななめ 上から 見る 1まいめは まるく 高く 見えるので、ひくい 目の 高さから 見る この 絵では こうらを すこし 高く する
  // （同じ 高さだと 長い パンの 形に 見えた）
  const S = turnedShell({ ...BOX_SHELL, Hm: 44, cx: 0, base: 14, yaw: (40 * PI) / 180, tilt: (13 * PI) / 180, cut: (ue) => Math.max(0, lidZ(ue)) });
  const { S0, u0 } = S;
  const ueOf = (u) => u0 + (1 - u0) * u; // こうらの u（0〜1）から ほんとうの 前うしろの いちへ
  const back = (ue) => (ue - u0) / (1 - u0); // その ぎゃく
  const uS = uH - (3 * cosA) / (L * sinA); // ふたの 面が こうらの よこの ふち（高さ 0）に なる ところ
  const dist3 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

  // ---- こうらの ふちの 板の 列（前の 口の まわりも ぐるりと つづく 帯）----
  // u ごとに 板を 切る 1まいめの やり方では、前の 口の まわりで ふちの 列が はなの 先へ むかって 細く なって 消え、
  // 板の さかいの 線が みな 前の 1点に あつまって ヘルメットの ぬいめに 見えた。そこで ふちの 列は「ふちからの きょり」で きめる:
  // よこでは 1まいめと 同じ f = fM の 線まで、前の 口の まわりでは ふたの 面から rimW の 高さまで（2つを なめらかに つなぐ）
  const { fM } = BOX.plates;
  const rimW = 6.4;
  const rimR = (u, f) => {
    const Z = S.P3(u, f)[2];
    const ue = ueOf(u);
    const zs = Z / Math.max(0.5, S0.hgt(ue, fM));
    const zf = ((Z - lidZ(ue)) * cosA) / rimW;
    return zs <= 0 || zf <= 0 ? 0 : (zs ** -4 + zf ** -4) ** -0.25;
  };
  // 内がわの さかい（rimR = 1）を u ごとに さがす。せなかの まんなかで さかいが はじまる uN より 前は ぜんぶ ふちの 列
  const bis = (lo, hi, test) => {
    for (let k = 0; k < 15; k++) {
      const m = (lo + hi) / 2;
      if (test(m)) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  };
  // うしろの はしは 見える ところ（uEnd）まで（見えない うしろへ のばすと、はしに 板の かけらが うかんだ）
  const uB = S.uEnd - 0.01;
  const uN = bis(0, 0.5, (u) => rimR(u, 0) < 1);
  const inner = [[uN, 0]];
  for (let i = 1; i <= 70; i++) {
    const u = uN + (uB - uN) * (i / 70) ** 2;
    inner.push([u, bis(0, PI / 2, (f) => rimR(u, f) > 1)]);
  }
  const in3 = inner.map(([u, f]) => S.P3(u, f));
  // ふち（てまえの がわ。f = π/2）を ふちに そった ながさ（s）で はかる。u = 0 が はなの 上の まんなか（項甲板）
  const eu = Array.from({ length: 141 }, (_, i) => uB * (i / 140) ** 2);
  const e3 = eu.map((u) => S.P3(u, PI / 2));
  const es = [0];
  for (let i = 1; i < e3.length; i++) es.push(es[i - 1] + dist3(e3[i], e3[i - 1]));
  // ふちの 点ごとに いちばん ちかい 内がわの さかいの 点（板の さかいの 線は ふちに 直角に わたる）
  const mate = e3.map((p) => {
    let best = 0;
    for (let j = 1; j < in3.length; j++) if (dist3(p, in3[j]) < dist3(p, in3[best])) best = j;
    return best;
  });
  // ふちに そった ながさ s の ところの ふちの 点（e: u, f）と その 内がわの 点（m: u, f）、どちらも 3D（E, M）。sg = -1 は むこうがわ
  const at = (s, sg = 1) => {
    let i = 1;
    while (i < es.length - 1 && es[i] < s) i++;
    const t = Math.max(0, Math.min(1, (s - es[i - 1]) / (es[i] - es[i - 1])));
    const l2 = (p, q) => p.map((v, k) => v + (q[k] - v) * t);
    const m = l2(inner[mate[i - 1]], inner[mate[i]]);
    const E = l2(e3[i - 1], e3[i]);
    const M = l2(in3[mate[i - 1]], in3[mate[i]]);
    return { e: [eu[i - 1] + (eu[i] - eu[i - 1]) * t, (sg * PI) / 2], m: [m[0], sg * m[1]], E: [E[0], sg * E[1], E[2]], M: [M[0], sg * M[1], M[2]] };
  };
  // ふちから 内がわへ λ だけ よった 点（絵の 上）。ふちの 板の 線は 3D の まっすぐな 線で 引く
  // （u, f で あいだを とると、はなの 上の ちかくで 線が ふちに はりついて から まがり、U の 字の わに なった）
  const toward = (s, lam, sg = 1) => {
    const { E, M } = at(s, sg);
    return S.proj(E.map((v, k) => v + (M[k] - v) * lam));
  };
  // その ふちの 点も 内がわの 点も 見えて いるか（むこうがわの 見えない ふちに 線を 描かない）
  const seen = (s, sg) => {
    const { e, m } = at(s, sg);
    return S.vis(e[0], e[1]) && S.vis(m[0], m[1]);
  };
  // ふちの 板の さかい: 項甲板（はなの 上の 小さな 板。はば 5）から 両がわへ 9 ずつ
  const nuchal = 2.5;
  const mw = 9;
  const sEnd = es[es.length - 1] - 3;
  const cuts = [];
  for (let s = nuchal; s < sEnd; s += mw) cuts.push(s);
  const seams = [];
  for (const sg of [1, -1]) for (const s of cuts) if (seen(s, sg)) seams.push([0, 0.5, 1].map((lam) => toward(s, lam, sg)));
  // ふちの 板の もよう（1まいめの ふちの 板と 同じ: 下の ふち よりに すこし あかるい ところと、それを かこむ 年輪の すじ 1本）。
  // 板ごとに はばと 高さを すこし かえる（同じ 四角が ならぶと、ぼうしの リボンや たるの 板に 見えた）
  const rnd = seeded(9131);
  const lights = [];
  for (const sg of [1, -1]) for (let k = -1; k < cuts.length - 1; k++) {
    const s0 = k < 0 ? -nuchal : cuts[k];
    const s1 = k < 0 ? nuchal : cuts[k + 1];
    if (k < 0 && sg < 0) continue;
    const kk = 0.75 + rnd() * 0.4;
    for (const [inset, l0, l1, alpha] of [[0.1, 0.06, 0.62 + rnd() * 0.12, 0.22], [0.26, 0.08, 0.36 + rnd() * 0.1, 0.24]]) {
      const a = s0 + (s1 - s0) * (inset + (rnd() - 0.5) * 0.06);
      const b = s1 - (s1 - s0) * (inset + (rnd() - 0.5) * 0.06);
      if (!seen(Math.abs(a), sg) || !seen(Math.abs(b), sg)) continue;
      const pts = [];
      const sAt = (j) => a + ((b - a) * j) / 6;
      for (let j = 0; j <= 6; j++) pts.push(toward(Math.abs(sAt(j)), l0, sg * Math.sign(sAt(j) || 1)));
      for (let j = 6; j >= 0; j--) pts.push(toward(Math.abs(sAt(j)), l1 * (1 - 0.18 * (2 * Math.abs(j / 6 - 0.5)) ** 2), sg * Math.sign(sAt(j) || 1)));
      lights.push({ pts, alpha: alpha * kk, ring: inset < 0.2 });
    }
  }
  // ふちの 列の 面（u, f）: むこうの ふち → はなの 上 → てまえの ふち → てまえの さかい → むこうの さかい
  const band = [
    ...eu.slice().reverse().map((u) => [u, -PI / 2]),
    ...eu.slice(1).map((u) => [u, PI / 2]),
    ...inner.slice().reverse(),
    ...inner.slice(1).map(([u, f]) => [u, -f]),
  ];
  // ふちの まるい へりの 光（ふちの すぐ 内がわ。見える ところだけ）
  const lip = [];
  let run = [];
  for (let s = -sEnd; s <= sEnd; s += 1.5) {
    const sg = s < 0 ? -1 : 1;
    if (seen(Math.abs(s), sg)) run.push(toward(Math.abs(s), 0.14, sg));
    else {
      if (run.length > 1) lip.push(run);
      run = [];
    }
  }
  if (run.length > 1) lip.push(run);
  // 1番目の せなかの 板（V1）と 1番目の よこの 板（C1）の さかい: ふちの 1まいめと 2まいめの 板の さかいから、上へ うしろへ
  const v1 = at(nuchal + mw).m;
  const rim = { band, inner, seams, lights, lip, front: [[v1, [BOX.plates.vU[1], BOX.plates.fV]]], fvStart: BOX.plates.vU[1] };

  // ---- おなかの こうら（ふたの 面の 上の (a, y)。a は ちょうつがいから 前へ ふたの 面に そって はかる、前が マイナス）----
  const Xe = (ue) => (ue - 0.5) * L;
  const onLid = ([a, y]) => S.proj([Xe(uH) + a * cosA, y, zG - a * sinA]);
  // おなかの こうらの りんかく（てまえ 半分。はなの 上の まんなか → ちょうつがいの かど）。前の 口では こうらの ふちと 同じ 線
  const half = [];
  for (let i = 0; i <= 44; i++) {
    const ue = u0 + (uH - u0) * (i / 44) ** 2;
    half.push([((ue - uH) * L) / cosA, S.P3(back(ue), PI / 2)[1]]);
  }
  // ふたは こうらの ふちより dIn だけ 内がわ（こうらの ふちの 板が ふたの 上に はり出し、ふたと その きいろい へりは ふちの 内がわに おさまる）
  const dIn = 1.8;
  const lidHalf = half.map((p, i) => {
    const a = half[Math.max(0, i - 1)];
    const b = half[Math.min(half.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] + ((b[1] - a[1]) / l) * dIn, p[1] - ((b[0] - a[0]) / l) * dIn];
  });
  lidHalf[0] = [half[0][0] + dIn, 0];
  lidHalf[lidHalf.length - 1][0] = 0;
  // ふたは ぴったり とじきらず、上の はしを すこし さげて すきまを あける（PEEK = ふたの 見える 長さの わりあい）。
  // すきまの おくから あたま（目・はなさき・目の うしろの きいろい すじ）が のぞく。
  // 名前を かくした 絵の テストで、なにも 出て いない とじた こうらは 2回とも ヘルメット・ぼうし・パン・からっぽの こうらに 見えた
  // （くらい ふたが フードの 内がわに 見え、どちらが 前かも わからなかった）。中に カメが いる ことが わかる ように、
  // とじた ふたを すこし あけて そとを のぞく ところに する（ハコガメは とじた あと、ふたを すこし あけて まわりを たしかめる）。
  // すきまが ほそいと 目が 小さく、だれも 気づかなかった ので、目が 1まいめの 目と 同じ くらいの 大きさに なる すきまに する
  const PEEK = 0.42;
  const lidShown = lidHalf.map(([a, y]) => [a * PEEK, y]);
  // ちょうつがいの 両はしは とがった かど（なめらかに つなぐと 線が はみ出して とげの ように 見えた）
  const loop = (h, g = h) => {
    const out = [...g.slice().reverse().map(([a, y]) => onLid([a, -y])), ...h.slice(1).map(onLid)];
    out[0] = [...out[0], 1];
    out[out.length - 1] = [...out[out.length - 1], 1];
    return out;
  };
  const lid = loop(lidShown);
  const hole = loop(lidHalf); // ふたの おくの 口（すきまの ところだけ 見える）
  // こうらの ふちの 切り口の 面（ふたの まわりに 見える ふちの あつみ）。むこうがわでは これが 絵の りんかくに なり、
  // じめんまで つづく（ふたの きいろい へりを りんかくに しない）。てまえは よこの 帯が あるので、ちょうつがいの ちかくで ふたの へりに すぼめる
  // （すぼめるのは よこの 帯が はじまる aS より うしろだけ。前から すぼめると 帯との あいだに しろい すきまが あいた）
  const aS = ((uS - uH) * L) / cosA;
  const gap = loop(half.map((p, i) => {
    const t = Math.max(0, Math.min(1, (p[0] - aS) / 4));
    const k = t * t * (3 - 2 * t);
    return [p[0] + (lidHalf[i][0] - p[0]) * k, p[1] + (lidHalf[i][1] - p[1]) * k];
  }), half);
  // てまえの よこの 帯（おなかの こうらの よこの へり。こうらの ふちの 下から じめんまで、または ふたの よこの へりまで）
  const bandU = [];
  for (let i = 0; i <= 40; i++) bandU.push(uS + ((0.985 - uS) * i) / 40);
  const sideBot = (ue) => S.proj([Xe(ue), S0.W(ue) - dIn, Math.max(zG, lidZ(ue))]);
  const side = [...bandU.map((ue) => S.P(back(ue), PI / 2)), ...bandU.slice().reverse().map(sideBot)];
  for (const i of [0, bandU.length - 1, bandU.length, side.length - 1]) side[i] = [...side[i], 1];
  // きいろい へり: よこの 帯の 下の へりから ちょうつがいで 上へ まがり、ふたの へりを ぐるりと（ひとつづきの 線。かどを 作らない）
  const yellow = [...bandU.filter((ue) => ue >= uH).reverse().map(sideBot), ...lidShown.slice().reverse().map(onLid), ...lidShown.slice(1).map(([a, y]) => onLid([a, -y]))];
  // ふたの 板の さかい（まんなかの たての すじと、ちょうつがい よりの よこの すじ。よこの すじを まんなかに おくと
  // たての すじと ななめに まじわって、ふうとうの × に 見えた）
  // ふたの はばの 半分（ふたの 面の 上の a の ところ）
  const halfW = (h, a) => {
    for (let i = 1; i < h.length; i++) if (h[i][0] >= a) {
      const p = h[i - 1];
      const q = h[i];
      return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0] || 1);
    }
    return h[h.length - 1][1];
  };
  const aT = lidShown[0][0] * 0.3;
  const yT = halfW(lidShown, aT);
  const lidSeams = [[onLid([0, 0]), onLid([lidShown[0][0], 0])], [-1, -0.5, 0, 0.5, 1].map((g) => onLid([aT - (1 - g * g) * 1.6, g * yT]))];
  // ちょうつがいの きれめ: よこの 帯を たてに 切る みぞと、ふたの 下の はしに そった よこの みぞ（ふたが ここで おれて とじる）
  const notch = [S.P(back(uH), PI / 2), S.proj([Xe(uH), S0.W(uH) - dIn, zG])];
  const yH = halfW(lidShown, -1.2);
  const crease = [-1, -0.6, -0.2, 0.2, 0.6, 1].map((g) => onLid([-1.2, g * yH]));
  // じめんの かげの 高さ と はば
  const all = [...side, ...lid, ...S.outline];
  const G = Math.max(...all.map(([, y]) => y));
  const xs = all.map(([x]) => x);
  return { G, x0: Math.min(...xs), x1: Math.max(...xs), S, rim, lid, hole, gap, side, yellow, lidSeams, notch, crease };
}
const boxTurtleClosed = {
  box: [-42, -31, 45, 29],
  draw(ctx) {
    const T = boxClosed ?? (boxClosed = makeBoxClosed());
    const edge = '#1c120a';
    groundShadow(ctx, T.x0 + 2, T.x1 - 2, T.G + 0.2);
    // ふたの まわりの かげ → てまえの よこの 帯 → ふた の じゅんに かさねる
    shape(ctx, T.gap, lgrad(ctx, -40, 0, -10, 20, ['#5a3a20', '#3e2614']), edge, 0.6);
    shape(ctx, T.side, vgrad(ctx, 10, 24, ['#3a2a1a', '#2c1e12', '#20160c']), edge, 0.5);
    // ふたの 上の すきまの おく（くらい）と、のぞく あたま（1まいめと 同じ 色: 上は はいいろっぽい みどり、目の うしろから
    // きいろい すじ、あごは きいろっぽい）。あたまは 絵の 上で 左むきの よこがお（こうらと 同じ むきで、はなさきが 前。
    // うしろは こうらの おくの くらがりへ きえる）。下の あごは ふたの かげに かくれて、口の 線は 見えない。
    // 正面から 見た あたまに して 目を 2つ ならべると、ほそい すきまに 目玉だけが ならび、ポストの 口から のぞく おばけに 見えた
    shape(ctx, T.hole, '#140c06', null);
    within(ctx, T.hole, () => {
      const head = blob([{ e: [-28.7, 8.8, 7.6, 5.1, -0.06] }, { e: [-35.1, 9.5, 3.7, 3.2, 0.14], k: 2 }], { k: 3, step: 0.5 });
      shape(ctx, head, lgrad(ctx, -37, 4, -26, 13, ['#aaa67e', '#8a8662', '#66623f']), null);
      within(ctx, head, () => {
        shape(ctx, [[-40, 11.2], [-34.6, 10.8], [-28.4, 11.2], [-20.6, 12.4], [-18, 16], [-40, 16]], 'rgba(222,196,104,0.82)', null);
        const st = bandShape([[-29.4, 7.7], [-25.9, 8.3], [-22, 9.4], [-18.1, 10.5]], [1.5, 2.4, 2.6, 2.5], { n: 20, wob: 0.15, seed: 9133 });
        shape(ctx, st, lgrad(ctx, -30, 7, -20, 10, ['#f6dc50', '#f0cf3c', '#e2bc34']), 'rgba(40,30,10,0.45)', 0.6);
        // おくへ いくほど くらい（こうらの 中の かげ）
        shape(ctx, [[-25.5, 0], [-12, 0], [-12, 18], [-25.5, 18]], lgrad(ctx, -25.5, 0, -17, 0, ['rgba(14,8,4,0)', 'rgba(14,8,4,0.85)']), null);
      });
      shape(ctx, head, null, 'rgba(20,14,6,0.8)', 0.5);
      // くちばしの 先の 光・はなの あな・目（1まいめと 同じ 目）
      within(ctx, head, () => stroke(ctx, [[-37.6, 8.6], [-38.2, 9.7], [-38, 11]], 'rgba(240,226,180,0.4)', 0.55));
      disc(ctx, -37.8, 8.1, 0.5, '#16100a');
      mEye(ctx, -31.9, 7.4, 2.4, { iris: '#a89040', pupil: 'round', pr: 0.5, ring: 'rgba(20,14,6,0.9)' });
      // すきまの 上の ふちの かげ（こうらの ふちの 下の くらがり）
      stroke(ctx, T.hole.slice(Math.floor(T.hole.length * 0.25), Math.ceil(T.hole.length * 0.75)), 'rgba(8,4,2,0.75)', 2.4);
    });
    // ふた（おなかの こうらの 前の はん分。こい ちゃいろ〜くろで、上ほど すこし あかるい）
    // ふたが ふちの 下に はいる きわの かげ（ふちの 面の 中だけ。そとへ はみ出すと 下の かどに くろい 玉が 出た）
    within(ctx, T.gap, () => stroke(ctx, T.lid, 'rgba(10,6,2,0.8)', 1.8));
    shape(ctx, T.lid, lgrad(ctx, -30, 4, -14, 24, ['#4e3a28', '#362618', '#1e140a']), edge, 0.55);
    const yel = '#e2c254';
    within(ctx, T.lid, () => {
      for (const s of T.lidSeams) stroke(ctx, s, 'rgba(8,4,2,0.5)', 0.45);
      // ちょうつがいの みぞ（こい 線と、その 上の ふちの 光）
      stroke(ctx, T.crease, 'rgba(6,3,1,0.85)', 0.9);
      stroke(ctx, T.crease.map(([x, y]) => [x, y - 0.8]), 'rgba(250,226,170,0.3)', 0.5);
      stroke(ctx, T.yellow, yel, 2.8);
    });
    within(ctx, T.side, () => stroke(ctx, T.yellow, yel, 2.8));
    stroke(ctx, T.notch, 'rgba(6,3,1,0.9)', 1);
    stroke(ctx, T.notch.map(([x, y]) => [x + 0.7, y]), 'rgba(250,226,170,0.3)', 0.5);
    // こうら（あるく 絵と 同じ ぬり方。ふちの 板の 列は 前の 口の まわりも ぐるりと）
    // せなかの きいろい すじは ふちの まんなかの 小さな 板（項甲板）から はじまる（ふたの きいろい へりと つながって 見えない ように、
    // ふちの きわより すこし うしろから）
    boxShell(ctx, T.S, BOX.plates, edge, 9120, { keel0: 0.005, rim: T.rim });
  },
};

// ---------- スッポンモドキ（よこから・左むき・すこし 上から 見て、水の 中を およぐ） ----------
// 資料の 数字: こうら 40〜50cm。こうらは まるい だえんで ほどほどに もりあがる（ひらたい おせんべいに しない）。
// かたい 板の かわりに なめらかな ひふで おおわれて いるので、板の さかいは 描かない（遠くからは つるりと 見え、近くでは こまかい くぼみ）。
// 色は いちように はいいろ〜オリーブがかった はいいろで、まんなかに ひくい すじ。ふちは なめらか。おなかがわは クリームいろ。
// あたまの しるしは ブタの はなの ような にくの はな: みじかく 太く 前へ つきでて、先は たいらな まるい 面に はなの あなが 2つ
// （スッポンの ほそい つつの はなより ずっと みじかく 太い）。目は 大きめで くろっぽい。口は とじて、くちびるは クリームいろ。
// まえあしは ウミガメの ような ながい ひれで、前の ふちに 小さな つめが 2つ。うしろあしは 小さめの みずかきの かい。しっぽは みじかい。
// すがた: ウミガメと 同じ ように まえの ひれを 2まい いっしょに 下うしろへ かく ところ（ひれが よく 見える）。
// ウミガメに 見えない ように、ブタの はな・はいいろの ひふの こうら・クリームいろの おなかを はっきり させ、うしろあしは ゆびの ある かいに した
const PIG = (() => {
  // こうらは まるく たかめの ドーム（ひくく ながい こうらに すると、ウミガメに 見えた）
  const S = shellModel({ x0: -40, L: 98, base: 8, Wm: 36, Hm: 29, uh: 0.46, p: 2.4, q: 1.9, e: 0.75, tilt: 18, frontLift: 2.4, rearLift: 1.2, keels: [{ f: 0, w: 0.12, h: 1.6 }] });
  return {
    S,
    skin: [
      { e: [6, 12, 44, 9] }, // こうらの 中の からだ（見えない）
      // くび（みじかく 太い。ほそ長い くびに すると ウミガメや アザラシの あたまに 見えた）
      ...tailParts([[-34, 10], [-41.6, 7.4], [-47.6, 5.6]], [16.4, 15.4, 14.6], { n: 7, k0: 5, k1: 0.6 }),
      { e: [-56, 2, 11.2, 9.6, 0.06], k: 4 }, // あたま（大きく まるく 高い）
      { e: [-59, 8.2, 10, 4.6, 0.02], k: 3 }, // あご（はばが ひろく、あつい くちびる）
      // ブタの はな（太い にくの はな。目の 前で すこし くぼんでから もりあがり、先は すこし 上を むく たいらな 面）。
      // はなを 大きく つき出して、いちばん 先に 目に はいる ように する（小さな はなでは、まず ウミガメに 見えた）
      // （ながく のばすと ホースや つつの はなに 見えたので、みじかく 太く して 先の まるい 面を 大きく する）
      { p: [[-63, -6.6], [-68, -5.8], [-72.4, -5.6], [-76.2, -6.2, 1], [-78.8, -3.2], [-79.6, 2], [-78.8, 7], [-76.6, 9, 1], [-72, 9], [-64, 9.6]], k: 3 },
      ...tailParts([[54, 11], [61, 13.4], [66.4, 15.6]], [7.4, 4.6, 1.2], { n: 7, k0: 3, k1: 0.4 }), // しっぽ（みじかい）
    ],
  };
})();
// ひれ（芯 spine に そって、前の ふち lead・うしろの ふち trail の はばで 作る。前の ふちは まっすぐ ぎみ・うしろは 弓なり、先は とがる）。
// lead は 芯の すすむ むきの 右がわ（下へ のびる 芯なら 前＝左）
function paddle(spine, lead, trail, n = 26) {
  const c = resample(spine, n);
  const at = (w, t) => {
    const x = t * (w.length - 1);
    const i = Math.min(w.length - 2, Math.floor(x));
    return w[i] + (w[i + 1] - w[i]) * (x - i);
  };
  const L = [];
  const R = [];
  for (let i = 0; i < n; i++) {
    const a = c[Math.max(0, i - 1)];
    const b = c[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l;
    const ny = (b[0] - a[0]) / l;
    const t = i / (n - 1);
    L.push([c[i][0] + nx * at(lead, t), c[i][1] + ny * at(lead, t)]);
    R.push([c[i][0] - nx * at(trail, t), c[i][1] - ny * at(trail, t)]);
  }
  return { c, lead: L, trail: R, pts: [...L.slice(0, -1), [...c[n - 1], 1], ...R.slice(0, -1).reverse()] };
}
const pigNosedTurtle = {
  group: 'pignose', level: 2, similar: ['snappingTurtle', 'matamata'],
  box: [-84, -26, 74, 43],
  draw(ctx) {
    const T = PIG;
    const S = T.S;
    const edge = '#262823';
    const grey = '#8c8e86';
    const farC = '#5e6058';
    const cream = '#e8e0c8';
    // むこうの ひれ（まえ・うしろ。こい はいいろ。てまえの ひれの すこし うしろ 下に 先が 見える）
    // ひれは ウミガメより みじかく はばが ひろい かい（先は まるみの ある とがり）
    const farFl = paddle([[-21, 12], [-19, 20], [-13, 27], [-3, 31.8], [7, 34.2]], [3, 3.4, 3.2, 2.4, 1], [3, 6.8, 7.8, 6.2, 1.2]);
    shape(ctx, farFl.pts, vgrad(ctx, 10, 42, ['#6a6c64', farC]), edge, 0.5);
    const farHind = paddle([[46, 9], [55, 10.6], [64, 11], [71, 10.6]], [2.6, 3, 2.6, 0.8], [3, 4.4, 4.2, 1.2]);
    shape(ctx, farHind.pts, farC, edge, 0.45);
    // おなかの こうら（クリームいろ。ふちの 下に 帯で 見える）
    const plas = [[-32, 16], [-16, 20.6], [6, 22.6], [26, 22], [44, 17.6], [46, 21], [28, 26], [6, 27], [-16, 25.4], [-31, 20.4]];
    shape(ctx, plas, vgrad(ctx, 16, 27, ['#d8cfb4', cream, '#cfc6aa']), edge, 0.5);
    // ひふ（くび・あたま・はな・しっぽ）
    const body = blob(T.skin, { k: 4, step: 0.7 });
    shape(ctx, body, vgrad(ctx, -6, 14, ['#9a9c94', grey, '#7a7c74']), null);
    within(ctx, body, () => {
      // のど・あご・はなの 下・くちびるは クリームいろ（口の 線より 下）
      shape(ctx, [[-79, 7.8], [-76, 8.6], [-72, 8.8], [-63, 9.2], [-56, 10], [-48, 11.6], [-40, 12.8], [-30, 14], [-30, 24], [-86, 24]], 'rgba(232,224,200,0.92)', null);
      stroke(ctx, [[-76, 9], [-68, 9.4], [-60, 10]], 'rgba(255,250,232,0.5)', 1.2);
      // はなの 上の 光（にくの まるみ）と はなの つけねの しわ（にくの はなが かおから もりあがる）
      stroke(ctx, [[-77, -3.8], [-73, -4], [-68.6, -4.6]], 'rgba(240,240,230,0.5)', 1.6);
      for (const x of [-66.4, -64.4]) stroke(ctx, [[x + 0.5, -3.8], [x, 0.6], [x + 0.3, 4.6]], 'rgba(40,42,36,0.3)', 0.55);
      // あたまの こまかい しわと まだら（ひふの はだ）
      blotches(ctx, body, 10, [0.8, 1.8], [0.6, 1.2], 'rgba(60,62,54,0.2)', 9201, (x, y) => x < -40 && y < 6);
    });
    pebbles(ctx, body, 9202, { dens: 60, r: 0.4, light: 'rgba(250,250,240,0.14)', dark: 'rgba(30,32,26,0.16)' });
    volume(ctx, body, { dark: 0.18, wide: 3, light: 0.1 });
    shape(ctx, body, null, edge, 0.55);
    // はなの 先の たいらな まるい 面（すこし こちらを むく）と はなの あな 2つ
    // （小さな 絵でも ブタの はなと わかる 大きさに する）
    const disk = ell(-78.6, 1.9, 3.2, 7.2, 20, 0.12);
    shape(ctx, disk, lgrad(ctx, -81.8, -4, -75.4, 7, ['#c6c0b8', '#aeaaa2', '#8e8c86']), 'rgba(30,32,26,0.7)', 0.6);
    for (const [x, y] of [[-79, -1.2], [-78.3, 4.9]]) {
      shape(ctx, ell(x, y, 1.25, 1.95, 12, 0.1), '#1a1a16', null);
      stroke(ctx, [[x - 0.8, y - 1], [x - 0.4, y - 1.5]], 'rgba(255,255,250,0.35)', 0.4);
    }
    // 口（とじて おだやか。はなの 下から 目の うしろ 下まで まっすぐ）・目（大きめで くろっぽい）
    stroke(ctx, [[-76.6, 8.8], [-72, 8.9], [-63, 9.2], [-56, 9.8]], 'rgba(24,24,20,0.8)', 0.65);
    mEye(ctx, -58.6, -1.8, 3.1, { iris: '#3a3424', pupil: 'round', pr: 0.62, ring: 'rgba(20,20,16,0.9)' });
    stroke(ctx, [[-61.6, -4.4], [-58.6, -5.5], [-55.6, -4.6]], 'rgba(30,30,24,0.45)', 0.55);
    // こうら（はいいろの なめらかな ひふ。板の さかいは ない。こまかい くぼみと、まんなかの ひくい すじ）
    const sh = S.outline;
    shape(ctx, sh, lgrad(ctx, -20, -22, 30, 22, ['#a4a69c', '#8e9088', '#767870', '#5c5e56']), null);
    within(ctx, sh, () => {
      // うすい まだら（ひふの むら。ふちを ぼかした 大きな あかるい ところと くらい ところ）
      blotches(ctx, sh, 16, [3, 7], [2, 4], 'rgba(70,72,64,0.12)', 9203);
      blotches(ctx, sh, 10, [3, 6], [2, 3.4], 'rgba(200,202,190,0.12)', 9204);
      // こまかい くぼみ（あなの 上がわに かげ、下がわに 光）
      const r = seeded(9205);
      for (let i = 0; i < 150; i++) {
        const u = 0.04 + r() * 0.92;
        const f = -0.4 + r() * 1.9;
        if (!S.vis(u, f)) continue;
        const [x, y] = S.P(u, f);
        const rr = 0.35 + r() * 0.45;
        disc(ctx, x, y, rr, 'rgba(44,46,40,0.3)');
        disc(ctx, x + 0.15, y + rr * 0.55, rr * 0.6, 'rgba(230,232,220,0.22)');
      }
      // まんなかの ひくい すじ（上に 光、下に かげ。板の すじでは なく ひふの もりあがり）
      const fs = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
      S.seam(ctx, fs(30).map((t) => [0.08 + t * 0.84, 0.08]), 'rgba(40,42,36,0.25)', 1.6);
      S.seam(ctx, fs(30).map((t) => [0.08 + t * 0.84, -0.02]), 'rgba(220,222,210,0.4)', 1.1);
      // ふちの すこし あかるい へり（ひふが ふちで まるく まがる）
      S.seam(ctx, fs(40).map((t) => [0.02 + t * 0.96, 1.4]), 'rgba(200,202,190,0.28)', 1.6);
    });
    volume(ctx, sh, { dark: 0.24, wide: 5, light: 0.12 });
    shape(ctx, sh, null, edge, 0.6);
    // てまえの うしろあし（みずかきの ある かい。ゆびの すじと 小さな つめ）
    const hind = paddle([[42, 14], [50, 18.6], [59, 22], [68, 24.4], [74, 25]], [3.2, 3.6, 4, 3.4, 0.8], [3.4, 4.8, 5.6, 4.6, 1]);
    shape(ctx, hind.pts, vgrad(ctx, 12, 30, ['#9a9c94', grey, '#787a72']), edge, 0.5);
    within(ctx, hind.pts, () => {
      for (const off of [-2.6, -0.4, 1.8]) stroke(ctx, [[54, 19.6 + off * 0.5], [62, 22.4 + off * 0.8], [70, 24.4 + off]], 'rgba(40,42,36,0.3)', 0.5);
      stroke(ctx, [[44, 12.6], [52, 16.4], [60, 19.4]], 'rgba(240,240,230,0.3)', 1.2);
    });
    for (const [x, y] of [[71, 22.4], [72.4, 25.6]]) claw(ctx, [x, y], 0.1, 1.6, 0.9, '#3a3a30', 'rgba(16,16,12,0.7)', 0.2);
    // てまえの まえの ひれ（ながい かい。前の ふちは あつく まっすぐ ぎみ、うしろの ふちは うすく 弓なり。前の ふちに 小さな つめ 2つ）
    const fl = paddle([[-31, 13], [-30.4, 21], [-26, 28.6], [-17, 34.6], [-6, 38.4]], [3.4, 4, 4, 3.2, 1.3], [3.4, 8.2, 9.6, 8, 1.6]);
    shape(ctx, fl.pts, lgrad(ctx, -34, 14, -4, 44, ['#a0a29a', grey, '#74766e']), edge, 0.55);
    within(ctx, fl.pts, () => {
      // 前の ふちの あつみ（あかるい 帯）と、ひれの 骨に そった うすい すじ
      stroke(ctx, fl.lead.slice(2, -3).map(([x, y]) => [x + 0.9, y - 0.3]), 'rgba(236,236,226,0.45)', 1.8);
      for (const k of [0.35, 0.65]) stroke(ctx, fl.c.slice(4, -4).map(([x, y], i, a) => [x + (fl.trail[i + 4][0] - x) * k, y + (fl.trail[i + 4][1] - y) * k]), 'rgba(40,42,36,0.22)', 0.6);
      pebbles(ctx, fl.pts, 9206, { dens: 70, r: 0.4, light: 'rgba(250,250,240,0.14)', dark: 'rgba(30,32,26,0.16)' });
    });
    shape(ctx, fl.pts, null, edge, 0.55);
    // 前の ふちの つめ 2つ（ひれの なかほど。前の ふちから 外へ すこし 出る）
    for (const i of [9, 13]) {
      const [x, y] = fl.lead[i];
      const [x2, y2] = fl.lead[i + 1];
      const a = Math.atan2(y2 - y, x2 - x) + PI * 0.3;
      claw(ctx, [x, y], a, 2.8, 1.5, '#3a3a30', 'rgba(16,16,12,0.75)', 0.25);
    }
  },
};

// ---------- カエルの 石（カジカガエル・イシカワガエルが のる。上の 面は あかるく、よこの 面は くらく、ぬれた つや） ----------
// top = 上の 面の ふち（左→右）、bottom = 石の 下の ふち（右→左）。moss = こけの まだらの 数（0 なら なし）
// round = まるい 川の 石（上の 面と よこの 面の かどを 作らず、まるみに そって 光と かげを ぼかす）
function frogStone(ctx, top, bottom, seed, { tone = ['#b4b0a6', '#9a968c', '#77736a', '#5c5850'], moss = 0, wet = true, cracks = [], round = false } = {}) {
  const pts = [...top, ...bottom];
  const [x0, y0, x1, y1] = bbox(pts);
  shape(ctx, pts, vgrad(ctx, y0, y1, tone), 'rgba(50,46,40,0.75)', 0.5);
  within(ctx, pts, () => {
    if (round) {
      // まるい 石の かげ（右下へ こく）と 上の まるみの 光（左上）
      shape(ctx, pts, rgrad(ctx, x0 + (x1 - x0) * 0.38, y0 + 2, (x1 - x0) * 0.62, ['rgba(255,255,250,0.22)', 'rgba(255,255,250,0)'], x0 + (x1 - x0) * 0.38, y0 + 2), null);
      shape(ctx, pts, lgrad(ctx, x0, y0, x1 * 0.4 + x0 * 0.6, y1, ['rgba(30,28,24,0)', 'rgba(30,28,24,0)', 'rgba(30,28,24,0.22)']), null);
      stroke(ctx, top.map(([x, y]) => [x, y + 0.9]), 'rgba(255,255,250,0.3)', 1.2);
    } else {
      // 上の 面と よこの 面の さかい（上の ふちから すこし 下に、かどの 光）
      stroke(ctx, top.map(([x, y]) => [x, y + 3.2]), 'rgba(40,36,30,0.18)', 2.4);
      stroke(ctx, top.map(([x, y]) => [x, y + 0.9]), 'rgba(255,255,250,0.35)', 1.2);
    }
    // 石の はだ（こまかい つぶと うすい まだら）
    blotches(ctx, pts, 10, [2, 6], [1, 2.6], 'rgba(60,56,48,0.14)', seed);
    sprinkle(ctx, pts, Math.round((x1 - x0) * 0.8), 0.45, 'rgba(240,238,228,0.35)', seed + 1);
    sprinkle(ctx, pts, Math.round((x1 - x0) * 0.6), 0.4, 'rgba(40,36,30,0.3)', seed + 2);
    // われめ（よこの 面の こい すじと、そのとなりの 光。石の 面が かどで おれて 見える ように。まるい おもちに しない）
    for (const c of cracks) {
      stroke(ctx, c, 'rgba(30,28,24,0.45)', 0.8);
      stroke(ctx, c.map(([x, y]) => [x + 1, y]), 'rgba(255,255,250,0.16)', 1.2);
    }
    if (moss > 0) {
      // こけ（上の 面と よこの 面の 上の ほうに、ふちの ぼやけた みどりの まだら）
      const r = seeded(seed + 3);
      for (let i = 0; i < moss; i++) {
        const k = Math.floor(r() * (top.length - 1));
        const t = r();
        const x = top[k][0] + (top[k + 1][0] - top[k][0]) * t;
        const y = top[k][1] + (top[k + 1][1] - top[k][1]) * t + 1 + r() * 5;
        const rx = 3 + r() * 5;
        shape(ctx, patch(x, y, rx, rx * (0.35 + r() * 0.25), (r() - 0.5) * 0.4, r, 11, 0.25), r() < 0.5 ? 'rgba(96,134,52,0.75)' : 'rgba(120,150,60,0.7)', null);
        sprinkle(ctx, ell(x, y, rx, rx * 0.4, 12), 10, 0.45, 'rgba(170,200,90,0.6)', seed + 10 + i);
      }
    }
    if (wet) {
      // ぬれた つや（上の 面に よこに ながい うすい 光）
      shape(ctx, [[x0, y0], [x1, y0], [x1, y0 + 8], [x0, y0 + 8]], lgrad(ctx, x0, y0, x0, y0 + 8, ['rgba(255,255,255,0.18)', 'rgba(255,255,255,0)']), null);
    }
  });
}

// ---------- カジカガエル（よこから・左むき・ながれの 中の 石に はりつく） ----------
// 資料の 数字: オス 4cm・メス 6〜8cm（絵は メスの からだつき）。からだと あたまが はっきり ひらたく（ほかの カエルの 半分くらいの 高さ）、
// 石の 上に おなかを つけて ひくく ふせる。あたまは はばが ひろく、はなさきは まるい。目は 大きく 上に とびだす（こうさいは きんいろっぽい ちゃ）。
// 目の うしろに こまくと、その 上の ひだ。はだは こまかい つぶつぶ。色は ぬれた 石に にた はいいろっぽい ちゃいろ〜オリーブに、
// ふぞろいな こげちゃの まだら（うしろあしには こい よこじま）。ゆびさきに まるい きゅうばん（アマガエルより 小さい）。
// うしろ足は みずかきが よく 発達、まえあしは ほとんど ない。シュレーゲルアオガエル（むねを 上げて すわる みどりの カエル）とは からだの 高さと すわり方から ちがう
// すがた: からだは ひらたい まま、まえあしを つっぱって むねと あたまを すこし もちあげる（石に ぺったり のばすと、
// つぶれた・ぐあいの わるい・ねて いる カエルに 見えた）。あたまの がわほど 上げる（KLIFT。おしりは 石に ついた まま）
const KLIFT = (x) => Math.max(0, -x - 6) * 0.13;
const kUp = (pts) => pts.map(([x, y, ...r]) => [x, y - KLIFT(x), ...r]);
const KAJIKA = {
  body: [
    { e: [0, 4.6, 28, 9, 0.13] }, // どう（ひくく ひらたい。前を すこし 上げる）
    { e: [22, 8, 10, 7], k: 6 }, // おしり
    { e: [-28, 3.4 - KLIFT(-28), 14.4, 8, 0.1], k: 9 }, // あたま（はばが ひろく ひらたい）
    { p: kUp([[-36, -3.4], [-43, -2.6], [-47.6, -0.4], [-49.4, 3], [-48, 6.6], [-43, 9], [-34, 10.6]]), k: 5 }, // はなさき（まるい）
    { e: [-31, -5.4 - KLIFT(-31), 5.6, 5], k: 3 }, // 目の もりあがり（上に とびだす）
    // てまえの まえあし（かたから ひじを うしろへ はり、手首から 前へ。手は 前の 石の 上で、むねを ささえる）
    ...chain([[-20, 6.6, 4.4], [-14.4, 12.2, 3.4], [-22.4, 15.4, 2.8], [-26.4, 15.8, 2.4]], 2.5),
  ],
  leg: [
    ...chain([[22, 8, 7.2], [8, 9.6, 6], [-4, 11.6, 4.6]], 4), // もも（前へ。からだの よこに ねかせる）
    ...chain([[-4, 11.6, 4.4], [12, 12.4, 3.8], [28, 11.6, 3.2]], 3), // すね（うしろへ。かかとは こしの うしろ）
    ...chain([[28, 12.4, 2.8], [14, 14.6, 2.4], [-1, 15.8, 1.8]], 2.5), // 足（前へ。ゆびは ひざより 前に 出して 石の 上に ひろげる）
  ],
  far: chain([[-12, 7, 3.8], [-6.6, 12, 3], [-13.6, 14.6, 2.4], [-16.6, 14.8, 2]], 2.5), // むこうの まえあし
};
const kajikaFrog = {
  group: 'rhacophorid', level: 2, similar: ['schlegelsFrog', 'wrinkledFrog'],
  box: [-60, -14.5, 52, 37],
  draw(ctx) {
    const edge = '#3a2e20';
    const base = '#857556';
    const rnd = seeded(9301);
    // ながれの 中の 石（はいいろ。カエルより すこし 青っぽく つめたい 色に して、カエルを うかせる）と 石の ねもとの 水の すじ
    // 石は 川の 水に けずられた まるい 大きな 石（上は ふぞろいな まるみ。ひらたい 板や まくらの 形に しない）。右の 水の 中に 小さな 石
    frogStone(ctx, [[33, 31], [36, 27.6], [41, 26.2], [46, 27], [49.6, 30.6]], [[50, 33, 1], [42, 34.4], [33.4, 33.4, 1]], 9309, { tone: ['#a8a8a2', '#8a8a84', '#6a6a64'], round: true, wet: false });
    const stTop = [[-56.6, 30, 1], [-55, 24.6], [-50, 19.8], [-43, 17.2], [-34, 16], [-22, 15.6], [-10, 15.4], [2, 16], [12, 16.2], [22, 15.4], [30, 16], [35, 18.4], [38.4, 22.6], [40.6, 27.6, 1]];
    const stBot = [[41.4, 31], [36, 34.4, 1], [14, 35.8], [-12, 35.4], [-32, 35.8, 1], [-50, 34]];
    frogStone(ctx, stTop, stBot, 9302, { tone: ['#b6b6b0', '#9c9c96', '#7a7a74', '#5e5e58'], round: true, cracks: [[[-24, 24], [-21.6, 27.4], [-23, 30.6]], [[14, 22.6], [17.4, 25], [16.4, 28.6]]] });
    // 石の ねもとを ながれの 水に しずめる（水から 出た 石に 見せる。石だけ だと まくらや おもちに 見えた）
    const water = [[-60, 30.4], [-40, 31], [-10, 30.4], [20, 31], [52, 30.4], [52, 37], [-60, 37]];
    shape(ctx, water, lgrad(ctx, 0, 30, 0, 37, ['rgba(150,196,220,0.62)', 'rgba(110,160,190,0.55)']), null);
    stroke(ctx, [[-60, 30.4], [-40, 31], [-10, 30.4], [20, 31], [52, 30.4]], 'rgba(240,250,255,0.85)', 0.8);
    // 石の ねもとの 水の もりあがり（ながれが 石に あたる ところ）と 水の すじ
    stroke(ctx, [[-57, 31.2], [-52, 30.2], [-46, 31]], 'rgba(255,255,255,0.75)', 0.9);
    stroke(ctx, [[34, 31.4], [40, 30.2], [48, 30.6], [51, 31.6]], 'rgba(255,255,255,0.7)', 0.8);
    for (const [x0, x1, y] of [[-56, -40, 32.6], [-30, -8, 34], [16, 30, 33.4], [-46, -32, 35.6], [4, 20, 35.8]]) stroke(ctx, [[x0, y], [(x0 + x1) / 2, y - 0.4], [x1, y]], 'rgba(235,248,255,0.6)', 0.6);
    // カエルの かげ（石の 上だけ）
    within(ctx, [...stTop, ...stBot], () => shape(ctx, ell(-6, 16.6, 40, 1.6, 24), 'rgba(40,36,30,0.22)', null));
    // むこうの まえあしと 手（こい 色）
    padFoot(ctx, [-17, 14.8, 1.3], [[-20.2, 12.6, 0.85, 0.1], [-23, 13.6, 1, 0.1], [-23.6, 15.6, 1.05, 0.08], [-20.4, 16.8, 0.9, 0.06]], { w: 1.15, fill: '#5e5038', edge, padFill: '#6a5a40', shine: 'rgba(255,240,210,0.2)' });
    for (const f of blob(KAJIKA.far, { all: true })) shape(ctx, f, vgrad(ctx, 8, 16, ['#6e5e44', '#5a4c36']), edge, 0.45);
    // てまえの 手（4本。ゆびの 先に まるい きゅうばん。みずかきは ない）
    padFoot(ctx, [-26.6, 15.8, 1.7], [[-30.4, 13.2, 1, 0.1], [-34, 14.2, 1.2, 0.1], [-35.2, 16.6, 1.3, 0.08], [-31.2, 18.2, 1.05, 0.06]], { w: 1.35, fill: '#8a7a5a', edge, padFill: '#a09070' });
    // からだ（はいいろっぽい ちゃいろ。上は あかるく、下は くらい）
    const body = blob(KAJIKA.body);
    shape(ctx, body, lgrad(ctx, -30, -10, 10, 18, ['#a0906e', '#8e7e5e', base, '#62553e']), null);
    within(ctx, body, () => {
      // こげちゃの ふぞろいな まだら（大きさ・形・むきを そろえない。目の うしろの あたまの 上にも）
      for (const [x, y, rx, ry, r] of [[-13, -2.6, 4.4, 2.4, 0.2], [-2, -1.4, 3, 2.6, -0.3], [8, -2.4, 5.2, 2.2, 0.1], [19, 0.6, 3.6, 2.8, 0.5], [27, 4.4, 2.6, 2, 0.9], [-6, 4.6, 2.6, 1.6, 0.2], [12, 4.2, 3, 1.8, -0.2], [-24.6, -3.6, 2.6, 2.2, 0.4], [-40, 0.4, 2, 1.4, 0.1]]) {
        shape(ctx, patch(x, y - KLIFT(x), rx, ry, r, rnd, 10, 0.34), 'rgba(58,44,28,0.62)', null);
      }
      // 石の 色に にた うすい はいいろの むら
      blotches(ctx, body, 8, [2, 4], [1, 2], 'rgba(180,176,160,0.2)', 9303);
      // まえあし（からだと 同じ 色。うすい しま）
      const arm = bandOf([[-20, 7], [-14.4, 12.2], [-22.4, 15.4], [-26.4, 15.8]], [7.6, 6.8, 5.6, 4.8], 24);
      shape(ctx, arm, '#827254', null);
      crossBands(ctx, arm, [[[-19, 7.6], [-14.6, 12.2], [0.5], 2, 3.4, 3], [[-14.6, 13], [-24, 15.6], [0.5], 1.6, 2.6, 2.4]], 'rgba(58,44,28,0.6)', 9304);
      // 口の 線（はなさきから こまくの 下まで まっすぐ）と うわくちびるの うすい 色
      stroke(ctx, kUp([[-49, 4.4], [-43, 7], [-36, 8.4], [-28, 9], [-20, 9.2]]), 'rgba(230,220,196,0.35)', 1.4);
      stroke(ctx, kUp([[-49.4, 5], [-43, 7.6], [-36, 9], [-28, 9.6], [-20, 9.8]]), 'rgba(40,30,18,0.8)', 0.6);
      stroke(ctx, kUp([[-46.6, -1], [-41, -3], [-36, -4.6]]), 'rgba(255,245,220,0.35)', 1.1);
    });
    // こまかい つぶつぶ（はだ）
    pebbles(ctx, body, 9305, { dens: 150, r: 0.38, light: 'rgba(240,230,200,0.3)', dark: 'rgba(40,30,18,0.22)' });
    volume(ctx, body, { dark: 0.16, wide: 2.6, light: 0.1 });
    shape(ctx, body, null, edge, 0.6);
    // こまくと その 上の ひだ（目の うしろから かたへ）
    disc(ctx, -20.4, 1.6 - KLIFT(-20.4), 2.1, 'rgba(126,108,78,0.9)', 'rgba(60,46,30,0.35)', 0.35);
    stroke(ctx, kUp([[-26.4, -2.6], [-22, -2.4], [-18, -0.6], [-15, 3]]), 'rgba(50,38,24,0.55)', 0.9);
    stroke(ctx, kUp([[-26.4, -3.4], [-22, -3.2], [-18, -1.4]]), 'rgba(230,220,190,0.3)', 0.6);
    // 目（上に とびだす。こうさいは きんいろっぽい ちゃ、ひとみは よこに 長い）
    mEye(ctx, -31, -5.6 - KLIFT(-31), 3.9, { iris: '#b48c44', pupil: 'bar', pr: 0.52, ring: 'rgba(30,22,12,0.9)' });
    stroke(ctx, kUp([[-35.8, -7.2], [-33.6, -10.6], [-28.8, -10.6], [-26.2, -7.6]]), 'rgba(40,30,18,0.7)', 0.55);
    disc(ctx, -46.8, 0.4 - KLIFT(-46.8), 0.55, '#20180e'); // はなの あな
    // 足の ゆび（5本。ゆびの 先まで みずかき、先に 小さな まるい きゅうばん。石の 上に ひろげる）
    padFoot(ctx, [-1, 15.8, 1.7], [[-7.6, 13.4, 0.95, 0.08], [-12.4, 14, 1.05, 0.08], [-16, 15.6, 1.15, 0.06], [-16.8, 18, 1.15, 0.05], [-10.4, 19.4, 1, 0.05]], { w: 1.3, sole: 0.7, fill: '#8a7a5a', edge, padFill: '#a09070', web: 0.95, webFill: 'rgba(170,152,118,0.85)' });
    // たたんだ うしろあし（からだの よこに ひらたく ねかせる。ひざは 前、かかとは うしろ。こい よこじま）
    const lg = blob(KAJIKA.leg);
    shape(ctx, lg, lgrad(ctx, 22, 2, 6, 18, ['#988868', base, '#66583e']), null);
    const crease = [[-5, 12.8], [4, 12.4], [12, 12], [20, 11.4], [27, 10.6]];
    within(ctx, lg, () => {
      crossBands(ctx, [[-12, -4], [40, -4], [40, 11.8], [-12, 11.8]], [[[22, 8], [-4, 11.6], [0.24, 0.52, 0.8], 2.6, 6, 4]], 'rgba(58,44,28,0.66)', 9306);
      crossBands(ctx, [[-12, 12], [40, 12], [40, 18], [-12, 18]], [[[-2, 12.4], [28, 12.2], [0.2, 0.46, 0.72], 2.2, 3.4, 2.8], [[27, 13.2], [0, 15.6], [0.3, 0.62, 0.86], 1.8, 2.4, 1.8]], 'rgba(58,44,28,0.66)', 9307);
      stroke(ctx, crease.map(([x, y]) => [x, y + 0.6]), 'rgba(40,30,18,0.25)', 1.4);
      stroke(ctx, crease, 'rgba(40,30,18,0.7)', 0.55);
      stroke(ctx, [[18, 2.6], [8, 4], [-2, 7.4]], 'rgba(255,245,220,0.3)', 1.2);
    });
    pebbles(ctx, lg, 9308, { dens: 120, r: 0.35, light: 'rgba(240,230,200,0.26)', dark: 'rgba(40,30,18,0.2)' });
    volume(ctx, lg, { dark: 0.14, wide: 2, light: 0.06 });
    shape(ctx, lg, null, edge, 0.55);
  },
};

// ---------- ツチガエル（よこから・左むき・たんぼの あぜの どろの 上に すわる） ----------
// 資料の 数字: 3.5〜5.5cm（小さい。絵は はこ いっぱいに 描く）。ヒキガエルでは なく アカガエルの なかまの 体つき: どうは ほどほどに ほそく、
// はなさきは すこし とがり、うしろあしは ながい（たたんだ あしが からだの よこに ながく のびる。ここが みじかい あしの ヒキガエルとの ちがい）。
// 目の うしろの 大きな ふくらみ（耳腺）は ない。せなかと わきは ざらざらで、小さい・中くらいの いぼが たくさん、その 多くが
// たてに のびて みじかい すじ（しわ）に なる。りんかくにも でこぼこが 出る。色は くすんだ こげちゃ〜はいいろっぽい こげちゃに くろい まだら、
// あしに こい よこじま。こまくは 見える。こうさいは きんいろで よこに 長い ひとみ。のどは よごれた はいいろ。
// ヤマアカガエル（なめらかで あかい、はなさきが ながい）の 組み方から、はなさきを すこし みじかく、どうを すこし 太く した。
// 名前を かくした 絵の テストで ヒキガエルに 見えた（せなかを まるく 高く もりあげた ずんぐりの すわり方・りんかくの まるい こぶ・
// つやの ある まるい いぼ）。そこで せなかは こしへ むかって まっすぐ ぎみに 上がる アカガエルの 線に もどし（どうを うすく）、
// いぼは せなかに そって よこに ながい ひくい すじと 小さな つぶに した（まるく 高い いぼは ヒキガエルの しるし）。
// ももは ほそく ながく、ひざは ひじの そば まで 前へ（あしの ながさが ヒキガエルとの いちばんの ちがい）
const WRINKLED = (() => {
  // どうの だえん（まん中・はんけい・かたむき）。せなかの でこぼこ（いぼ）は この だえんの 上の ふちに 小さな だえんを のせて 出す
  const [cx, cy, rx, ry, rot] = [4, 18.6, 36, 11.6, 0.27];
  const ca = Math.cos(rot);
  const sa = Math.sin(rot);
  const at = (deg, out = 0) => {
    const t = (deg * PI) / 180;
    const x = Math.cos(t) * rx;
    const y = Math.sin(t) * ry;
    const px = cx + x * ca - y * sa;
    const py = cy + x * sa + y * ca;
    // 外むきの むき（だえんの ふちの 法線）
    const nx = (Math.cos(t) / rx) * ca - (Math.sin(t) / ry) * sa;
    const ny = (Math.cos(t) / rx) * sa + (Math.sin(t) / ry) * ca;
    const l = Math.hypot(nx, ny);
    return [px + (nx / l) * out, py + (ny / l) * out, Math.atan2(ny, nx) + PI / 2];
  };
  const r = seeded(9401);
  const bumps = [];
  // いぼは 大きさ・間・たかさを ふぞろいに（そろえると のこぎりや 背びれに 見える）。りんかくには ひくく ながい すじ だけを
  // すこし 出す（まるく 高い こぶを ならべると ヒキガエルの せなかに 見えた）
  for (let deg = -150; deg < -30; deg += 7 + r() * 8) {
    const rr = 0.8 + r() * 1;
    const [x, y, a] = at(deg, rr * 0.22);
    bumps.push({ e: [x, y, rr * (2.2 + r() * 1.4), rr * 0.6, a], k: 1 });
  }
  return {
    at,
    body: [
      { e: [cx, cy, rx, ry, rot] }, // どう（まるく もりあがった せなか。ヤマアカガエルより 太く みじかい）
      ...bumps,
      { e: [26, 29.4, 10.8, 10.2], k: 7 }, // おしり
      { e: [-29, 9, 15.6, 10, 0.12], k: 10 }, // あたま（ひくく 前へ。むねを 高く 上げない）
      { p: [[-37, 0.2], [-46.4, 3.2], [-55.6, 8.4], [-54.6, 10.2], [-45, 13.6], [-31, 14.8]], k: 5 }, // はなさき（とがる。ヤマアカガエルより みじかい）
      { e: [-31, 0, 5.6, 5], k: 3 }, // 目の もりあがり
      ...chain([[-19, 20, 5], [-13.6, 30.4, 3.6], [-20.6, 39.2, 2.7], [-24.6, 41, 2.3]], 3), // てまえの まえあし（ひじを うしろへ まげて、むねは ひくい）
    ],
    leg: [
      ...chain([[25, 27.6, 7.2], [8, 24.4, 5.6], [-10, 24.6, 4]], 4), // もも（ほそく ながく 前へ。ひざは ひじの そば）
      ...chain([[-10, 24.6, 3.8], [14, 33, 3.5], [38.6, 39.6, 2.9]], 3), // すね（ながい。かかとは おしりの うしろ）
      ...chain([[38.6, 40.4, 2.6], [14, 42.1, 2.2], [-9, 42.6, 1.6]], 2.5), // 足（ながい）
    ],
    far: chain([[-10, 21, 4.6], [-4.6, 31, 3.4], [-10.6, 39.8, 2.4], [-14.6, 41.4, 2.1]], 3), // むこうの まえあし
  };
})();
const wrinkledFrog = {
  group: 'trueFrog', level: 2, similar: ['japaneseToad', 'montaneBrownFrog', 'japaneseBrownFrog'],
  box: [-57, -8, 46, 46],
  draw(ctx) {
    const W = WRINKLED;
    const edge = '#2a1e12';
    const brown = '#64503a';
    const rnd = seeded(9402);
    shadowAt(ctx, -8, 44.4, 46, 2.4);
    // むこうの まえあしと ゆび（ほそく、先は とがって おわる。きゅうばんは ない）
    digits(ctx, [-11.6, 41.6], [[-17.6, 42.4], [-15.2, 43.6], [-11.6, 43.8], [-8.6, 43.2]], { w: 1.1, fill: '#4e3e2c', edge, bend: 0.05, blunt: true, taper: 0.3 });
    for (const f of blob(W.far, { all: true })) shape(ctx, f, vgrad(ctx, 14, 44, ['#56442e', '#463626']), edge, 0.45);
    // からだ（くすんだ こげちゃ）
    const body = blob(W.body, { step: 0.8 });
    shape(ctx, body, lgrad(ctx, -20, -16, 20, 40, ['#7a654a', '#6c5840', brown, '#4e3e2c']), null);
    within(ctx, body, () => {
      // のど・むね・おなかは よごれた はいいろ（口の 線より 下。のどの ふちだけ 見える）
      shape(ctx, [[-56, 9.4], [-46, 14.4], [-34, 16.2], [-24, 19], [-12, 28], [2, 34.6], [18, 40], [44, 43], [44, 47], [-56, 47]], 'rgba(150,140,120,0.9)', null);
      sprinkle(ctx, [[-50, 13], [-24, 19], [-8, 30], [-30, 34], [-50, 22]], 30, 0.7, 'rgba(70,56,40,0.4)', 9403);
      stroke(ctx, [[-24, 20.4], [-11, 29], [2, 35.6], [18, 41]], 'rgba(60,48,32,0.35)', 3);
      // くろい ふぞろいな まだら（せなか・わき。大きさ・形・むきを そろえない）
      for (const [x, y, rx, ry, rr] of [[-14, 7, 4, 2.4, 0.2], [-2, 9, 5.4, 2.8, 0.3], [14, 11, 3.6, 3, 0.2], [26, 16.4, 5, 2.6, 0.6], [6, 18, 3, 2, 0.1], [-8, 15, 2.6, 1.8, 0.3], [34, 24, 3.4, 2.4, 1], [-23, 4.4, 2.4, 2, 0.2], [-43, 5.6, 2, 1.4, 0.4], [18, 22, 2.4, 1.6, 0.6]]) {
        shape(ctx, patch(x, y, rx, ry, rr, rnd, 10, 0.36), 'rgba(22,16,10,0.62)', null);
      }
      // まえあし（こげちゃ。こい よこじま）
      const arm = bandOf([[-19, 21], [-13.6, 30.4], [-20.6, 39.2], [-24.6, 41]], [8.6, 8, 6.2, 5.2], 24);
      shape(ctx, arm, '#5e4a34', null);
      crossBands(ctx, arm, [[[-18, 23], [-14, 30.4], [0.4], 2, 4, 3.4], [[-14, 31], [-21, 39], [0.5], 1.8, 3, 2.6]], 'rgba(22,16,10,0.55)', 9404);
      stroke(ctx, [[-21.4, 24], [-16.6, 30.4], [-23, 38]], 'rgba(240,220,190,0.18)', 1.1);
      // 口の 線（はなさきから こまくの 下まで まっすぐ）と うわくちびるの すこし あかるい ふち
      stroke(ctx, [[-53.8, 8.4], [-45, 12.4], [-35, 14.2], [-25, 14.6], [-19, 14.8]], 'rgba(200,180,150,0.3)', 1.3);
      stroke(ctx, [[-54, 9.2], [-45, 13], [-35, 14.8], [-25, 15.2], [-19, 15.4]], 'rgba(20,14,8,0.85)', 0.6);
    });
    // いぼと しわ: 多くは せなかに そって よこに ながい ひくい すじ（しわ）、あいだに 小さな つぶ。上の ふちに うすい 光、下に かげ
    // （まるい いぼに つやを つけて ならべると、ヒキガエルの せなかに 見えた。
    // みじかい すじに こい かげと 光を つけると、こめつぶや たねを はりつけた ように 見えた ので、すじを ながめに して
    // かげと 光を よわめ、ひふの もりあがりに 見せる）
    within(ctx, body, () => {
      const R = seeded(9405);
      const ridge = (x, y, len, w, a) => {
        const c = Math.cos(a);
        const sn = Math.sin(a);
        const p = (u, v) => [x + c * u - sn * v, y + sn * u + c * v];
        const pts = [p(-len, 0), p(-len * 0.5, -w), p(len * 0.5, -w * 0.9), p(len, 0), p(len * 0.5, w), p(-len * 0.5, w * 0.9)];
        shape(ctx, pts.map(([px, py]) => [px + 0.15, py + 0.36]), 'rgba(18,12,6,0.34)', null);
        shape(ctx, pts, 'rgba(98,80,56,0.95)', null);
        if (len > w * 1.5) stroke(ctx, [p(-len * 0.6, -w * 0.45), p(len * 0.55, -w * 0.4)], 'rgba(176,152,114,0.22)', w * 0.5);
        else disc(ctx, x - w * 0.2, y - w * 0.3, w * 0.4, 'rgba(176,152,114,0.22)');
      };
      for (let i = 0; i < 400; i++) {
        const x = -48 + R() * 90;
        const y = -8 + R() * 38;
        // せなかと わきだけ（おなか・目の まわりは よける）
        if (y > 12 + (x + 48) * 0.22 || y > 28) continue;
        if (Math.hypot(x + 31, y) < 7 || x < -46) continue;
        const slope = 0.24 + (x + 10) * 0.006 + (R() - 0.5) * 0.3;
        if (R() < 0.72) ridge(x, y, 1.5 + R() * 3.2, 0.45 + R() * 0.3, slope);
        else ridge(x, y, 0.4 + R() * 0.35, 0.4 + R() * 0.3, slope);
      }
    });
    volume(ctx, body, { dark: 0.18, wide: 3.2, light: 0.06 });
    shape(ctx, body, null, edge, 0.6);
    // こまく（目の うしろ。からだより すこし こい ちゃいろ）
    disc(ctx, -21.4, 7.4, 2.3, 'rgba(88,68,46,0.95)', 'rgba(30,22,12,0.45)', 0.35);
    // 目（上に もりあがる。こうさいは きんいろ、ひとみは よこに 長い）
    mEye(ctx, -31, -0.2, 3.8, { iris: '#c49a3c', pupil: 'bar', pr: 0.55, ring: 'rgba(24,16,8,0.9)' });
    stroke(ctx, [[-36, -1.6], [-33.4, -5], [-28.8, -5], [-26, -2]], 'rgba(24,16,8,0.75)', 0.55);
    disc(ctx, -50.8, 5.4, 0.6, '#1a120a'); // はなの あな
    // まえあしの ゆび（4本。ほそく、先は とがって おわる）
    digits(ctx, [-24.6, 41], [[-31.6, 41.6], [-29.4, 43], [-25.8, 43.4], [-22.4, 42.8]], { w: 1.2, fill: '#5e4a34', edge, bend: 0.05, blunt: true, taper: 0.3 });
    // 足（ゆび 5本。ゆびの なかほどまで みずかき。ゆびの 先は まえの 手の すぐ うしろで とめる
    // （手の 上まで のばすと、手と 足が かさなって くまでや 木の えだの たばに 見えた）
    webbedToes(ctx, [-8, 42.6], [[-17.8, 40.2], [-20.8, 41.6], [-21.4, 43.6], [-19, 45.2], [-15.2, 45.4]], { reach: 0.66, notch: 0.46, w: 1.45, taper: 0.34, fill: '#5e4a34', edge, webFill: 'rgba(110,90,64,0.92)', webEdge: 'rgba(30,22,12,0.6)' });
    // たたんだ うしろあし（ながい。こい よこじま。小さな いぼ）
    const lg = blob(W.leg);
    shape(ctx, lg, lgrad(ctx, 26, 14, 0, 44, ['#725e44', brown, '#4a3a28']), null);
    const crease = [[-12, 27.6], [-2, 28.6], [7, 29.8], [17, 32.4], [28, 35.4], [37, 37.4]];
    const above = [[-16, 10], [48, 10], [48, 37.8], ...crease.slice().reverse(), [-16, 21]];
    const below = [[-16, 21], ...crease, [48, 37.8], [48, 46], [-16, 46]];
    within(ctx, lg, () => {
      crossBands(ctx, above, [[[25, 27.6], [-10, 24.6], [0.16, 0.4, 0.62, 0.86], 3.2, 7, 4]], 'rgba(22,16,10,0.72)', 9406);
      crossBands(ctx, below, [[[-4, 28.4], [38.6, 39.6], [0.12, 0.34, 0.56, 0.78, 0.94], 2.4, 4.2, 3], [[37, 40.8], [-7, 42.6], [0.2, 0.46, 0.72], 2, 2.6, 1.9]], 'rgba(22,16,10,0.72)', 9407);
      stroke(ctx, crease.map(([x, y]) => [x + 0.3, y + 1]), 'rgba(18,12,6,0.25)', 1.6);
      stroke(ctx, crease, 'rgba(18,12,6,0.8)', 0.6);
      stroke(ctx, [[21, 22.8], [8, 20.6], [-5, 21.4]], 'rgba(230,206,170,0.22)', 1.4);
    });
    pebbles(ctx, lg, 9408, { dens: 160, r: 0.5, light: 'rgba(200,176,140,0.35)', dark: 'rgba(18,12,6,0.3)' });
    volume(ctx, lg, { dark: 0.14, wide: 2.4, light: 0.05 });
    shape(ctx, lg, null, edge, 0.55);
  },
};

// ---------- イシカワガエル（アマミイシカワガエル。よこから・左むき・もりの ながれの こけむした 石に すわる） ----------
// 資料の 数字: 9〜12cm（大きく がっしりした カエル）。あたまは はばが ひろく、目は 大きい。こまくが 見える。うしろあしは ながく 力づよい。
// せなかと わきは あざやかな きみどり〜みどりに、もりあがった 金いろの つぶ（先が きんいろの いぼ）が びっしり。
// その 上に むらさきっぽい こげちゃの ふぞろいな まだら（アマミの ものは まだらが 小さめで ふちが ぎざぎざ）。
// あしは みどりに こげちゃの よこじまと 金の てん。ゆびさきは 大きな まるい きゅうばん（手の ゆびの あいだに みずかきは ない、
// うしろ足には みずかき）。おなかは しろっぽい。
// シュレーゲルアオガエル（なめらかな みどり いっしょく）の すわり方から、どうを ひとまわり 太く 高く、あたまを ひろく、
// はなさきを まるく みじかく した。石の 上に のせて、まえあしを のばして むねを 上げる（ほかの 4種の カエルと すわり方を かえる）
const ISHI = {
  body: [
    { e: [0, 13, 40, 17, 0.26] }, // どう（太く 高い。がっしり）
    { e: [24, 28, 13, 12.4], k: 7 }, // おしり
    { e: [-34, -2, 18.6, 12.6, 0.16], k: 10 }, // あたま（はばが ひろい）
    { p: [[-42, -12.4], [-52, -9.6], [-58.4, -4.6], [-58.4, 0.6], [-51, 5.4], [-36, 7]], k: 6 }, // はなさき（まるく みじかい）
    { e: [-35, -13.4, 6.6, 5.8], k: 3 }, // 目の もりあがり（大きい 目）
    ...chain([[-24, 15, 6.2], [-19.6, 29, 4.6], [-25, 39.6, 3.4], [-28.6, 41.6, 3]], 3), // てまえの まえあし（のばして むねを 上げる）
  ],
  leg: [
    ...chain([[24, 26, 10.4], [8, 22, 8.4], [-5, 23, 6.2]], 4), // もも（太い）
    ...chain([[-5, 23, 6], [12, 33.4, 5.2], [31, 39, 4.2]], 3), // すね（ながい）
    ...chain([[31, 40, 3.8], [16, 41.4, 3.2], [1, 42, 2.6]], 2.5), // 足
  ],
  far: chain([[-13, 17, 5.2], [-8, 30, 4], [-12.4, 38.6, 2.9], [-15.4, 40.6, 2.5]], 3), // むこうの まえあし
};
// ぎざぎざの ふちの まだら（ゆるい なみで ゆがめた 形の ふちに、小さな でっぱりと くぼみを ふぞろいに。
// でっぱりを 1つおきに そろえると 星や ぎざぎざの シールに 見えた）。
// でっぱりの 先は とがらせて きわを くっきり させる（まるく ぼやけた ふちの むらさきの まだらは、あざや かびに 見えた）
function raggedBlot(cx, cy, rx, ry, rot, rnd) {
  const out = [];
  const n = 24;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const ph = [rnd() * 6, rnd() * 6];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + rnd() * 0.12;
    const sp = rnd();
    const k = (1 + 0.2 * Math.sin(2 * a + ph[0]) + 0.12 * Math.sin(3 * a + ph[1])) * (0.8 + sp * 0.4);
    const x = Math.cos(a) * rx * k;
    const y = Math.sin(a) * ry * k;
    out.push([cx + x * c - y * s, cy + x * s + y * c, sp > 0.7 ? 1 : 0]);
  }
  return out;
}
const ishikawaFrog = {
  group: 'trueFrog', level: 3, similar: ['schlegelsFrog', 'hornedFrog'],
  box: [-64, -21, 52, 62],
  draw(ctx) {
    const edge = '#2a3a10';
    const green = '#94bc34';
    // まだらは こい むらさきがかった こげちゃ（チョコレートいろ）。うすい むらさきに すると あざや かびに 見えた
    const purple = 'rgba(72,38,44,0.96)';
    const rnd = seeded(9501);
    // こけむした 石（くらい ぬれた 石に こけの みどり。カエルの あかるい みどりが うく ように 石は くらく）
    frogStone(ctx, [[-62, 51, 1], [-58, 45.6], [-48, 43], [-32, 42, 1], [-12, 42.6], [6, 42.2, 1], [24, 42.8], [38, 43.6, 1], [47, 47.4]],
      [[51, 52.4, 1], [49, 57.4], [38, 60.4, 1], [14, 61.6], [-12, 61, 1], [-38, 60.6], [-55, 58.6, 1], [-63, 55.4]], 9502, { tone: ['#8e8a7c', '#727064', '#58564c', '#46443c'], moss: 14, cracks: [[[-30, 45.6], [-31.6, 52], [-29, 60.6]], [[16, 46], [18.6, 53], [16.6, 61]], [[40, 48], [41, 55]]] });
    shape(ctx, ell(-6, 43, 42, 1.8, 24), 'rgba(30,30,20,0.25)', null);
    // むこうの まえあしと 手（こい みどり。大きな きゅうばん）
    padFoot(ctx, [-15.4, 40.6, 1.6], [[-19, 37.6, 1.2, 0.1], [-22.4, 39.2, 1.4, 0.1], [-22.8, 42.4, 1.5, 0.08], [-19.2, 44.6, 1.3, 0.06]], { w: 1.4, fill: '#5e8424', edge, padFill: '#6e9430', shine: 'rgba(240,255,200,0.2)' });
    for (const f of blob(ISHI.far, { all: true })) shape(ctx, f, vgrad(ctx, 14, 44, ['#6a9228', '#58801e']), edge, 0.45);
    // てまえの 手（4本。ゆびの 先に 大きな まるい きゅうばん。ゆびの あいだに みずかきは ない）
    padFoot(ctx, [-28.6, 41.8, 2], [[-33.4, 38.4, 1.5, 0.1], [-37.6, 40.2, 1.8, 0.1], [-38.8, 44, 1.9, 0.08], [-34, 46.8, 1.6, 0.06]], { w: 1.7, fill: '#8cb432', edge, padFill: '#a8c84a' });
    // からだ（あざやかな きみどり。上は あかるく、わきの 下は すこし きいろっぽい）
    const body = blob(ISHI.body);
    shape(ctx, body, lgrad(ctx, -30, -22, 14, 40, ['#b6d64a', '#a4ca3c', green, '#6e9a26']), null);
    within(ctx, body, () => {
      // のど・むね・おなかは しろっぽい（口の 線より 下）
      shape(ctx, [[-60, 1.4], [-50, 6], [-38, 7.8], [-28, 10.6], [-15, 24], [0, 34], [18, 41], [46, 44], [46, 50], [-62, 50]], 'rgba(244,240,222,0.96)', null);
      stroke(ctx, [[-28, 12], [-15, 25], [0, 35], [18, 42]], 'rgba(150,160,110,0.35)', 3);
      // まえあし（みどりに こげちゃの よこじま）
      const arm = bandOf([[-23.6, 16], [-19.6, 29], [-25, 39.6], [-28.6, 41.6]], [10.6, 9.6, 7.4, 6.4], 24);
      shape(ctx, arm, '#8cb432', null);
      crossBands(ctx, arm, [[[-23, 18], [-20, 29], [0.3, 0.85], 2.4, 5, 4.2], [[-20, 30], [-25, 39], [0.5], 2, 3.6, 3]], purple, 9503);
      stroke(ctx, [[-26.6, 19], [-22.6, 28], [-28, 38]], 'rgba(250,255,220,0.3)', 1.2);
      // むらさきっぽい こげちゃの まだら（ふちが ぎざぎざ。大きさ・形・むきを ふぞろいに。目の 前・あたまにも）
      for (const [x, y, rx, ry, r] of [[-18, -6.6, 4.4, 2.8, 0.3], [-6, -4, 3, 2.4, -0.2], [6, -1.6, 5, 3, 0.4], [18, 4, 3.4, 2.6, 0.2], [28, 12, 4.6, 3, 0.9], [-10, 6, 3.6, 2.2, 0.1], [4, 10, 2.6, 2, 0.6], [16, 16, 4, 2.4, 0.3], [-44, -6.6, 2.6, 1.8, 0.2], [-28, -10, 2.2, 1.8, 0.5], [30, 24, 2.6, 2, 1.1], [-2, 18, 2.4, 1.6, 0.2]]) {
        shape(ctx, raggedBlot(x, y, rx, ry, r, rnd), purple, null);
      }
      // 口の 線（はなさきから こまくの 下まで まっすぐ）と うわくちびるの あかるい ふち
      stroke(ctx, [[-58.4, -0.6], [-50, 3.6], [-40, 5.4], [-30, 5.8], [-22, 6]], 'rgba(230,240,190,0.5)', 1.4);
      stroke(ctx, [[-58.8, 0.2], [-50, 4.4], [-40, 6.2], [-30, 6.6], [-22, 6.8]], 'rgba(30,40,12,0.85)', 0.6);
    });
    // もりあがった 金いろの つぶ（せなか・わき・あたまに びっしり。大きさを ふぞろいに、下に かげ・上に 光）
    within(ctx, body, () => {
      const R = seeded(9504);
      for (let i = 0; i < 320; i++) {
        const x = -54 + R() * 100;
        const y = -24 + R() * 50;
        if (y > 4 + (x + 54) * 0.32 || y > 30) continue;
        if (Math.hypot(x + 35, y + 13.4) < 6.6) continue;
        const r = 0.35 + R() * R() * 0.8;
        disc(ctx, x + r * 0.3, y + r * 0.4, r, 'rgba(40,50,10,0.35)');
        disc(ctx, x, y, r * 0.9, R() < 0.7 ? '#e8c444' : '#d4b038');
        disc(ctx, x - r * 0.3, y - r * 0.3, r * 0.4, 'rgba(255,250,210,0.75)');
      }
    });
    volume(ctx, body, { dark: 0.16, wide: 3.6, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // こまく（目の うしろ。みどりに うすい ちゃいろ）
    disc(ctx, -24.6, -1.6, 2.8, 'rgba(120,130,60,0.95)', 'rgba(40,50,16,0.5)', 0.4);
    // 目（大きく 上に もりあがる。こうさいは 金と みどりの まじった 色、ひとみは よこに 長い）
    mEye(ctx, -35, -13.4, 4.6, { iris: '#c0a43c', pupil: 'bar', pr: 0.52, ring: 'rgba(24,30,8,0.9)' });
    stroke(ctx, [[-41, -15], [-38, -19.2], [-32.4, -19.2], [-29.2, -15.6]], 'rgba(30,40,12,0.75)', 0.6);
    disc(ctx, -55, -5.6, 0.7, '#1a2408'); // はなの あな
    // 足の ゆび（5本。みずかきと 大きな まるい きゅうばん）
    padFoot(ctx, [1.6, 42.2, 1.9], [[-4, 37.6, 1.2, 0.1], [-9.6, 37.8, 1.45, 0.1], [-14.6, 40.2, 1.6, 0.08], [-17.4, 44.4, 1.7, 0.06], [-9.6, 47, 1.4, 0.05]], { w: 1.7, sole: 0.8, fill: '#8cb432', edge, padFill: '#a8c84a', web: 0.55, webFill: 'rgba(150,184,70,0.9)' });
    // たたんだ うしろあし（太く ながい。こげちゃの よこじまと 金の てん）
    const lg = blob(ISHI.leg);
    shape(ctx, lg, lgrad(ctx, 24, 12, 0, 44, ['#a6cc3e', green, '#648e22']), null);
    const crease = [[-8, 27.4], [0, 28.4], [10, 31], [20, 34.2], [31, 37]];
    const above = [[-16, 6], [48, 6], [48, 37.4], ...crease.slice().reverse(), [-16, 20]];
    const below = [[-16, 20], ...crease, [48, 37.4], [48, 47], [-16, 47]];
    within(ctx, lg, () => {
      // あしの しまは せなかの まだらと 同じ むらさきっぽい こげちゃで、ふちの ぎざぎざな 帯に する。
      // はば・かたむき・間を ふぞろいに し、1本は 2つに きれた まだらに、間にも 小さな まだらを おく
      // （同じ はばの たての 棒を ならべると、スイカや キュウリの しまに 見えた）
      const rb = seeded(9505);
      const bar = (clip, list) => within(ctx, clip, () => {
        for (const [x, y, rx, ry, rot] of list) shape(ctx, raggedBlot(x, y, rx, ry, rot, rb), purple, null);
      });
      // もも（じくの むき 約 186度 → しまは それに ほぼ 直角）
      bar(above, [
        [19.6, 25.2, 9.4, 2.5, 1.86], [12.4, 20.6, 4.2, 1.6, 1.42], [10.8, 29, 4.6, 1.9, 1.7], [3.2, 23.6, 7.6, 2.9, 1.6],
        [16, 31, 1.6, 1.1, 0.4], [7.4, 18.6, 1.4, 1, 0.9],
      ]);
      // すね・足（すねの じくは 約 20度）
      bar(below, [
        [2.8, 29.4, 4.8, 2.2, 1.78], [11.4, 32.8, 5.4, 1.5, 2.05], [19.4, 35.2, 5, 2.6, 1.8], [27.6, 38.4, 4.4, 1.7, 2.1],
        [23.4, 41.2, 2.6, 1.5, 1.4], [13.6, 41.8, 2.4, 1.1, 1.7], [6, 42, 1.6, 0.9, 1.5],
      ]);
      stroke(ctx, crease.map(([x, y]) => [x + 0.3, y + 1]), 'rgba(30,40,10,0.25)', 1.6);
      stroke(ctx, crease, 'rgba(30,40,10,0.8)', 0.6);
      stroke(ctx, [[22, 19], [10, 15.6], [-2, 16.6]], 'rgba(250,255,220,0.32)', 1.6);
      const R = seeded(9507);
      for (let i = 0; i < 70; i++) {
        const x = -8 + R() * 50;
        const y = 12 + R() * 32;
        const r = 0.3 + R() * 0.5;
        disc(ctx, x + 0.15, y + 0.2, r, 'rgba(40,50,10,0.3)');
        disc(ctx, x, y, r * 0.9, '#e2be40');
      }
    });
    volume(ctx, lg, { dark: 0.14, wide: 2.6, light: 0.06 });
    shape(ctx, lg, null, edge, 0.55);
  },
};

// ---------- ニホンアカガエル（よこから・左むき・おちばの 上を ひくく あるく） ----------
// 資料の 数字: 3.5〜7cm（メスが 大きい）。ほっそりして ひふは なめらか、はなさきは とがり、うしろあしが ながい（こい よこじま）。
// 色は オレンジっぽい ちゃいろ〜あかるい あかちゃいろ（ヤマアカガエルより あかるく オレンジより）。せなかの てんは すくないか ない。
// いちばんの 見分けは 背側線: 目の すぐ うしろから こしまで まっすぐ、からだの りんかくと 平行に のびる うすい 色の もりあがった すじ
// （ヤマアカガエルは こまくの うしろで せなかがわへ まがる。その まがりは 描かない）。
// 目の うしろから こまくを おおう こげちゃの もよう、その 下の うわくちびるに うすい 色の すじ。のど・おなかは てんの ない クリームいろ。
// ヤマアカガエル（herp7.js）の 組み方から、むねを 上げて すわる すがたを やめ、からだを よこに ながく ひくく ふせた すがたに した
// （どうは ほそく ながく 水平に、あたまは ひくく 前へ。うしろあしは からだの よこに「Z」の 字に たたむ。ほかの 4種とも すがたが ちがう）。
// うしろへ のばして あるく すがたは、ももが わきばらの まんなかから うしろ上へ つき出て、バッタの あしや 犬の あしに 見えた
const JBROWN = {
  body: [
    // どう（ほそいが カエルの ふかさは のこす。ほそく ながく しすぎると トカゲに 見えた）
    { e: [0, 11.4, 32, 10.8, 0.12] },
    { e: [25, 17.4, 10, 9.6], k: 6 }, // こし（ひくく ふせる。おしりは じめんの ちかく）
    { e: [18, 5.6, 10, 5.4, 0.36], k: 5 }, // こしの 骨の もりあがり（アカガエルの なかまの せなかの「かど」）
    // あたま（ひらたい）と はなさき（とがるが みじかい。あたまは からだの 3ぶんの1 くらい。はなさきを ながく のばすと、
    // ワニや カモの くちばしの ように 見えた）
    { e: [-30, 3.2, 13.6, 9.4, 0.04], k: 9 },
    { p: [[-38, -5.4], [-44.6, -2.2], [-50.8, 2.8], [-50.2, 4.4], [-44.6, 8.4], [-35, 11]], k: 4 },
    { e: [-33.4, -4.8, 5.6, 4.6], k: 3 }, // 目の もりあがり
    ...chain([[-21, 13, 4.6], [-15.6, 23.4, 3.4], [-23.4, 29, 2.4], [-27, 30.6, 2.1]], 3), // てまえの まえあし（ひじを うしろへ）
  ],
  // てまえの うしろあし（Z の 字。ヤマアカガエルと 同じ 組み方）: もも は こしの うしろの はしから わきばらを 前へ、ひざは わきの まんなか。
  // すねは ももより ほそく、ひざから うしろへ ななめに 下がって かかとは おしりの 下。足は かかとから 前へ じめんに ねかせ、
  // すねより ずっと ほそく ながく、ゆびへ むかって ほそく なる（もも・すね・足を 同じ 太さで 重ねると、ならべた パンの ように 見え、
  // あしの ながい カエルなのに あしが みじかく 見えた）。ゆびは ひじの 下まで とどく
  leg: [
    // もも（つけねは こしの まるみの 中に うめ、こしの りんかくと ひとつづきに する。ひざは 前 下の おなかの よこ。
    // ももを わきの まんなかの 高さに 水平に おくと、わきばらに はった まるい カプセルに 見えた）
    ...chain([[23, 17, 6.8], [9, 18.8, 5], [-6.4, 21.4, 3.4]], 4),
    // すね（ひざから かかとへ ながく ななめに 下がり、かかとは おしりの うしろ下に 出る。かかとを こしの まるみの 中に
    // おさめると、ももと すねが 1つの かたまりに なった）
    ...chain([[-6.4, 21.4, 3.1], [15, 25.4, 2.9], [36.4, 28.4, 2.4]], 3),
    ...chain([[37.2, 30.2, 2.1], [17, 30.8, 1.6], [-3, 31.2, 1]], 2.5), // 足（ほそく ながい。じめんに ねかせる）
  ],
  far: chain([[-17, 16, 3.6], [-11.6, 23.4, 2.7], [-18.4, 29.2, 2], [-21.4, 30.6, 1.8]], 3), // むこうの まえあし（てまえの すぐ うしろ）
};
const japaneseBrownFrog = {
  group: 'trueFrog', level: 2, similar: ['montaneBrownFrog', 'wrinkledFrog'],
  box: [-52, -11, 40, 34],
  draw(ctx) {
    const edge = '#5a2c10';
    const orange = '#d0844a';
    shadowAt(ctx, -8, 32.4, 44, 2.2);
    // むこうの うしろあしは てまえの あしの かげで 見えない（おなかの 下に 足を 出すと、あしが まんなかに あつまって 見えた）
    // むこうの まえあしと ゆび（ほそく、先は とがって おわる。アカガエルには きゅうばんが ない）
    digits(ctx, [-21.4, 30.8], [[-27.4, 30.4], [-26.2, 32], [-22.8, 32.8], [-19.6, 32.4]], { w: 0.95, fill: '#965630', edge, bend: 0.05, blunt: true, taper: 0.3 });
    for (const f of blob(JBROWN.far, { all: true })) shape(ctx, f, vgrad(ctx, 14, 32, ['#a8643a', '#8c4e2a']), edge, 0.45);
    // からだ（オレンジっぽい ちゃいろ。上が あかるい）
    const body = blob(JBROWN.body);
    shape(ctx, body, lgrad(ctx, -10, -8, 4, 26, ['#e4a066', '#d88e54', orange, '#b06838']), null);
    const rnd = seeded(9601);
    within(ctx, body, () => {
      // せなかの こい てんは ごく すこし（ないに ちかい）
      for (const [x, y, r] of [[-6, 4.6, 1.2], [9, 6.8, 0.9], [20, 10.4, 1.1]]) shape(ctx, patch(x, y, r, r * 0.7, rnd() * PI, rnd, 9, 0.2), 'rgba(110,52,22,0.45)', null);
      // のど・むね・おなかは てんの ない クリームいろ（口の 線より 下）
      shape(ctx, [[-50.6, 4.8], [-45, 8.8], [-38, 11.4], [-28, 14.6], [-12, 20.4], [6, 22.6], [22, 25.4], [40, 26], [40, 40], [-56, 40]], 'rgba(248,236,214,0.97)', null);
      stroke(ctx, [[-28, 15.6], [-12, 21.4], [6, 23.6], [22, 26.4]], 'rgba(170,120,80,0.3)', 2.4);
      // まえあし（オレンジちゃ。うすい しま）
      const arm = bandOf([[-21, 14], [-15.6, 23.4], [-23.4, 29], [-27, 30.6]], [8, 6.6, 4.8, 4.2], 24);
      shape(ctx, arm, '#c87a44', null);
      crossBands(ctx, arm, [[[-19, 17], [-16, 24], [0.4, 0.95], 1.8, 3.4, 2.8], [[-17, 25], [-25, 30], [0.55], 1.5, 2.4, 2]], 'rgba(100,44,16,0.6)', 9602);
      stroke(ctx, [[-23.6, 16], [-19, 23], [-24.6, 28]], 'rgba(255,230,200,0.3)', 1);
      // 目の うしろの こげちゃの もよう（目の うしろから こまくを おおって かたの 前まで。上の ふちは 背側線の すぐ 下で まっすぐ）
      const mask = [[-31.6, -2.2], [-26, -0.6], [-20, 1.2], [-15.6, 2.6], [-13.6, 6.4, 1], [-18, 8.4], [-25, 9], [-31, 8.6], [-35.4, 5.8], [-36, 1]];
      shape(ctx, mask, lgrad(ctx, -36, 0, -14, 6, ['rgba(92,42,18,0.95)', 'rgba(80,36,14,0.95)', 'rgba(96,46,22,0.85)']), null);
      // うわくちびるの うすい 色の すじ（はなさきから もようの 下を とおって かたへ）
      shape(ctx, bandOf([[-49, 3.8], [-45, 6.8], [-40, 8.8], [-33, 9.8], [-24, 10.2], [-16, 10], [-11, 11]], [0.7, 1.4, 1.8, 2, 2, 1.6, 0.5], 30), 'rgba(246,226,190,0.95)', null);
      // 口の 線（まっすぐ。はしを 上げない）
      stroke(ctx, [[-49.8, 4.6], [-45, 8], [-40, 10.2], [-34, 11.2], [-27, 11.6]], 'rgba(60,24,8,0.85)', 0.55);
      // はなすじの 光と 目の 前の こい すじ（うすく）
      stroke(ctx, [[-46.4, -0.4], [-42, -3], [-38.6, -5]], 'rgba(255,236,210,0.4)', 1.2);
      stroke(ctx, [[-48.4, 1.6], [-43.4, -1], [-38.4, -3.2]], 'rgba(100,44,16,0.4)', 1);
    });
    within(ctx, body, () => sprinkle(ctx, [[-28, -6], [-6, 0], [14, 4], [34, 10], [20, 18], [0, 16], [-20, 8]], 26, 0.3, 'rgba(110,52,22,0.2)', 9603));
    volume(ctx, body, { dark: 0.14, wide: 3.2, light: 0.12 });
    shape(ctx, body, null, edge, 0.6);
    // まえあしの ゆび（4本。ほそく、先は とがって おわる）
    digits(ctx, [-27, 31], [[-33.6, 31], [-32, 32.6], [-28.4, 33.2], [-25.2, 32.4]], { w: 1.05, fill: '#c87a44', edge, bend: 0.05, blunt: true, taper: 0.3 });
    // こまく（もようの 中。目より 小さい まる）
    disc(ctx, -24, 3.4, 2.3, 'rgba(110,54,26,0.95)', 'rgba(170,110,70,0.6)', 0.4);
    disc(ctx, -24.8, 2.6, 0.7, 'rgba(220,170,120,0.3)');
    // 背側線: 目の すぐ うしろから こしまで まっすぐ（からだの 上の りんかくと 平行。まがりは つけない）。
    // もりあがりは 下に かげ・上に 光（りんかくより 2 くらい 下に 引く）
    const ridge = [[-30, -4.2], [-20, -1.6], [-8, 1.6], [3, 3.6], [12, 4.6], [20, 6], [27, 9.6]];
    within(ctx, body, () => {
      stroke(ctx, ridge.map(([x, y]) => [x + 0.3, y + 1]), 'rgba(110,48,16,0.45)', 1.7);
      stroke(ctx, ridge, '#f2c48e', 1.6);
      stroke(ctx, ridge.map(([x, y]) => [x - 0.1, y - 0.4]), 'rgba(255,248,230,0.6)', 0.55);
    });
    // 目（上に もりあがる。こうさいは きんいろっぽい ちゃいろ、ひとみは よこに 長い）
    mEye(ctx, -33.4, -4.8, 3.9, { iris: '#d0a050', pupil: 'bar', pr: 0.55, ring: 'rgba(50,22,8,0.9)' });
    stroke(ctx, [[-38.6, -6.2], [-36, -9.6], [-31, -9.6], [-28.4, -6.6]], 'rgba(80,34,12,0.75)', 0.55);
    disc(ctx, -46.4, 1, 0.55, '#2a1006'); // はなの あな
    // てまえの 足（ゆびは ながく 先が とがり、みずかきは なかほどまで。ゆびの 先は ひじの 下で、まえの 手とは はなす）
    webbedToes(ctx, [-2.4, 31], [[-13.4, 29.4], [-17, 30.4], [-17.6, 32], [-14.6, 33.2], [-10, 33.2]], { w: 1, fill: '#c47640', edge, webFill: 'rgba(170,100,56,0.85)', webEdge: 'rgba(90,40,14,0.6)', taper: 0.26 });
    // たたんだ うしろあし（Z の 字。こい よこじま）。もも と すねの さかいの しわで 2つに わける
    const lg = blob(JBROWN.leg);
    shape(ctx, lg, lgrad(ctx, 26, 10, 14, 32, ['#dc9658', '#cc8048', '#a86034']), null);
    // もも と すねの さかい（ももの 下の ふち）。すねは この 下から ななめに のぞく
    const crease = [[-5.6, 23.6], [2, 23.6], [10, 23.8], [18, 24.2], [24, 23.8], [30, 21.6]];
    const above = [[-12, 6], [44, 6], [44, 21.6], ...crease.slice().reverse(), [-12, 23.6]];
    const below = [[-12, 23.6], ...crease, [44, 21.6], [44, 36], [-12, 36]];
    within(ctx, lg, () => {
      // ももの しまは 間・はば・長さを ふぞろいに（同じ はばの 棒を 同じ 間で ならべると バーコードに 見える）:
      // こしの そばに 太い 1本、まんなかに ほそい 2本を よせて、ひざの ちかくに 1本。上の 半分だけの みじかい しまを 1本
      crossBands(ctx, above, [
        [[23, 17], [-6.4, 21.4], [0.12], 3, 7, 4.4],
        [[23, 17], [-6.4, 21.4], [0.38, 0.48], 1.6, 6, 4.4],
        [[23, 17], [-6.4, 21.4], [0.8], 2.4, 5, 3.6],
        [[20, 13.4], [-3, 18], [0.64], 1.8, 2.4, 1.9],
      ], 'rgba(96,38,12,0.72)', 9604);
      crossBands(ctx, below, [
        [[-6.4, 21.4], [36.4, 28.4], [0.26, 0.5, 0.72, 0.9], 1.9, 3.4, 2.8], // すね
        [[36, 30.2], [-3, 31.2], [0.2, 0.5], 1.4, 2.2, 1.3], // 足
      ], 'rgba(96,38,12,0.72)', 9605);
      stroke(ctx, crease.map(([x, y]) => [x + 0.3, y + 0.9]), 'rgba(80,30,8,0.22)', 1.4);
      stroke(ctx, crease, 'rgba(90,36,10,0.8)', 0.55);
      stroke(ctx, [[25, 12.6], [14, 15], [1, 18.2]], 'rgba(255,236,210,0.32)', 1.2);
    });
    volume(ctx, lg, { dark: 0.14, wide: 2.2, light: 0.06 });
    shape(ctx, lg, null, edge, 0.55);
  },
};

// ---------- アイゾメヤドクガエル（あおい すがた。よこから・左むき・はっぱの 上に すわる） ----------
// 資料の 数字: 3〜5cm（イチゴヤドクガエルより ずっと 大きく がっしり。絵は はこいっぱいに 大きく 描く）。
// いちばんの 見分けは すがた: あたまの うしろで せなかが ねこぜの ように 高く まるく もりあがる（あたまは ひくく 下げる）。
// はだは つやつやで なめらか。からだは そらいろ〜あかるい コバルト。せなかと あたまに 大きさの ふぞろいな くろい てん（わきは すくない）。
// てあしは せなかより こく あざやかな あお（くろい てんは 小さく すこし）、おなかも こい あお。目は くろい。
// ゆびさきは ひらたい まるい きゅうばん。
// イチゴヤドクガエル（herp5.js）の 組み方から、むねを 上げて すわる すがたを やめ、あたまを 下げて せなかを まるく 高く した
// （どうを 太く まるく、うでは みじかめで ひじを すこし はる）
const BDART = {
  body: [
    // どう（太い。うしろへ 下がる むきに かたむけて、せなかを てっぺんから おしりへ ながい 下り坂に する。
    // まるい どうを そのまま 置くと せなかが ドームに なり、豆の ような かたまりに 見えた）
    { e: [3, 18, 26, 14.4, 0.4] },
    { e: [-8, 4, 14, 10.6, -0.24], k: 9 }, // ねこぜの てっぺん（あたまの すぐ うしろ・かたの 上が いちばん 高い）
    { e: [-19, 8.6, 9, 6.4, -0.4], k: 6 }, // あたまから てっぺんへの のぼり（ここが くぼむと せなかに 荷物を しょった ように 見えた）
    { e: [20, 28.4, 10, 10], k: 6 }, // おしり（ひくい）
    { e: [-29, 15, 13.4, 10, 0.42], k: 8 }, // あたま（ひくく 下げる）
    { p: [[-34, 10], [-41, 13.4], [-44.6, 18.4], [-43.4, 22.4], [-37, 24], [-29, 23]], k: 5 }, // まるい はなさき
    { e: [-30, 9.4, 5.4, 5], k: 3 }, // 目の もりあがり
    ...chain([[-20, 23, 4.8], [-16.4, 32, 3.6], [-22.6, 38.6, 2.6], [-25.6, 40.4, 2.2]], 3), // てまえの まえあし（ひじを すこし はる）
  ],
  leg: [
    ...chain([[19, 28, 6.8], [4, 25.4, 5.4], [-5, 26.6, 4.2]], 3), // もも（まえへ。ひざは うでの うしろ）
    ...chain([[-5, 26.6, 4], [8, 33.4, 3.4], [20, 37.6, 2.8]], 2.5), // すね
    ...chain([[20, 38.2, 2.6], [8, 40.2, 2.1], [-3, 40.8, 1.7]], 2), // 足
  ],
  far: chain([[-11, 22, 4.2], [-7.6, 31.6, 3.2], [-13.6, 38.6, 2.3], [-16.6, 40.4, 2]], 3), // むこうの まえあし
};
const blueDartFrog = {
  group: 'poisonFrog', level: 2, similar: ['strawberryPoisonFrog'],
  box: [-60, -9, 48, 50],
  draw(ctx) {
    const edge = '#0c2250';
    const deep = '#1d56c0';
    const rnd = seeded(9701);
    // はっぱ（すこし 上から 見た ひろい はっぱ。くらめの みどりで、あおい カエルが うく ように）
    const leaf = [[-60, 44.4], [-50, 40.6], [-34, 38.6], [-12, 38], [10, 38.4], [30, 39.6], [44, 41.6], [47.6, 43.4], [44, 45.6], [30, 48], [10, 49.6], [-12, 49.8], [-34, 48.8], [-50, 47]];
    shape(ctx, leaf, lgrad(ctx, 0, 38, 0, 50, ['#7aa84e', '#5c8e3c', '#4a7a30']), '#2e4c1c', 0.5);
    within(ctx, leaf, () => {
      stroke(ctx, [[-58, 44.4], [-30, 43.6], [0, 43.4], [30, 43.6], [46, 43.4]], 'rgba(220,240,180,0.55)', 0.9); // まんなかの すじ
      for (const x of [-44, -26, -8, 10, 28]) {
        stroke(ctx, [[x, 43.4], [x + 6, 40.2], [x + 12, 38.6]], 'rgba(220,240,180,0.3)', 0.5);
        stroke(ctx, [[x, 43.6], [x + 6, 46.8], [x + 12, 49]], 'rgba(30,60,20,0.3)', 0.5);
      }
      stroke(ctx, [[-50, 40.4], [-20, 38.6], [20, 38.8], [42, 41.4]], 'rgba(255,255,230,0.35)', 0.8);
    });
    shape(ctx, ell(-8, 41, 34, 2, 24), 'rgba(20,40,20,0.3)', null);
    // むこうの まえあしと ゆび（こい あお）
    padFoot(ctx, [-16.6, 40.6, 1.5], [[-20.6, 38.8, 0.9, 0.1], [-22.2, 40.8, 1, 0.1], [-20.6, 42.6, 1, 0.08], [-17.4, 43, 0.9, 0.06]], { w: 1.1, fill: '#173f96', edge, padFill: '#1d4aa8', shine: 'rgba(220,235,255,0.25)' });
    for (const f of blob(BDART.far, { all: true })) shape(ctx, f, vgrad(ctx, 20, 42, ['#1a4aa8', '#133a88']), edge, 0.45);
    // からだ（そらいろ。上が あかるく、下ほど こい あお）
    const body = blob(BDART.body);
    shape(ctx, body, lgrad(ctx, -8, -8, 6, 36, ['#9cd8f8', '#6cbcee', '#48a0e0', '#2c74c8']), null);
    within(ctx, body, () => {
      // おなか・のどは こい あお
      shape(ctx, [[-44, 20], [-37, 24.4], [-28, 25], [-18, 28], [-4, 33], [14, 36.4], [34, 36], [34, 50], [-46, 50]], 'rgba(30,80,176,0.75)', null);
      // まえあし（せなかより こい あお。かたから 下）。つけねは はばを ひろく して からだから はえる ように する
      // （かたに まるい 玉を おくと おもちゃの 関節に 見えた）
      const arm = bandOf([[-20.4, 22.6], [-19.6, 26], [-16.4, 32], [-22.6, 38.6], [-25.6, 40.4]], [11, 8.8, 7.2, 5.6, 4.8], 26);
      shape(ctx, arm, deep, null);
      stroke(ctx, [[-22.6, 26], [-19, 32], [-24, 37.6]], 'rgba(220,240,255,0.5)', 0.9);
      // 口の 線（みじかく まっすぐ。うしろの はしは 上げない: はしが 上がると にっこり わらった 顔に 見えた）
      stroke(ctx, [[-44, 20.4], [-38, 23], [-31, 23.6], [-25.6, 23.9]], 'rgba(8,24,60,0.8)', 0.55);
      // くろい てん（せなか・あたまに 大きさ ふぞろいに。わきは すくなく 小さく）
      for (const [x, y, rx, ry, r] of [[-16, -2, 3.4, 2.4, 0.3], [-4, -4.4, 2.6, 2, -0.2], [6, -0.6, 3.8, 2.6, 0.5], [16, 6, 2.8, 2.2, 0.8], [-8, 5, 2.2, 1.6, 0.1], [3, 9, 1.8, 1.4, 0.4], [-24, 3.4, 2, 1.6, 0.5], [-36, 11, 1.6, 1.2, 0.6], [22, 15, 2.2, 1.6, 1], [12, 14, 1.4, 1.1, 0.2], [-14, 12, 1.4, 1, 0.3], [27, 22, 1.6, 1.2, 0.9], [-1, 17, 1.2, 0.9, 0.2], [8, 22, 1, 0.8, 0.4], [-26, 0.8, 1.4, 1.1, 0.2]]) {
        shape(ctx, patch(x, y, rx, ry, r, rnd, 11, 0.2), '#0a1222', null);
      }
    });
    volume(ctx, body, { dark: 0.18, wide: 3.2, light: 0.08 });
    // つやの 光（ぬれた ような はだ: ねこぜの てっぺん・あたま・おしり）
    within(ctx, body, () => {
      stroke(ctx, [[-22, -0.6], [-12, -5.4], [0, -6.2], [10, -3.4]], 'rgba(255,255,255,0.35)', 4);
      stroke(ctx, [[-20, -1.6], [-11, -5.4], [-1, -6]], 'rgba(255,255,255,0.9)', 1.3);
      stroke(ctx, [[16, 4.6], [22, 10.4]], 'rgba(255,255,255,0.7)', 1);
      stroke(ctx, [[-41, 14.4], [-37.6, 11.6]], 'rgba(255,255,255,0.8)', 0.9);
    });
    shape(ctx, body, null, edge, 0.6);
    // まえあしの ゆび（4本。先は ひらたい まるい きゅうばん。玉を じめんに ならべた ように 見えない よう、ゆびを 見せて 先だけ ひろげる）
    padFoot(ctx, [-25.6, 40.6, 1.8], [[-30.4, 38.6, 1.05, 0.1], [-32.8, 40.6, 1.15, 0.1], [-31.4, 42.8, 1.15, 0.08], [-27.6, 43.4, 1, 0.06]], { w: 1.25, fill: deep, edge, padFill: '#2a66cc' });
    // 目（くろく まるい。光は 小さく 1つ）
    mEye(ctx, -30, 9.4, 4, { iris: '#0e0e14', pupil: 'round', pr: 0.6, ring: 'rgba(4,6,14,0.95)' });
    // 目の もりあがりの ふち（うすく ほそく、もりあがりの りんかくに そわせる。こい 線だと まゆげに 見えた）
    stroke(ctx, [[-35.2, 7.8], [-33.4, 5.2], [-30, 4.4], [-26.6, 5.4], [-25, 7.6]], 'rgba(8,24,60,0.28)', 0.4);
    disc(ctx, -42.6, 16.6, 0.5, '#06142e'); // はなの あな
    // たたんだ うしろあし（せなかより こい あお。くろい てんは 小さく すこし）
    const lg = blob(BDART.leg);
    shape(ctx, lg, lgrad(ctx, 18, 16, 4, 42, ['#3a78d8', deep, '#16449e']), null);
    within(ctx, lg, () => {
      for (const [x, y, r] of [[10, 24, 1], [2, 29, 0.8], [14, 33, 0.9], [6, 39.6, 0.6], [22, 28, 0.7]]) shape(ctx, patch(x, y, r, r * 0.8, rnd() * PI, rnd, 9, 0.2), '#0a1630', null);
      stroke(ctx, [[-1, 30], [10, 35], [21, 39.4]], 'rgba(8,20,60,0.3)', 2);
    });
    volume(ctx, lg, { dark: 0.16, wide: 2, light: 0.06 });
    within(ctx, lg, () => {
      stroke(ctx, [[16, 22.2], [7, 20.6], [-2, 22]], 'rgba(255,255,255,0.75)', 1.2);
      stroke(ctx, [[2, 30.4], [12, 35]], 'rgba(220,235,255,0.55)', 0.9);
    });
    shape(ctx, lg, null, edge, 0.55);
    // 足の ゆび（5本。先は ひらたい まるい きゅうばん。みずかきは ない）
    padFoot(ctx, [-3, 41, 1.6], [[-8, 38.4, 0.9, 0.1], [-12.2, 39.2, 1, 0.1], [-14.8, 41.2, 1.05, 0.08], [-13, 43.2, 1, 0.06], [-8.6, 43.8, 0.9, 0.05]], { w: 1.1, sole: 0.6, fill: deep, edge, padFill: '#2a66cc' });
  },
};

// ---------- イボイモリ（オキナワイボイモリ。よこから・左むき・すこし 上から 見て、もりの おちばの 上を あるく） ----------
// 資料の 数字: 全長 14〜20cm（メスが 大きい。日本の イモリで いちばん 大きい）。りくで くらす。
// からだは はばが ひろく ひらたく、ずんぐり。あしは みじかく がっしり。目は 小さい。ぜんたいが くろっぽい こげちゃで、はだは ざらざらの つぶつぶ。
// あたまは ひらたい 三角で、うしろの かどに 骨の でっぱり（ワニの ような ごつごつ）。
// いちばんの 見分けは わきの いぼ: どうの よこに 大きな こぶの ような いぼが 1れつに ならぶ（ろっ骨の 先が おしだして いる）。
// いぼの 先は オレンジ。せぼねに そって ひくい 骨の すじ。しっぽの 下の ふち・おしりの まわり・足の うらも オレンジ。
// しっぽは 中くらいの 長さで よこから おしつぶした 板（シリケンイモリほど 高く ながくは ない）。
// トウキョウサンショウウオ（herp7.js）の 組み方（芯に そった どう・しっぽ）から、どうを 太く ずんぐりに、あたまを 三角の くさびに、
// あしを 太く みじかく した。トカゲに 見えない ように うろこは 描かず、しめった つぶつぶの はだと、ゆびの 先の まるい イモリの あしに する
const CROC = (() => {
  const G = 19.4;
  // あしは みじかく 太く、かたと こしから よこへ はり出す（おなかは じめんの すぐ 上。足の うらは オレンジ）。
  // あしを からだの 下へ はしらの ように 立てると、トカゲや ワニの こどもに 見えた
  const nearF = [[-55, 9.4, 4.8], [-62.4, 13.6, 3.8], [-64, 17, 3.1]];
  const farF = [[-49, 8.6, 4.2], [-43.6, 12.6, 3.2], [-43, 15.6, 2.6]];
  const nearH = [[-6, 9.4, 5.6], [3.4, 13.6, 4.2], [2.4, 17, 3.3]];
  const farH = [[1, 8.6, 4.8], [9.6, 12.6, 3.5], [10, 15.6, 2.8]];
  const palmF = { e: [-65.4, 17.8, 3.8, 1.6, 0], k: 1.4 };
  const palmH = { e: [2, 17.8, 4, 1.6, 0], k: 1.4 };
  // どうの 芯（ほぼ まっすぐ。りくを あるくので しっぽは じめんに ちかく 下げる）
  const spine = [[-64, 2.4], [-44, 3.2], [-22, 3.4], [0, 3]];
  const tail = [[0, 3], [18, 5.4], [36, 8.2], [54, 10.6], [70, 12.2], [84, 13]];
  // しっぽは たかさの ある ひらたい 板で、先の ほうで ほそく なり、先は とがって おわる（つけねから ずっと ほそく なると
  // トカゲの しっぽに 見えた。先を 2.6 の はばで 切ると、まるい きりくちに 見えた）
  const tailW = [17.4, 16.4, 15.2, 13.8, 12, 9.8, 7, 4, 1.2, 0.3];
  // わきの こぶの いぼ（ろっ骨の 先。せなかと わきの さかいめ あたりに 1れつ）。どうの まんなかで いちばん 大きく、
  // かたと こしへ 小さく。間・高さ・オレンジの 先の 大きさも ふぞろいに（同じ 玉を おなじ 間で ならべると ボタンや ビーズの 列に 見えた）。
  // [x, y, はんけい, オレンジの 先の 大きさ]
  const knobs = [[-54, -0.2, 1.5, 0.46], [-48.6, -0.9, 2.1, 0.6], [-42.4, -1.3, 2.6, 0.48], [-35.8, -1.9, 3.1, 0.66], [-29.6, -1.4, 2.8, 0.44], [-22.6, -1.7, 3.2, 0.62], [-16.8, -1.1, 2.6, 0.52], [-11.6, -0.5, 2.1, 0.68], [-7, 0.3, 1.5, 0.42]];
  // むこうがわの 列（すこし 上から 見るので せなかの りんかくの すぐ 内がわ。小さく、頭だけ りんかくを すこし こぶに する）
  const farKnobs = [[-50.4, -5.8, 1.1, 0.4], [-44.6, -6.3, 1.5, 0.34], [-38.2, -6.5, 1.8, 0.5], [-32.2, -6.5, 1.7, 0.32], [-25.6, -6.6, 2, 0.46], [-19.6, -6.4, 1.6, 0.36], [-14, -6.1, 1.4, 0.5], [-8.6, -5.6, 1, 0.32]];
  return {
    G, nearF, farF, nearH, farH, spine, tail, tailW, knobs, farKnobs,
    legs: [[...chain(nearF, 2.4), palmF], [...chain(nearH, 2.8), palmH]],
    body: [
      // あたま（ひらたい 三角の くさび: うしろが ひろく 高く、はなさきへ ほそく なる。うしろの かどは 骨の こぶが りんかくから つき出る）。
      // 長さは 全長の 7分の1 くらいに みじかく（ながい くさびに すると ワニの こどもに 見えた）
      { p: [[-88.1, 4.4], [-86.1, 0.4], [-81.3, -2.2], [-75, -4.4], [-69.8, -6.4], [-66.8, -8], [-64.4, -8.8], [-62.2, -7.8], [-60.5, -5], [-60, 8.8], [-69.5, 10.6], [-75.8, 10.3], [-80.5, 9.7], [-84, 8.9], [-86.5, 7.4]], k: 3 },
      { e: [-65.2, -7.8, 3.4, 2.2, -0.25], k: 1.6 }, // うしろの かどの 骨の こぶ（目の うしろ上）
      // はなさき（まるく にぶい。とがらせると トカゲの あたまに 見えた）。下の ふちは あごの 線より 内がわ（はみ出すと あごの 下に だんが 出た）
      { e: [-84.6, 4.2, 4.6, 4.4], k: 2 },
      // どう（太く ずんぐり。くびは すこし ほそく して、あたまの かどの こぶが りんかくで わかる ように する）
      ...tailParts(spine, [16.4, 19.6, 20.4, 18.6], { n: 14, k0: 4, k1: 0.4 }),
      // しっぽは つなぎめの ない 1まいの 形（みじかい 部品を つなぐと、先の ほそい ところで ふちが だんだん・なみなみに 見えた）。
      // つけねは どうの 中から はじめる（つけねの かどが せなかの 線から こぶに なって 出た）
      { p: bandShape([[-8, 3.3], ...tail], [18.2, ...tailW], { n: 44 }), k: 3 },
      ...chain(nearF, 2.4),
      palmF,
      ...chain(nearH, 2.8),
      palmH,
    ],
    far: [...chain(farF, 2.2), { e: [-42.6, 16.2, 3.2, 1.3, 0], k: 1.3 }, ...chain(farH, 2.4), { e: [10.4, 16.2, 3.4, 1.3, 0], k: 1.3 }],
  };
})();
// こぶの いぼ 1つ（からだと 同じ くろっぽい こげちゃの もりあがった こぶの てっぺんに、小さな オレンジの 先）。
// 名前を かくした 絵の テストで、オレンジを 大きく ぬった こぶは「きず・おでき・もえる 炭」に 見えた。オレンジは こぶの 先の
// 小さな 点に とどめ、こぶの 形は かげと 光で 見せる（つやの 玉に すると ボタンや ビーズに 見えた ので 光は 小さく）。
// tip = オレンジの 先の 大きさ（こぶの はんけいに たいする わりあい）
function croKnob(ctx, x, y, r, rnd, orange, tip = 0.5) {
  shape(ctx, patch(x + 0.4, y + 0.9, r * 1.05, r * 0.95, 0, rnd, 10, 0.1), 'rgba(6,4,2,0.45)', null);
  const k = patch(x, y, r * (0.95 + rnd() * 0.15), r * (0.82 + rnd() * 0.14), rnd() * PI, rnd, 11, 0.12);
  shape(ctx, k, rgrad(ctx, x - r * 0.3, y - r * 0.5, r * 1.3, ['#56443a', '#3a2c22', '#261c14']), null);
  // こぶの 先の オレンジ（てっぺんより すこし 外がわ。大きさは こぶごとに ふぞろいに）
  const tr = r * (0.26 + tip * 0.22);
  const tx = x - r * 0.06 + (rnd() - 0.5) * r * 0.15;
  const ty = y - r * 0.5;
  shape(ctx, ell(tx, ty, tr * 1.15, tr * 0.9, 12, (rnd() - 0.5) * 0.4), orange, null);
  disc(ctx, tx - tr * 0.35, ty - tr * 0.3, Math.max(0.2, tr * 0.32), 'rgba(255,236,200,0.7)');
  shape(ctx, k, null, 'rgba(10,6,4,0.55)', 0.35);
}
const crocodileNewt = {
  group: 'newt', level: 3, similar: ['swordtailNewt', 'fireSalamander'],
  box: [-89, -12, 86, 21],
  draw(ctx) {
    const C = CROC;
    const edge = '#140e0a';
    const farC = '#1e1612';
    const orange = '#ec7e26';
    const rnd = seeded(9804);
    groundShadow(ctx, -78, 84, C.G - 0.4);
    // もりの しめった じめんの あさい 水たまり（前の 半分の 足もと。手・足の まわりに 水の わ）。
    // 名前を かくした 絵の テストで、かわいた じめんの 上では 2回とも まず トカゲに 見えた（ぬれた ところに いる ことを 見せる）
    puddle(ctx, -86, 22, C.G - 0.3, 3.6, [[-65.4, 18.2, 4.2], [2.4, 18.2, 4.4], [-43, 16.4, 2.4]], 9805);
    // むこうの あしと ゆび（みじかく 太い ゆびを ひろげる。先は まるい）
    thinToes(ctx, [-44.4, 16.2], 4, 172, 120, 4, 1.4, farC, edge, { flat: 0.42 });
    thinToes(ctx, [12, 16.2], 5, 30, 130, 4.2, 1.4, farC, edge, { flat: 0.42 });
    farFill(ctx, C.far, farC, edge, 2);
    // からだ（くろっぽい こげちゃ。せなかは こく、わきの 下は すこし ちゃいろ）
    const body = blob(C.body, { k: 4, step: 0.6 });
    shape(ctx, body, vgrad(ctx, -6, 18, ['#231a14', '#2e221a', '#3a2c22', '#4a382a']), null);
    within(ctx, body, () => {
      // しっぽの 下の ふちと おしりの まわりは オレンジ（小さな 絵でも 色の 面に 見える はばで）
      const tc = resample(C.tail, 30);
      const tw = (i) => {
        const x = (i / 29) * (C.tailW.length - 1);
        const j = Math.min(C.tailW.length - 2, Math.floor(x));
        return C.tailW[j] + (C.tailW[j + 1] - C.tailW[j]) * (x - j);
      };
      // オレンジの 帯は しっぽの 先の 2 手前で 消える（先まで ぬると、先の 下に オレンジの かぎが できた）
      const tipX = C.tail[C.tail.length - 1][0];
      const low = tc.map(([x, y], i) => [x, y + tw(i) / 2]);
      const top = low.map(([x, y], i) => {
        const fade = Math.max(0, Math.min(1, (tipX - 2 - x) / 5));
        return [x, fade > 0 ? y - Math.max(0.7, 3.6 * (1 - i / 32)) * fade : y + 0.8];
      });
      shape(ctx, [[-8, 14], [-2, 10.8], ...top, [88, 20], [-8, 20]], orange, null);
      stroke(ctx, top.slice(0, 27), 'rgba(40,20,8,0.3)', 0.6);
      // あしは からだと 同じ 色（足の うらは オレンジが すこし のぞく）
      for (const part of C.legs) shape(ctx, blob(part, { k: 2, step: 0.5 }), vgrad(ctx, 8, 19, ['#2e221a', '#3a2c22']), null);
      for (const [x, y] of [[-65.4, 18.7], [2, 18.7]]) shape(ctx, ell(x, y, 3.2, 0.9, 12), 'rgba(236,126,38,0.85)', null);
      // ざらざらの つぶつぶ（あかるい つぶと こい くぼみ。うろこに 見えない よう ならべず ばらまく）
      const area = [[-90, -8], [-60, -10], [0, -8], [60, 2], [88, 10], [60, 18], [0, 16], [-60, 14], [-90, 10]];
      sprinkle(ctx, area, 560, 0.42, 'rgba(120,100,84,0.5)', 9801);
      sprinkle(ctx, area, 280, 0.36, 'rgba(8,4,2,0.5)', 9802);
      // わきの 小さな いぼ（大きい いぼの 列の 下に ちらばる）
      const R = seeded(9803);
      for (let i = 0; i < 26; i++) {
        const x = -58 + R() * 56;
        const y = 3 + R() * 7;
        const r = 0.6 + R() * 0.7;
        disc(ctx, x + 0.2, y + 0.3, r, 'rgba(6,4,2,0.45)');
        disc(ctx, x, y, r * 0.9, '#3e3026');
        disc(ctx, x - r * 0.3, y - r * 0.3, r * 0.3, 'rgba(220,190,160,0.35)');
      }
      // せぼねの ひくい 骨の すじ（上に 光）
      stroke(ctx, [[-62, -7.4], [-40, -6.8], [-20, -6.6], [0, -6], [20, -2.6], [40, 1.2]], 'rgba(10,6,4,0.4)', 2);
      stroke(ctx, [[-62, -8], [-40, -7.4], [-20, -7.2], [0, -6.6], [20, -3.2], [40, 0.6]], 'rgba(200,170,140,0.3)', 0.8);
      // あたまの よこの 骨の もりあがり（目の うしろから かどの こぶへ。みじかく、上に 光・下に かげ。
      // うすい 色の ほそい 線だと まゆげに 見えた）
      stroke(ctx, [[-73.9, -1.6], [-70, -3.2], [-66.3, -5.2]], 'rgba(8,4,2,0.55)', 2.4);
      stroke(ctx, [[-73.7, -3], [-70, -4.8], [-66.6, -6.8]], 'rgba(150,124,100,0.35)', 1.4);
      // かどの こぶの 上の 光（もりあがった 骨）
      stroke(ctx, [[-66.8, -9], [-64.9, -10], [-62.8, -9.4]], 'rgba(200,170,140,0.35)', 0.9);
      // ごつごつした あたまの 上の 小さな でこぼこ（ふぞろいに）
      for (const [x, y, r] of [[-80.5, -0.6, 0.7], [-77.7, -2.6, 0.6], [-73, -4.6, 0.8], [-68.7, -6.2, 0.7], [-71.1, -1, 0.6], [-67.6, -2.4, 0.9]]) {
        disc(ctx, x + 0.2, y + 0.3, r, 'rgba(6,4,2,0.45)');
        disc(ctx, x, y, r * 0.85, '#3e3026');
      }
      // のどの しわ（あたまと どうの さかい）
      stroke(ctx, [[-62, 4], [-61, 7], [-62.4, 9.6]], 'rgba(8,4,2,0.45)', 0.7);
    });
    volume(ctx, body, { dark: 0.24, wide: 3, light: 0.06 });
    // わきの こぶの いぼ（てまえの 列）
    for (const [x, y, r, tip] of C.knobs) croKnob(ctx, x, y, r, rnd, orange, tip);
    // しめった つや（せなかに そった 光の すじと、あたまの 光）
    wetShine(ctx, body, [[-85, -0.2], [-80, -2.4], [-72, -4.2], [-58, -5.6], [-40, -5.4], [-20, -5.2], [0, -4.8], [20, -1.6], [40, 2.2], [60, 5.4]],
      [[[-87.4, 3], [-86.6, 1], [-85, -0.4]], [[-77.6, -3.2], [-74.4, -4.4], [-71.6, -5.6]]], 1);
    shape(ctx, body, null, edge, 0.55);
    // むこうがわの いぼの 列（せなかの りんかくの すぐ 内がわ。小さな こぶの 頭が りんかくを すこし でこぼこに する）
    for (const [x, y, r, tip] of C.farKnobs) croKnob(ctx, x, y, r, rnd, orange, tip);
    // てまえの ゆび（みじかく 太く、先は まるい。前へ・よこへ ひろげる。まえ 4本・うしろ 5本）
    thinToes(ctx, [-67.4, 18], 4, 140, 130, 4.6, 1.6, '#3a2c22', edge, { flat: 0.55 });
    thinToes(ctx, [3.6, 18], 5, 60, 140, 5, 1.6, '#3a2c22', edge, { flat: 0.55 });
    // 口（とじて まっすぐ）・はなの あな・小さな 目
    stroke(ctx, [[-87.7, 6.2], [-83.7, 7.8], [-79, 8.4], [-72.6, 8.8], [-67.1, 8.8]], 'rgba(8,4,2,0.85)', 0.6);
    disc(ctx, -86.5, 2.4, 0.45, '#080402');
    disc(ctx, -77.1, -0.2, 1.8, '#100a06', 'rgba(150,120,90,0.7)', 0.4);
    disc(ctx, -77.7, -0.8, 0.45, 'rgba(255,255,255,0.75)');
  },
};
// ---------- シリケンイモリ（おきなわの もの。よこから・左むき・すこし 上から 見て、みずべの ぬれた じめんを あるく） ----------
// 資料の 数字: 11〜18cm（メスが 大きい。たんすいの アカハライモリより 大きく、しっぽが ながい）。
// からだは ほっそりした イモリの 形で、はだは こまかい つぶつぶ（いぼいぼでは ない）。あたまは まるく、目の うしろが すこし ふくらむ。
// せなかと わきは こげちゃ〜くろに、金いろ〜きいろの 小さな てんが ちらばる（おきなわの ものの とくちょう。数は 1ぴきずつ ちがう）。
// おなかは あざやかな あかい オレンジ（くろい てんが すこし）: わきばらの 下の ふち・のど・しっぽの 下に のぞかせる。
// いちばんの 見分けは しっぽ: どうより ながく、よこから おしつぶされて たかく、上と 下の ふちが まっすぐ 先へ すぼまる 剣の 形。
// トウキョウサンショウウオ（herp7.js）の 組み方と、アカハライモリ（たんすいの ずかん）の あかい おなかの 見せ方から、
// どうを ほそく、しっぽを たかい 剣に して どうより ながく した（イボイモリの ずんぐりした どうと こぶの 列とは 形で ちがう）
const SWORD = (() => {
  const G = 17.4;
  // あしは みじかく 太く、かたと こしから よこへ はり出す（おなかは じめんの すぐ 上）。
  // ほそい あしを からだの 下へ まっすぐ 立てると、トカゲや ヤモリに 見えた
  const nearF = [[-72, 6.6, 3.5], [-78.2, 11, 2.9], [-80.6, 14.6, 2.4]];
  const farF = [[-66, 6, 3], [-61.2, 9.8, 2.4], [-60.4, 13, 2]];
  const nearH = [[-27, 7, 4.1], [-19.8, 11.2, 3.2], [-20.6, 14.6, 2.6]];
  const farH = [[-21, 6.4, 3.5], [-13.8, 9.8, 2.7], [-13, 13, 2.1]];
  // どうの 芯（ほそく、ゆるく 上へ そる）と しっぽ（剣: ほぼ まっすぐ うしろへ）
  const spine = [[-77, 2.2], [-60, 4], [-42, 4.4], [-24, 3.2]];
  const tail = [[-24, 3.2], [-4, 3.2], [18, 2.6], [40, 2], [62, 1.4], [80, 1], [94, 0.8]];
  // しっぽの たかさ: つけねは どうより すこし ほそく（どうと しっぽの さかいが わかる ように）、なかほどで どうより たかい 板に なり、
  // そこから 先へ まっすぐ すぼまって とがる（同じ たかさの まま つづけると、どうと しっぽが 1本の ひもに 見えた）
  const tailW = [12.6, 14, 17, 19, 19.4, 18.4, 16.2, 13, 8.8, 4.2, 0.4];
  const palmF = { e: [-81.6, 15.4, 3.2, 1.4, 0], k: 1.4 };
  const palmH = { e: [-21.4, 15.4, 3.4, 1.4, 0], k: 1.4 };
  return {
    G, nearF, farF, nearH, farH, spine, tail, tailW,
    legs: [[...chain(nearF, 2.4), palmF], [...chain(nearH, 2.8), palmH]],
    body: [
      { e: [-86, 2.4, 10.8, 6.6, 0.04] }, // あたま（まるく ひらたい。はばが ひろい）
      { e: [-93, 3.4, 5, 4.4, 0.06], k: 3 }, // はなさき（まるく にぶい）
      { e: [-85, 6.2, 9.4, 3.4, 0.02], k: 3 }, // あご
      { e: [-77.6, -0.6, 5.4, 3.4, 0.1], k: 2.6 }, // 目の うしろの ふくらみ
      { c: [-79, 2.6, 6.4, -71, 2.4, 7], k: 3 }, // くび
      ...tailParts(spine, [14, 15.4, 15.6, 14.4], { n: 14, k0: 4, k1: 0.4 }), // どう（ほっそり。まるい つつ）
      ...tailParts(tail, tailW, { n: 24, k0: 5, k1: 0.3 }),
      ...chain(nearF, 2.4),
      palmF,
      ...chain(nearH, 2.8),
      palmH,
    ],
    far: [...chain(farF, 2.1), { e: [-60.8, 13.6, 2.7, 1.1, 0], k: 1.2 }, ...chain(farH, 2.4), { e: [-13.2, 13.6, 2.9, 1.1, 0], k: 1.2 }],
  };
})();
const swordtailNewt = {
  group: 'newt', level: 3, similar: ['crocodileNewt', 'fireSalamander'],
  box: [-98, -10, 96, 21],
  draw(ctx) {
    const S = SWORD;
    const edge = '#140e0c';
    const farC = '#1e1614';
    const red = '#ec5420';
    // みずべの あさい 水たまりに 足を つけて あるく（手・足の まわりに 水の わ）
    puddle(ctx, -98, 66, S.G - 0.2, 4.4, [[-83, 16.6, 4.4], [-21, 16.6, 4.8], [-60, 14.4, 2.6]], 9905);
    // むこうの あしと ゆび（みじかく まるい ゆびを ひろげる）
    thinToes(ctx, [-62.4, 13.8], 4, 172, 120, 3.8, 1.15, farC, edge, { flat: 0.42 });
    thinToes(ctx, [-11.8, 13.8], 5, 30, 130, 4, 1.15, farC, edge, { flat: 0.42 });
    farFill(ctx, S.far, farC, edge, 2);
    // からだ（こげちゃ〜くろ。せなかが いちばん こい）
    const body = blob(S.body, { k: 4, step: 0.6 });
    shape(ctx, body, vgrad(ctx, -7, 14, ['#1c1614', '#262020', '#342a26', '#3e322c']), null);
    within(ctx, body, () => {
      // あかい おなか: のどから おしりまで、わきばらの 下の ふちに のぞく（小さな 絵でも 色の 面に 見える はばで）。
      // しっぽの 下の ふちにも ほそく つづく
      const tc = resample(S.tail, 40);
      const tw = (i) => {
        const x = (i / 39) * (S.tailW.length - 1);
        const j = Math.min(S.tailW.length - 2, Math.floor(x));
        return S.tailW[j] + (S.tailW[j + 1] - S.tailW[j]) * (x - j);
      };
      const tlow = tc.map(([x, y], i) => [x, y + tw(i) / 2 - Math.max(0.5, 3.4 * (1 - i / 30))]);
      const belly = [[-96, 5.2], [-90, 6.8], [-82, 7.2], [-74, 6.8], [-62, 7], [-48, 7.4], [-34, 7.2], [-26, 7.6], ...tlow.slice(1, 34), [94, 8], [94, 22], [-98, 22]];
      shape(ctx, belly, lgrad(ctx, 0, 8, 0, 14, ['#f06a2a', red, '#c8401a']), null);
      stroke(ctx, belly.slice(0, 41), 'rgba(20,10,6,0.35)', 0.7);
      // おなかの くろい てん（すこし。ふぞろいに）
      const R = seeded(9901);
      for (let i = 0; i < 14; i++) {
        const x = -84 + R() * 70;
        const y = 10.6 + R() * 2.4;
        shape(ctx, patch(x, y, 0.7 + R() * 0.9, 0.5 + R() * 0.5, R() * PI, R, 8, 0.2), 'rgba(24,12,8,0.8)', null);
      }
      // あしは からだと 同じ 色
      for (const part of S.legs) shape(ctx, blob(part, { k: 2, step: 0.5 }), vgrad(ctx, 6, 17, ['#2e2622', '#3a2e28']), null);
      // こまかい つぶつぶの はだ（ごく うすく。こく たくさん ちらすと、うろこの ある トカゲの はだに 見えた）
      const area = [[-98, -6], [-60, -6], [0, -6], [60, -6], [94, -2], [94, 8], [0, 12], [-98, 12]];
      sprinkle(ctx, area, 140, 0.28, 'rgba(120,104,92,0.22)', 9902);
      // 金いろの てん（せなか・わき・しっぽに ちらばる。大きさ・形・こさを ふぞろいに。ならべない）
      const G = seeded(9903);
      for (let i = 0; i < 120; i++) {
        const x = -92 + G() * 150;
        const y = -6 + G() * 14;
        if (x > -24 && (y < -6 + (x + 24) * 0.02 || y > 6)) continue;
        if (Math.hypot(x + 87.4, y + 0.4) < 3.4) continue;
        const r = 0.35 + G() * G() * 1.1;
        shape(ctx, patch(x, y, r * (1 + G() * 0.6), r, G() * PI, G, 8, 0.25), G() < 0.6 ? 'rgba(232,190,60,0.95)' : 'rgba(212,160,44,0.85)', null);
      }
      // しっぽの 上の ふちの うすい ひれ（すこし すける あかるい 帯。たかく ひらたい 板で、水の 中を およぐ しっぽと わかる ように）と
      // まんなかの ひくい すじ
      const top = tc.slice(2, 37).map(([x, y], i) => [x, y - tw(i + 2) / 2 + 1.1]);
      stroke(ctx, top, 'rgba(150,128,108,0.3)', 2.2);
      stroke(ctx, top.map(([x, y]) => [x, y + 1.2]), 'rgba(10,6,4,0.25)', 0.5);
      stroke(ctx, tc.slice(2, 34).map(([x, y]) => [x, y + 0.6]), 'rgba(10,6,4,0.25)', 1.6);
    });
    volume(ctx, body, { dark: 0.2, wide: 3, light: 0.08 });
    // ぬれた つや（せなかと しっぽに そった 光の すじ、あたま・わきの 光の 点）
    // （光の すじの まわりに ひろく うすい 光も かさねて、しめった はだの やわらかい つやに する）
    within(ctx, body, () => stroke(ctx, [[-90, -0.4], [-76, -1.6], [-56, -1.2], [-36, -1], [-10, -1.6], [20, -2], [50, -1.6]], 'rgba(255,255,255,0.07)', 6));
    wetShine(ctx, body, [[-94, 0.6], [-90, -2], [-84, -3.4], [-76, -3.8], [-64, -3.6], [-46, -3], [-30, -3.2], [-10, -3.6], [14, -4], [40, -4], [66, -3.6]],
      [[[-95.2, 3.4], [-94.4, 1.2], [-92.6, -0.4]], [[-82.6, -3.2], [-79.4, -3.4], [-76.6, -2.6]]]);
    shape(ctx, body, null, edge, 0.55);
    // てまえの ゆび（みじかく 太く、先は まるい。前へ・よこへ ひろげる。まえ 4本・うしろ 5本）
    thinToes(ctx, [-82.4, 15.6], 4, 140, 130, 4.6, 1.3, '#3a2e28', edge, { flat: 0.55 });
    thinToes(ctx, [-20.2, 15.6], 5, 60, 140, 4.8, 1.3, '#3a2e28', edge, { flat: 0.55 });
    // 口（とじて まっすぐ）・はなの あな・目（くろく、ふちに 金いろ）
    stroke(ctx, [[-97.4, 5.4], [-93, 7], [-87, 7.6], [-81, 7.8], [-76.6, 7.6]], 'rgba(8,4,2,0.85)', 0.55);
    disc(ctx, -96.4, 2.2, 0.4, '#080402');
    disc(ctx, -87.4, -0.4, 2.1, '#100a06', 'rgba(200,160,80,0.75)', 0.5);
    disc(ctx, -88, -1, 0.5, 'rgba(255,255,255,0.8)');
  },
};

// ---------- ハコネサンショウウオ（よこから・左むき・すこし 上から 見て、やまの ながれの ぬれた こけむした 石の 上） ----------
// 資料の 数字: 全長 10〜19cm で、半分 いじょうが しっぽ。どうは ほそながい まるい つつで、わきに たての みぞ（肋条）。
// あしは ほそく ながめ。あたまは すこし ひらたく、目は 大きく つよく とびだす。
// しっぽは とても ながく（あたま＋どうより ながい）ほそい。つけねは まるく、先へ むかって よこに ひらたく なる。
// 色は こげちゃ〜くろっぽい ちゃいろに、あたまから せなかを とおって しっぽへ つづく ひろい オレンジ〜あかちゃの おび
// （小さな こい てんが まじる。おびの ようすは 1ぴきずつ ちがう）。はだは なめらかで しめって いる。
// トウキョウサンショウウオ（herp7.js）の 組み方（芯に そった どう・しっぽ・肋条）から、どうを ほそく、しっぽを ほそく とても ながく、
// あしを ほそく、目を 大きく した。どうは ゆるく まげる。シリケンイモリの たかい 剣の しっぽとは しっぽの 形で ちがう
const HAKONE = (() => {
  const G = 16;
  // あしは かたと こしから よこへ はり出し、ひらたい 手の ひらに みじかい ゆびを ひろげる
  // （ほそい あしを からだの 下へ まっすぐ 立てると、トカゲや カナヘビに 見えた）。
  // おなかは 石に つく ほど ひくく、あしは ひじ・ひざから 下だけが みじかく 見える（サンショウウオの はう すがた。
  // 名前を かくした 絵の テストで、からだを あしで 石から もちあげると 2回とも トカゲ・カナヘビに 見えた）
  const nearF = [[-71, 5.4, 3], [-76.4, 8.4, 2.4], [-78.2, 10.4, 2]];
  const farF = [[-65.6, 4.4, 2.6], [-61.2, 7.8, 2], [-60.6, 9.8, 1.7]];
  const nearH = [[-16, 5.6, 3.4], [-9.4, 8.4, 2.6], [-10, 10.4, 2.1]];
  const farH = [[-10.6, 5, 2.9], [-4.6, 7.8, 2.2], [-3.8, 9.8, 1.8]];
  const palmF = { e: [-79.4, 10.9, 2.9, 1.1, 0], k: 1.3 };
  const palmH = { e: [-10.8, 10.9, 3, 1.1, 0], k: 1.3 };
  // どうの 芯（ゆるい S の 字）と しっぽ（こしから ゆるく 下りて、x 30 から 先は おくの 石の 上に ねかせる。
  // しっぽを 石から うかせると、石の 上に ぼうを ささげ持った ように 見えた）
  const spine = [[-79, 0.2], [-62, 3], [-44, 4.6], [-26, 3.8], [-10, 2.4]];
  const tail = [[-10, 2.4], [2, 5.4], [14, 8.6], [26, 10.6], [40, 12], [58, 12.3], [74, 13.3], [86, 14.6], [93, 16.2]];
  // しっぽは 先の ほうまで たかさを のこして から とがる（先へ むかって よこに ひらたく なる。いっぽんの むちの ように
  // つけねから ずっと ほそく すると、トカゲの しっぽに 見えた）
  const tailW = [9.8, 9.2, 8.6, 7.8, 7, 6.1, 5.1, 4, 2.9, 1.7, 0.4];
  return {
    G, nearF, farF, nearH, farH, spine, tail, tailW,
    legs: [[...chain(nearF, 2.2), palmF], [...chain(nearH, 2.5), palmH]],
    body: [
      // あたま（ひらたく はばが ひろく、どうより ふかい。はなさきは まるく にぶい。くびの くびれは ほとんど ない）。
      // どうと 同じ くらいの 小さな あたまに くびの くびれを つけると、トカゲの あたまに 見えた
      { e: [-85.6, 0.8, 10.6, 6.4, 0.02] },
      { e: [-92.6, 2.6, 5, 4.2, 0.06], k: 3 },
      { e: [-85, 4.6, 9, 3.2, 0.02], k: 3 }, // あご
      { e: [-86.4, -3.8, 4.4, 3.8, 0], k: 2 }, // とびだした 大きな 目の もりあがり
      { c: [-79, 1.4, 6, -72, 1.8, 6], k: 3 }, // くび（太く みじかい）
      ...tailParts(spine, [10.6, 11.6, 11.8, 11.4, 10.4], { n: 16, k0: 4, k1: 0.4 }), // どう（ほそい まるい つつ）
      ...tailParts(tail, tailW, { n: 24, k0: 4, k1: 0.3 }),
      ...chain(nearF, 2.2),
      palmF,
      ...chain(nearH, 2.5),
      palmH,
    ],
    far: [...chain(farF, 2), { e: [-60.2, 10.4, 2.4, 1, 0], k: 1.1 }, ...chain(farH, 2.2), { e: [-3.4, 10.4, 2.6, 1, 0], k: 1.1 }],
  };
})();
const hakoneSalamander = {
  group: 'hynobiid', level: 3, similar: ['tokyoSalamander', 'swordtailNewt'],
  box: [-97, -9, 97, 31],
  draw(ctx) {
    const H = HAKONE;
    const edge = '#1a120c';
    const farC = '#2a1e16';
    const brown = '#3e2c20';
    // ながれの ぬれた こけむした 石 2つ（おくの ひくい 石に しっぽを のせ、てまえの 大きな 石に からだ。
    // 1つの ながい 石に すると まるたや ぼうに 見えた）。おくの 石は てまえの 石の うしろから つづけて、
    // しっぽの 下に 石と 石の すきまが 見えない ように する
    const tone = ['#8e8c82', '#74726a', '#5a5852', '#46443e'];
    frogStone(ctx, [[4, 20.2, 1], [14, 15.6], [30, 14, 1], [52, 13.8], [74, 14.4, 1], [88, 15.8], [96, 19.2]],
      [[97, 22.6, 1], [92, 26.6], [70, 28.6, 1], [40, 29.2], [18, 28.4, 1], [4, 25.8]], 9925, { tone, moss: 7, cracks: [[[52, 16.6], [50.6, 22.2], [53, 28.8]]] });
    // しっぽの 下の かげ（しっぽが 石に ついて いる ところ）
    shape(ctx, [[28, 14.4], [44, 14.6], [60, 14.4], [76, 14.8], [88, 15.6], [88, 16.6], [76, 15.8], [60, 15.6], [44, 15.8], [28, 15.2]], 'rgba(20,20,14,0.3)', null);
    frogStone(ctx, [[-96, 17.2, 1], [-91, 12.6], [-76, 11, 1], [-52, 11.4], [-30, 10.8, 1], [-8, 11.4], [6, 12.8, 1], [12, 16.6]],
      [[14, 20.6, 1], [10, 26.6], [-10, 28.6, 1], [-40, 29], [-70, 28.2, 1], [-90, 26.2], [-97, 22.2, 1]], 9921,
      { tone, moss: 10, cracks: [[[-60, 14.6], [-58, 21.2], [-61, 28.2]], [[-22, 13.8], [-20, 20.2], [-23, 28.6]]] });
    // ながれの 水（石の 下の ほうを 水に しずめる。名前を かくした 絵の テストで、かわいた 石の 上だけだと
    // トカゲの いる ところに 見えた。サンショウウオは つめたい ながれの そばの ぬれた ところに いる）
    const wr = seeded(9926);
    const surf = [];
    for (let i = 0; i <= 24; i++) surf.push([-98 + (196 * i) / 24, 25.2 + Math.sin(i * 1.7) * 0.35 + (wr() - 0.5) * 0.3]);
    shape(ctx, [...surf, [98, 31], [-98, 31]], vgrad(ctx, 24.6, 31, ['rgba(176,210,226,0.62)', 'rgba(130,176,200,0.66)']), null);
    stroke(ctx, surf, 'rgba(255,255,255,0.75)', 0.5);
    for (let i = 0; i < 9; i++) {
      const xa = -94 + wr() * 170;
      const ya = 26.6 + wr() * 3.4;
      stroke(ctx, [[xa, ya], [xa + 5 + wr() * 9, ya + 0.1]], 'rgba(255,255,255,0.55)', 0.45);
    }
    shape(ctx, ell(-42, 11.4, 40, 1.2, 20), 'rgba(20,20,14,0.34)', null);
    // むこうの あしと ゆび（ほそい）
    thinToes(ctx, [-61.6, 10.4], 4, 172, 120, 3.2, 1.15, farC, edge, { flat: 0.42 });
    thinToes(ctx, [-2, 10.4], 5, 30, 130, 3.4, 1.15, farC, edge, { flat: 0.42 });
    farFill(ctx, H.far, farC, edge, 2);
    // からだ（こげちゃ。おなかがわは すこし あかるい）
    const body = blob(H.body, { k: 4, step: 0.6 });
    shape(ctx, body, vgrad(ctx, -5, 14, ['#2e2018', brown, '#4a3628', '#5e4836']), null);
    within(ctx, body, () => {
      // おなかの うすい 色（下の ふちに そって）
      shape(ctx, [[-96, 4], [-86, 6], [-72, 6.8], [-56, 9.2], [-40, 10], [-22, 9.2], [-6, 8.4], [8, 10.4], [20, 12.6], [32, 13], [46, 13.6], [62, 13.8], [80, 14.8], [96, 17.2], [96, 26], [-96, 26]], 'rgba(120,96,76,0.45)', null);
      // あしは からだと 同じ こげちゃ
      for (const part of H.legs) shape(ctx, blob(part, { k: 2, step: 0.5 }), vgrad(ctx, 5, 16, ['#3e2c20', '#4e3a2a']), null);
      // わきの たての みぞ（肋条。まえあしと うしろあしの あいだに 13本。はしほど うすく。間は すこし ふぞろい）
      const c = resample(H.spine, 40);
      const yOn = (x) => {
        let j = 0;
        while (j < c.length - 2 && c[j + 1][0] < x) j++;
        return c[j][1] + ((c[j + 1][1] - c[j][1]) * (x - c[j][0])) / (c[j + 1][0] - c[j][0] || 1);
      };
      // （こく 同じ 長さで ならべると バーコードや ファスナーに 見えた ので、上と 下は ぼかし、長さ・こさも すこし ふぞろいに。
      // うすすぎると 見えず、サンショウウオの しるしに ならなかった ので、みぞは はばの ある やわらかい かげに して、となりに 光）
      const gr = seeded(9922);
      for (let k = 0, x = -64; k < 13; k++, x += 3.3 + gr() * 1.1) {
        const yc = yOn(x);
        // こさも 1本ずつ かえる（いくつかは ほとんど 見えない くらい うすく）
        const env = Math.sin((PI * (k + 0.6)) / 13.2) ** 0.6 * (k % 3 === 1 ? 0.45 : k % 4 === 2 ? 0.7 : 1);
        const top = yc - 1.6 - gr() * 1.4;
        const bot = yc + 4.2 + gr() * 1.2;
        const bend = 0.5 + gr() * 0.4;
        const groove = [[x - 0.2, top], [x + bend, yc + 1], [x + bend * 0.5, bot]];
        // （v0.34.0 の 2回目の テストでも まだ うすいと 言われた ので、こさと はばを すこし ふやした）
        const a = (0.8 * env).toFixed(3);
        const a2 = (0.36 * env).toFixed(3);
        const b = (0.44 * env).toFixed(3);
        stroke(ctx, groove, lgrad(ctx, x, top, x, bot, ['rgba(16,10,4,0)', `rgba(16,10,4,${a2})`, `rgba(16,10,4,${a2})`, 'rgba(16,10,4,0)']), 2.1);
        stroke(ctx, groove, lgrad(ctx, x, top, x, bot, ['rgba(16,10,4,0)', `rgba(16,10,4,${a})`, `rgba(16,10,4,${a})`, 'rgba(16,10,4,0)']), 0.8);
        stroke(ctx, groove.map(([gx, gy]) => [gx + 1.2, gy]), lgrad(ctx, x, top, x, bot, ['rgba(220,190,150,0)', `rgba(220,190,150,${b})`, `rgba(220,190,150,${b})`, 'rgba(220,190,150,0)']), 0.9);
      }
      // せなかの オレンジの おび（あたまの うしろから せなか・しっぽへ。ふちは ゆるく ゆれ、しっぽの 先へ ほそく なって きえる。
      // すこし 上から 見て、からだの 上の 半分 ちかくを しめる 面に する。ほそい 線に すると 小さな 絵で 見えなかった）
      const bc = resample([...H.spine.slice(0, -1), ...H.tail], 48);
      const wob = seeded(9923);
      const lowEdge = bc.map(([x, y], i) => {
        const d = x < -78 ? 1.6 - (x + 78) * 0.25 : x < 0 ? 0.6 : 0.6 - x * 0.03;
        return [x, y + d + (wob() - 0.5) * 0.8];
      });
      const band = [[-84, -2], ...lowEdge.filter(([x]) => x > -82 && x < 86), [86, -6], [-84, -8]];
      shape(ctx, band, lgrad(ctx, -80, -6, 60, 8, ['#c8682a', '#d87a30', '#cc6c28', '#a8582a']), null);
      stroke(ctx, lowEdge.filter(([x]) => x > -82 && x < 80), 'rgba(40,20,8,0.3)', 0.8);
      // おびの 中の 小さな こい てん（ふぞろいに）
      const R = seeded(9924);
      for (let i = 0; i < 34; i++) {
        const [x, y] = bc[2 + Math.floor(R() * 34)];
        const w = x < -10 ? 11.4 : 9.8 - ((x + 10) / 106) * 9.3;
        shape(ctx, patch(x + (R() - 0.5) * 3, y - w * (0.08 + R() * 0.32), 0.5 + R() * 0.7, 0.4 + R() * 0.4, R() * PI, R, 8, 0.2), 'rgba(60,24,10,0.6)', null);
      }
    });
    volume(ctx, body, { dark: 0.2, wide: 2.6, light: 0.08 });
    // ぬれた つや（せなかに そった 光の すじと、はなさき・目の うしろの 光。まわりに ひろく うすい 光も かさねる）
    within(ctx, body, () => {
      stroke(ctx, [[-88, -0.6], [-74, -1.6], [-58, -0.4], [-40, 0.6], [-24, 0], [-10, -1], [4, 3.4], [18, 6.4], [32, 8.6]], 'rgba(255,255,255,0.08)', 5);
    });
    wetShine(ctx, body, [[-90, -1.6], [-82, -3.6], [-74, -3.6], [-60, -2.2], [-44, -1], [-26, -1.6], [-10, -2.8], [2, 1.8], [14, 4.6], [26, 7.6], [40, 9.8], [58, 10.8]],
      [[[-96.4, 2.6], [-95.6, 0.6], [-94, -0.8]], [[-80.6, -2.6], [-77.6, -3], [-74.6, -2.4]]]);
    shape(ctx, body, null, edge, 0.5);
    // てまえの ゆび（まえ 4本・うしろ 5本。みじかく、先は まるい。つめは ない。ほそく ながい ゆびは トカゲの あしに 見えた）
    thinToes(ctx, [-80.6, 11.1], 4, 140, 136, 4, 1.3, '#4e3a2a', edge, { flat: 0.55 });
    thinToes(ctx, [-9.6, 11.1], 5, 60, 144, 4.4, 1.3, '#4e3a2a', edge, { flat: 0.55 });
    // 口（とじて まっすぐ）・はなの あな・とびだした 大きな くろい 目
    stroke(ctx, [[-97, 3.8], [-92, 5.4], [-86, 6], [-80, 6.2], [-75, 6]], 'rgba(16,10,4,0.85)', 0.55);
    disc(ctx, -96, 1, 0.4, '#100a04');
    disc(ctx, -86.4, -3.8, 3.4, '#2a1e14', 'rgba(16,10,4,0.9)', 0.4);
    disc(ctx, -86.4, -3.8, 2.9, rgrad(ctx, -87.2, -4.6, 3.1, ['#4a3a2c', '#0c0804']), null);
    disc(ctx, -87.5, -4.9, 0.75, 'rgba(255,255,255,0.85)');
    stroke(ctx, [[-90.4, -4.6], [-88.8, -7.2], [-85, -7.8], [-82.4, -6]], 'rgba(16,10,4,0.5)', 0.45);
  },
};

export const SPECIES = {
  boxTurtle,
  pigNosedTurtle,
  kajikaFrog,
  wrinkledFrog,
  ishikawaFrog,
  japaneseBrownFrog,
  blueDartFrog,
  crocodileNewt,
  swordtailNewt,
  hakoneSalamander,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中。null は 2まいめ だけに つける 印）
export const MARK_POINTS = {
  boxTurtle: [[2, -13], [30, -21], [-55, 1.6], null],
  pigNosedTurtle: [[-78.6, 2], [-21, 31], [14, -8]],
  kajikaFrog: [[8, -2.4], [-12, 5], [-35.2, 16.6]],
  wrinkledFrog: [[2, 6], [14, 12], [16, 34]],
  ishikawaFrog: [[-16, 0], [-1, 3], [18, 4], [-37.6, 40.2]],
  japaneseBrownFrog: [[-4, 1.4], [9, 8.6], [-12.4, 13.4]],
  blueDartFrog: [[8, 12], [8, 29], [-8, -6]],
  crocodileNewt: [[-35.2, -1.6], [36, 13.2], [-72, 2.4], [-30, 7.4]],
  swordtailNewt: [[40, 0], [-50, -2], [-50, 10.6]],
  hakoneSalamander: [[50, 12.3], [-44, 0.4], [-86.4, -3.6], [-40, 7.6]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（v0.33.2 の きまり。ずかんの 詳細ページ）: marks は [見分けポイントの 番号（0から）, x, y]
boxTurtle.alt = { ...boxTurtleClosed, marks: [[0, 8, -12], [1, -20.2, -15], [3, -25, 17.2]] };
