// catalog/herp7.js — はちゅうるい・りょうせいるいの ずかん画（v0.31.0 で 足した 10種: カメ 4・ワニ 2・カエル 2・イモリ・サンショウウオ 2）。きまりは catalog/herp.js の 先頭。
// 組み方は OKを もらって いる 近い 種類から（herp4.js の カメ・ワニ・ウーパールーパー・ファイアサラマンダー、herp5.js の カエル）。
// その 種類の 体の 比（こうら・くび・あたま・あし・しっぽの 長さ）と すがたは 種類ごとに 決めなおした（色を かえた だけの 絵に しない）。
// 真横から（左むき）。からだは blob の ひとつづきの りんかく、むこうがわの あしは 先に こい 色で 描く。口は とじて おだやかに。
// ナイルワニだけは 見分けポイントの「くちを とじても 見える したの は」を 描く（口は とじた まま）。

import {
  PI, ell, shape, stroke, disc, oval, within, vgrad, lgrad, rgrad, seeded, bbox,
  volume, mEye, blob, chain, resample, sprinkle, snake,
} from '../draw.js';
import { groundShadow, claw, pebbles } from './dino.js';

// ---------- 部品（herp4.js から うつした もの。herp4.js では その ファイルだけの 部品なので ここに 同じ ものを おく） ----------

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
function shellModel({ x0, L, base, Wm, Hm, uh = 0.45, p = 2.2, q = 2, e = 0.7, tilt = 14, keels = [], frontLift = 0, rearLift = 0 }) {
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
    // （k.pw: こぶの とがり方。herp4.js には ない 足しもの。インドホシガメの ピラミッドの こぶを まるい おかでは なく とがらせる ため）
    for (const k of keels) h += k.h * Math.exp(-(((f - k.f) / k.w) ** 2)) * Math.min(1, H(u) / (Hm * 0.5)) * (k.at ? knob(u, k.at, k.lo ?? 0.5) ** (k.pw ?? 1) : 1);
    return h;
  };
  const P = (u, f) => [x0 + u * L, B(u) - hgt(u, f) * ct + W(u) * Math.sin(f) * st];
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

// にぶい つめ（herp4.js の ガラパゴスゾウガメの nails と 同じ。あの ファイルでは draw の 中の 部品）。
// 足の だえん foot = [cx, cy, rx, ry] の 前 下の ふちに、みじかく まるい ドームの つめを ならべる
function nails(ctx, foot, angs, sz, col) {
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
}

// りんかく pts の x での いちばん 上の y（herp4.js の topAt と 同じ）
function topAt(pts, x) {
  let best = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j];
    const [bx, by] = pts[i];
    if ((ax <= x) !== (bx <= x)) best = Math.min(best, ay + ((by - ay) * (x - ax)) / (bx - ax));
  }
  return best;
}

// x0〜x1 に とさかの 歯を ならべた 点の 列と 歯ごとの すじ（herp4.js の crestTeeth と 同じ。ワニ・カミツキガメの しっぽ）
function crestTeeth(body, x0, x1, gap, h, seed) {
  const r = seeded(seed);
  const pts = [[x0, topAt(body, x0), 1]];
  const keels = [];
  for (let x = x0; ;) {
    const k = Math.min(1, (x - x0) / (x1 - x0));
    let g = gap * (1 - 0.42 * k) * (0.92 + r() * 0.16);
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
    const P = (u, v) => [(a[0] + b[0]) / 2 + tx * u * l + ty * v * hh, (a[1] + b[1]) / 2 + ty * u * l - tx * v * hh];
    pts.push(P(-0.22, 0.56), [...P(lean, 1), 1], P(0.31, 0.47), [b[0], b[1], 1]);
    keels.push([P(-0.3, 0.2), P(lean - 0.07, 0.8)]);
    x += g;
  }
  return { pts, keels };
}
// りんかくの 上の ふちを 歯に おきかえる（herp4.js の withCrest と 同じ）
function withCrest(body, teeth) {
  const xa = teeth[0][0];
  const xb = teeth[teeth.length - 1][0];
  const n = body.length;
  const on = body.map(([x, y]) => x > xa && x < xb && y <= topAt(body, x) + 1e-3);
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
// むこうがわの 列の とさか（herp4.js の farCrest と 同じ）
function farCrest(ctx, body, { pts, keels }, dx, dy, fill, edge, ew) {
  const sh = (p) => [p[0] + dx, p[1] + dy, ...p.slice(2)];
  const xs = pts.map((p) => p[0]);
  const back = [];
  for (let x = Math.max(...xs); x > Math.min(...xs); x -= 3) back.push([x + dx, topAt(body, x) + 3]);
  back.push([Math.min(...xs) + dx, topAt(body, Math.min(...xs)) + 3]);
  shape(ctx, [...pts.map(sh), ...back], fill, edge, ew);
  for (const kl of keels) stroke(ctx, kl.map(sh), 'rgba(200,200,170,0.16)', 0.45);
}
// とさかの 形は 1回だけ 計算して とっておく（herp4.js の crestMemo と 同じ）
const crestStore = new Map();
function crestMemo(key, make) {
  if (!crestStore.has(key)) crestStore.set(key, make());
  return crestStore.get(key);
}

// ---------- ワニの 部品（herp4.js から うつした もの） ----------
// 芯に そって、t（0〜1）の ところの 点と 下むきの 法線（herp4.js の spineAt と 同じ）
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
// せなかの かたい うろこ（よろいの 板）の 列（herp4.js の scuteRow と 同じ。rough = ふぞろいな 板）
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
      stroke(ctx, [P(-ww * 0.72, -hh * 0.16), P(-ww * 0.05, -hh * 0.3), P(ww * 0.7, -hh * 0.2)], knob, Math.max(0.45, hh * 0.3));
      stroke(ctx, [P(-ww * 0.65, hh * 0.3), P(0, hh * 0.12), P(ww * 0.6, hh * 0.28)], 'rgba(0,0,0,0.26)', Math.max(0.35, hh * 0.26));
      continue;
    }
    shape(ctx, [P(-ww, -hh * 0.6), P(-ww * 0.6, -hh), P(ww * 0.6, -hh * 0.95), P(ww, -hh * 0.5), P(ww * 0.92, hh * 0.7), P(ww * 0.5, hh), P(-ww * 0.6, hh * 0.95), P(-ww * 0.95, hh * 0.6)], fill, edge, 0.35);
    stroke(ctx, [P(-ww * 0.6, -hh * 0.15), P(ww * 0.6, -hh * 0.2)], knob, Math.max(0.5, hh * 0.45));
    stroke(ctx, [P(-ww * 0.6, hh * 0.35), P(ww * 0.6, hh * 0.3)], 'rgba(0,0,0,0.3)', Math.max(0.4, hh * 0.3));
  }
}
// わきの 四角い うろこ（herp4.js の アメリカアリゲーターの れんが づみの うろこと 同じ 作り。あの ファイルでは draw の 中の 部品）。
// yAt(x, f) = x での 上(f=0)〜下(f=1) の 高さ、rows = 列の さかいの f、x0〜x1 = ならべる はんい
function flankScales(ctx, yAt, rows, x0, x1, seed, { shadeC = 'rgba(0,0,0,0.26)', shineC = 'rgba(200,200,170,0.1)' } = {}) {
  const r = seeded(seed);
  const shade = [];
  const shine = [];
  for (let k = 0; k < rows.length - 1; k++) {
    let x = x0 + (k % 2) * 1.8 + r() * 1.2;
    while (x < x1) {
      const w = 2.9 + r() * 1.4;
      const xe = x + w;
      const ya = yAt(x, rows[k]) + (r() - 0.5) * 0.5;
      const yb = yAt(x, rows[k + 1]) + (r() - 0.5) * 0.5;
      const yb1 = yAt(xe, rows[k + 1]) + (r() - 0.5) * 0.5;
      if (r() > 0.08) {
        shade.push([x + 0.3, yb - 0.1, xe - 0.2, yb1 - 0.2 + (r() - 0.5) * 0.3, xe - 0.1 + (r() - 0.5) * 0.4, yAt(xe, rows[k]) + 0.4 + r() * 0.4]);
        shine.push([x + 0.6, ya + 0.55, xe - 0.8, ya + 0.5 + (r() - 0.5) * 0.3]);
      }
      x = xe;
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
  ctx.strokeStyle = shadeC;
  ctx.lineWidth = 0.4;
  ctx.stroke();
  ctx.beginPath();
  for (const [a, b, c, d] of shine) {
    ctx.moveTo(a, b);
    ctx.lineTo(c, d);
  }
  ctx.strokeStyle = shineC;
  ctx.lineWidth = 0.5;
  ctx.stroke();
}

// ---------- カエルの 部品（herp5.js から うつした もの） ----------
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
// えら 1本（herp4.js の gill と 同じ）: つけね → 先へ ゆるく まがる えと、えの まわりの こまかい ひだ（あかい ふさ）
function gill(ctx, base, deg, len, w, stalk, fringe, edge, seed, scale = 1, baseSkin = null) {
  const r = seeded(seed);
  const a = (deg * PI) / 180;
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const b = a + t * 0.35;
    pts.push([base[0] + Math.cos(b) * len * t, base[1] + Math.sin(b) * len * t]);
  }
  const c = resample(pts, 24);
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
  shape(ctx, st, stalk, null);
  stroke(ctx, st.slice(3, st.length - 3), edge, 0.3);
  if (baseSkin) {
    ctx.fillStyle = rgrad(ctx, base[0] - w * 0.2, base[1], w * 1.1, [baseSkin, baseSkin.replace(/[\d.]+\)$/, '0)')]);
    ctx.fillRect(base[0] - w * 1.4, base[1] - w * 1.2, w * 2.4, w * 2.4);
  }
}

// こうらの ふちの 板を のこぎりの 歯に した りんかく（ケヅメリクガメ・カミツキガメ）。
// shellModel の 下の ふち（u = 0→1 の P(u, π/2)）の うち、zones（[u0, u1] の 列）の はんいで、ふちの 板 mU ごとに 外へ 歯を 出す。
// 歯の 先は 板の うしろよりに（rear = true の はんいは うしろ むき、ちがう はんいは 前 むき）。谷は 板の さかい（さかいの 線が 谷に とどく）。
// depth = 歯の 高さ（はしの 板ほど すこし 大きく）。歯は りんかくの 一部なので、つぎめの 線や すきまが 出ない
function serratedOutline(S, mU, zones, depth, { cx = null, cy = null, top = null } = {}) {
  const c = [cx ?? S.x0 + S.L / 2, cy ?? S.P(0.5, 0)[1] + 18];
  const bot = [];
  const inZone = (u) => zones.find(([a, b]) => u >= a && u <= b);
  const N = 140;
  const us = [];
  for (let i = 1; i < N; i++) us.push((1 - Math.cos((PI * i) / N)) / 2);
  // 歯の 先と 谷を 正しい 場所に おく ため、mU の 点も くわえる
  for (const m of mU) us.push(m);
  us.sort((a, b) => a - b);
  for (let i = 0; i < mU.length - 1; i++) {
    const a = mU[i];
    const b = mU[i + 1];
    const z = inZone((a + b) / 2);
    if (!z) continue;
    const rear = (a + b) / 2 > 0.5;
    us.push(a + (b - a) * (rear ? 0.78 : 0.22));
  }
  us.sort((a, b) => a - b);
  for (const u of us) {
    const p = S.P(u, PI / 2);
    let off = 0;
    let corner = false;
    for (let i = 0; i < mU.length - 1; i++) {
      const a = mU[i];
      const b = mU[i + 1];
      if (u < a || u > b) continue;
      const z = inZone((a + b) / 2);
      if (!z) break;
      const rear = (a + b) / 2 > 0.5;
      const pk = rear ? 0.78 : 0.22;
      const s = (u - a) / (b - a);
      const end = Math.max(0, Math.abs((a + b) / 2 - 0.5) * 2 - 0.5) * 1.2; // はしほど 大きい 歯
      const h = depth * (0.75 + end);
      off = s < pk ? h * (s / pk) ** 1.2 : h * ((1 - s) / (1 - pk)) ** 1.2;
      if (Math.abs(s - pk) < 1e-6 || s < 1e-6 || s > 1 - 1e-6) corner = true;
      break;
    }
    // 外むき（こうらの まんなかから はなれる むき）
    let nx = p[0] - c[0];
    let ny = p[1] - c[1];
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    bot.push(corner && off > 0.05 ? [p[0] + nx * off, p[1] + ny * off, 1] : corner ? [p[0], p[1], 1] : [p[0] + nx * off, p[1] + ny * off]);
  }
  // top: 上の りんかくを さしかえる とき
  return [...(top ?? S.top), ...bot.reverse()];
}

// 板ごとの 年輪（ケヅメリクガメ）: 板の 形に そった わを 外から 内へ かさね、外の 帯ほど こい ちゃ、まんなかは うすい きいろ。
// わと わの さかいに こい 線（色の 面と 線の 両方で 見せるので 小さい 絵でも わの もようが わかる）。
// u0〜u1・f0〜f1 = 板の はんい、tones = 外→内の 色、seed = ゆがみ
function growthRings(ctx, S, u0, u1, f0, f1, tones, line, seed, { pw = 0.62, n = 18, lw = 0.5, up = 0 } = {}) {
  const r = seeded(seed);
  // 年輪の 中心（いちばん わかい ところ）は 板の まんなかから すこし ずらす（up = 上へ ずらす わりあい）
  const um = (u0 + u1) / 2 + (r() - 0.5) * (u1 - u0) * 0.16;
  const fm = (f0 + f1) / 2 + (r() - 0.5) * (f1 - f0) * 0.1 - up * (f1 - f0);
  const k = tones.length;
  // わの 間は そろえない（外ほど せまく、ところどころ ひろい）
  let sc = 1;
  const scs = [1];
  for (let j = 1; j < k; j++) {
    sc -= (0.7 + r() * 0.6) * (0.55 + 0.9 * (j / k)) / k;
    scs.push(Math.max(0.12, sc));
  }
  for (let j = 0; j < k; j++) {
    const s0 = scs[j];
    const pts = [];
    const ph = r() * 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const jj = j === 0 ? 1 : 1 + 0.06 * Math.sin(a * 3 + ph) + (r() - 0.5) * 0.06;
      pts.push([um + (c < 0 ? um - u0 : u1 - um) * s0 * Math.sign(c) * Math.abs(c) ** pw * jj, fm + (s < 0 ? fm - f0 : f1 - fm) * s0 * Math.sign(s) * Math.abs(s) ** pw * jj]);
    }
    const P2 = S.poly(pts, 2);
    shape(ctx, P2, tones[j], j === 0 ? null : line, lw);
  }
}

// ふちの 板 1まいの 年輪（ケヅメリクガメ）: 板は 上の ふち（aT〜bT, f0）と 下の ふち（a〜b, f1）の 台形
// （さかいの すじが こうらの まんなかから 扇に ひらく ので、上と 下で 板の はばが ずれる）。
// 年輪の 中心は 下の ふちの 近く（ふちの 板は 下へ そだつ）。わは 2〜3本だけ、色の 差も 大きな 板より 小さく うすく
// （こい わを ならべると アーチの 窓の 列に 見えた）
function marginalRings(ctx, S, aT, bT, a, b, f0, f1, tones, line, seed) {
  const r = seeded(seed);
  const q = [[aT, f0], [bT, f0], [b, f1], [a, f1]];
  const c = [(a + b) / 2 + (r() - 0.5) * (b - a) * 0.15, f0 + (f1 - f0) * (0.7 + r() * 0.1)];
  let sc = 1;
  tones.forEach((tone, j) => {
    const pts = q.map(([u, f]) => [c[0] + (u - c[0]) * sc * (1 + (r() - 0.5) * 0.08), c[1] + (f - c[1]) * sc * (1 + (r() - 0.5) * 0.08)]);
    // 角を まるく する ため、辺の まんなかを すこし 内へ
    const rnd = [];
    for (let i = 0; i < 4; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % 4];
      rnd.push(p0, [(p0[0] + p1[0]) / 2 + (c[0] - (p0[0] + p1[0]) / 2) * 0.04, (p0[1] + p1[1]) / 2 + (c[1] - (p0[1] + p1[1]) / 2) * 0.04]);
    }
    shape(ctx, S.poly(rnd, 3), tone, j === 0 ? null : line, 0.4);
    sc *= 0.58 + r() * 0.12;
  });
}

// ---------- ケヅメリクガメ（よこから・左むき・あしを のばして あるく） ----------
// 資料の 数字: こうら 40〜80cm（絵は 55cm くらいの おとな）。こうらは はばの ひろい だえんの ドームで、ガラパゴスゾウガメより
// 上が ひらたく ゆるやか（こうらの 高さは 長さの 0.38 くらい。ゾウガメは 0.55）。いちばん 高いのは せなかの まんなか。
// 色は すなの ような きいろっぽい ちゃいろ。板ごとに 年輪（こい ちゃの すじが 内へ かさなり、まんなかは うすい）、さかいは こい ちゃ。
// まえと うしろの ふちの 板は のこぎりの 歯の ように ぎざぎざで、すこし 外へ そりかえる。
// くびは 太く みじかい（ゾウガメの 半分 くらい）。あたまは こうらの 7ぶんの1、はなさきは まるく にぶい。ひふも きいろっぽい ちゃいろ（はいいろに しない）。
// まえあしは とても 太く、前の 面は 大きな とがった うろこが かわらの ように かさなる。うしろあしは ゾウの あしの ような はしら。
// うしろあしの ももの うしろ（しっぽの 前）に 大きな とがった 円すいの けづめが 2〜3こ（名前の もと）。しっぽは みじかく 太い
const SULCATA = (() => {
  const G = 35;
  const S = shellModel({ x0: -56, L: 128, base: 12, Wm: 50, Hm: 50, uh: 0.5, p: 2.4, q: 2, e: 0.82, tilt: 10, frontLift: 9, rearLift: 7 });
  // あし（てまえの まえあしは 前へ ふみだし、うしろあしは うしろへ。むこうの あしは その ぎゃく）
  const nearF = [[-36, 10, 11.6], [-44, 23, 10.2], [-48, 32.6, 9.4]];
  const farF = [[-26, 8, 9.6], [-27, 21.6, 8.6], [-28.6, 31.6, 8]];
  const nearH = [[50, 9, 13], [56.6, 22.6, 11.4], [57.6, 32.6, 10.6]];
  const farH = [[38, 8, 11], [39, 22, 9.8], [39.4, 32, 9]];
  // ふちの 板の さかい（はばを ふぞろいに。同じ はばで ならべると 窓の 列や さくに 見えた）
  const mU = [0.015, 0.098, 0.192, 0.268, 0.362, 0.444, 0.541, 0.622, 0.718, 0.8, 0.9, 0.985];
  return {
    G, S, nearF, farF, nearH, farH, mU,
    skin: [
      { e: [10, 10, 46, 9] }, // こうらの 中の からだ（見えない）
      // くび（太く みじかい。こうらの 前の 下から 前へ、すこし 上へ）
      ...tailParts([[-44, 10], [-56, 5.6], [-66, 1.6], [-72, -0.4]], [24, 19.6, 16.6, 15.4], { n: 9, k0: 6, k1: 0.6 }),
      { e: [-78.6, -1.6, 9.6, 7.2, 0.06], k: 3.6 }, // あたま（こうらの 7ぶんの1。上は まるい）
      { e: [-85.6, -0.6, 5.4, 6, 0], k: 2.8 }, // はなさき（まるく にぶい）
      { e: [-80, 3, 8.4, 3.8, 0.06], k: 2.6 }, // あご
      ...chain(nearF, 4),
      { e: [-49, 35, 10.4, 2.8, 0], k: 2.6 }, // まえあしの 足（太い つつ。うらは たいら）
      ...chain(nearH, 4),
      { e: [58.2, 35, 11.4, 2.8, 0], k: 2.6 },
      ...tailParts([[64, 14], [70, 17.6], [74, 21]], [8, 6, 2.6], { n: 6, k0: 3, k1: 0.4 }), // しっぽ（みじかく 太い）
      { p: [[-70, 37.6], [80, 37.6], [80, 50], [-70, 50]], cut: true, k: 2.4 }, // 足の うらを じめんで たいらに
    ],
    far: [...chain(farF, 3.6), { e: [-29.4, 33.6, 8.6, 2.6, 0], k: 2.4 }, ...chain(farH, 3.6), { e: [39.6, 33.6, 9.6, 2.6, 0], k: 2.4 }, { p: [[-50, 36], [60, 36], [60, 50], [-50, 50]], cut: true, k: 2.2 }],
    under: [
      { e: [8, 19, 44, 8.6, 0] },
      { e: [-18, 21, 10, 7, 0.25], k: 4 },
      { e: [30, 21, 11, 7, -0.2], k: 4 },
    ],
  };
})();
const sulcataTortoise = {
  group: 'tortoise', level: 2, similar: ['galapagosTortoise', 'starTortoise', 'pancakeTortoise'],
  box: [-92, -40, 80, 39],
  draw(ctx) {
    const T = SULCATA;
    const S = T.S;
    const edge = '#3a2a14';
    const skin = '#c2a170';
    const farC = '#8e7248';
    const nail = '#5a4628';
    groundShadow(ctx, -60, 74, T.G + 0.4);
    // むこうの あし（こい 色。足くびの しわ）
    for (const L of blob(T.far, { k: 3.6, step: 0.6, all: true })) {
      shape(ctx, L, farC, null);
      const [lx0, , lx1, ly1] = bbox(L);
      within(ctx, L, () => {
        for (const dy of [-8.6, -5.4]) stroke(ctx, [[lx0 + 1.4, ly1 + dy], [(lx0 + lx1) / 2, ly1 + dy + 1.2], [lx1 - 1.4, ly1 + dy - 0.2]], 'rgba(40,28,12,0.42)', 0.6);
        ctx.fillStyle = vgrad(ctx, ly1 - 4, ly1, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.22)']);
        ctx.fillRect(lx0 - 2, ly1 - 4, lx1 - lx0 + 4, 5);
      });
      shape(ctx, L, null, edge, 0.45);
    }
    nails(ctx, [-29.4, 33.4, 8.6, 2.2], [176, 158, 141], 1.8, '#4a3a22');
    nails(ctx, [39.6, 33.4, 9.6, 2.2], [174, 154], 1.9, '#4a3a22');
    // こうらの 下の からだ（むこうの あしの 上を かくす。上は こうらの かげで くらい）
    const under = blob(T.under, { k: 4, step: 0.7 });
    shape(ctx, under, vgrad(ctx, 12, 28, ['#3a2c18', '#6a5434', '#7a6240']), null);
    within(ctx, under, () => {
      stroke(ctx, [[-20, 25], [0, 26.6], [20, 26.6], [36, 25]], 'rgba(170,140,90,0.55)', 2.2); // おなかの こうらの へり（うすい きいろ）
      pebbles(ctx, under, 7101, { dens: 60, r: 0.5, light: 'rgba(230,210,170,0.14)', dark: 'rgba(30,20,10,0.22)' });
    });
    shape(ctx, under, null, edge, 0.5);
    // ひふ（くび・あたま・あし・しっぽ を ひとつづきに）
    const body = blob(T.skin, { k: 5, step: 0.8 });
    shape(ctx, body, vgrad(ctx, -14, 36, ['#d2b484', skin, '#a88a5a']), null);
    const rimY = (x) => {
      let best = S.bot[0];
      for (const q of S.bot) if (Math.abs(q[0] - x) < Math.abs(best[0] - x)) best = q;
      return best[1];
    };
    within(ctx, body, () => {
      // くびの しわ（太く みじかい くびの よこの ひだ。間・長さを ふぞろいに）
      const rnd = seeded(7102);
      for (const [x, y, h] of [[-58, 4.6, 8], [-62.4, 3.4, 7.4], [-66.6, 2, 6.8], [-54, 6, 8.4], [-69.6, 1, 6]]) {
        const x2 = x + (rnd() - 0.5) * 1.2;
        const pts = [[x2 + 0.8, y - h * 0.8], [x2 - 0.6 + (rnd() - 0.5), y], [x2 + 0.6, y + h * 0.7]];
        stroke(ctx, pts, 'rgba(70,50,24,0.45)', 0.65);
        stroke(ctx, pts.map(([px, py]) => [px + 0.8, py]), 'rgba(250,236,200,0.3)', 0.5);
      }
      // まえあしの 大きな とがった うろこ（かわらの ように かさなり、とがった 先は 下 前を むく。下の 列から 描く）
      const J = T.nearF;
      const rows = [];
      for (let row = 0; row < 6; row++) {
        const y = rimY(J[0][0] - 6) + 2.6 + row * 3.2;
        const seg = y < J[1][1] ? 0 : 1;
        const t = Math.max(0, Math.min(1, (y - J[seg][1]) / (J[seg + 1][1] - J[seg][1])));
        rows.push([y, J[seg][0] + (J[seg + 1][0] - J[seg][0]) * t, J[seg][2] + (J[seg + 1][2] - J[seg][2]) * t, row]);
      }
      const r = seeded(7103);
      const a = 0.5;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      for (const [y0, ax, rr, row] of rows.reverse()) {
        for (const c of row % 2 ? [-0.92, -0.46, 0, 0.44] : [-0.7, -0.24, 0.22]) {
          const x = ax + rr * c + (r() - 0.5) * 0.8;
          const y = y0 + (r() - 0.5) * 0.8;
          const w = 2.4 + r() * 0.8;
          const h = 2.4 + r() * 0.6;
          const Q = (u, v) => [x + u * ca - v * sa, y + u * sa + v * ca];
          // とがった うろこ: うしろ 上は まるく、先（前 下）は とがる
          const pl = [Q(-w, -h * 0.2), Q(-w * 0.7, h * 0.55), [...Q(-w * 0.15, h * 1.15), 1], Q(w * 0.55, h * 0.55), Q(w, -h * 0.1), Q(w * 0.45, -h * 0.75), Q(-w * 0.45, -h * 0.8)];
          stroke(ctx, [Q(-w * 0.8, h * 0.5), Q(-w * 0.15, h * 1.3), Q(w * 0.6, h * 0.6)], 'rgba(60,40,16,0.3)', 1.1);
          shape(ctx, pl, '#c8a876', 'rgba(70,48,20,0.55)', 0.4);
          stroke(ctx, [Q(-w * 0.55, h * 0.05), Q(-w * 0.1, -h * 0.45), Q(w * 0.45, -h * 0.35)], 'rgba(255,244,214,0.45)', 0.5);
        }
      }
      // うしろあしの しわ（ゾウの あしの ような よこの しわ）と こまかい うろこ
      for (let k = 0; k < 4; k++) {
        const y = rimY(T.nearH[0][0]) + 4 + k * 3.4 + rnd() * 0.8;
        const cx = T.nearH[1][0] + (y - T.nearH[1][1]) * 0.08;
        stroke(ctx, [[cx - 9 + rnd() * 2, y], [cx - 1.4, y + 1.1 + rnd() * 0.6], [cx + 8 - rnd() * 2, y - 0.4]], 'rgba(70,50,24,0.42)', 0.6);
      }
      for (const [x, y] of [[-48.6, 30.6], [58.2, 30.8]]) stroke(ctx, [[x - 8.6, y], [x, y + 1.4], [x + 8.6, y - 0.2]], 'rgba(70,50,24,0.45)', 0.6);
      // こうらの ふちの 下の かげ（あし・くびは こうらの 下に もぐる）
      const rim = S.bot.map(([x, y]) => [x, y + 2.2]);
      stroke(ctx, rim, 'rgba(30,20,8,0.26)', 6);
      stroke(ctx, rim, 'rgba(30,20,8,0.3)', 2.4);
    });
    within(ctx, body, () => {
      for (const [R, sd] of [[[[-96, -12], [-60, -12], [-42, 4], [-42, 16], [-96, 16]], 7104], [[[-62, 12], [-34, 12], [-34, 40], [-62, 40]], 7105], [[[44, 12], [74, 12], [74, 40], [44, 40]], 7106]]) {
        pebbles(ctx, R, sd, { dens: 90, r: 0.5, light: 'rgba(255,244,214,0.22)', dark: 'rgba(60,40,16,0.2)' });
      }
    });
    volume(ctx, body, { dark: 0.18, wide: 4, light: 0.12 });
    shape(ctx, body, null, edge, 0.6);
    // うしろあしの ももの うしろの けづめ（大・中・小の 3こ。名前の もと）: ももの うしろの 面から うしろ 下へ つきでる、
    // 根もとの ひろい つのの ような うろこ。根もとは ももの 面の 上の だえん（まわりに かげ）で、先は ももの りんかくの 外へ 出る。
    // 色は あしと 同じ きいろっぽい ちゃいろで すこし あかるく、上の 面は 光、下の 面は かげ（円すいの まるみ）。ふちは こい 線。
    // ならびは たての 1れつに しない（たてに ならべた うすい クリーム色の 円すいは キャンディーや 歯の 列に 見えた）
    for (const [bx, by, tx, ty, hw] of [[62.6, 21.6, 71.4, 25.4, 3.4], [61.4, 27.6, 67.8, 31.4, 2.6], [64.6, 16.4, 69.4, 18.6, 1.9]]) {
      const len = Math.hypot(tx - bx, ty - by);
      const ux = (tx - bx) / len;
      const uy = (ty - by) / len;
      const nx = -uy;
      const ny = ux;
      // u = じく（根もと → 先）、v = じくに 直角（+ は 下）。先へ むかって すこし 下へ まがる
      const P = (u, v) => {
        const d = Math.max(0, u / len) ** 2 * len * 0.1;
        return [bx + ux * u + nx * (v + d), by + uy * u + ny * (v + d)];
      };
      // 根もとの かげ（ももの 面に おちる）
      oval(ctx, bx + 0.6, by + 0.8, hw * 1.25, hw * 1.05, 'rgba(70,48,20,0.3)', null, 1, Math.atan2(uy, ux));
      const cone = [P(0, -hw), P(len * 0.35, -hw * 0.72), P(len * 0.7, -hw * 0.36), [...P(len, 0), 1], P(len * 0.68, hw * 0.4), P(len * 0.32, hw * 0.78), P(0, hw)];
      // 根もとの まるい 面と 円すい
      shape(ctx, ell(bx, by, hw * 0.7, hw, 14, Math.atan2(uy, ux)), '#c6a672', null);
      shape(ctx, cone, '#c8a874', null);
      // 上の 面は 光、下の 面は かげ（じくに そった 帯）
      shape(ctx, [P(0, -hw * 0.9), P(len * 0.4, -hw * 0.6), [...P(len * 0.96, 0), 1], P(len * 0.5, -hw * 0.05), P(0, -hw * 0.1)], 'rgba(240,222,180,0.3)', null);
      shape(ctx, [P(0, hw * 0.35), P(len * 0.5, hw * 0.3), [...P(len * 0.96, 0.05), 1], P(len * 0.6, hw * 0.48), P(0, hw)], 'rgba(90,64,28,0.35)', null);
      stroke(ctx, [P(0, -hw), ...cone.slice(1, 6), P(0, hw)], edge, 0.5);
      // 根もとの ふち（ももの 面との さかい。うすく）
      stroke(ctx, ell(bx, by, hw * 0.7, hw, 14, Math.atan2(uy, ux)).slice(4, 11), 'rgba(70,48,20,0.4)', 0.45);
    }
    // てまえの あしの つめ
    nails(ctx, [-49, 34.4, 10.4, 2.6], [182, 166, 151, 137], 2.4, nail);
    nails(ctx, [58.2, 34.4, 11.4, 2.6], [180, 163, 147], 2.6, nail);
    // 口（とじて おだやか。くちばしの 先は まるい）・はなの あな・目
    stroke(ctx, [[-90.6, 2.8], [-88.4, 3.4], [-84, 3.6], [-79, 3.6], [-74.6, 3.9]], 'rgba(50,34,14,0.85)', 0.6);
    disc(ctx, -89.6, -2.8, 0.55, '#3a2810');
    within(ctx, body, () => {
      // あたまの 上の 大きな うろこの さかい
      for (const l of [[[-87, -5.6], [-84.4, -7.4], [-81, -8.4]], [[-81.6, -8.6], [-80.6, -6]], [[-78, -8.4], [-74.6, -7.6], [-72.6, -5.4]], [[-85.4, -6.8], [-87.6, -4.2]]]) stroke(ctx, l, 'rgba(90,64,30,0.45)', 0.5);
    });
    mEye(ctx, -82.4, -3.4, 1.9, { iris: '#3a2814', pupil: 'round', pr: 0.6, ring: 'rgba(40,26,10,0.9)' });
    stroke(ctx, [[-84, -5.6], [-82.4, -6.3], [-80.8, -5.7]], 'rgba(60,40,16,0.4)', 0.6);
    // こうら（すなの ような きいろっぽい ちゃいろ。まえと うしろの ふちは ぎざぎざ）
    const fV = 0.4;
    const fM = 1.36;
    const vU = [0.03, 0.2, 0.39, 0.6, 0.8, 0.97];
    const cU = [0.05, 0.28, 0.5, 0.73, 0.95];
    const mU = T.mU;
    const sh = serratedOutline(S, mU, [[0, 0.24], [0.68, 1]], 6);
    shape(ctx, sh, lgrad(ctx, -20, -36, 30, 24, ['#dcc286', '#c8a864', '#9e8048']), null);
    within(ctx, sh, () => {
      // 板ごとの 年輪（外の 帯は こい ちゃ → 内へ あかるく → まんなかは うすい きいろ）
      const tones = ['#8c6a36', '#a8854a', '#bc9a5a', '#cdad6a', '#dcc080', '#e8d29a'];
      const line = 'rgba(90,60,26,0.6)';
      let sd = 7110;
      for (let i = 0; i < 5; i++) growthRings(ctx, S, vU[i] + 0.006, vU[i + 1] - 0.006, -fV + 0.015, fV - 0.015, tones, line, sd++);
      for (let i = 0; i < 4; i++) growthRings(ctx, S, cU[i] + 0.006, cU[i + 1] - 0.006, fV + 0.015, fM - 0.015, tones, line, sd++);
      // ふちの 板: さかいの すじは こうらの まんなかから 扇に ひらく（前の 板は 前へ、うしろの 板は うしろへ かたむく）。
      // 下の ふちの 谷（ぎざぎざの 谷）は mU の まま、上の はしだけ まんなかへ よせる
      const fan = (u) => u - (u - 0.5) * 0.07;
      for (let i = 0; i < 11; i++) {
        marginalRings(ctx, S, fan(mU[i]) + 0.005, fan(mU[i + 1]) - 0.005, mU[i] + 0.005, mU[i + 1] - 0.005, fM + 0.02, PI / 2 + 0.06, ['#a6824a', '#b28e54', '#bc9a5e'], 'rgba(90,60,26,0.22)', sd++);
      }
      // 板の さかい（ふかい こい ちゃの みぞ）
      const seamC = 'rgba(70,44,16,0.95)';
      const fs = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
      for (const f of [fV, -fV, fM]) S.seam(ctx, fs(30).map((t) => [0.02 + t * 0.96, f]), seamC, 1.1);
      for (const u of vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.01, 0], [u, fV]], seamC, 1.1);
      for (const u of cU.slice(1, -1)) S.seam(ctx, [[u, fV], [u - 0.02, fM]], seamC, 1.1);
      for (const u of mU.slice(1, -1)) S.seam(ctx, [[fan(u), fM], [u, PI / 2 + 0.1]], seamC, 0.9);
      sprinkle(ctx, sh, 160, 0.42, 'rgba(250,236,200,0.22)', 7108);
    });
    volume(ctx, sh, { dark: 0.24, wide: 6, light: 0.16 });
    shape(ctx, sh, null, edge, 0.7);
  },
};

// ---------- インドホシガメ（よこから・左むき・すこし 上から 見て あるく） ----------
// 資料の 数字: こうら 15〜30cm（絵は 25cm くらいの メス。ほかの リクガメより ずっと 小さいが、絵は はこ いっぱいに 描く）。
// こうらは 高い ドーム（高さは 長さの 0.5 くらい）で、板 1まいずつが ひくい ピラミッドの ように もりあがり、よこから 見ても
// せなかの りんかくが でこぼこ（こぶは ほどほど。とがりすぎない）。どの 板も くろで、まんなかの きいろい てんから きいろい ほそい
// すじが 6〜10本 ほしの ように ひろがる（すじの 本数・太さ・むきは 板ごとに ちがう。中心は 板の はばの 4ぶんの1）。
// ふちの 板は くろに、下の ふちの きいろい 三角から 3〜4本の すじが 扇に ひらく。
// あたまは 小さく（こうらの 7ぶんの1）、きいろっぽい ちゃいろに こまかい こい てん。あしも きいろっぽい ちゃいろで 大きな うろこ、にぶい つめ。
// すこし 上から 見る（せなかの ほしが 見える ように。ゾウガメ・ケヅメより 上から）
const STAR = (() => {
  const G = 33;
  const vU = [0.03, 0.2, 0.39, 0.6, 0.8, 0.97];
  const cU = [0.05, 0.28, 0.5, 0.73, 0.95];
  const S = shellModel({
    x0: -50, L: 118, base: 8, Wm: 44, Hm: 50, uh: 0.5, p: 2.2, q: 2.1, e: 0.8, tilt: 18, frontLift: 4, rearLift: 4,
    keels: [{ f: 0, w: 0.24, h: 7, at: vU, lo: 0.04, pw: 2 }, { f: 0.9, w: 0.22, h: 5.4, at: cU, lo: 0.08, pw: 2 }, { f: -0.9, w: 0.22, h: 5.4, at: cU, lo: 0.08, pw: 2 }],
  });
  const nearF = [[-32, 8, 8.6], [-40, 19, 7.4], [-44, 28.6, 6.8]];
  const farF = [[-22, 6, 7.4], [-22.6, 18, 6.4], [-23.6, 27.6, 6]];
  const nearH = [[44, 8, 10], [49.6, 19, 8.6], [50.6, 28.6, 8]];
  const farH = [[33, 6, 8.6], [34, 18, 7.6], [34, 27.6, 7]];
  return {
    G, S, vU, cU, nearF, farF, nearH, farH,
    skin: [
      { e: [8, 8, 42, 8] },
      // くび（ほどほどの 長さ。前へ すこし 上へ）
      ...tailParts([[-38, 8], [-50, 3.4], [-59, -1.4], [-65, -3.6]], [17, 13.6, 11.6, 11], { n: 9, k0: 5, k1: 0.6 }),
      { e: [-70.6, -5, 7.4, 5.6, 0.08], k: 3 }, // あたま（小さい）
      { e: [-76.6, -4.4, 4.2, 4.6, 0], k: 2.4 }, // はなさき（まるい）
      { e: [-71.6, -1.6, 6.2, 2.8, 0.08], k: 2.2 }, // あご
      ...chain(nearF, 3.4),
      { e: [-45, 31, 8, 2.4, 0], k: 2.2 },
      ...chain(nearH, 3.6),
      { e: [51.4, 31, 9, 2.4, 0], k: 2.2 },
      ...tailParts([[58, 12], [63, 15.4], [66.4, 18.6]], [6, 4, 1.6], { n: 6, k0: 3, k1: 0.4 }), // しっぽ（みじかい）
      { p: [[-70, 33.4], [80, 33.4], [80, 50], [-70, 50]], cut: true, k: 2 },
    ],
    far: [...chain(farF, 3), { e: [-24.6, 30, 6.8, 2.2, 0], k: 2 }, ...chain(farH, 3), { e: [34.4, 30, 7.8, 2.2, 0], k: 2 }, { p: [[-50, 32], [60, 32], [60, 50], [-50, 50]], cut: true, k: 2 }],
    under: [
      { e: [8, 15.6, 40, 7.4, 0] },
      { e: [-16, 17.6, 9, 6, 0.25], k: 4 },
      { e: [26, 17.6, 10, 6, -0.2], k: 4 },
    ],
  };
})();
// ほしの もよう 1まい: 板（u0〜u1・f0〜f1）の もりあがった 頂上に きいろい まるい 中心（板の はばの 4ぶんの1 くらい。
// ふぞろいな まるみの ある 形）、そこから きいろい すじを rays 本、板の さかい ちかくまで のばす。すじは 根もとが 太く、
// 先へ むかって ほそく なる（とがって おわる）。すじの 本数（6〜10）・むき（間を ふぞろいに）・長さ・太さは 板ごとに ちがう
// （本数・間・中心の 形を そろえると、同じ はなびの シールを ならべた ように 見えた）。すじは 画面の 上で まっすぐ
// （こうらの 曲面に そって 描くと まがった あしに 見えた）。見えない むこうがわは シルエットの 上に おしつける
function starScute(ctx, S, u0, u1, f0, f1, rays, seed, yel, dim) {
  const r = seeded(seed);
  const cu = 0.5 + (r() - 0.5) * 0.16;
  const cf = 0.5 + (r() - 0.5) * 0.16;
  const PP = (a, b) => {
    const u = u0 + (u1 - u0) * a;
    const f = f0 + (f1 - f0) * b;
    return S.P(u, Math.max(f, S.fsil(u)));
  };
  // ピラミッドの 4つの 面（上・前の 面は 光が あたって あかるく、うしろ・下の 面は くらい）
  const C = [cu, cf];
  const facet = (a, b, col) => {
    const pts = [];
    for (let k = 0; k <= 6; k++) pts.push(PP(a[0] + (b[0] - a[0]) * (k / 6), a[1] + (b[1] - a[1]) * (k / 6)));
    shape(ctx, [PP(...C), ...pts], col, null);
  };
  facet([0, 0], [1, 0], 'rgba(255,236,190,0.13)');
  facet([0, 1], [0, 0], 'rgba(255,236,190,0.07)');
  facet([1, 0], [1, 1], 'rgba(0,0,0,0.22)');
  facet([1, 1], [0, 1], 'rgba(0,0,0,0.32)');
  // 板の 中の 正規化した 座標（0〜1）。中心から 角度 th で ふちに とどく 点
  const hit = (th) => {
    const dx = Math.cos(th);
    const dy = Math.sin(th);
    const tx = dx > 0 ? (1 - cu) / dx : dx < 0 ? -cu / dx : Infinity;
    const ty = dy > 0 ? (1 - cf) / dy : dy < 0 ? -cf / dy : Infinity;
    const t = Math.min(tx, ty);
    return [cu + dx * t, cf + dy * t];
  };
  const c = PP(cu, cf);
  // 板の 画面での はば（まんなかの きいろの 大きさの めやす）
  const wS = Math.hypot(...[0, 1].map((k) => PP(1, cf)[k] - PP(0, cf)[k]));
  // すじの むき: 間を ふぞろいに（ひろい 間・せまい 間）
  const gaps = Array.from({ length: rays }, () => 0.55 + r() * 0.9);
  const gs = gaps.reduce((a, g) => a + g, 0);
  let th = r() * PI * 2;
  for (let i = 0; i < rays; i++) {
    th += (gaps[i] / gs) * PI * 2;
    const [ex, ey] = hit(th);
    const len = 0.8 + r() * 0.16;
    const e = PP(cu + (ex - cu) * len, cf + (ey - cf) * len);
    const dx = e[0] - c[0];
    const dy = e[1] - c[1];
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L;
    const ny = dx / L;
    const w0 = 0.85 + r() * 0.35;
    const w1 = 0.16 + r() * 0.12;
    const m = [c[0] + dx * 0.55, c[1] + dy * 0.55];
    const wm = w1 + (w0 - w1) * 0.5;
    // 光の あたる 面（上・前）へ のびる すじは あかるく、かげの 面の すじは すこし くらい きいろ
    const lit = -(Math.cos(th) + Math.sin(th)) / Math.SQRT2;
    shape(ctx, [[c[0] + nx * w0, c[1] + ny * w0], [m[0] + nx * wm, m[1] + ny * wm], [e[0] + nx * w1, e[1] + ny * w1], [e[0] - nx * w1, e[1] - ny * w1], [m[0] - nx * wm, m[1] - ny * wm], [c[0] - nx * w0, c[1] - ny * w0]], lit > 0.2 ? yel : lit > -0.3 ? dim[0] : dim[1], null);
  }
  // まんなかの きいろ（板の はばの 4ぶんの1 くらいの ふぞろいな まるみの ある 形。かどの ある 六角形は はんこに 見えた）
  const nP = 9;
  const rad = wS * (0.115 + r() * 0.03);
  const el = 0.8 + r() * 0.3;
  const poly = [];
  const a0 = r() * PI;
  for (let k = 0; k < nP; k++) {
    const a = a0 + (k / nP) * PI * 2;
    const mm = 1 + (r() - 0.5) * 0.32;
    poly.push([c[0] + Math.cos(a) * rad * mm, c[1] + Math.sin(a) * rad * mm * el * 0.9]);
  }
  shape(ctx, poly, yel, null);
}
const starTortoise = {
  group: 'tortoise', level: 2, similar: ['sulcataTortoise', 'galapagosTortoise', 'pancakeTortoise', 'spottedTurtle'],
  box: [-82, -50, 72, 37],
  draw(ctx) {
    const T = STAR;
    const S = T.S;
    const edge = '#2a1e0c';
    const skin = '#c8a560';
    const farC = '#8a6c38';
    const nail = '#4a3818';
    const yel = '#ecc84a';
    groundShadow(ctx, -56, 66, T.G + 0.4);
    // むこうの あし
    for (const L of blob(T.far, { k: 3, step: 0.6, all: true })) {
      shape(ctx, L, farC, null);
      const [lx0, , lx1, ly1] = bbox(L);
      within(ctx, L, () => {
        stroke(ctx, [[lx0 + 1.2, ly1 - 6], [(lx0 + lx1) / 2, ly1 - 5], [lx1 - 1.2, ly1 - 6.2]], 'rgba(40,28,10,0.4)', 0.55);
        ctx.fillStyle = vgrad(ctx, ly1 - 4, ly1, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.22)']);
        ctx.fillRect(lx0 - 2, ly1 - 4, lx1 - lx0 + 4, 5);
      });
      shape(ctx, L, null, edge, 0.45);
    }
    nails(ctx, [-24.6, 29.8, 6.8, 1.8], [176, 158, 141], 1.5, '#4a3818');
    nails(ctx, [34.4, 29.8, 7.8, 1.8], [174, 154], 1.6, '#4a3818');
    // こうらの 下の からだ
    const under = blob(T.under, { k: 4, step: 0.7 });
    shape(ctx, under, vgrad(ctx, 10, 24, ['#2a2010', '#5e4a26', '#6e5830']), null);
    within(ctx, under, () => {
      stroke(ctx, [[-16, 20.6], [0, 21.8], [18, 21.8], [30, 20.6]], 'rgba(200,170,90,0.55)', 2);
      pebbles(ctx, under, 7201, { dens: 60, r: 0.45, light: 'rgba(240,220,170,0.14)', dark: 'rgba(30,20,10,0.22)' });
    });
    shape(ctx, under, null, edge, 0.5);
    // ひふ（きいろっぽい ちゃいろ）
    const body = blob(T.skin, { k: 4, step: 0.7 });
    shape(ctx, body, vgrad(ctx, -12, 34, ['#dcbc78', skin, '#a68448']), null);
    const rimY = (x) => {
      let best = S.bot[0];
      for (const q of S.bot) if (Math.abs(q[0] - x) < Math.abs(best[0] - x)) best = q;
      return best[1];
    };
    within(ctx, body, () => {
      // あたまと くびの こまかい こい てん（ふぞろいに）
      sprinkle(ctx, [[-84, -12], [-58, -12], [-44, 6], [-84, 6]], 70, 0.45, 'rgba(70,46,14,0.55)', 7202);
      // くびの しわ
      for (const [x, y, h] of [[-52, 3, 6], [-56, 1.2, 5.6], [-60, -0.6, 5.2], [-48, 4.6, 6.4]]) {
        stroke(ctx, [[x + 0.6, y - h * 0.8], [x - 0.5, y], [x + 0.5, y + h * 0.7]], 'rgba(80,56,20,0.4)', 0.55);
      }
      // まえあしの 大きな うろこ（かわらの ように かさなる。きいろっぽく、ふちが こい）
      const J = T.nearF;
      const r = seeded(7203);
      for (let row = 5; row >= 0; row--) {
        const y = rimY(J[0][0] - 5) + 2 + row * 2.7;
        const seg = y < J[1][1] ? 0 : 1;
        const t = Math.max(0, Math.min(1, (y - J[seg][1]) / (J[seg + 1][1] - J[seg][1])));
        const ax = J[seg][0] + (J[seg + 1][0] - J[seg][0]) * t;
        const rr = J[seg][2] + (J[seg + 1][2] - J[seg][2]) * t;
        for (const c of row % 2 ? [-0.9, -0.42, 0.06] : [-0.68, -0.2, 0.3]) {
          const x = ax + rr * c + (r() - 0.5) * 0.6;
          const yy = y + (r() - 0.5) * 0.6;
          const w = 2 + r() * 0.6;
          const h = 1.7 + r() * 0.5;
          shape(ctx, [[x - w, yy - h * 0.3], [x - w * 0.8, yy + h * 0.6], [x - w * 0.1, yy + h], [x + w * 0.7, yy + h * 0.5], [x + w, yy - h * 0.2], [x + w * 0.3, yy - h * 0.8], [x - w * 0.5, yy - h * 0.8]], '#d4b26c', 'rgba(80,54,18,0.55)', 0.35);
          stroke(ctx, [[x - w * 0.6, yy - h * 0.1], [x, yy - h * 0.5], [x + w * 0.5, yy - h * 0.3]], 'rgba(255,246,210,0.4)', 0.45);
        }
      }
      // うしろあしの しわ
      for (let k = 0; k < 4; k++) {
        const y = rimY(T.nearH[0][0]) + 3.6 + k * 3;
        const cx = T.nearH[1][0];
        stroke(ctx, [[cx - 7.4, y], [cx - 1, y + 1], [cx + 6.6, y - 0.3]], 'rgba(80,56,20,0.4)', 0.55);
      }
      for (const [x, y] of [[-44.6, 27.4], [51, 27.6]]) stroke(ctx, [[x - 7, y], [x, y + 1.2], [x + 7, y - 0.2]], 'rgba(80,56,20,0.45)', 0.55);
      // こうらの ふちの 下の かげ
      const rim = S.bot.map(([x, y]) => [x, y + 2]);
      stroke(ctx, rim, 'rgba(20,14,4,0.26)', 5.4);
      stroke(ctx, rim, 'rgba(20,14,4,0.3)', 2.2);
    });
    within(ctx, body, () => {
      for (const [R, sd] of [[[[-56, 10], [-30, 10], [-30, 36], [-56, 36]], 7204], [[[38, 10], [64, 10], [64, 36], [38, 36]], 7205]]) {
        pebbles(ctx, R, sd, { dens: 90, r: 0.45, light: 'rgba(255,244,210,0.22)', dark: 'rgba(70,46,14,0.2)' });
      }
    });
    volume(ctx, body, { dark: 0.18, wide: 3.4, light: 0.12 });
    shape(ctx, body, null, edge, 0.55);
    nails(ctx, [-45, 30.4, 8, 2.2], [182, 166, 151, 137], 2, nail);
    nails(ctx, [51.4, 30.4, 9, 2.2], [180, 163, 147], 2.1, nail);
    // 口・はなの あな・目
    stroke(ctx, [[-80.6, -2.6], [-78.6, -1.9], [-75, -1.7], [-71, -1.6], [-67.6, -1.3]], 'rgba(50,32,10,0.85)', 0.55);
    disc(ctx, -79.8, -6.8, 0.45, '#2a1c08');
    mEye(ctx, -74.2, -7, 1.6, { iris: '#3a2810', pupil: 'round', pr: 0.6, ring: 'rgba(30,20,6,0.9)' });
    stroke(ctx, [[-75.6, -8.9], [-74.2, -9.5], [-72.8, -9]], 'rgba(60,40,12,0.4)', 0.5);
    // こうら（くろ。板ごとに きいろい ほし）
    const fV = 0.42;
    const fM = 1.38;
    const { vU, cU } = T;
    // ふちの 板の さかい（はばを ふぞろいに）
    const mU = [0.02, 0.104, 0.186, 0.276, 0.356, 0.448, 0.528, 0.62, 0.702, 0.794, 0.878, 0.98];
    const sh = S.outline;
    shape(ctx, sh, lgrad(ctx, -20, -44, 30, 20, ['#3a2e1c', '#221a10', '#120e08']), null);
    within(ctx, sh, () => {
      // ほし（せなかの 板 5・よこの 板 4。すじの 本数・太さ・むきを 板ごとに かえる）
      let sd = 7210;
      const dim = ['#d8b03c', '#b48e2c'];
      const nV = [7, 9, 10, 8, 6];
      const nC = [9, 7, 10, 8];
      for (let i = 0; i < 5; i++) starScute(ctx, S, vU[i] + 0.01, vU[i + 1] - 0.01, -fV + 0.03, fV - 0.03, nV[i], sd++, yel, dim);
      for (let i = 0; i < 4; i++) starScute(ctx, S, cU[i] + 0.01, cU[i + 1] - 0.01, fV + 0.03, fM - 0.03, nC[i], sd++, yel, dim);
      // ふちの 板: 下の ふちに きいろい 小さな 三角（ふちの 板の 中心）、その 上の はしから 3〜4本の すじが 上へ 扇に ひらく
      // （すじは 三角と つけねで つながり、先へ ほそく なる）。根もとの 場所・本数・ひらき方を 板ごとに かえる
      // （ほそい すじを 1本ずつ はなして ならべると くさの め や「VWVW」の 文字の 列に 見えた）
      const rr = seeded(7220);
      const fBot = PI / 2 + 0.04;
      for (let i = 0; i < mU.length - 1; i++) {
        const ua = mU[i];
        const ub = mU[i + 1];
        const du = ub - ua;
        const ob = ua + du * (0.38 + rr() * 0.24); // 三角の まんなか（下の ふち）
        const rw = du * (0.17 + rr() * 0.07); // 三角の 半分の はば
        const fa = PI / 2 - (PI / 2 - fM) * (0.34 + rr() * 0.1); // 三角の てっぺんの 高さ
        shape(ctx, [S.P(ob - rw, fBot), S.P(ob - rw * 0.5, fa + 0.03), S.P(ob - rw * 0.05, fa), S.P(ob + rw * 0.45, fa + 0.025), S.P(ob + rw, fBot)], yel, null);
        const n = 3 + (rr() < 0.55 ? 1 : 0);
        const lean = (rr() - 0.5) * 0.3;
        const spread = 0.75 + rr() * 0.35;
        for (let k = 0; k < n; k++) {
          const t = k / (n - 1) - 0.5;
          const root = S.P(ob + rw * t * 0.9, fa + 0.035);
          const tu = Math.max(ua + du * 0.06, Math.min(ub - du * 0.06, ob + du * (t * spread + lean)));
          const top = S.P(tu, fM + 0.015 + rr() * 0.04);
          const dx = top[0] - root[0];
          const dy = top[1] - root[1];
          const L = Math.hypot(dx, dy) || 1;
          const w0 = 0.7 + rr() * 0.2;
          const w1 = 0.18 + rr() * 0.08;
          const ux = -dy / L;
          const uy = dx / L;
          shape(ctx, [[root[0] + ux * w0, root[1] + uy * w0], [top[0] + ux * w1, top[1] + uy * w1], [top[0] - ux * w1, top[1] - uy * w1], [root[0] - ux * w0, root[1] - uy * w0]], k % 2 ? '#dcb640' : yel, null);
        }
      }
      // 板の さかい（くろい こうらの 上では こげちゃの みぞ。きいろい すじを 板ごとに 切る）
      const seamC = 'rgba(10,6,2,0.95)';
      const fs = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
      for (const f of [fV, -fV, fM]) S.seam(ctx, fs(30).map((t) => [0.02 + t * 0.96, f]), seamC, 1);
      for (const u of vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.01, 0], [u, fV]], seamC, 1);
      for (const u of cU.slice(1, -1)) S.seam(ctx, [[u, fV], [u - 0.02, fM]], seamC, 1);
      for (const u of mU.slice(1, -1)) S.seam(ctx, [[u, fM], [u, PI / 2]], seamC, 0.85);
    });
    volume(ctx, sh, { dark: 0.24, wide: 5, light: 0.12 });
    shape(ctx, sh, null, edge, 0.65);
  },
};

// みずかきの ある はばの ひろい 足（カミツキガメ）: じめんに ひらたく おいた かいを よこから 見た 形。
// heel = かかとの じめんの 点、dir = ゆびの むき（-1 = 左＝前、+1 = 右＝うしろ）、len = 足の 長さ、h = 足の 高さ（すこし 上から 見るので
// むこうの ゆびほど 上に 見える）。前の ふちは ゆびの 先の あいだが みずかきで すこし くぼむ だけ（ゆびを ばらばらの とげに しない）。
// ゆびの 先に みじかく 太い こい つめ。webFoot の ほそい ゆびを 扇に ひろげると くまでや とりの 足に 見えた ので、かいの 形に した
function paddleFoot(ctx, heel, dir, len, h, n, fill, edge, nail, { ew = 0.45, clawLen = 2.2, clawW = 1.5 } = {}) {
  const [hx, hy] = heel;
  const tips = [];
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1);
    tips.push([hx + dir * len * (0.7 + 0.3 * t), hy - h * (1 - t) * 0.9 - 0.2]);
  }
  const pts = [[hx - dir * 0.6, hy - h * 0.95], [hx + dir * len * 0.45, hy - h * 1.08]];
  for (let k = 0; k < n; k++) {
    pts.push([...tips[k], 1]);
    if (k < n - 1) {
      const a = tips[k];
      const b = tips[k + 1];
      pts.push([(a[0] + b[0]) / 2 - dir * 1.1, (a[1] + b[1]) / 2]);
    }
  }
  pts.push([hx + dir * len * 0.5, hy + 0.3], [hx - dir * 0.6, hy + 0.3]);
  shape(ctx, pts, lgrad(ctx, hx, hy - h, hx, hy, [fill[0], fill[1]]), edge, ew);
  // ゆびの すじ（かかとから ゆびの 先へ。うすく）
  for (let k = 0; k < n; k++) stroke(ctx, [[hx + dir * len * 0.35, hy - h * 0.55 + (k / (n - 1)) * h * 0.3], [tips[k][0] - dir * 1.2, tips[k][1] + 0.1]], 'rgba(20,18,8,0.3)', 0.45);
  for (const t of tips) claw(ctx, t, dir < 0 ? PI - 0.3 : 0.3, clawLen, clawW, nail, 'rgba(16,12,8,0.75)', dir < 0 ? -0.25 : 0.25);
}

// ---------- カミツキガメ（よこから・左むき・すこし 上から 見て、くびを のばして あるく） ----------
// 資料の 数字: こうら 20〜35cm（絵は 30cm）、くびと しっぽを いれた 長さは 60〜70cm。
// こうらは ひくく たいら（高さは 長さの 5ぶんの1 くらい。上は ひらたく、まるい ラグビーボールに しない）で、こい オリーブいろの ちゃいろ。
// おとなの 3本の すじ（キール）は ひくく かすか（ワニガメの ような とがった でっぱりは 描かない）。まんなかの すじだけ うすく 見せる。
// うしろの ふちは のこぎりの 歯の ように ぎざぎざ: 下の ふち（ふちの 板の 帯）の うしろの はし（x 34〜48）に 歯を 4こ きざむ
// （歯の 高さ 3.6 くらい、先は うしろ すこし 下を むく。こうらと 同じ 色で、ふちの 線も こうらの 線。上の りんかくは なめらか）。
// おなかの こうらは 小さい（十字形）ので、あしの まわりに ざらざらの ひふが たくさん 見える。
// あたまは 大きく まるい だえん（くびの ふかさの 1.5ばい。あごの かどが くびとの さかいに 出る）。ワニガメより 小さく、三角に しない。
// くちばしは あごの ふちに そった ほそい つのの 色の へりで、先は とがって ほんの すこし かぎに まがる（ワニガメより ずっと よわい）。目は 前 上を 見る。
// くびは ながく 太く（こうらの 半分 くらいまで のびる）、小さな いぼが ならぶ。
// しっぽは とても ながく（こうらと ほぼ 同じ 長さ）、根もとが 太く、上に のこぎりの 歯の ような 大きな とげの 列（きょうりゅうの とさかの よう）。
// あしは 太く、足は みずかきの ある はばの ひろい かい（ゆびの 先まで みずかき）に、みじかく 太い こい つめ 4〜5本。
// ひふは オリーブがかった はいいろっぽい ちゃいろ、下がわは きいろっぽい
const SNAPPING = (() => {
  const G = 23;
  const S = shellModel({
    x0: -40, L: 84, base: 3, Wm: 34, Hm: 13, uh: 0.45, p: 2.4, q: 2.3, e: 0.62, tilt: 22, frontLift: 1.4, rearLift: 1.2,
    keels: [{ f: 0, w: 0.1, h: 1 }, { f: 0.6, w: 0.1, h: 0.7 }, { f: -0.6, w: 0.1, h: 0.7 }],
  });
  const nearF = [[-26, 8, 8.2], [-34.6, 14, 6.8], [-38.6, 20.2, 5.4]];
  const farF = [[-20, 3, 7], [-16, 9.6, 5.6], [-18.6, 15.8, 4.4]];
  const nearH = [[24, 8, 9], [31, 14, 7.4], [35, 20.4, 5.8]];
  const farH = [[19, 3, 7.6], [15, 9.6, 6], [12.4, 16, 4.6]];
  // しっぽ（ながく、根もとが 太い。じめんへ ゆるく おりて、先は ほそい）
  const tail = [[32, 8], [46, 11], [60, 14.4], [74, 17.6], [87, 20], [97, 21]];
  const tailW = [13, 10.6, 8.4, 6.6, 5, 3.4, 1.8, 0.5];
  // うしろの ふちの 板（mU）: うしろの はしだけ 板を こまかく して、下の ふちの うしろ（x 34〜48・y 1〜13）に 歯を 4こ
  // （まえの 絵は こうらの 上の りんかくの うしろ（せなかの 板の ところ）から 歯を ならべて いて、しっぽの とさかと つながる
  //   とげとげの かんむり（ワニガメや きょうりゅう）に 見えた。上の りんかくは なめらかに する）
  const mU = [0.02, 0.1, 0.18, 0.26, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.875, 0.92, 0.955, 0.982, 1];
  return {
    G, S, nearF, farF, nearH, farH, tail, tailW, mU,
    skin: [
      { e: [0, 8, 34, 8] }, // こうらの 中の からだ
      // くび（ながく 太い。前へ すこし 上へ のばす。あたまの すぐ うしろで すこし ほそく なる）
      ...tailParts([[-30, 6], [-42, 2.4], [-53, -0.4], [-62.6, -2]], [17, 14.2, 12.6, 12.2], { n: 10, k0: 5, k1: 0.6 }),
      { e: [-74.6, -3.6, 11.2, 9.2, 0.02], k: 3.2 }, // あたま（大きく まるい だえん。ふかさ 18.4 で くび（12.2）の 1.5ばい）
      // はなさき（みじかく とがる。上の くちばしの 先が 下の くちばしに ほんの すこし かぶさる かぎ）
      // （1つめの 点は あたまの だえんの 中。外に 出すと あたまの 上の りんかくに 小さな きれこみが 出た）
      { p: [[-72, -10.6], [-79, -10.4], [-85.8, -9.4], [-89.6, -5.8], [-91.2, -1.8], [-91, 1.6], [-90.4, 3, 1], [-88.8, 2], [-87.8, 3.6], [-82.6, 5.8], [-76, 6.2]], k: 3 },
      { e: [-77.2, 3.2, 9.8, 4.8, 0.03], k: 2 }, // あご（うしろの はしが あごの かどに なる）
      ...chain(nearF, 3),
      { e: [-40.6, 22, 5.8, 2.4, 0], k: 2 },
      ...chain(nearH, 3.4),
      { e: [37.4, 22.2, 6.2, 2.4, 0], k: 2 },
      ...tailParts(tail, tailW, { n: 18, k0: 5, k1: 0.4 }),
    ],
    far: [...chain(farF, 2.6), { e: [-20, 17.6, 4.2, 2.1, 0], k: 2 }, ...chain(farH, 3), { e: [10.6, 17.8, 4.4, 2.1, 0], k: 2 }],
    // こうらの 下の ひふ（おなかの こうらが 小さいので、あしの あいだに ざらざらの ひふが 見える）
    under: [{ e: [-2, 14, 32, 5.6, 0] }, { e: [-22, 13, 8, 5, 0.3], k: 3 }, { e: [18, 13, 9, 5, -0.3], k: 3 }],
  };
})();
const snappingTurtle = {
  group: 'snapping', level: 1, similar: ['alligatorSnappingTurtle', 'reevesTurtle'],
  box: [-94, -18, 97, 26],
  draw(ctx) {
    const T = SNAPPING;
    const S = T.S;
    const edge = '#1a180e';
    const skin = '#6e6a4c';
    const farC = '#46432e';
    const nail = '#26220e';
    groundShadow(ctx, -62, 92, T.G + 0.2);
    // むこうの あしの 足（みずかきの ある はばの ひろい かい。みじかく 太い つめ）と あし
    paddleFoot(ctx, [-19, 19.7], -1, 8.4, 2.8, 5, ['#4e4a32', '#3a3826'], edge, nail, { clawLen: 1.8, clawW: 1.2 });
    paddleFoot(ctx, [12, 19.9], -1, 8.4, 2.8, 4, ['#4e4a32', '#3a3826'], edge, nail, { clawLen: 1.8, clawW: 1.2 });
    farFill(ctx, T.far, farC, edge, 2.6);
    // こうらの 下の ひふと 小さな おなかの こうら（きいろっぽい）
    const under = blob(T.under, { k: 3, step: 0.7 });
    shape(ctx, under, vgrad(ctx, 8, 20, ['#2a2818', '#5a5640', '#6e6a50']), null);
    within(ctx, under, () => {
      shape(ctx, [[-10, 17.4], [0, 18], [9, 17.8], [10, 19.4], [0, 20], [-9, 19.4]], 'rgba(150,140,96,0.55)', null);
      pebbles(ctx, under, 7301, { dens: 120, r: 0.5, light: 'rgba(220,214,170,0.18)', dark: 'rgba(20,18,10,0.26)' });
    });
    shape(ctx, under, null, edge, 0.5);
    // てまえの 足（はばの ひろい みずかきの かい。まえ 5本・うしろ 4本の みじかく 太い こい つめ）
    paddleFoot(ctx, [-42, 24.4], -1, 12, 3.8, 5, ['#86825e', '#6e6a4c'], edge, nail, { clawLen: 2, clawW: 1.3 });
    paddleFoot(ctx, [38, 24.6], 1, 12, 3.8, 4, ['#86825e', '#6e6a4c'], edge, nail, { clawLen: 2, clawW: 1.3 });
    // ひふ（くび・あたま・あし・しっぽ を ひとつづきに。しっぽの 上の のこぎりの とさかも りんかくに ふくめる）
    const C = crestMemo('snapping', () => {
      const b0 = blob(T.skin, { k: 4, step: 0.7 });
      const near = crestTeeth(b0, 46, 93, 5.2, [4.6, 1.9], 7302);
      return { body: withCrest(b0, near.pts), near, b0 };
    });
    const body = C.body;
    shape(ctx, body, vgrad(ctx, -14, 26, ['#7a7656', skin, '#5a5640']), null);
    within(ctx, body, () => {
      // 下がわ（のど・あごの 下・しっぽの 下・あしの うら）は きいろっぽい
      const belly = [[-94, 4], [-84, 6], [-74, 7.6], [-66, 6.2], [-62, 4.4], [-54, 6.4], [-42, 9.6], [-40, 26], [-94, 26]];
      shape(ctx, belly, 'rgba(206,190,130,0.85)', null);
      stroke(ctx, belly.slice(0, 7), 'rgba(80,74,44,0.4)', 1.6);
      shape(ctx, [[46, 15.4], [60, 18.6], [74, 21.2], [88, 22.6], [98, 22.4], [98, 26], [44, 26]], 'rgba(196,182,124,0.7)', null);
      // あたまの 上の まだら（こい オリーブ）と はなすじの 光
      blotches(ctx, body, 12, [1, 2.2], [0.8, 1.6], 'rgba(40,38,20,0.3)', 7303, (x, y) => x < -64 && x > -86 && y < 0);
      stroke(ctx, [[-86, -8.6], [-81, -11.6], [-74, -12.6]], 'rgba(230,226,190,0.3)', 1.2);
      // あごの かどの かげ（あたまと くびの さかい）
      stroke(ctx, [[-66.6, 7.2], [-65, 5.4], [-64.6, 2.4]], 'rgba(30,28,14,0.3)', 1.2);
      // くちばし（うすい つのの 色）: 上と 下の あごの ふちに そった ほそい つのの へり（はば 1〜1.5）だけ。上の くちばしの 先は
      // 下へ 小さく かぎに まがる。はなさきの ひふは オリーブの まま
      // （はなさき ぜんぶを うすい 色の 板で ぬると、かおに つけた おめんや ひづめに 見えた）
      const horn = (a, b) => lgrad(ctx, a, 0, b, 0, ['#d2c89e', '#bcb186', 'rgba(170,160,116,0)']);
      shape(ctx, [[-93, -1.4], [-90.8, -1.2], [-89.8, 0.4], [-88.4, 1.3], [-86.2, 2.2], [-82, 2.7], [-78.4, 3], [-78.4, 4.2], [-82, 4], [-86.2, 3.7], [-88.4, 2.7], [-90.4, 3.1], [-93, 3.4]], horn(-91, -78), null);
      shape(ctx, [[-89.8, 3], [-88.4, 2.8], [-86.2, 3.8], [-82, 4.2], [-79, 4.4], [-79, 5.4], [-82, 5.4], [-86, 5.1], [-88.6, 4.4], [-90.4, 3.8]], horn(-89, -79), null);
      stroke(ctx, [[-90.6, -1], [-89.6, 0.6], [-88.2, 1.4], [-86, 2.3], [-82, 2.8], [-79.4, 3.1]], 'rgba(60,54,30,0.4)', 0.4);
      // あしの うろこの すじ
      for (const J of [T.nearF, T.nearH]) {
        for (let k = 0; k < 4; k++) {
          const t = 0.25 + k * 0.2;
          const x = J[0][0] + (J[2][0] - J[0][0]) * t;
          const y = J[0][1] + (J[2][1] - J[0][1]) * t + 1.6;
          stroke(ctx, [[x - 3.2, y - 0.6], [x, y + 0.5], [x + 3.2, y - 0.4]], 'rgba(30,28,14,0.4)', 0.55);
        }
      }
    });
    // くびの 小さな いぼ（ならぶ ように。上に 光・下に かげ）と はだの つぶ
    within(ctx, body, () => {
      const r = seeded(7304);
      const neck = resample([[-34, 4], [-44, 0.6], [-53, -1.8], [-60, -3]], 14);
      for (const [x, y] of neck) {
        for (const off of [-4.2, -1.2, 2.2]) {
          const rr = 0.4 + r() * 0.4;
          const cx = x + (r() - 0.5) * 2;
          const cy = y + off * (0.8 + 0.2 * ((x + 60) / 26)) + (r() - 0.5) * 1.4;
          disc(ctx, cx + 0.2, cy + 0.3, rr, 'rgba(20,18,8,0.26)');
          disc(ctx, cx - 0.1, cy - 0.15, rr * 0.75, 'rgba(140,134,100,0.7)');
        }
      }
    });
    pebbles(ctx, body, 7305, { dens: 110, r: 0.48, light: 'rgba(220,214,170,0.18)', dark: 'rgba(20,18,10,0.24)' });
    volume(ctx, body, { dark: 0.2, wide: 3.2, light: 0.1 });
    for (const kl of C.near.keels) stroke(ctx, kl, 'rgba(220,214,170,0.22)', 0.5);
    shape(ctx, body, null, edge, 0.6);
    // 口（とじて おだやか。くちばしの 先から 目の うしろ 下まで。うしろへ ゆるく 下がる）・はなの あな・目（前 上を 見る）
    stroke(ctx, [[-90.2, 2.8], [-88.4, 2.6], [-86.2, 3.6], [-82, 4], [-76, 4.2], [-70.6, 4.6], [-67, 5.4]], 'rgba(16,14,6,0.85)', 0.65);
    stroke(ctx, [[-90.8, -2.6], [-91, 0.6], [-90.4, 2.6]], 'rgba(240,236,200,0.4)', 0.6);
    disc(ctx, -88.4, -5.8, 0.55, '#14120a');
    mEye(ctx, -81.4, -7.4, 2.4, { iris: '#9a8a44', pupil: 'round', pr: 0.45, ring: 'rgba(16,14,6,0.9)' });
    stroke(ctx, [[-83.7, -9.7], [-81.4, -10.5], [-79.1, -9.9]], 'rgba(16,14,6,0.4)', 0.55);
    // こうら（ひくく たいら。こい オリーブいろの ちゃいろ。うしろの ふちは のこぎり: 下の ふちの うしろの はしの 板に 歯）
    const fV = 0.38;
    const fM = 1.32;
    const vU = [0.04, 0.22, 0.4, 0.58, 0.77, 0.96];
    const cU = [0.06, 0.29, 0.51, 0.73, 0.94];
    const mU = T.mU;
    // 歯は 下の ふちの うしろの 4まいの 板だけ（うしろ すこし 下むき）。上の りんかくは なめらかな まま
    const sh = serratedOutline(S, mU, [[0.86, 1]], 3.6, { cy: -6 });
    shape(ctx, sh, lgrad(ctx, -20, -20, 24, 16, ['#5e5a3a', '#4a462c', '#3a3622']), null);
    within(ctx, sh, () => {
      // ふちの 板の 帯と うしろの 歯は こうらと 同じ オリーブの ちゃいろ（下の ふちが くろく つぶれて かげや どろに 見えない ように）
      const rim = [];
      for (let i = 0; i <= 30; i++) rim.push(S.P(i / 30, fM - 0.06));
      shape(ctx, [...rim, [50, 25], [-44, 25]], 'rgba(104,98,64,0.42)', null);
      ctx.fillStyle = rgrad(ctx, 40, -2, 10, ['rgba(110,104,68,0.4)', 'rgba(110,104,68,0)']);
      ctx.fillRect(28, -14, 24, 26);
      // 板の まんなかを すこし あかるく（ひくい こうらの ふくらみ）
      for (let i = 0; i < 5; i++) {
        const c = S.P((vU[i] + vU[i + 1]) / 2, -0.05);
        ctx.fillStyle = rgrad(ctx, c[0] - 2, c[1] - 1, 9, ['rgba(150,140,96,0.2)', 'rgba(150,140,96,0)']);
        ctx.fillRect(c[0] - 10, c[1] - 10, 20, 20);
      }
      for (let i = 0; i < 4; i++) {
        const c = S.P((cU[i] + cU[i + 1]) / 2, (fV + fM) / 2 - 0.1);
        ctx.fillStyle = rgrad(ctx, c[0] - 2, c[1] - 1, 8, ['rgba(150,140,96,0.16)', 'rgba(150,140,96,0)']);
        ctx.fillRect(c[0] - 9, c[1] - 9, 18, 18);
      }
      // うすい まだら（どろや こけの あと）
      blotches(ctx, sh, 22, [1.6, 4], [1, 2.4], 'rgba(20,18,8,0.18)', 7307);
      blotches(ctx, sh, 10, [1.6, 3.6], [1, 2], 'rgba(120,120,70,0.14)', 7308);
      // 板の さかい（かすか）
      const line = 'rgba(16,14,6,0.6)';
      const fs = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
      for (const f of [fV, -fV, fM]) S.seam(ctx, fs(30).map((t) => [0.03 + t * 0.94, f]), line, 0.7);
      for (const u of vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.01, 0], [u, fV]], line, 0.7);
      for (const u of cU.slice(1, -1)) {
        S.seam(ctx, [[u, fV], [u - 0.02, fM]], line, 0.7);
        S.seam(ctx, [[u, -fV], [u - 0.02, -fM]], line, 0.7);
      }
      for (const u of mU.slice(1, -1)) S.seam(ctx, [[u, fM], [u, PI / 2 + 0.1]], line, 0.6);
      // ひくい すじ（キール）: まんなかの すじは 下に かげ・上に 光で うすく 見せ、よこの 2本は もっと かすか
      S.seam(ctx, fs(24).map((t) => [0.08 + t * 0.84, 0.05]), 'rgba(16,14,6,0.3)', 0.9);
      S.seam(ctx, fs(24).map((t) => [0.08 + t * 0.84, -0.02]), 'rgba(190,180,130,0.38)', 0.8);
      for (const fk of [0.6, -0.6]) S.seam(ctx, fs(24).map((t) => [0.1 + t * 0.8, fk - 0.03]), 'rgba(170,160,110,0.2)', 0.8);
    });
    volume(ctx, sh, { dark: 0.22, wide: 4, light: 0.12 });
    shape(ctx, sh, null, edge, 0.6);
  },
};

// まるい 肉の ひだ 1まい（マタマタの あごの ふち・くびの よこ）の blob 部品。(x, y) = ふちの 上の 根もと、deg = たれる むき（度。90 = 下）、
// bw = 根もとの 半分の はば、l = たれる 長さ、lean = 先の かたむき（うしろへ +）。根もとは からだの 中に うめて、からだと
// ひとつづきの りんかくに なる（はりつけた 線や すきまが 出ない）。先の ふちは まるく、すこし だけ ふぞろいに
// （小さな とげを たくさん ならべると けむしや ブラシに 見えた ので、大きな まるい ひだを すこしだけ）
function lobe(x, y, deg, bw, l, lean, seed) {
  const r = seeded(seed);
  const a = (deg * PI) / 180;
  const ox = Math.cos(a);
  const oy = Math.sin(a);
  const tx = -oy;
  const ty = ox;
  const P = (u, v) => [x + tx * u + ox * v, y + ty * u + oy * v];
  // 先の ふちは まんなかに 小さな くぼみ（ひだが 2つに わかれかけた 形。まるい 玉や しずくに 見せない）
  const notch = 0.16 + r() * 0.14;
  const at = PI / 2 + (r() - 0.5) * 0.5;
  const pts = [P(-bw, -2.2)];
  for (let i = 0; i <= 10; i++) {
    const t = (i / 10) * PI;
    const k = 1 + (r() - 0.5) * 0.1;
    const u = -Math.cos(t) * bw * k + Math.sin(t) * lean;
    const v = Math.sin(t) ** 0.8 * l * k * (1 - notch * Math.exp(-(((t - at) / 0.28) ** 2)));
    pts.push(P(u, v));
  }
  pts.push(P(bw, -2.2));
  return { p: pts, k: 0.9 };
}

// 線の 列 pts の 辺を、外がわ（すすむ むきの 右。画面では りんかくの 外）へ ふくらむ まるい 小さな ひだに する（マタマタの あたまの ふち）。
// 1つの ひだの 長さ ≈ seg、ふくらみ ≈ amp（ひだごとに ふぞろい）。ひだと ひだの 間は 小さな きれこみ
function scallop(pts, seg, amp, seed) {
  const r = seeded(seed);
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const L = Math.hypot(bx - ax, by - ay);
    const nx = (by - ay) / L;
    const ny = -(bx - ax) / L;
    const k = Math.max(1, Math.round(L / seg));
    for (let j = 0; j < k; j++) {
      const h = amp * (0.55 + r() * 0.6);
      for (let q = 1; q <= 5; q++) {
        const t = (j + q / 5) / k;
        const b = Math.sin((PI * q) / 5) ** 0.7 * h;
        out.push([ax + (bx - ax) * t + nx * b, ay + (by - ay) * t + ny * b]);
      }
    }
  }
  return out;
}

// ---------- マタマタ（よこから・左むき・こうらは すこし 上から 見て、川の そこを はう） ----------
// 資料の 数字: こうら 30〜45cm（絵は 38cm）。あたまと くびを あわせると こうらと ほぼ 同じ 長さ（絵は こうら 92 に くび 40・あたま 27・はな 6）。
// あたまは とても ひらたい（上から 見ると はばの ひろい 三角＝かれはの 形）。よこから 見ると うすい 板で、上の 線は ほぼ 水平、
// くびの 上の 線より 一だん ひくい（うしろの 高さは あたま 11・くび 19 = 0.58）。すこし 上から 見るので、板の 上の 面が
// あかるい 三角（先が とがり、うしろの 2つの かどが みみの ような ひだに なって うしろへ とがる 矢じり）に 見える。
// 先から ストローの ような はな（シュノーケル）が みじかく つきでる（あたまの 長さの 5ぶんの1。肉の 色の つつで、先に はなの あな）。
// 目は とても 小さく、あたまの 前の ほう。口は あたまの うしろの はしまで ひろい 1本の 線。
// ひだは あたまの 下の ふち（あごの ふち）と くびの よこに、まるい 肉の ひだを すこし。板の うしろの ふちは 小さな まるい ひだの なみ。あごの 下に みじかい ひげ 2本。
// あたまの 上は なめらか（はの すじの ような 線は 描かない。かれはに 見えるのは 形と くすんだ ちゃいろ だけ）。
// くびは ながく とても 太く、上の りんかくと よこに こぶが ならぶ（でこぼこ なのは くびの ほう）。
// こうらは ひらたく 四角っぽく、ざらざら。せなかに こぶの すじが 3本（板 1まいに ひくい 円すいの こぶ 1つ。ワニガメの とがった でっぱりより ひくく ひろい）、
// うしろの ふちは すこし ぎざぎざ。色は くすんだ ちゃいろ〜さびいろ。あしは みじかく みずかき（うしろあしは こうらの うしろの はしの 下）、
// しっぽは 小さく みじかい 円すいで、こうらの うしろの ふちの 下から うしろ すこし 下へ
const MATA = (() => {
  const G = 21;
  const vU = [0.04, 0.22, 0.4, 0.58, 0.77, 0.96];
  const cU = [0.06, 0.29, 0.51, 0.73, 0.94];
  const mU = [0.02, 0.1, 0.185, 0.262, 0.345, 0.43, 0.508, 0.59, 0.672, 0.752, 0.83, 0.906, 0.98];
  // こうら: q・p を 大きく して 上も よこも 四角っぽく、e を 小さく して よこの かべを 立てる（パンの 形に しない）。
  // こぶは 板ごとに 1つ（pw を 大きく して まるい おかでは なく ひくい 円すいに）。むこうの すじの こぶが せなかの りんかくの でこぼこに なる
  const S = shellModel({
    x0: -18, L: 92, base: 1, Wm: 35, Hm: 10.4, uh: 0.5, p: 2.6, q: 2.3, e: 0.5, tilt: 22, frontLift: 1.4, rearLift: 1.8,
    keels: [
      { f: 0, w: 0.16, h: 5.2, at: vU, lo: 0.04, pw: 2.4 },
      { f: 0.72, w: 0.15, h: 4.4, at: cU, lo: 0.04, pw: 2.4 },
      { f: -0.72, w: 0.15, h: 4.4, at: cU, lo: 0.04, pw: 2.4 },
      { f: 1.22, w: 0.11, h: 2, at: mU, lo: 0.1, pw: 2 },
    ],
  });
  const nearF = [[-4, 9, 5.6], [-12, 14.4, 4.6], [-16, 19.4, 3.6]];
  const farF = [[2, 4, 4.8], [6, 10, 3.8], [4, 15.4, 3]];
  // うしろあし（てまえ）は こうらの うしろの はしの 下に しまう（こうらの うしろに 出すと、上へ のびる しっぽと「V」の 二また に 見えた）
  const nearH = [[56, 9, 6.2], [60, 14.6, 5], [62.4, 19.8, 3.8]];
  const farH = [[54, 4, 5.2], [50, 10, 4.2], [48, 15.6, 3.2]];
  // くび（ながく とても 太い。まっすぐ 前へ ひくく のばす）
  const neck = [[-8, 6], [-26, 5.2], [-44, 4.6], [-55, 4.4]];
  const neckW = [21, 20.2, 19.6, 18.6];
  // あたま（うすい 三角の 板）: よこから 見ると 上の 線は ほぼ 水平で、くびの 上の 線より 一だん ひくい（くびの まるい 先から
  // ひらたい あたまが 出る）。すこし 上から 見るので、ひらたい あたまの 上の 面が 三角（かれはの 形）に 見える:
  // 上の 線（むこうの ふち）は 水平、てまえの ふちは 先へ むかって 上がる ので、その 間の あかるい 面が「先が とがり うしろが ひろい 三角」。
  // （まえの 絵は よこから 見た くさびが くびの 上の 線と ひとつづきで、くび＋あたまが 1本の ながい はな（アリクイ）に 見えた。
  //   うしろの かどの とがった ひだを 大きく りんかくに 出すと サメの せびれに 見えた ので、ひだは 小さく、くびに かさねる）
  // あたまの うしろの 高さ（上の 線 〜 あごの 下）は 11 = くび（18.6〜19）の 0.58。よこの 面（あご）は うすく 2 だけ
  // 上の 線（むこうの ふち。うしろ → 先）。ストローの 根もとで すこし 下がる
  const headTop = [[-58, -1.8], [-66, -1.8], [-72, -1.7], [-77, -1.4], [-80.4, -0.6], [-82.8, 0.4], [-84.4, 1.6]];
  // あごの 下の 線（先 → うしろ）
  const headBot = [[-84.4, 4.4], [-80, 5.3], [-74, 6.4], [-68, 7.6], [-62, 8.8], [-57, 9.4]];
  // 上の 面の てまえの ふち（上の 面と よこの 面の さかい。先 → うしろ）
  const plateEdge = [[-84.6, 2.8], [-78, 4], [-70, 5.5], [-63, 6.9], [-60.6, 7.3]];
  // 上の 面の うしろの ふち（くびの まるい 先に かさなる）: 上の 線が くびに 入る ところ → むこうの かどの ひだ（うしろ すこし 上へ とがる）
  // → くびとの つけね → てまえの かどの ひだ（うしろ 下へ とがる）→ てまえの ふちの うしろの はし。
  // 板は「先が とがり、うしろの 2つの かどが うしろへ とがる 矢じり」の 形（上から 見た マタマタの あたまの 形を ななめに 見た もの）。
  // かどの ひだ（みみの ような ひだ）は 板と ひとつづきの 面で、つなぎめの 線は 出ない。
  // （かどの ひだを りんかくの 外へ 大きく 出すと サメの せびれに 見えた ので、くびの よこに かさなる 大きさに した）
  // ふちは まるい 小さな ひだを ならべた なみの 形（なめらかな 弧に すると 魚の えらぶたや イルカの 頭に 見えた）
  const plateBack = scallop([[-62.4, -1.8], [-55.2, -4], [-57.8, 1.2], [-57.6, 4.6], [-53.6, 12.2], [-60.6, 7.3]], 2.8, 0.75, 7461);
  // くびの 上の りんかくの こぶ（x、大きさ）。間・大きさは ふぞろい
  const knobs = [[-51, 1.5], [-44.4, 1.9], [-37.6, 1.3], [-30.6, 2], [-23, 1.5], [-15.6, 1.8]];
  const nTop = (x) => {
    const t = (x + 8) / -47;
    const c = 6 + (4.4 - 6) * t;
    const w = 21 + (18.6 - 21) * t;
    return [c - w / 2, c + w / 2];
  };
  return {
    G, S, vU, cU, mU, nearF, farF, nearH, farH, neck, headTop, headBot, plateEdge, plateBack,
    skin: [
      { e: [26, 7, 40, 7] }, // こうらの 中の からだ
      ...tailParts(neck, neckW, { n: 12, k0: 5, k1: 0.6 }),
      // あたま（うすい 板。うしろは くびの 中に うめる。くびの 上の 線より 一だん ひくい。k を 小さく して くびとの 間を ぼかさない）
      { p: [...headTop, [-84.9, 3.2], ...headBot, [-54, 9.6], [-54, -1.8]], k: 0.8 },
      // はなの ストロー（みじかい 肉の つつ。あたまの 長さの 5ぶんの1。すこし 上むきで、先が すこし ふくらむ）
      ...chain([[-83, 2.4, 1.6], [-86.2, 2, 1.35], [-89.2, 1.7, 1.5]], 0.7),
      // あたまの ふち（あごの ふち）の まるい ひだ（うすい 板の ふちから みじかく たれる。うしろほど 大きい）
      lobe(-78.6, 5, 96, 2, 2.2, -0.2, 7451),
      lobe(-72, 6.2, 90, 2.4, 2.6, 0.3, 7452),
      lobe(-65.6, 7.6, 86, 2.6, 2.8, -0.3, 7453),
      // くびの よこの ひだ（くびの 下の ふちから たれる。間・大きさは ふぞろい）
      lobe(-52, nTop(-52)[1] - 0.4, 80, 3.2, 3.4, 0.8, 7454),
      lobe(-42.4, nTop(-42.4)[1] - 0.4, 92, 3, 3.2, 0.4, 7455),
      lobe(-33.6, nTop(-33.6)[1] - 0.3, 86, 2.8, 2.6, -0.3, 7456),
      lobe(-24.6, nTop(-24.6)[1] - 0.2, 94, 2.4, 2.2, 0.5, 7457),
      // あごの 下の みじかい ひげ（2本。まっすぐ 下へ たれる）
      ...chain([[-81.6, 4.8, 0.8], [-81.8, 6.9, 0.55], [-81.5, 8.1, 0.42]], 0.4),
      ...chain([[-75.6, 6, 0.85], [-75.5, 8.2, 0.58], [-75.2, 9.5, 0.42]], 0.4),
      // くびの 上の りんかくの こぶ
      ...knobs.map(([x, s]) => ({ e: [x, nTop(x)[0] + s * 0.35, s * 1.25, s, 0], k: 0.7 })),
      ...chain(nearF, 2.6),
      { e: [-17, 21, 3.8, 1.8, 0], k: 1.8 },
      ...chain(nearH, 3),
      { e: [63, 21.4, 4, 1.8, 0], k: 1.8 },
      // しっぽ（小さく みじかい 円すい。こうらの うしろの ふちの 下から うしろ すこし 下へ）
      ...tailParts([[66, 9.6], [71.5, 12], [76, 14.2], [79.6, 15.9]], [4.8, 3.8, 2.3, 0.9], { n: 7, k0: 1.2, k1: 0.4 }),
    ],
    far: [...chain(farF, 2.2), { e: [3, 17, 3.2, 1.6, 0], k: 1.6 }, ...chain(farH, 2.4), { e: [46.6, 17.2, 3.4, 1.6, 0], k: 1.6 }],
  };
})();
const matamata = {
  group: 'chelid', level: 3, similar: ['alligatorSnappingTurtle', 'snappingTurtle', 'snakeNeckedTurtle'],
  box: [-91, -23, 85, 24],
  draw(ctx) {
    const T = MATA;
    const S = T.S;
    const edge = '#2a1c10';
    const skin = '#8a6c48';
    const farC = '#5a4630';
    const nail = '#3a2a18';
    groundShadow(ctx, -70, 80, T.G - 0.6);
    // むこうの あし（みじかい。みずかき）
    // （足は カミツキガメと 同じ みずかきの かい。ほそい ゆびを 扇に すると くまでに 見えた）
    paddleFoot(ctx, [4, 18.6], -1, 6.4, 2.2, 5, ['#6a5438', '#4a3a26'], edge, nail, { clawLen: 1.3, clawW: 0.9, ew: 0.4 });
    paddleFoot(ctx, [46, 18.8], -1, 6.4, 2.2, 5, ['#6a5438', '#4a3a26'], edge, nail, { clawLen: 1.3, clawW: 0.9, ew: 0.4 });
    farFill(ctx, T.far, farC, edge, 2.2);
    paddleFoot(ctx, [-17.6, 22.8], -1, 8.4, 2.8, 5, ['#a08260', '#86684a'], edge, nail, { clawLen: 1.6, clawW: 1.05, ew: 0.4 });
    // てまえの うしろあしの 足は こうらの うしろの はしの 下で、うしろ 下へ
    paddleFoot(ctx, [62.8, 23.2], 1, 7.6, 2.6, 5, ['#a08260', '#86684a'], edge, nail, { clawLen: 1.5, clawW: 1, ew: 0.4 });
    // ひふ（あたま・くび・ひだ・あし・しっぽ を ひとつづきに）
    const body = blob(T.skin, { k: 3, step: 0.5 });
    shape(ctx, body, vgrad(ctx, -8, 20, ['#9c7e56', skin, '#76593a', '#6a5236']), null);
    // あたまの 上の 面（うすい 板の 上の 面）: 先 → 上の 線（むこうの ふち。少し 外へ 出して within で 切る）→ うしろの ふち（矢じりの かど）→ てまえの ふち
    const plate = [[-86, 2], ...T.headTop.slice().reverse().map(([x, y]) => [x, y - 0.9]).filter(([x]) => x < -64), ...T.plateBack, ...T.plateEdge.slice().reverse()];
    // 板の 色（かれはの ような くすんだ あかるい きいろっぽい ちゃいろ）
    const leaf = (a) => lgrad(ctx, -86, 0, -56, 0, [`rgba(206,176,122,${a})`, `rgba(194,160,108,${a})`, `rgba(178,144,96,${a})`]);
    within(ctx, body, () => {
      // あたまの よこの 面（うすい あご）と のどは くらい（ひらたい あたまの あつみ と、あたまより ふかい のど）
      shape(ctx, [...T.plateEdge.map(([x, y]) => [x, y + 0.3]), [-58, 7.4], [-54, 10], [-48, 14.6], [-48, 24], [-88, 24], [-88, 4]], 'rgba(60,42,24,0.28)', null);
      shape(ctx, [[-88, 6.6], [-80, 7.4], [-70, 8.8], [-60, 11.2], [-48, 14.6], [-48, 24], [-88, 24]], 'rgba(50,34,18,0.2)', null);
      // まだら（くすんだ ちゃいろ。ふぞろいに。あたまの 上は すくなめ）
      blotches(ctx, body, 18, [1, 2.4], [0.7, 1.5], 'rgba(50,34,16,0.26)', 7401, (x, y) => x < -8 && x > -52);
      blotches(ctx, body, 12, [1, 2.2], [0.7, 1.4], 'rgba(200,170,120,0.2)', 7402, (x) => x < -8 && x > -52);
      // 板の うしろの ふちが くびの 上に おとす かげ
      shape(ctx, plate.map(([x, y]) => [x + 0.9, y + 1]), 'rgba(40,26,12,0.32)', null);
      shape(ctx, plate, leaf(0.88), null);
      // 板の 上の うすい まだら（かれはの しみ。すじは 描かない）と、てまえの ふちへ むかう かげ（板の ふちが すこし 下へ まがる）
      blotches(ctx, plate, 7, [0.9, 2], [0.6, 1.2], 'rgba(110,80,46,0.22)', 7409);
      shape(ctx, [...T.plateEdge, [-60.6, 8], [-85, 3.6]], 'rgba(90,64,36,0.3)', null);
      stroke(ctx, T.plateEdge.map(([x, y]) => [x, y - 0.6]), 'rgba(120,88,52,0.22)', 0.9);
      // あしの うろこの すじ
      for (const J of [T.nearF, T.nearH]) {
        for (let k = 0; k < 3; k++) {
          const t = 0.3 + k * 0.22;
          const x = J[0][0] + (J[2][0] - J[0][0]) * t;
          const y = J[0][1] + (J[2][1] - J[0][1]) * t + 1.2;
          stroke(ctx, [[x - 2.6, y - 0.5], [x, y + 0.4], [x + 2.6, y - 0.3]], 'rgba(40,26,12,0.4)', 0.5);
        }
      }
    });
    // くびの こぶの 列（上に 光・下に かげ。大きさ・間を ふぞろいに。こぶが あるのは くびだけ。あたまの 上は なめらか）
    within(ctx, body, () => {
      const r = seeded(7403);
      for (const [y0, dy] of [[-1.2, -0.03], [3.4, -0.025], [8.2, -0.02]]) {
        for (let x = -48 + r() * 3; x < -10; x += 3.2 + r() * 2.4) {
          const y = y0 + (x + 50) * dy + (r() - 0.5) * 1.2;
          if (r() < 0.2) continue;
          const rr = 0.7 + r() * 0.8;
          disc(ctx, x + 0.3, y + 0.4, rr, 'rgba(40,26,12,0.3)');
          disc(ctx, x - 0.1, y - 0.2, rr * 0.8, 'rgba(164,132,92,0.75)');
        }
      }
    });
    pebbles(ctx, body, 7404, { dens: 90, r: 0.45, light: 'rgba(240,220,180,0.16)', dark: 'rgba(30,20,10,0.24)' });
    volume(ctx, body, { dark: 0.2, wide: 2.6, light: 0.08 });
    shape(ctx, body, null, edge, 0.55);
    // 板の うしろの ふち（くびに かさなる ところ。矢じりの かどの ひだを ふくむ）は ふちの 線。てまえの かどの ひだの 下がわは すこし くらく
    stroke(ctx, T.plateBack, 'rgba(42,28,16,0.72)', 0.45);
    // ひろい 口（はなの 下から あたまの うしろの かどまで 1本の 線。うしろで すこし 下がる）
    stroke(ctx, [[-84.8, 3.7], [-79, 4.7], [-72, 6], [-66, 7.3], [-62.8, 8.1]], 'rgba(30,18,8,0.8)', 0.6);
    // はなの ストローの 先の あいた あな と 小さな 目（あたまの 前の ほう）
    oval(ctx, -90.1, 1.7, 0.5, 0.95, '#1a1008', 'rgba(90,64,36,0.6)', 0.3);
    disc(ctx, -77.8, 2.6, 0.9, '#1a1008', 'rgba(120,90,50,0.6)', 0.3);
    disc(ctx, -78.1, 2.3, 0.26, 'rgba(255,255,255,0.7)');
    // こうら（ひらたく 四角っぽく でこぼこ。くすんだ さびいろの ちゃ。うしろの ふちは すこし ぎざぎざ）
    const fV = 0.4;
    const fM = 1.34;
    const { vU, cU, mU } = T;
    const sh = serratedOutline(S, mU, [[0.6, 1]], 4);
    shape(ctx, sh, lgrad(ctx, 0, -20, 40, 16, ['#7a5c3a', '#5e4630', '#3e2e1e']), null);
    within(ctx, sh, () => {
      // ふちの 板の 帯と うしろの ぎざぎざは こうらと 同じ ちゃいろ（下の ふちが くろく つぶれて かげに 見えない ように）
      const rim = [];
      for (let i = 0; i <= 30; i++) rim.push(S.P(i / 30, fM - 0.04));
      shape(ctx, [...rim, [84, 24], [-20, 24]], 'rgba(128,98,64,0.38)', null);
      // ざらざらの はだ（まだら と つぶ）
      blotches(ctx, sh, 34, [1.4, 3.6], [1, 2.2], 'rgba(30,20,10,0.22)', 7405);
      blotches(ctx, sh, 20, [1.2, 3], [0.8, 1.8], 'rgba(160,124,80,0.18)', 7406);
      pebbles(ctx, sh, 7407, { dens: 130, r: 0.55, light: 'rgba(220,190,140,0.2)', dark: 'rgba(20,12,6,0.28)' });
      const line = 'rgba(20,12,6,0.75)';
      const fs = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
      for (const f of [fV, -fV, fM]) S.seam(ctx, fs(30).map((t) => [0.03 + t * 0.94, f]), line, 0.7);
      for (const u of vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.01, 0], [u, fV]], line, 0.7);
      for (const u of cU.slice(1, -1)) {
        S.seam(ctx, [[u, fV], [u - 0.02, fM]], line, 0.7);
        S.seam(ctx, [[u, -fV], [u - 0.02, -fM]], line, 0.7);
      }
      for (const u of mU.slice(1, -1)) S.seam(ctx, [[u, fM], [u, PI / 2 + 0.1]], line, 0.6);
      // こぶ（板 1まいに 1つ、3れつ。むこうの 列は せなかの りんかくの でこぼこ）: 形は shellModel の keels で もりあげて ある。
      // その 上に ひくい 円すいを 描く: 右下に 落ちる かげ → 円すい（右の 面は くらく・左の 面は すこし あかるく）→ 左の 面に 小さな かたい 光。
      // （まえの 絵は ぼかした まるい 光で、小さな 絵では 電球や ラメ・星に 見えた ので、ぼかしを やめて 面の 明るさの 差に した）
      // 円すいの 高さ 2.4〜3、足もとの はばは 板の 長さの 0.6 くらい（ひくく ひろい。ワニガメの とがった でっぱりに しない）
      const kr = seeded(7408);
      // 円すいは こうらと 同じ 色の まま（べつの 色で ぬると かさや テントを のせた ように 見えた）。面の 明るさの 差と かげだけで 形を 出す
      const cone = (c, bw, hgt, lean) => {
        const A = [c[0] + lean, c[1]];
        const B = [c[0] + 0.3, c[1] + hgt];
        const bh = bw * 0.3;
        const arc = (a0, a1, n = 6) => Array.from({ length: n + 1 }, (_, k) => {
          const t = a0 + ((a1 - a0) * k) / n;
          return [B[0] + Math.cos(t) * bw, B[1] + Math.sin(t) * bh];
        });
        // 右下に 落ちる かげ（こうらの 面の 上）
        shape(ctx, [[B[0] - bw * 0.1, B[1] + bh], [B[0] + bw * 0.7, B[1] + bh * 0.5], [B[0] + bw * 1.15, B[1] + bh * 0.4], [B[0] + bw * 1.3, B[1] + bh * 1.6], [B[0] + bw * 0.5, B[1] + bh * 2.3]], 'rgba(18,10,4,0.3)', null);
        // 右の 面（くらい）と 左の 面（すこし あかるい）。てっぺんは すこし まるい
        shape(ctx, [[A[0] + 0.3, A[1] + 0.15], ...arc(0, PI / 2), [B[0] + bw * 0.08, B[1] + bh]], 'rgba(24,14,6,0.38)', null);
        shape(ctx, [[A[0] - 0.3, A[1] + 0.15], ...arc(PI, PI * 0.55), [B[0] - bw * 0.2, B[1] + bh]], 'rgba(178,142,96,0.24)', null);
        // てっぺんの 小さな かたい 光（左の 面の 上の ほう）
        stroke(ctx, [[A[0] - 0.25, A[1] + 0.45], [A[0] - bw * 0.26, A[1] + hgt * 0.45]], 'rgba(226,192,140,0.7)', 0.5);
      };
      for (const [fk, us, s0] of [[-0.72, cU, 0.9], [0, vU, 1], [0.72, cU, 0.95]]) {
        for (let i = 0; i < us.length - 1; i++) {
          const u = (us[i] + us[i + 1]) / 2;
          if (!S.vis(u, fk - 0.12)) continue;
          const j = 0.85 + kr() * 0.3;
          const L = Math.abs(S.P(us[i + 1], fk)[0] - S.P(us[i], fk)[0]);
          cone(S.P(u, fk), L * 0.3 * j, 2.7 * s0 * (0.9 + kr() * 0.2), (kr() - 0.4) * 0.8);
        }
      }
    });
    volume(ctx, sh, { dark: 0.24, wide: 5, light: 0.12 });
    shape(ctx, sh, null, edge, 0.6);
  },
};

// ---------- ナイルワニ（真横・左むき・あしを よこに はりだして ひくく 立つ。口は とじて おだやか） ----------
// 資料の 数字: オス 3.5〜5m（絵は 4m）。全長を 1と すると あたま 0.15、どう 0.33、しっぽ 0.52（アメリカアリゲーターより くちが ながい）。
// くちは ながく、先へ むかって ほそく なる（よこから 見ると 先へ ひくく なり、はなの あなの ところで すこし ふくらみ、
// その うしろに くぼみ）。口を とじても 上と 下の 歯が かみあって 外に 見え、とくに 下の 4ばんめの 大きな 歯が くぼみの ところで
// 上の あごの 外に つきでる（アリゲーターは 下の 歯が かくれる。ここが いちばんの ちがい）。
// 色は くらい オリーブ〜ブロンズの ちゃいろ（アリゲーターの くろより あかるい）に、くろっぽい まだらと ふぞろいな おび（しっぽで はっきり）。
// わきは あかるく、おなかは うすい きいろ。せなかに よろいの 板、しっぽの 上は 2れつの とさかが とちゅうから 1れつ。うしろ足に みずかき
const NILE = (() => {
  const G = 22;
  const nearF = [[-52, 4, 5.4], [-48, 11.6, 4.2], [-53, 18.4, 3.2]];
  const farF = [[-46, 2, 4.6], [-41, 9, 3.6], [-44, 15.4, 2.8]];
  const nearH = [[-10, 5, 7.6], [1, 11, 5.4], [-6, 18.6, 3.6]];
  const farH = [[-4, 3, 6.4], [7, 8.4, 4.6], [3, 15.4, 3.2]];
  const back = [[-58, -5.4], [-48, -7.8], [-36, -9.6], [-20, -10], [-6, -8.6]];
  const tail = [[-6, 0], [14, 2.6], [36, 6], [57, 9.4], [78, 11.6], [97, 12.4]];
  const tailW = [19, 15.6, 12.6, 10, 7.8, 5.8, 4, 2.6, 1.2, 0.4];
  return {
    G, nearF, farF, nearH, farH, back, tail, tailW,
    body: [
      { e: [-64, -3.2, 9, 6.6, -0.06] }, // あたまの うしろ
      // くち（ながく、先へ ほそく ひくく なる。上の 線は 先へ ゆっくり 下がる）
      { c: [-90.4, -0.4, 3.4, -67, -3.4, 6.6], k: 3 },
      { e: [-93.6, -0.4, 3.2, 3.6, 0], k: 1.8 }, // はなさき
      { e: [-93.2, -3, 2.6, 2, 0], k: 1.2 }, // はなの あなの ふくらみ
      { c: [-93, 2, 2, -60, 3.4, 5.4], k: 2.2 }, // 下の あご
      { e: [-63.4, -9.2, 3.4, 2.4, 0], k: 2 }, // 目の もりあがり
      { c: [-58, -1, 7.8, -46, 0, 10], k: 4 }, // くび
      { e: [-28, 0.6, 26, 10.6, 0] }, // どう
      ...tailParts(tail, tailW, { n: 22, k0: 8, k1: 0.4 }),
      ...chain(nearF, 3),
      { e: [-55.6, 19.6, 4, 1.8, 0], k: 2 },
      ...chain(nearH, 3.4),
      { e: [-9.6, 19.8, 4.6, 1.8, 0], k: 2 },
    ],
    far: [...chain(farF, 2.4), { e: [-46.4, 16.6, 3.4, 1.6, 0], k: 2 }, ...chain(farH, 2.8), { e: [0, 16.8, 4, 1.6, 0], k: 2 }],
  };
})();
const nileCrocodile = {
  group: 'crocodylid', level: 1, similar: ['americanAlligator', 'spectacledCaiman'],
  box: [-98, -15, 98, 25],
  draw(ctx) {
    const A = NILE;
    const edge = '#1a1c10';
    const olive = '#5e5c36';
    const farC = '#3a3822';
    const nail = '#1e1e12';
    groundShadow(ctx, -66, 40, A.G + 0.2);
    webFoot(ctx, [-47, 16.8], 194, 4.6, 5, 70, farC, edge, { w: 1.2, clawLen: 1.6, nail });
    webFoot(ctx, [-1, 17], 200, 5.6, 4, 60, farC, edge, { web: '#2e3018', w: 1.3, clawLen: 1.6, nail });
    farFill(ctx, A.far, farC, edge, 2.4);
    const C = crestMemo('nile', () => {
      const b0 = blob(A.body, { k: 4, step: 0.7 });
      const near = crestTeeth(b0, -5, 94, 4.2, [3.1, 1.8], 7501);
      return { body: withCrest(b0, near.pts), near, b0, far: crestTeeth(b0, -3, 46, 4.2, [2.8, 1.9], 7502) };
    });
    farCrest(ctx, C.b0, C.far, 1.6, -1.2, '#3e4024', edge, 0.45);
    webFoot(ctx, [-57.6, 20], 196, 5.6, 5, 80, olive, edge, { w: 1.4, clawLen: 1.8, nail, flat: 0.5 });
    webFoot(ctx, [-12.6, 20.2], 198, 7, 4, 66, olive, edge, { web: '#6a6c44', w: 1.6, clawLen: 1.8, nail, flat: 0.5 });
    const body = C.body;
    // せなかは くらい オリーブ、わきは あかるい ブロンズの ちゃいろ
    shape(ctx, body, vgrad(ctx, -12, 20, ['#4c4a2a', olive, '#7e7446', '#928456']), null);
    within(ctx, body, () => {
      // おなか・あごの 下の うすい きいろ
      const belly = [[-96, 3.4], [-84, 4.4], [-70, 5.8], [-58, 8.6], [-44, 10.4], [-26, 10.8], [-10, 10.4], [6, 9], [26, 11], [46, 13.2], [66, 14.4], [84, 14.6], [98, 13.6], [98, 22], [-98, 22]];
      shape(ctx, belly, '#d6caa0', null);
      shape(ctx, belly, null, 'rgba(80,76,44,0.45)', 2.2);
      for (let x = -62; x < 90; x += 2.6) stroke(ctx, [[x, 9], [x + 0.3, 20]], 'rgba(110,100,66,0.35)', 0.35, false);
      for (const part of [[...chain(A.nearF, 3), { e: [-55.6, 19.6, 4, 1.8, 0], k: 2 }], [...chain(A.nearH, 3.4), { e: [-9.6, 19.8, 4.6, 1.8, 0], k: 2 }]]) {
        shape(ctx, blob(part, { k: 3, step: 0.6 }), vgrad(ctx, 2, 22, ['#5a5e36', '#6a6a40']), null);
      }
      // くろっぽい まだらと ふぞろいな おび（せなかは かすれた まだら、しっぽは はっきりした おび）
      const r = seeded(7503);
      blotches(ctx, body, 26, [1.4, 3.4], [1, 2.4], 'rgba(24,24,10,0.42)', 7504, (x, y) => x > -60 && x < 0 && y < 7);
      for (let x = 2 + r() * 3; x < 92; x += 6.4 + r() * 5) {
        const w = 2.2 + r() * 2.6;
        const y0 = -7 + (x - 2) * 0.1;
        const y1 = y0 + 9 + r() * 5;
        const lean = (r() - 0.5) * 3;
        shape(ctx, [[x, y0 - 3], [x + w, y0 - 3], [x + w * 0.8 + lean + (r() - 0.5), y1], [x + w * 0.45 + lean, y1 + 1], [x + lean - 0.6, y1 - r() * 2]], `rgba(24,24,10,${0.34 + r() * 0.14})`, null);
      }
      // わきの 四角い うろこ
      const yAt = (x, f) => {
        const top = x < -6 ? -9 + Math.abs(x + 28) * 0.06 : -8 + (x + 6) * 0.1;
        const bot = x < -6 ? 10 : 10 + (x + 6) * 0.045;
        return top + (bot - top) * f;
      };
      flankScales(ctx, yAt, [0.3, 0.45, 0.6, 0.75, 0.9], -46, 92, 7505);
      sprinkle(ctx, [[-98, -8], [-56, -12], [-54, 6], [-98, 6]], 90, 0.32, 'rgba(0,0,0,0.28)', 7506);
      // くちの 上の 面（せまく、先へ ほそく なる。はなの あなの うしろで くぼむ）
      const plane = [[-56, -14], [-56, -6.4], [-64, -5.4], [-72, -4], [-80, -2.6], [-86, -1.8], [-89, -2], [-91, -2.6], [-94.4, -3.2], [-95.6, -4.2], [-95, -5.4], [-93, -5.8], [-90, -5], [-86, -5.6], [-76, -8], [-66, -11], [-60, -14]];
      shape(ctx, plane, lgrad(ctx, -95, -5, -56, -9, ['rgba(190,186,140,0.36)', 'rgba(170,166,120,0.26)', 'rgba(150,150,110,0.06)']), null);
      const rim = plane.slice(1, 10);
      stroke(ctx, rim.map(([x, y]) => [x, y + 0.8]), 'rgba(0,0,0,0.3)', 1.4);
      stroke(ctx, rim, 'rgba(214,210,170,0.3)', 0.6);
      // 上の あごの ふちが 下の あごに かさなる かげ
      stroke(ctx, [[-94, 1.4], [-90, 2], [-84, 2.4], [-76, 3], [-68, 3.6], [-62, 4]], 'rgba(0,0,0,0.32)', 1.4);
    });
    pebbles(ctx, body, 7507, { dens: 80, r: 0.45, light: 'rgba(220,214,170,0.14)', dark: 'rgba(0,0,0,0.26)' });
    volume(ctx, body, { dark: 0.16, wide: 3, light: 0.08 });
    for (const kl of C.near.keels) stroke(ctx, kl, 'rgba(220,214,170,0.2)', 0.5);
    shape(ctx, body, null, edge, 0.6);
    // くびの うしろの 大きな うろこと せなかの よろいの 板
    for (const [x, y, sz, rot] of [[-53.2, -7, 1.12, -0.1], [-49.5, -7.7, 0.92, -0.14], [-53.6, -4, 0.86, -0.06], [-49.8, -4.6, 1.06, -0.12]]) {
      const rx = 1.6 * sz;
      const ry = 1 * sz;
      oval(ctx, x + 0.2, y + 0.6, rx * 1.05, ry * 0.85, 'rgba(0,0,0,0.34)', null, 1, rot);
      oval(ctx, x, y, rx, ry, '#4c5030', 'rgba(8,8,6,0.3)', 0.25, rot);
      stroke(ctx, [[x - rx * 0.75, y - ry * 0.2], [x - rx * 0.05, y - ry * 0.34], [x + rx * 0.7, y - ry * 0.26]], 'rgba(214,210,170,0.36)', 0.5);
    }
    scuteRow(ctx, A.back, 0.5, 0.96, 0.085, 6.4, 1.3, 1, '#4a4e2c', 'rgba(8,8,6,0.35)', 7508, 'rgba(214,210,170,0.32)', 0.4);
    scuteRow(ctx, A.back, 0.38, 1, 0.07, 3.6, 1.5, 1.2, '#4c502e', 'rgba(8,8,6,0.35)', 7509, 'rgba(214,210,170,0.32)', 0.4);
    scuteRow(ctx, A.back, 0.3, 1, 0.065, 0.6, 1.6, 1.3, '#4e5230', 'rgba(8,8,6,0.4)', 7510, 'rgba(214,210,170,0.32)', 0.4);
    // 歯: 口は とじて いるが、上の 歯（下むき）と 下の 歯（上むき）が かみあって くちの ふちの 外に 見える。
    // 下の 4ばんめの 歯は 大きく、はなの あなの うしろの くぼみで 上の あごの 外へ つきでる。ならびと 長さは ふぞろいに
    const toothC = '#efe8d2';
    const toothE = 'rgba(60,56,36,0.75)';
    const lipY = (x) => 1.4 + (x + 94) * 0.064;
    const tr = seeded(7511);
    for (const x of [-92.6, -90.2, -84.6, -81.4, -78, -74.4, -71, -67.6]) {
      const y = lipY(x);
      const l = 1.3 + tr() * 0.7;
      shape(ctx, [[x - 0.5, y - 0.4, 1], [x - 0.25, y + l, 1], [x + 0.5, y - 0.4, 1]], toothC, toothE, 0.2);
    }
    for (const [x, l, w] of [[-93.4, 1.8, 0.5], [-87.4, 3.6, 0.8], [-82.8, 1.9, 0.55], [-79.6, 2.2, 0.55], [-76.2, 1.7, 0.5], [-72.6, 2.1, 0.55], [-69.2, 1.6, 0.5], [-65.6, 1.4, 0.45]]) {
      const y = lipY(x) + 0.5;
      shape(ctx, [[x - w, y + 0.6, 1], [x - w * 0.5, y - l * 0.5], [x - 0.2, y - l, 1], [x + w * 0.6, y - l * 0.4], [x + w, y + 0.6, 1]], toothC, toothE, 0.22);
    }
    // 4ばんめの 歯の まわりの くぼみ（上の あごが へこむ かげ）
    stroke(ctx, [[-89.4, -1.6], [-87.4, -2.4], [-85.4, -1.4]], 'rgba(0,0,0,0.3)', 0.6);
    // 口の 線（まっすぐ。うしろは 目の 下まで）
    stroke(ctx, [[-96, 1], [-92, 1.8], [-88.4, 1.4], [-86, 2.3], [-80, 2.8], [-72, 3.4], [-64, 4], [-59, 4.6]], 'rgba(16,16,8,0.85)', 0.55);
    // はなの あな・目（たてに ほそい ひとみ。目の 上の ほねの でっぱり）
    oval(ctx, -94, -4.4, 0.9, 0.5, '#0a0a04', null);
    mEye(ctx, -63.6, -9, 1.8, { iris: '#a49a48', pupil: 'slit', pr: 0.55, ring: 'rgba(10,10,4,0.9)' });
    stroke(ctx, [[-65.4, -10.8], [-63.6, -11.6], [-61.8, -10.8]], 'rgba(10,10,4,0.35)', 0.6);
  },
};

// ---------- メガネカイマン（真横・左むき・あしを よこに はりだして ひくく 立つ。口は とじて おだやか） ----------
// 資料の 数字: 1.2〜2.5m（絵は 2m）。アメリカアリゲーターより 小さく ほっそり（どうの 太さは アリゲーターの 0.85 くらい、あしも ほそい）。
// くちは アリゲーターより ほそめで、よこから 見ると ひくく、上の 線は 目の 前から 先へ まっすぐ 下がり、先は まるい
// （くちの 長さは 目の 前から 先まで 21、まんなかの ふかさは 8 = 長さの 0.38（上の あご 5.4・下の あご 2.6）。まえの 絵は ふかさ 12・長さ 20 で、
// はこの ような おもちゃの ワニや 子犬の かおに 見えた。ナイルワニは もっと ながく ほそい）。
// 目の すぐ 前に、左右の 目を つなぐ よこむきの ひくい ほねの すじ（めがねの つる の よう。名前の もと）。よこから 見ると
// くちの 上の 線から 1.8 だけ 出る ひくい だんと して あたまの りんかくに 出る（まるい こぶに すると 目が 2つ ある ように 見えた）。
// すじの 前の 面は こく、上の かどに 光。くちの 上を よこぎる うすい すじで むこうの 目への「めがねの ブリッジ」。
// 目は 大きく もりあがり、まぶたに しわ、こうさいは みどりがかった 色。口を とじると 上の 歯が すこし 見え、下の 歯は かくれる（アリゲーターの なかま）。
// 色は きいろっぽい オリーブ（ナイルワニの こい ブロンズより あかるい）に、せなかと しっぽに こい ちゃ〜くろの よこじま（しっぽで はっきり）。
// おなかは うすい クリーム色
const CAIMAN = (() => {
  const G = 21;
  const nearF = [[-54, 4, 4.8], [-50, 11.2, 3.6], [-55, 17.6, 2.8]];
  const farF = [[-48, 2, 4], [-43, 8.6, 3.2], [-46, 14.6, 2.4]];
  const nearH = [[-12, 4.6, 6.6], [-1, 10.6, 4.6], [-8, 17.8, 3.2]];
  const farH = [[-6, 2.6, 5.6], [5, 8, 4], [1, 14.6, 2.8]];
  const back = [[-62, -5], [-52, -7], [-38, -8.4], [-22, -8.8], [-8, -7.6]];
  const tail = [[-8, 0], [12, 2.2], [34, 5], [56, 7.8], [78, 9.6], [97, 10.2]];
  const tailW = [17, 14, 11.4, 9, 7, 5.2, 3.6, 2.4, 1.1, 0.4];
  return {
    G, nearF, farF, nearH, farH, back, tail, tailW,
    body: [
      { e: [-69, -3, 8.6, 6.2, -0.06] }, // あたまの うしろ
      // くち（上と 下の あごを ひとつに）: 上の 線は 目の 前から 先へ まっすぐ 下がる。下の 線は ひくく ほそい あご
      { p: [[-70, -7.8], [-74, -6.8], [-78, -5.5], [-82, -4.2], [-86, -3.1], [-89.6, -2.2], [-92.2, -1.3], [-93.6, 0.1], [-93.6, 1.8], [-92.4, 3.1], [-88, 3.8], [-84, 4.2], [-80, 4.8], [-76, 5.5], [-72, 6.2], [-66, 6.8], [-62, 7], [-62, -6.4]], k: 1.6 },
      { e: [-91, -1.7, 2, 1.2, 0], k: 1.2 }, // はなの あなの もりあがり（ひくい）
      // めがねの すじ（目の すぐ 前の よこむきの ひくい ほねの すじ。くちの 上の 線から 1.8 だけ 出る）と 大きく もりあがった 目。
      // むこうの 目の もりあがりも すこし のぞく
      { e: [-75.2, -7, 2.1, 1.5, 0], k: 0.6 },
      { e: [-69.4, -10.2, 4.2, 3.8, 0], k: 1 },
      { e: [-65.8, -11.6, 3, 2.2, 0], k: 1.6 },
      { c: [-62, -1, 7, -48, 0, 8.8], k: 4 }, // くび
      { e: [-30, 0.6, 26, 9.2, 0] }, // どう（ほっそり）
      ...tailParts(tail, tailW, { n: 22, k0: 8, k1: 0.4 }),
      ...chain(nearF, 3),
      { e: [-57.6, 18.8, 3.6, 1.7, 0], k: 2 },
      ...chain(nearH, 3.2),
      { e: [-11.6, 19, 4.2, 1.7, 0], k: 2 },
    ],
    far: [...chain(farF, 2.4), { e: [-48.4, 15.8, 3.2, 1.5, 0], k: 2 }, ...chain(farH, 2.6), { e: [-2, 16, 3.6, 1.5, 0], k: 2 }],
  };
})();
const spectacledCaiman = {
  group: 'alligator', level: 2, similar: ['americanAlligator', 'nileCrocodile'],
  box: [-95, -16, 98, 24],
  draw(ctx) {
    const A = CAIMAN;
    const edge = '#1e1e10';
    const olive = '#827c48';
    const farC = '#4e4a2e';
    const nail = '#22220e';
    const band = 'rgba(36,30,12,0.55)';
    groundShadow(ctx, -66, 40, A.G + 0.2);
    webFoot(ctx, [-49, 16], 194, 4.2, 5, 70, farC, edge, { w: 1.1, clawLen: 1.5, nail });
    webFoot(ctx, [-3, 16.2], 200, 5.2, 4, 60, farC, edge, { web: '#3e3c26', w: 1.2, clawLen: 1.5, nail });
    farFill(ctx, A.far, farC, edge, 2.4);
    const C = crestMemo('caiman', () => {
      const b0 = blob(A.body, { k: 4, step: 0.6 });
      const near = crestTeeth(b0, -7, 94, 4, [2.9, 1.7], 7601);
      return { body: withCrest(b0, near.pts), near, b0, far: crestTeeth(b0, -5, 44, 4, [2.6, 1.8], 7602) };
    });
    farCrest(ctx, C.b0, C.far, 1.6, -1.2, '#4e4c30', edge, 0.45);
    webFoot(ctx, [-59.4, 19.2], 196, 5.2, 5, 80, olive, edge, { w: 1.3, clawLen: 1.7, nail, flat: 0.5 });
    webFoot(ctx, [-14.6, 19.4], 198, 6.4, 4, 66, olive, edge, { web: '#8a8658', w: 1.5, clawLen: 1.7, nail, flat: 0.5 });
    const body = C.body;
    shape(ctx, body, vgrad(ctx, -12, 19, ['#6a6438', olive, '#9c9458', '#b2a870']), null);
    within(ctx, body, () => {
      // おなか・あごの 下の うすい クリーム色
      const belly = [[-95, 1.2], [-92.6, 2.4], [-90, 3], [-84, 3.5], [-76, 4.5], [-70, 5.4], [-58, 7.8], [-44, 9.4], [-26, 9.8], [-12, 9.4], [4, 8.2], [24, 9.8], [44, 11.8], [64, 12.8], [84, 12.8], [98, 12], [98, 21], [-95, 21]];
      shape(ctx, belly, '#ddd4b0', null);
      shape(ctx, belly, null, 'rgba(90,86,56,0.45)', 2);
      for (let x = -62; x < 90; x += 2.6) stroke(ctx, [[x, 8.4], [x + 0.3, 19]], 'rgba(120,112,80,0.35)', 0.35, false);
      for (const part of [[...chain(A.nearF, 3), { e: [-57.6, 18.8, 3.6, 1.7, 0], k: 2 }], [...chain(A.nearH, 3.2), { e: [-11.6, 19, 4.2, 1.7, 0], k: 2 }]]) {
        shape(ctx, blob(part, { k: 3, step: 0.6 }), vgrad(ctx, 2, 21, ['#7a7446', '#8a8452']), null);
      }
      // こい よこじま（せなかは うすく、しっぽは はっきり。はば・間・かたむきを ふぞろいに。下は ぼやける）
      const r = seeded(7603);
      for (let x = -44 + r() * 4; x < 93; x += 6.6 + r() * 4.6) {
        const w = 2 + r() * 2.6 + (x > 0 ? 1 : 0);
        const y0 = x < -8 ? -9.6 : -8.6 + (x + 8) * 0.085;
        const y1 = x < -8 ? 0 + r() * 3 : y0 + 9 + r() * 4;
        const lean = (r() - 0.5) * 3;
        const a = x < -6 ? 0.3 + r() * 0.1 : 0.62 + r() * 0.14;
        shape(ctx, [[x, y0 - 3], [x + w, y0 - 3], [x + w * 0.8 + lean + (r() - 0.5), y1], [x + w * 0.4 + lean, y1 + 1], [x + lean - 0.6, y1 - r() * 2]], band.replace('0.55)', `${a.toFixed(2)})`), null);
      }
      // あごの よこの こい まだら（カイマンに よく ある）
      blotches(ctx, body, 6, [0.8, 1.6], [0.6, 1.1], 'rgba(40,34,16,0.4)', 7604, (x, y) => x < -62 && y > -1 && y < 4);
      const yAt = (x, f) => {
        const top = x < -8 ? -8.4 + Math.abs(x + 30) * 0.06 : -7.6 + (x + 8) * 0.09;
        const bot = x < -8 ? 9.2 : 9.2 + (x + 8) * 0.04;
        return top + (bot - top) * f;
      };
      flankScales(ctx, yAt, [0.3, 0.45, 0.6, 0.75, 0.9], -46, 92, 7605, { shineC: 'rgba(230,226,190,0.12)' });
      sprinkle(ctx, [[-95, -6], [-60, -12], [-58, 6], [-95, 6]], 80, 0.32, 'rgba(0,0,0,0.3)', 7606);
      // 上の あごの ふちが 下の あごに かぶさる かげ
      stroke(ctx, [[-92, 1.6], [-86, 2.1], [-78, 2.9], [-71, 3.8]], 'rgba(0,0,0,0.34)', 1.2);
    });
    pebbles(ctx, body, 7607, { dens: 80, r: 0.45, light: 'rgba(230,226,190,0.14)', dark: 'rgba(0,0,0,0.24)' });
    volume(ctx, body, { dark: 0.16, wide: 3, light: 0.08 });
    for (const kl of C.near.keels) stroke(ctx, kl, 'rgba(230,226,190,0.22)', 0.5);
    shape(ctx, body, null, edge, 0.55);
    // めがねの すじ: 目の すぐ 前の よこむきの ひくい ほねの すじ（りんかくの ひくい だん）。前の 面に こい かげ、上の かどに 光
    // （うすい べつの 色や 大きな まるい こぶに すると 2つめの 目や みみ・はなの つのに 見えた）。
    // くちの 上を よこぎって むこうの 目へ むかう うすい すじ（めがねの ブリッジ）
    within(ctx, body, () => {
      shape(ctx, [[-77.6, -5.4], [-77.4, -7.2], [-76.2, -8.4], [-74.6, -8.6], [-73.2, -7.6], [-73.6, -5.6]], 'rgba(90,84,44,0.55)', null);
      stroke(ctx, [[-77.6, -5], [-77.3, -7], [-76.2, -8.2]], 'rgba(10,10,4,0.4)', 0.8);
      stroke(ctx, [[-76.6, -8.2], [-75, -8.6], [-73.6, -8]], 'rgba(236,230,190,0.55)', 0.7);
      stroke(ctx, [[-76.6, -6.2], [-73.4, -6.8], [-70.4, -7.8], [-66.6, -9.6]], 'rgba(20,18,8,0.26)', 0.6);
    });
    // くびの うしろの うろこと せなかの よろいの 板
    for (const [x, y, sz, rot] of [[-59.2, -6.6, 1, -0.1], [-55.5, -7.2, 0.86, -0.14], [-59.6, -3.8, 0.8, -0.06], [-55.8, -4.3, 0.96, -0.12]]) {
      const rx = 1.5 * sz;
      const ry = 0.95 * sz;
      oval(ctx, x + 0.2, y + 0.6, rx * 1.05, ry * 0.85, 'rgba(0,0,0,0.3)', null, 1, rot);
      oval(ctx, x, y, rx, ry, '#68643e', 'rgba(8,8,6,0.3)', 0.25, rot);
      stroke(ctx, [[x - rx * 0.75, y - ry * 0.2], [x - rx * 0.05, y - ry * 0.34], [x + rx * 0.7, y - ry * 0.26]], 'rgba(236,230,190,0.36)', 0.5);
    }
    scuteRow(ctx, A.back, 0.5, 0.96, 0.085, 5.8, 1.2, 0.95, '#625e3a', 'rgba(8,8,6,0.32)', 7608, 'rgba(236,230,190,0.32)', 0.4);
    scuteRow(ctx, A.back, 0.38, 1, 0.07, 3.2, 1.4, 1.1, '#66623c', 'rgba(8,8,6,0.32)', 7609, 'rgba(236,230,190,0.32)', 0.4);
    scuteRow(ctx, A.back, 0.3, 1, 0.065, 0.6, 1.5, 1.2, '#6a663e', 'rgba(8,8,6,0.36)', 7610, 'rgba(236,230,190,0.32)', 0.4);
    // 口: 上の あごが 下の あごに かぶさり、上の 歯の 先が すこし 見える。下の 歯は かくれる
    const lip = [[-93.2, 0.8], [-90, 1.3], [-86, 1.6], [-82, 2], [-78, 2.5], [-74, 3], [-70, 3.4], [-66.4, 3.9], [-65, 4.6]];
    for (const [x, y, l] of [[-89.4, 1.4, 0.9], [-85.6, 1.7, 0.75], [-81.4, 2.1, 1], [-77.4, 2.6, 0.7], [-73.2, 3.1, 0.8], [-69.4, 3.5, 0.6]]) {
      shape(ctx, [[x - 0.45, y - 0.2, 1], [x, y + l, 1], [x + 0.45, y - 0.2, 1]], '#eee8d2', 'rgba(40,38,30,0.6)', 0.2);
    }
    stroke(ctx, lip, '#0e0e08', 0.7);
    // はなの あな・目（大きく もりあがり、まぶたに しわ。こうさいは みどりがかった きいろ、たてに ほそい ひとみ）
    oval(ctx, -91.4, -2.1, 0.85, 0.45, '#0a0a04', null);
    mEye(ctx, -69.4, -10, 2.6, { iris: '#a8a84a', pupil: 'slit', pr: 0.55, ring: 'rgba(10,10,4,0.9)' });
    stroke(ctx, [[-72.1, -12.7], [-69.4, -13.9], [-66.7, -12.8]], 'rgba(10,10,4,0.4)', 0.6);
    stroke(ctx, [[-71.6, -7.2], [-69.4, -6.6], [-67.2, -7.1]], 'rgba(10,10,4,0.3)', 0.45);
  },
};

// ---------- シュレーゲルアオガエル（よこから・左むき・すわる） ----------
// 資料の 数字: 3〜5.5cm（絵は 5cm くらいの メス）。ニホンアマガエルより すこし 大きく ほっそり、はなさきは アマガエルより ほんの すこし 長い
// （目の まんなかから はなさきまで 24。アマガエルは 22。まえの 絵は 29 で、まっすぐな くさびの 上の 線と あわせて
//  とがった アカガエルの なかまに 見えた。アオガエルの なかまらしく、目から 先への 上の 線は すこし ふくらみ、先は まるく にぶい。
//  はなの あなは 先の 上の ほう）。せなかの もりあがりは アマガエルより 1わり ひくい。
// せなかは あかるい 葉っぱの みどりで なめらか。みどりは 目の まわり・こまくの あたりまで かおじゅう つづき、
// 目を とおる こい おびは ない（おびは ニホンアマガエルの しるし）。こうさいは あざやかな きいろ（レモン〜きんいろ）に よこに 長い くろい ひとみ。
// のど・おなかは しろ。ゆびさきに まるい きゅうばん、うしろ足に ほどほどの みずかき
const SCHLEGEL = {
  body: [
    // どう（ほっそり ながく、アマガエルより ねて いる。せなかの 線は ひくく なだらか）
    { e: [1, 16.4, 41, 13.2, 0.22] },
    { e: [24, 28.6, 11.6, 11], k: 7 }, // おしり（アマガエルより 小さく まるみが よわい）
    { e: [-34.6, 1.4, 16.6, 11.2, 0.12], k: 10 }, // あたま（からだに くらべて アマガエルより 小さい）
    { p: [[-44, -8.8], [-50, -7.2], [-55, -4.9], [-58.4, -2.2], [-59.8, 0.4], [-59.4, 2.8], [-56.6, 5], [-50, 7.8], [-37, 9.4]], k: 5 }, // はなさき（アマガエルより ほんの すこし 長く、先は まるい）
    { e: [-36, -10, 6, 5.6], k: 3 }, // 目の もりあがり
    ...chain([[-24, 18.6, 5.2], [-19.4, 30, 3.6], [-24.6, 39.6, 2.7], [-28, 41.6, 2.3]], 3), // 手前の まえあし
  ],
  leg: [
    ...chain([[24, 26.4, 8.4], [9, 24.6, 6.8], [-2, 25, 5]], 4), // もも（前へ。アマガエルより ほそい）
    ...chain([[-2, 25, 4.8], [12, 33.8, 4.1], [27, 39.2, 3.3]], 3), // すね（うしろへ。ながい）
    ...chain([[27, 39.9, 3], [15, 41.2, 2.5], [4, 42, 1.9]], 2.5), // 足（前へ）
  ],
  far: chain([[-13, 19, 4.6], [-8, 30, 3.4], [-11.6, 38, 2.4], [-14.6, 39.8, 2]], 3), // むこうの まえあし
};
const schlegelsFrog = {
  group: 'rhacophorid', level: 2, similar: ['japaneseTreeFrog', 'whitesTreeFrog', 'wallacesFlyingFrog'],
  box: [-62, -18, 38, 48],
  draw(ctx) {
    const edge = '#1e4812';
    const leaf = '#5cae34';
    shadowAt(ctx, -10, 45.2, 44, 3.4);
    // むこうの まえあしと ゆび（てまえの 手より 上＝おく。こい 色）
    padFoot(ctx, [-15, 40.2, 1.5], [[-18.4, 37.2, 1, 0.1], [-21.8, 39.0, 1.25, 0.1], [-22.2, 42.6, 1.35, 0.08], [-18.8, 45.2, 1.15, 0.06]], { w: 1.35, fill: '#4a8e28', edge, padFill: '#56a030', shine: 'rgba(230,255,200,0.2)' });
    for (const f of blob(SCHLEGEL.far, { all: true })) shape(ctx, f, vgrad(ctx, 14, 44, ['#58a030', '#488a26']), edge, 0.45);
    // てまえの 手の ゆび（4本。さきに まるい きゅうばん）
    padFoot(ctx, [-27.2, 42, 1.9], [[-31.8, 38.8, 1.25, 0.1], [-35.8, 40.4, 1.55, 0.1], [-37.2, 44.2, 1.7, 0.08], [-32.6, 47.2, 1.45, 0.06]], { w: 1.6, fill: '#6cba3e', edge, padFill: '#86c85a' });
    // からだ（もようの ない 葉っぱの みどり。かおも 目の まわりも 同じ みどり）
    const body = blob(SCHLEGEL.body);
    shape(ctx, body, lgrad(ctx, -30, -20, 10, 40, ['#92d25a', '#74c042', leaf, '#3e8a26']), null);
    within(ctx, body, () => {
      // のど・むね・おなかは しろ（口の 線より 下）
      shape(ctx, [[-62, 2.4], [-56.4, 5.6], [-50, 7.6], [-39, 9.4], [-29, 12], [-15, 25], [0, 34.6], [16, 41], [42, 44], [42, 52], [-62, 52]], 'rgba(248,248,236,0.96)', null);
      stroke(ctx, [[-29, 13.6], [-15, 26], [0, 35.6], [16, 42]], 'rgba(150,160,120,0.3)', 3);
      // まえあしは みどり
      stroke(ctx, [[-23.4, 21], [-19.4, 30], [-24.6, 39.6], [-28, 41.6]], '#6cba3e', 5.6);
      stroke(ctx, [[-21, 23], [-17, 30], [-22.8, 38.8]], 'rgba(20,70,10,0.28)', 1.5);
      stroke(ctx, [[-25.6, 23], [-21.6, 29.6], [-26.8, 38.2]], 'rgba(240,255,210,0.3)', 1.1);
      // うわくちびるの ふちだけ すこし あかるい みどり（かおは みどり いっしょく。こい おびは 描かない）
      stroke(ctx, [[-58.6, 1.8], [-55.6, 4], [-50, 6.4], [-40, 7.8], [-31, 7.6]], 'rgba(200,236,150,0.45)', 1.4);
      // 口の 線（はなさきから こまくの 下まで まっすぐ とじる）と はなすじの 光
      stroke(ctx, [[-59.6, 2.2], [-56.6, 4.6], [-50, 7.2], [-40, 8.8], [-30, 8.6], [-24.4, 8.4]], 'rgba(24,50,14,0.8)', 0.6);
      stroke(ctx, [[-56.4, -3.4], [-50, -7], [-43, -10.4]], 'rgba(245,255,220,0.38)', 1.2);
      // せなかの つや（なめらかな はだ）
      stroke(ctx, [[-24, -4.2], [-8, 2.6], [8, 7.2], [20, 12.8]], 'rgba(240,255,210,0.32)', 2.6);
    });
    volume(ctx, body, { dark: 0.16, wide: 3.4, light: 0.1 });
    shape(ctx, body, null, edge, 0.6);
    // こまく（からだと 同じ みどりで、ふちが うすく 見える だけ。こげちゃに しない）
    disc(ctx, -26, -1, 2.2, 'rgba(96,170,58,0.9)', 'rgba(40,100,24,0.5)', 0.35);
    // 目（上に もりあがる。こうさいは あざやかな きいろ、ひとみは よこに 長い。まわりも みどり）
    mEye(ctx, -36, -9.6, 4.3, { iris: '#f2d424', pupil: 'bar', pr: 0.5, ring: 'rgba(30,50,14,0.9)' });
    stroke(ctx, [[-41.2, -11], [-38.6, -14.4], [-33.6, -14.4], [-31, -11.6]], 'rgba(24,60,14,0.75)', 0.55);
    disc(ctx, -57, -2.4, 0.6, '#14300a'); // はなの あな（先の 上の ほう）
    // 足の ゆび（5本。きゅうばんと ほどほどの みずかき）
    padFoot(ctx, [3.6, 42.2, 1.6], [[-1.4, 37.8, 1.0, 0.1], [-6.6, 37.8, 1.2, 0.1], [-11.6, 40, 1.35, 0.08], [-14.4, 44.2, 1.45, 0.06], [-7.2, 47, 1.15, 0.05]], { w: 1.5, sole: 0.7, fill: '#6cba3e', edge, padFill: '#86c85a', web: 0.6, webFill: 'rgba(120,190,76,0.9)' });
    // たたんだ うしろあし
    const lg = blob(SCHLEGEL.leg);
    shape(ctx, lg, lgrad(ctx, 20, 16, 0, 44, ['#80c84a', leaf, '#3e8a26']), null);
    within(ctx, lg, () => {
      stroke(ctx, [[21, 20.4], [9, 19], [-2, 20.4]], 'rgba(240,255,210,0.32)', 1.4);
      stroke(ctx, [[0, 29.6], [12, 36.4], [26, 41.6]], 'rgba(20,60,10,0.25)', 2.4);
    });
    volume(ctx, lg, { dark: 0.14, wide: 2.4, light: 0.06 });
    shape(ctx, lg, null, edge, 0.55);
  },
};

// ---------- ヤマアカガエル（よこから・左むき・すわる） ----------
// 資料の 数字: 4〜8cm（絵は 7cm くらいの メス）。ほっそりした ちゃいろの カエルで、はなさきは とがり、うしろあしが ながい
// （ウシガエルの 組み方から、どうを ほそく、はなさきを とがらせ、うしろあしを ながく した）。
// せなかは なめらかで あかっぽい ちゃいろ〜オレンジがかった ちゃいろに、小さな こい てんが すこし。
// 目の うしろに こげちゃの 三角の もよう（みみ＝こまくを すっぽり つつむ）。こまくは 目より 小さい。もようの 下の うわくちびるは うすい 色の すじ。
// せなかの りょうわきに あかるい ちゃいろの もりあがった すじ（背側線）。てまえの すじは 目の うしろから こまくの 上を とおり、
// こまくの 上で わきへ ふくらみ、こまくの すぐ うしろで せなかがわへ「V」の 字に まがってから、まっすぐ うしろ（こし）へ のびる（ここが ニホンアカガエルとの ちがい）。
// うしろあしは ながく、こい ちゃいろの よこじま。うしろ足に みずかき。おなかは しろっぽい
const BROWN = {
  body: [
    // どう（ほっそり。ウシガエルより せなかを ひくく たいらに: ふかさは ウシガエルの 0.8 くらい、うでの うしろで ほそく なる）
    { e: [0, 15, 42, 12.4, 0.3] },
    { e: [26, 29.4, 10.4, 10], k: 7 }, // おしり（小さめ）
    { e: [-38, -2.4, 18, 10.6, 0.2], k: 10 }, // あたま
    { p: [[-46, -11.8], [-58, -7.8], [-68.4, -2.4], [-67.6, 0.8], [-56, 4.4], [-40, 5.6]], k: 6 }, // はなさき（ながく とがる）
    { e: [-38.8, -12.4, 6, 5.2], k: 3 }, // 目の もりあがり
    ...chain([[-27, 14, 5], [-22, 28, 3.6], [-28, 39.6, 2.7], [-32, 41.8, 2.3]], 3), // 手前の まえあし（ほそい）
  ],
  leg: [
    ...chain([[25, 27.4, 7.6], [9, 22, 6.2], [-8, 20.4, 4.6]], 4), // もも（ながく ほそい）
    ...chain([[-8, 20.4, 4.4], [15, 31.6, 3.8], [40, 39.2, 3]], 3), // すね（とても ながい。ひざは 前へ、かかとは うしろへ）
    ...chain([[40, 40, 2.8], [14, 41.8, 2.3], [-10, 42.4, 1.6]], 2.5), // 足（とても ながい）
  ],
  far: chain([[-18, 16, 4.6], [-12, 29, 3.4], [-17.6, 40, 2.4], [-21.6, 42, 2.1]], 3), // むこうの まえあし
};
const montaneBrownFrog = {
  group: 'trueFrog', level: 3, similar: ['bullfrog', 'japaneseToad'],
  box: [-65, -20, 46, 46],
  draw(ctx) {
    const edge = '#4a2414';
    const red = '#b46c44';
    const dark = '#4a2614';
    const rnd = seeded(7801);
    shadowAt(ctx, -10, 44.4, 48, 2.6);
    // むこうの まえあしと ゆび（ほそく、先は とがって おわる。アカガエルには きゅうばんも まるい 先も ない）
    digits(ctx, [-22, 42.2], [[-28, 43], [-25.6, 44], [-22, 44.2], [-19, 43.4]], { w: 1.1, fill: '#86502e', edge, bend: 0.05, blunt: true, taper: 0.3 });
    for (const f of blob(BROWN.far, { all: true })) shape(ctx, f, vgrad(ctx, 14, 44, ['#965a36', '#7c4628']), edge, 0.45);
    // からだ（あかっぽい ちゃいろ）
    const body = blob(BROWN.body);
    shape(ctx, body, lgrad(ctx, -20, -18, 20, 40, ['#cc8658', '#bc764a', red, '#8e5232']), null);
    within(ctx, body, () => {
      // こい 小さな てん（せなかに すこし。ふぞろいに）
      for (let i = 0; i < 12; i++) {
        const x = -14 + rnd() * 50;
        const y = -6 + rnd() * 26;
        if (y > 4 + (x + 14) * 0.6) continue;
        shape(ctx, patch(x, y, 0.8 + rnd() * 1.4, 0.6 + rnd() * 0.8, rnd() * PI, rnd, 9, 0.2), 'rgba(70,34,16,0.5)', null);
      }
      // のど・むね・おなかは しろっぽい
      shape(ctx, [[-68, 1.4], [-56, 6], [-42, 7.8], [-31, 10], [-17, 24], [0, 33], [18, 41], [48, 45], [48, 52], [-68, 52]], 'rgba(246,238,222,0.96)', null);
      stroke(ctx, [[-31, 11.4], [-17, 25], [0, 34], [18, 42]], 'rgba(160,130,100,0.3)', 3);
      // まえあし（ちゃいろ。うすい しま）
      shape(ctx, bandOf([[-26.6, 15], [-22, 28], [-28, 39.6], [-32, 41.8]], [8.4, 8, 6.2, 5.2], 24), '#b06a42', null);
      stroke(ctx, [[-23.6, 20], [-19.4, 28], [-25.4, 38.4]], 'rgba(60,28,12,0.3)', 1.4);
      stroke(ctx, [[-28, 20], [-24, 28], [-30, 38]], 'rgba(255,230,200,0.25)', 1.1);
      crossBands(ctx, bandOf([[-26.6, 15], [-22, 28], [-28, 39.6], [-32, 41.8]], [8.4, 8, 6.2, 5.2], 24), [[[-25, 19], [-22, 29], [0.35, 0.95], 2, 4, 3.4]], 'rgba(70,34,16,0.55)', 7802);
      // 目の うしろの こげちゃの 三角の もよう（目の うしろから こまくを つつんで かたの 前まで。下の ふちは うわくちびるの すじ）
      // （上の ふちは 背側線の すぐ 下。すじの「V」の まがりに そって、こまくの うしろで いちど 上がる）
      const mask = [[-34.6, -9.2], [-29, -7.2], [-25.4, -4.3], [-21.8, -1.5], [-18.8, -2.1], [-16.4, -1.3], [-14.4, 2.4, 1], [-19, 4.2], [-26, 4.6], [-32, 4.4], [-36.6, 1.8], [-37.6, -3.6]];
      shape(ctx, mask, lgrad(ctx, -36, -6, -16, 0, ['rgba(74,38,20,0.96)', 'rgba(64,32,16,0.96)', 'rgba(74,40,22,0.9)']), null);
      // うわくちびるの うすい 色の すじ（はなさきから もようの 下を とおって かたへ）
      const lipL = bandOf([[-66.6, 0.2], [-58, 3], [-46, 4.8], [-36, 5.2], [-26, 5.6], [-17, 5.2], [-12, 6.2]], [0.8, 1.6, 2, 2.2, 2.2, 1.8, 0.6], 30);
      shape(ctx, lipL, 'rgba(240,222,186,0.92)', null);
      // 口の 線（うわくちびるの すじの 下）と はなすじの 光
      stroke(ctx, [[-67.6, 1], [-58, 4.6], [-46, 6.4], [-36, 7], [-28, 7]], 'rgba(50,24,10,0.85)', 0.6);
      stroke(ctx, [[-61, -5.4], [-53, -9], [-45, -11.8]], 'rgba(255,236,210,0.35)', 1.3);
      // 目の 前の こい すじ（はなさきから 目へ。うすく）
      stroke(ctx, [[-64.6, -2.6], [-56, -6], [-45, -9]], 'rgba(70,34,16,0.4)', 1.2);
    });
    within(ctx, body, () => sprinkle(ctx, [[-30, -16], [-10, -10], [14, 2], [36, 22], [20, 24], [0, 14], [-20, 4]], 40, 0.35, 'rgba(70,34,16,0.25)', 7803));
    volume(ctx, body, { dark: 0.16, wide: 3.6, light: 0.1 });
    shape(ctx, body, null, edge, 0.6);
    // まえあしの ゆび（4本。ほそく、先は とがって おわる）
    digits(ctx, [-32, 42.2], [[-39.4, 42.8], [-37, 44], [-33.4, 44.4], [-30, 43.6]], { w: 1.2, fill: '#b06a42', edge, bend: 0.05, blunt: true, taper: 0.3 });
    // こまく（もようの 中。目より 小さい まるで、ふちが うすく 見える）
    disc(ctx, -25, -0.6, 2.4, 'rgba(92,50,28,0.95)', 'rgba(150,100,70,0.6)', 0.4);
    disc(ctx, -25.8, -1.4, 0.8, 'rgba(200,150,110,0.3)');
    // 背側線（あかるい ちゃいろの もりあがった すじ）: 目の うしろ → こまくの 上で わきへ ふくらみ（りんかくから 4.2 下まで さがる）
    // → こまくの すぐ うしろ（x −21.6）で せなかがわへ まがって 上がり（りんかくから 1.4〜2 下）→ せなかと 平行に こしへ。
    // よこから 見ると おなかがわに とがった あさい「V」（兵庫県・岐阜県の 資料「鼓膜の うしろで 背中がわに まがる」「目の うしろで ゆるい V字に おれる」）。
    // （まえの 絵は まがった あと わきへ さがる むきに 描いて いて、ぎゃくだった）。もりあがりは 下に かげ・上に 光
    // （せなかの りんかくより 2 くらい 下の わきに 引く。りんかくに かさねると すじが 見えなかった）
    const ridge = [[-33.2, -10.4], [-29, -8.3], [-25.4, -5.4], [-21.6, -2.6, 1], [-18.8, -3.3], [-16.6, -2.6], [-12, 0.4], [-6, 2.4], [0, 4.1], [10, 7.4], [20, 11.4], [27, 15]];
    within(ctx, body, () => {
      stroke(ctx, ridge.map(([x, y]) => [x + 0.3, y + 1.1]), 'rgba(60,28,12,0.45)', 1.8);
      stroke(ctx, ridge, '#dca27a', 1.7);
      stroke(ctx, ridge.map(([x, y]) => [x - 0.1, y - 0.45]), 'rgba(255,240,220,0.55)', 0.6);
    });
    // 目（上に もりあがる。こうさいは きんいろっぽい ちゃいろ、ひとみは よこに 長い）
    mEye(ctx, -38.8, -12.4, 4, { iris: '#c89a4a', pupil: 'bar', pr: 0.55, ring: 'rgba(40,20,8,0.9)' });
    stroke(ctx, [[-44, -13.8], [-41.2, -17.2], [-36.4, -17.2], [-33.6, -14.2]], 'rgba(60,28,12,0.75)', 0.55);
    disc(ctx, -63.6, -4.2, 0.6, '#2a1408'); // はなの あな
    // 足（すこし ひらいて みずかきを 見せる）: ゆびは 5本で ながく、先は とがって おわる（まるい 玉に しない）。
    // みずかきは ゆびの なかほどまで、ゆびの あいだで くぼむ
    const foot = [-10, 42.4];
    const toes = [[-26.6, 40.8], [-29.6, 42.8], [-28.4, 45], [-23.4, 45.6], [-18.6, 45]];
    const web = [foot];
    toes.forEach((t, i) => {
      web.push([foot[0] + (t[0] - foot[0]) * 0.62, foot[1] + (t[1] - foot[1]) * 0.62]);
      const n = toes[i + 1];
      if (n) web.push([foot[0] + ((t[0] + n[0]) / 2 - foot[0]) * 0.4, foot[1] + ((t[1] + n[1]) / 2 - foot[1]) * 0.4]);
    });
    shape(ctx, web, 'rgba(150,92,60,0.8)', 'rgba(70,34,16,0.6)', 0.35);
    digits(ctx, foot, toes, { w: 1.1, fill: '#b06a42', edge, bend: 0.03, blunt: true, taper: 0.26 });
    // たたんだ うしろあし（ながい。こい ちゃの よこじま）
    const lg = blob(BROWN.leg);
    shape(ctx, lg, lgrad(ctx, 26, 14, 0, 44, ['#c47e50', '#b06a42', '#8a4e2e']), null);
    // もも と すねの さかいの しわ（ウシガエルと 同じ 作り）。しまは それぞれの 中だけに 描く
    const crease = [[-11, 24.4], [-3, 25.4], [7, 27.8], [17, 31.2], [28, 34.6], [39, 37]];
    const above = [[-16, 6], [52, 6], [52, 37.6], ...crease.slice().reverse(), [-16, 19]];
    const below = [[-16, 19], ...crease, [52, 37.6], [52, 46], [-16, 46]];
    within(ctx, lg, () => {
      crossBands(ctx, above, [[[25, 27.4], [-8, 20.4], [0.14, 0.38, 0.62, 0.84], 3.6, 7.6, 4.6]], 'rgba(70,32,14,0.78)', 7804); // もも
      crossBands(ctx, below, [
        [[-3, 25], [40, 39.4], [0.14, 0.34, 0.54, 0.74, 0.9], 2.5, 4.4, 3.2], // すね（ながいので しまも 5本）
        [[38, 40.6], [-8, 42.4], [0.18, 0.42, 0.66, 0.86], 2.1, 2.8, 2], // 足
      ], 'rgba(64,28,12,0.82)', 7805);
      stroke(ctx, [[22, 21], [10, 17], [-4, 16.8]], 'rgba(255,236,210,0.3)', 1.4);
      stroke(ctx, [[4, 29.4], [18, 35.4], [38, 42]], 'rgba(40,16,6,0.18)', 2.4);
      stroke(ctx, crease.map(([x, y]) => [x + 0.3, y + 1]), 'rgba(40,16,6,0.22)', 1.6);
      stroke(ctx, crease, 'rgba(60,26,10,0.85)', 0.6);
      stroke(ctx, crease.map(([x, y]) => [x - 0.2, y - 0.7]), 'rgba(255,236,210,0.22)', 0.6);
    });
    volume(ctx, lg, { dark: 0.14, wide: 2.4, light: 0.06 });
    shape(ctx, lg, null, edge, 0.55);
  },
};

// ---------- トウキョウサンショウウオ（よこから・左むき・ぬれた おちばの 上に ふせる） ----------
// 資料の 数字: 8〜13cm（絵は 11cm の おとな。小さいが、絵は はこ いっぱいに 描く）。しっぽは あたま＋どうと ほぼ 同じ 長さ。
// あたまは まるく、はばが ひろく すこし ひらたい。目は くろく とびだす。どうは まるい つつで、なめらかな すこし つやの ある
// こげちゃ（きいろっぽい ちゃ〜くろっぽい ちゃ。おなかは うすい）。まえあしと うしろあしの あいだの わきに たての みぞ（肋条）が
// 12本 くらい ならぶ。あしは みじかく ほそく、まえあしの ゆび 4本・うしろあし 5本。しっぽは 先へ むかって よこに ひらたい
// （よこから 見ると たかさが あり（3ぶんの2 までは どうの ふかさの 0.65 いじょう）、上と 下の ふちが うすく、先は まるく にぶい）。きいろの もようや えらは ない（ファイアサラマンダー・ウーパールーパーとの ちがい）。
// ファイアサラマンダーの 組み方から、どうを ほそく、あたまを まるく、しっぽを ひらたく 長く した。からだは ゆるい S の 字
const TOKYO = (() => {
  const G = 22;
  // あし（みじかく ほそい。ひじ・ひざを よこに はりだして からだを じめんから すこし もちあげる）
  const nearF = [[-58, 10.6, 3.4], [-66, 16, 2.5], [-65, 21, 1.9]];
  const farF = [[-52, 9.6, 3], [-46, 14.6, 2.2], [-48, 19.4, 1.7]];
  const nearH = [[-6, 11, 4], [3, 16, 2.9], [0, 21, 2.1]];
  const farH = [[2, 10, 3.4], [11, 14.6, 2.5], [9, 19.4, 1.9]];
  // どうの 芯（ゆるい S の 字: かたは すこし 上、どうの なかほどで 4 ほど 下がり、こしで また 上がる）と
  // しっぽ（たかさの ある ひらたい 板。いったん 下がって 先は 上へ もどる）。まっすぐな 丸太に しない
  const spine = [[-60, 3.4], [-42, 6.4], [-22, 7.6], [-2, 5.2]];
  const tail = [[-2, 5.2], [18, 6.2], [38, 9.8], [58, 12.2], [78, 11.4], [96, 7.6]];
  // しっぽの たかさ: 3ぶんの2 までは どうの ふかさ（19）の 0.65 いじょう（12.4）を たもつ 板で、先は まるく にぶく おわる
  // （まえの 絵は こしから 先へ ずっと ほそく なって、はりの ような 先の トカゲの しっぽに 見えた）
  const tailW = [17.4, 16.6, 15.6, 14.6, 13.6, 12.6, 10.8, 7.6, 2.6];
  return {
    G, nearF, farF, nearH, farH, spine, tail, tailW,
    body: [
      { e: [-79.6, 4, 12.6, 8.4, 0.04] }, // あたま（まるく はばが ひろい。すこし ひらたい）
      { e: [-88.4, 5.6, 6, 6.2, 0.1], k: 4 }, // はなさき（まるい）
      { e: [-78.6, 8.6, 11, 4.8, 0.04], k: 4 }, // あご
      { e: [-81.4, -2, 4.2, 3.6, 0], k: 2 }, // とびだした 目の もりあがり
      { c: [-68, 4.4, 8.2, -58, 4.2, 9.2], k: 4 }, // くび
      // どう（まるい つつ。ゆるい S に まがるので、こまかく 区切って つなぎめの こぶを 出さない）
      ...tailParts([[-62, 3.2], [-42, 6.4], [-22, 7.6], [-2, 5.2]], [18.8, 19.6, 19.2, 18], { n: 16, k0: 5, k1: 0.4 }),
      ...tailParts(tail, tailW, { n: 20, k0: 6, k1: 0.4 }),
      ...chain(nearF, 2.2),
      { e: [-66.4, 21.6, 2.8, 1.2, 0], k: 1.4 },
      ...chain(nearH, 2.6),
      { e: [-1, 21.6, 3.2, 1.2, 0], k: 1.4 },
    ],
    far: [...chain(farF, 2), { e: [-49, 20, 2.4, 1.1, 0], k: 1.3 }, ...chain(farH, 2.2), { e: [8, 20, 2.8, 1.1, 0], k: 1.3 }],
  };
})();
const tokyoSalamander = {
  group: 'hynobiid', level: 3, similar: ['fireSalamander', 'axolotl'],
  box: [-95, -7, 97, 24],
  draw(ctx) {
    const T = TOKYO;
    const edge = '#1e140a';
    const brown = '#5a4230';
    const farC = '#3a2a1c';
    groundShadow(ctx, -72, 92, T.G - 0.6);
    // むこうの あしと ゆび（まえ 4本・うしろ 5本）
    thinToes(ctx, [-50.6, 20], 4, 196, 80, 4.4, 1, farC, edge, { taper: 0.4 });
    thinToes(ctx, [6, 20], 5, 190, 90, 5, 1, farC, edge, { taper: 0.4 });
    farFill(ctx, T.far, farC, edge, 2);
    // からだ（なめらかな こげちゃ。せなかは こく、おなかは うすい）
    const body = blob(T.body, { k: 4, step: 0.6 });
    shape(ctx, body, vgrad(ctx, -6, 18, ['#3e2c1e', '#4e3826', brown, '#7a6048', '#94785c']), null);
    within(ctx, body, () => {
      // おなかの うすい 色（下の ふちに そって。さかいは ぼかす）
      const belly = [[-94, 9.6], [-84, 11.6], [-70, 13], [-56, 14.4], [-40, 14.2], [-20, 14.6], [-2, 15.4], [18, 16], [40, 17], [62, 16.4], [82, 13], [98, 8], [98, 26], [-96, 26]];
      shape(ctx, belly, 'rgba(150,124,96,0.55)', null);
      // あしは からだと 同じ こげちゃ
      for (const part of [[...chain(T.nearF, 2.2), { e: [-66.4, 21.6, 2.8, 1.2, 0], k: 1.4 }], [...chain(T.nearH, 2.6), { e: [-1, 21.6, 3.2, 1.2, 0], k: 1.4 }]]) {
        shape(ctx, blob(part, { k: 2, step: 0.5 }), vgrad(ctx, 8, 22, ['#5a4230', '#6a5038']), null);
      }
      // わきの たての みぞ（肋条。まえあしと うしろあしの あいだに 12本）: こい みぞと、すぐ うしろの あかるい ふち（みぞの へりの もりあがり）。
      // どうの まるみに そって まんなかが うしろへ ゆるく ふくらむ 弓の 形で、せなか・おなかへ むかって ほそく うすれる。
      // わきの 下から こしへ だんだん こく なって また うすれる（はしで いきなり はじまらない）。間は ほんの すこし ふぞろい
      // （こく 太い 線を そろえて ならべると バーコードや じゃばらの 板に 見えた。うすすぎると 小さな 絵で 見えなかった ので、
      //  みぞは こく・へりは あかるく して、わきの 下の ほうまで のばした）
      const c = resample(T.spine, 40);
      const gr = seeded(7902);
      const xs = [];
      for (let k = 0, x = -55; k < 12; k++, x += 3.7 + gr() * 0.9) xs.push(x);
      const yOn = (x) => {
        let j = 0;
        while (j < c.length - 2 && c[j + 1][0] < x) j++;
        return c[j][1] + ((c[j + 1][1] - c[j][1]) * (x - c[j][0])) / (c[j + 1][0] - c[j][0] || 1);
      };
      xs.forEach((x, k) => {
        const yc = yOn(x);
        // はしの みぞほど みじかく うすい（わきの 下・こしの 前で 消えて いく）
        const env = Math.sin((PI * (k + 0.6)) / (xs.length + 0.2)) ** 0.6;
        const top = yc - 7 * (0.75 + 0.25 * env);
        const bot = yc + 8.6 * (0.8 + 0.2 * env);
        if (k < xs.length - 1) {
          const xm = (x + xs[k + 1]) / 2;
          ctx.fillStyle = rgrad(ctx, xm - 0.4, yc - 1.4, 3.4, [`rgba(230,200,160,${(0.14 * env).toFixed(3)})`, 'rgba(230,200,160,0)']);
          ctx.fillRect(xm - 4, yc - 6, 8, 12);
        }
        const bend = 0.7 + (gr() - 0.5) * 0.4;
        const groove = [[x - 0.2, top], [x + bend * 0.8, yc - 2.4], [x + bend, yc + 1.8], [x + bend * 0.4, bot]];
        const a = (0.62 * env).toFixed(3);
        const b = (0.34 * env).toFixed(3);
        stroke(ctx, groove, lgrad(ctx, x, top, x, bot, ['rgba(16,10,4,0)', `rgba(16,10,4,${a})`, `rgba(16,10,4,${a})`, 'rgba(16,10,4,0)']), 0.8);
        stroke(ctx, groove.map(([gx, gy]) => [gx + 0.95, gy]), lgrad(ctx, x, top, x, bot, ['rgba(226,196,156,0)', `rgba(226,196,156,${b})`, `rgba(226,196,156,${b})`, 'rgba(226,196,156,0)']), 0.6);
      });
      // しっぽの 上と 下の うすい へり（ひらたい しっぽの 上の すじ・下の すじ。りんかくの すこし 内がわに そって）と、
      // まんなかの ひくい すじ（ひらたい 板の まんなかの あつい ところ）
      const tc = resample(T.tail, 30);
      const tw = (i) => {
        const x = (i / 29) * (T.tailW.length - 1);
        const j = Math.min(T.tailW.length - 2, Math.floor(x));
        return T.tailW[j] + (T.tailW[j + 1] - T.tailW[j]) * (x - j);
      };
      const edgeLine = (sgn, inset) => tc.slice(2, 27).map(([x, y], i) => [x, y + sgn * (tw(i + 2) / 2 - inset)]);
      stroke(ctx, edgeLine(-1, 1.3), 'rgba(210,180,140,0.32)', 0.9);
      stroke(ctx, edgeLine(1, 1.5), 'rgba(16,10,4,0.28)', 0.9);
      stroke(ctx, tc.slice(3, 26).map(([x, y]) => [x, y + 0.8]), 'rgba(20,12,6,0.16)', 1.6);
      // ごく うすい 小さな てん（ほとんど 見えない）
      sprinkle(ctx, [[-60, 6], [0, 6], [0, 14], [-60, 14]], 24, 0.3, 'rgba(200,180,150,0.25)', 7901);
    });
    volume(ctx, body, { dark: 0.2, wide: 3, light: 0.08 });
    // つや（ぬれた はだ。せなかに そって 光の すじ）
    within(ctx, body, () => {
      stroke(ctx, [[-90, 0.6], [-84, -2.4], [-74, -2.4], [-62, -3.6], [-44, -2.8], [-26, -1.6], [-8, -1.4], [12, -0.4], [32, 2.2], [52, 4.2], [72, 4.2]], 'rgba(255,240,220,0.3)', 1.2);
      stroke(ctx, [[-70, -2.2], [-50, -2.6]], 'rgba(255,250,240,0.45)', 0.7);
    });
    shape(ctx, body, null, edge, 0.55);
    // てまえの ゆび（ほそく、まえ 4本・うしろ 5本。足の 前の はしから 出す）
    thinToes(ctx, [-68.2, 21.8], 4, 198, 86, 5.4, 1.1, '#5e4632', edge, { taper: 0.4 });
    thinToes(ctx, [-3.2, 21.8], 5, 192, 96, 6, 1.1, '#5e4632', edge, { taper: 0.4 });
    // 口（とじて おだやか。はなさきから 目の 下の うしろまで）・はなの あな・とびだした くろい 目
    stroke(ctx, [[-93.6, 7.4], [-90, 9], [-84, 9.8], [-77, 10], [-71.6, 10.2]], 'rgba(20,12,6,0.85)', 0.6);
    disc(ctx, -92.2, 2.8, 0.45, '#140c06');
    disc(ctx, -81.4, -1.4, 3, '#2a1e14', 'rgba(16,10,4,0.9)', 0.4);
    disc(ctx, -81.4, -1.4, 2.5, rgrad(ctx, -82.2, -2.2, 2.6, ['#4a3a2a', '#0e0a06']), null);
    disc(ctx, -82.3, -2.3, 0.6, 'rgba(255,255,255,0.8)');
    stroke(ctx, [[-84.6, -2.6], [-83.4, -4.4], [-80.6, -4.8], [-78.4, -3.6]], 'rgba(20,12,6,0.5)', 0.45);
  },
};

// みじかく ほそい ゆび（ホライモリ）: 根もと → 先へ すこし ほそく なり、先は まるく にぶく おわる（線の まるい はし。玉は つけない）。
// base = ゆびの 根もと、n 本を ang（度）を まんなかに spread（度）で ひらく。len = 長さ、w = 根もとの 太さ、flat = たての つぶれ
function bluntToes(ctx, base, n, ang, spread, len, w, fill, edge, flat = 0.8) {
  const [x, y] = base;
  const T = [];
  for (let i = 0; i < n; i++) {
    const a = ((ang + (n > 1 ? i / (n - 1) - 0.5 : 0) * spread) * PI) / 180;
    const L = len * (0.82 + 0.18 * Math.sin((PI * (i + 0.5)) / n)) * (0.96 + 0.04 * Math.sin(i * 2.3));
    const tip = [x + Math.cos(a) * L, y + Math.sin(a) * L * flat];
    const mid = [x + (tip[0] - x) * 0.5, y + (tip[1] - y) * 0.5 + 0.1];
    T.push([mid, tip]);
  }
  for (const [mid, tip] of T) {
    stroke(ctx, [base, mid], edge, w + 0.56);
    stroke(ctx, [mid, tip], edge, w * 0.72 + 0.56);
  }
  for (const [mid, tip] of T) {
    stroke(ctx, [base, mid], fill, w);
    stroke(ctx, [mid, tip], fill, w * 0.72);
  }
}

// ---------- ホライモリ（よこから・左むき・どうくつの 水の そこで ゆるく うねって はう） ----------
// 資料の 数字: 20〜30cm（絵は 25cm）。からだは ウナギや ヘビの ように とても ほそながい まるい つつ（太さは 長さの 20ぶんの1 くらい）。
// あしは とても 小さく ほそく、まえと うしろが はなれて つく（まえあしの ゆび 3本、うしろあしの ゆび 2本）。
// はだは 色の ない クリームいろの しろに うすい ピンク（すこし すきとおる）。あたまは ながく ほそく、はなさきは ひらたい へらの 形。
// 目は ひふの 下に うもれて 見えない（ごく 小さな うすい てん だけ）。あたまの うしろの りょうがわに、あかい ふさの えらが 3本ずつ。
// しっぽは わりあい みじかく、よこに ひらたく、上と 下に ひくい ひれ。ウーパールーパーの えらの 描き方を もらい、からだは ずっと ほそく ながく した
const OLM = (() => {
  // じめん（水の そこ）の 高さ。おなかは じめんから 2〜3 だけ うく（あしで からだを 高く もちあげない）
  const G = 9.4;
  // からだの 芯（ゆるい なみ）。あたま → どう → しっぽ
  const spine = [[-70, 1.4], [-50, -0.6], [-30, 1.6], [-10, 3.4], [10, 1.6], [30, 0.6], [44, 2]];
  const tail = [[44, 2], [58, 3.6], [72, 3.4], [86, 1.6], [97, 0.2]];
  // あし（とても 小さく ほそい みじかい つっかえ。すこし まがる だけ。ながく ジグザグに すると とりや むしの あしに 見えた）
  // （まえあしは えらの うしろ。えらの ふさに かくれない ように、まえの 絵より 7 うしろに おく）
  const nearF = [[-51.8, 4.2, 1.4], [-55, 6.4, 1.05], [-54.2, 7.8, 0.85]];
  const farF = [[-48.2, 3.6, 1.2], [-45.6, 5.8, 0.95], [-46.2, 7.2, 0.75]];
  const nearH = [[30, 4.4, 1.6], [33.6, 6.6, 1.15], [32.6, 8, 0.9]];
  const farH = [[34, 4, 1.4], [37.8, 6, 1], [37.2, 7.3, 0.8]];
  return {
    G, spine, tail, nearF, farF, nearH, farH,
    body: [
      { e: [-79, 1, 9.4, 4.4, 0.02] }, // あたま（ながく ほそい）
      // はなさき（ひらたい へらの 形。先は まるく 角ばる）
      { p: [[-80, -2.6], [-89, -2], [-95.4, -1], [-96.8, 0.8], [-96, 2.6], [-89, 3.6], [-80, 4.4]], k: 2 },
      { e: [-80, 3, 8, 2.6, 0.02], k: 2 }, // あご
      ...tailParts(spine, [9.2, 9.6, 9.8, 9.8, 9.6, 9.2, 8.6], { n: 24, k0: 3, k1: 0.4 }), // どう（ほそながい まるい つつ。こまかく 区切って ふしの こぶを 出さない）
      ...tailParts(tail, [8.6, 8.4, 7.2, 4.6, 0.6], { n: 14, k0: 3, k1: 0.4 }), // しっぽ（よこに ひらたい。先へ ほそく）
      ...chain(nearF, 1.2),
      { e: [-55, 8.1, 1.6, 0.6, 0], k: 0.8 },
      ...chain(nearH, 1.2),
      { e: [32.2, 8.3, 1.8, 0.6, 0], k: 0.8 },
    ],
    far: [...chain(farF, 1), { e: [-46.8, 7.4, 1.5, 0.55, 0], k: 0.7 }, ...chain(farH, 1), { e: [37.6, 7.5, 1.6, 0.55, 0], k: 0.7 }],
    // しっぽの 上と 下の ひくい ひれ
    fin: [[40, -2], [52, -3.2], [64, -3.6], [76, -3], [88, -1.8], [97.6, 0.2, 1], [88, 3.6], [76, 6.6], [64, 8.6], [52, 8.8], [42, 7]],
    // えら（つけね、むき（度）、長さ）。3本を 扇に ひろげる（いちばん 下の えらは すこし みじかく 上むきに して、まえあしに かぶせない）
    gills: [[[-69.6, -2.4], -78, 9.6], [[-69, 0.4], -40, 10.6], [[-68.6, 2.6], -16, 7.6]],
  };
})();
const olm = {
  group: 'proteid', level: 3, similar: ['axolotl', 'tokyoSalamander'],
  box: [-97, -15, 98, 11],
  draw(ctx) {
    const O = OLM;
    const edge = '#a88078';
    const skin = '#f4e2d8';
    const farC = '#e2c6bc';
    const toeC = '#ecc6ba'; // ゆびは あしの 下の ほうと 同じ ピンク（クリームいろの とがった ゆびは つめに 見えた）
    groundShadow(ctx, -80, 92, O.G - 1.2);
    // むこうがわの えら（すこし うしろ・上に ずれる。こい 色）
    O.gills.forEach(([b, d, l], i) => gill(ctx, [b[0] + 2, b[1] - 0.8], d - 6, l * 0.84, 1.5, '#d8808c', 'rgba(200,50,70,0.85)', 'rgba(140,50,60,0.6)', 7951 + i, 0.6));
    // しっぽの ひれ（うすく すきとおる）
    shape(ctx, O.fin, 'rgba(244,224,216,0.75)', 'rgba(176,130,122,0.55)', 0.4);
    // むこうの あし（ゆび まえ 3本・うしろ 2本。みじかく ほそく、先へ ほそく なって にぶく おわる）
    bluntToes(ctx, [-47.6, 7.5], 3, 198, 100, 3.2, 0.85, farC, edge, 0.7);
    bluntToes(ctx, [36.4, 7.6], 2, 194, 74, 3.4, 0.9, farC, edge, 0.7);
    farFill(ctx, O.far, farC, edge, 1);
    // からだ（ピンクがかった しろ。すこし すきとおる 感じに、おなかと ふちを ピンクに）
    const body = blob(O.body, { k: 3, step: 0.5 });
    shape(ctx, body, vgrad(ctx, -5, 8, ['#fbefe8', skin, '#f0d2c8', '#e8bfb6']), null);
    within(ctx, body, () => {
      // からだの なかの ほんのり あかい 血の 色（すける）と、わきの うすい 肋条
      stroke(ctx, resample(O.spine, 30).map(([x, y]) => [x, y + 1.6]), 'rgba(232,150,150,0.18)', 3);
      for (let x = -58; x < 28; x += 3.4) stroke(ctx, [[x, -2.6], [x - 0.4, 1.6], [x + 0.2, 5.4]], 'rgba(200,140,136,0.16)', 0.5);
      sprinkle(ctx, body, 90, 0.3, 'rgba(220,170,150,0.3)', 7955);
      // ひふの 下に うもれた 小さな 目（ごく うすい てん）
      disc(ctx, -84.6, -0.6, 0.6, 'rgba(120,70,70,0.3)');
      // 口（はなさきから あたまの うしろの 下まで。とじて いる）
      stroke(ctx, [[-96.4, 1.6], [-90, 2.8], [-83, 3.4], [-76, 3.6]], 'rgba(150,90,86,0.7)', 0.5);
      // はなの あなの 小さな てん
      disc(ctx, -95, -0.4, 0.3, 'rgba(150,90,86,0.6)');
    });
    volume(ctx, body, { dark: 0.12, wide: 2.4, light: 0.18 });
    ctx.save();
    ctx.globalAlpha = 0.6;
    shape(ctx, body, null, 'rgba(232,150,150,0.5)', 1.6);
    ctx.restore();
    shape(ctx, body, null, edge, 0.45);
    // てまえの ゆび（まえ 3本・うしろ 2本。みじかく ほそく、先へ ほそく なって にぶく おわる。あしと 同じ ピンク。
    // かぞえられる ように ひらく。足は まえの 絵の 1.3ばい）
    // （先に まるい 玉を つけると ビーズや 玉が ならんで 見えた ので、玉は つけない。とがらせると つめや とげに 見えた）
    bluntToes(ctx, [-56.2, 8.3], 3, 192, 104, 4.2, 1.1, toeC, edge, 0.56);
    bluntToes(ctx, [30.8, 8.5], 2, 188, 84, 4.4, 1.15, toeC, edge, 0.62);
    // てまえの えら（3本。ピンクの えに あかい ふさ）
    // （いちばん 下の えらは ふさを すこし みじかく。まえあしの ゆびに かからない ように）
    O.gills.forEach(([b, d, l], i) => gill(ctx, b, d, l, 2.2, '#f0a0ac', 'rgba(222,60,84,0.92)', 'rgba(150,60,70,0.7)', 7961 + i, i === 2 ? 0.6 : 0.72, 'rgba(244,220,212,0.85)'));
  },
};

export const SPECIES = {
  sulcataTortoise,
  starTortoise,
  snappingTurtle,
  matamata,
  nileCrocodile,
  spectacledCaiman,
  schlegelsFrog,
  montaneBrownFrog,
  tokyoSalamander,
  olm,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  sulcataTortoise: [[67, 23.6], [6, -26], [-6, -8], [-55, 6]],
  starTortoise: [[-4, -16], [8.6, -44], [-70, -4]],
  snappingTurtle: [[70, 12], [46, 8.4], [-62, -2]],
  matamata: [[-70, 1.6], [-65.6, 9.6], [-87.4, 1.9], [-32, 4]],
  nileCrocodile: [[-80, -3.4], [-87.4, 0.6], [-30, -4]],
  spectacledCaiman: [[-75.2, -8], [51, 4], [-82, 2.6]],
  schlegelsFrog: [[-36, -9.6], [-50, -1], [-37.2, 44.2]],
  montaneBrownFrog: [[-29, 0], [-21.6, -2.6], [4, 4.3], [16, 31.6]],
  tokyoSalamander: [[-26, 8], [12, 4], [56, 10], [-81, -1.4]],
  olm: [[-10, 3], [-68, -8], [-58.8, 8.6], [-91, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
