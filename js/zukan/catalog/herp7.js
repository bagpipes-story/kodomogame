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
function serratedOutline(S, mU, zones, depth, { cx = null, cy = null } = {}) {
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
  return [...S.top, ...bot.reverse()];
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
  // ふちの 板の さかい（はばを すこし ふぞろいに。同じ はばで ならべると 窓の 列に 見えた）
  const mU = [0.015, 0.1, 0.19, 0.272, 0.36, 0.452, 0.538, 0.63, 0.716, 0.806, 0.896, 0.985];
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
  group: 'tortoise', level: 2, similar: ['galapagosTortoise', 'starTortoise'],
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
    // うしろあしの ももの うしろの けづめ（大きな とがった 円すい 3こ。根もとは あしの 中に うめて、ふちの 線は 外がわの 2辺だけ。
    // 先は うしろ 下を むく。上の けづめほど 大きい）
    for (const [bx, by, len, hw, ang] of [[67.6, 18.6, 7.4, 2.8, 0.32], [68.6, 23.8, 6.4, 2.5, 0.5], [68.2, 28.4, 4.4, 1.9, 0.7]]) {
      const ux = Math.cos(ang);
      const uy = Math.sin(ang);
      const nx = -uy;
      const ny = ux;
      const b0 = [bx - ux * 1.6 + nx * hw, by - uy * 1.6 + ny * hw];
      const b1 = [bx - ux * 1.6 - nx * hw, by - uy * 1.6 - ny * hw];
      const tip = [bx + ux * len, by + uy * len, 1];
      const m0 = [bx + ux * len * 0.45 + nx * hw * 0.62, by + uy * len * 0.45 + ny * hw * 0.62];
      const m1 = [bx + ux * len * 0.45 - nx * hw * 0.62, by + uy * len * 0.45 - ny * hw * 0.62];
      shape(ctx, [b1, m1, tip, m0, b0], lgrad(ctx, bx, by - hw, bx + ux * len * 0.5, by + hw, ['#ecd8a6', '#d4b880', '#a88a56']), null);
      stroke(ctx, [[bx + nx * hw * 0.98, by + ny * hw * 0.98], m0, tip], edge, 0.5, false);
      stroke(ctx, [[bx - nx * hw * 0.98, by - ny * hw * 0.98], m1, tip], edge, 0.5, false);
      stroke(ctx, [[bx - nx * hw * 0.35, by - ny * hw * 0.35], [bx + ux * len * 0.6 - nx * hw * 0.2, by + uy * len * 0.6 - ny * hw * 0.2]], 'rgba(255,250,226,0.5)', 0.6);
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
      // ふちの 板の 年輪の 中心は 下の ふちの 近く（ふちの 板は 下へ そだつ）。色の 差を 小さく して 窓の 列に 見せない
      for (let i = 0; i < 11; i++) growthRings(ctx, S, mU[i] + 0.004, mU[i + 1] - 0.004, fM + 0.015, PI / 2 + 0.06, ['#a07c44', '#b08c52', '#c4a264'], 'rgba(90,60,26,0.4)', sd++, { pw: 0.55, n: 12, up: -0.28 });
      // 板の さかい（ふかい こい ちゃの みぞ）
      const seamC = 'rgba(70,44,16,0.95)';
      const fs = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
      for (const f of [fV, -fV, fM]) S.seam(ctx, fs(30).map((t) => [0.02 + t * 0.96, f]), seamC, 1.1);
      for (const u of vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.01, 0], [u, fV]], seamC, 1.1);
      for (const u of cU.slice(1, -1)) S.seam(ctx, [[u, fV], [u - 0.02, fM]], seamC, 1.1);
      for (const u of mU.slice(1, -1)) S.seam(ctx, [[u, fM], [u, PI / 2 + 0.1]], seamC, 0.9);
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
// すじが 6〜10本 ほしの ように ひろがる（すじの 本数・太さ・むきは 板ごとに ちがう）。ふちの 板は くろに きいろの くさび。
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
// ほしの もよう 1まい: 板（u0〜u1・f0〜f1）の まんなか ちかくの きいろい てんから、板の ふちへ きいろい すじを rays 本。
// すじの むき・太さ・長さは 1本ずつ かえ、根もとは すこし 太く 先は ほそい（ほしの 光の ように）。
// 見えない むこうがわは シルエットの 上に おしつけて 描く（こうらの うらへ まわりこんだ 線が 手前に かさならない ように）
function starScute(ctx, S, u0, u1, f0, f1, rays, seed, yel, dim) {
  const r = seeded(seed);
  const cu = 0.5 + (r() - 0.5) * 0.12;
  const cf = 0.5 + (r() - 0.5) * 0.12;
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
    const t = Math.min(tx, ty) * 0.96;
    return [cu + dx * t, cf + dy * t];
  };
  const ph = r() * PI * 2;
  for (let i = 0; i < rays; i++) {
    const th = ph + (i / rays) * PI * 2 + (r() - 0.5) * (PI / rays) * 0.9;
    if (r() < 0.1) continue; // ところどころ すじが ない
    const [ex, ey] = hit(th);
    const len = 0.82 + r() * 0.18;
    // すじは ほそめで、根もとと 先の はばは あまり かえない（根もとを 太く すると まんなかが まるく つながって 手のひらの 形に 見えた）
    const w0 = 0.026 + r() * 0.018;
    const w1 = 0.022 + r() * 0.022;
    const nx = -Math.sin(th);
    const ny = Math.cos(th);
    const tip = [cu + (ex - cu) * len, cf + (ey - cf) * len];
    const wm = (w0 + w1) * 0.5;
    const pts = [
      [cu + nx * w0, cf + ny * w0], [cu + (tip[0] - cu) * 0.5 + nx * wm, cf + (tip[1] - cf) * 0.5 + ny * wm], [tip[0] + nx * w1, tip[1] + ny * w1],
      [tip[0] - nx * w1, tip[1] - ny * w1], [cu + (tip[0] - cu) * 0.5 - nx * wm, cf + (tip[1] - cf) * 0.5 - ny * wm], [cu - nx * w0, cf - ny * w0],
    ];
    // 光の あたる 面（上・前）へ のびる すじは あかるく、かげの 面の すじは すこし くらい きいろ
    const lit = -(Math.cos(th) + Math.sin(th)) / Math.SQRT2;
    shape(ctx, pts.map(([a, b]) => PP(a, b)), lit > 0.2 ? yel : lit > -0.3 ? dim[0] : dim[1], null);
  }
  // まんなかの きいろい てん（ふぞろいな まる）
  const ar = [];
  const ra = 0.09 + r() * 0.04;
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * PI * 2;
    const m = 1 + (r() - 0.5) * 0.35;
    ar.push(PP(cu + Math.cos(a) * ra * m, cf + Math.sin(a) * ra * m * 1.1));
  }
  shape(ctx, ar, yel, null);
}
const starTortoise = {
  group: 'tortoise', level: 2, similar: ['sulcataTortoise', 'galapagosTortoise'],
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
    const mU = Array.from({ length: 12 }, (_, i) => 0.02 + (0.96 * i) / 11);
    const sh = S.outline;
    shape(ctx, sh, lgrad(ctx, -20, -44, 30, 20, ['#3a2e1c', '#221a10', '#120e08']), null);
    within(ctx, sh, () => {
      // ほし（せなかの 板 5・よこの 板 4。すじの 本数・太さ・むきを 板ごとに かえる）
      let sd = 7210;
      const dim = ['#d8b03c', '#b48e2c'];
      for (let i = 0; i < 5; i++) starScute(ctx, S, vU[i] + 0.01, vU[i + 1] - 0.01, -fV + 0.03, fV - 0.03, 8 + (i % 3), sd++, yel, dim);
      for (let i = 0; i < 4; i++) starScute(ctx, S, cU[i] + 0.01, cU[i + 1] - 0.01, fV + 0.03, fM - 0.03, 9 + (i % 3), sd++, yel, dim);
      // ふちの 板: 下の ふちの 1点から 上へ ひらく きいろい くさび（V の 字に 2本 か 1本。はば・むき・長さを 板ごとに かえる。
      // 板ごとに 同じ くさびを ならべると ろうそくの 炎の 列に 見えた）
      const rr = seeded(7220);
      for (let i = 0; i < 11; i++) {
        const ua = mU[i];
        const ub = mU[i + 1];
        const du = ub - ua;
        const ob = ua + du * (0.35 + rr() * 0.3); // くさびの 根もと（下の ふち）
        const n = rr() < 0.6 ? 2 : rr() < 0.5 ? 3 : 1;
        for (let k = 0; k < n; k++) {
          const spread = n === 1 ? (rr() - 0.5) * 0.3 : (k / (n - 1) - 0.5) * (0.9 + rr() * 0.3);
          const tu = ob + du * spread;
          const top = fM + 0.02 + rr() * 0.07;
          const hw = du * (0.05 + rr() * 0.06);
          shape(ctx, [S.P(ob - du * 0.1, PI / 2), S.P(tu - hw, top), S.P(tu + hw, top), S.P(ob + du * 0.1, PI / 2)], k === 0 ? yel : '#dcb640', null);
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

// ---------- カミツキガメ（よこから・左むき・すこし 上から 見て、くびを のばして あるく） ----------
// 資料の 数字: こうら 20〜35cm（絵は 30cm）、くびと しっぽを いれた 長さは 60〜70cm。
// こうらは ひくく たいら（高さは 長さの 4ぶんの1 くらい）で、こい オリーブいろの ちゃいろ。おとなの 3本の すじ（キール）は ひくく かすか
// （ワニガメの ような とがった でっぱりは 描かない）。うしろの ふちは のこぎりの 歯の ように ぎざぎざ。
// おなかの こうらは 小さい（十字形）ので、あしの まわりに ざらざらの ひふが たくさん 見える。
// あたまは 大きいが まるい だえん（ワニガメより 小さく、三角に しない）。くちばしは とがるが かぎは ほんの すこし。目は 前 上を 見る。
// くびは ながく 太く（こうらの 半分 くらいまで のびる）、小さな いぼが ならぶ。
// しっぽは とても ながく（こうらと ほぼ 同じ 長さ）、根もとが 太く、上に のこぎりの 歯の ような 大きな とげの 列（きょうりゅうの とさかの よう）。
// あしは 太く、みずかきと するどい つめ。ひふは オリーブがかった はいいろっぽい ちゃいろ、下がわは きいろっぽい
const SNAPPING = (() => {
  const G = 23;
  const S = shellModel({
    x0: -40, L: 84, base: 3, Wm: 34, Hm: 15, uh: 0.45, p: 2.4, q: 1.6, e: 0.7, tilt: 22, frontLift: 1.4, rearLift: 1.2,
    keels: [{ f: 0, w: 0.1, h: 1.1 }, { f: 0.6, w: 0.1, h: 0.8 }, { f: -0.6, w: 0.1, h: 0.8 }],
  });
  const nearF = [[-26, 8, 8.2], [-34.6, 14, 6.8], [-38.6, 20.2, 5.4]];
  const farF = [[-20, 3, 7], [-16, 9.6, 5.6], [-18.6, 15.8, 4.4]];
  const nearH = [[24, 8, 9], [31, 14, 7.4], [35, 20.4, 5.8]];
  const farH = [[19, 3, 7.6], [15, 9.6, 6], [12.4, 16, 4.6]];
  // しっぽ（ながく、根もとが 太い。じめんへ ゆるく おりて、先は ほそい）
  const tail = [[32, 8], [46, 11], [60, 14.4], [74, 17.6], [87, 20], [97, 21]];
  const tailW = [13, 10.6, 8.4, 6.6, 5, 3.4, 1.8, 0.5];
  return {
    G, S, nearF, farF, nearH, farH, tail, tailW,
    skin: [
      { e: [0, 8, 34, 8] }, // こうらの 中の からだ
      // くび（ながく 太い。前へ すこし 上へ のばす）
      ...tailParts([[-30, 6], [-42, 2.4], [-54, -0.6], [-64, -2.4]], [17, 14.6, 13.4, 13], { n: 10, k0: 5, k1: 0.6 }),
      { e: [-74.4, -3.8, 10.4, 8.8, 0.02], k: 3.6 }, // あたま（大きく まるい だえん。くびより ふかい）
      // はなさき（みじかく とがるが かぎは ほんの すこし。上の くちばしの 先が 下の くちばしに すこし かぶさる）
      { p: [[-80, -11.4], [-85.6, -9.4], [-89.4, -5.6], [-90.8, -1.6], [-90.2, 2, 1], [-88.6, 1.4], [-87.6, 3.4], [-82.6, 5.6], [-76, 6]], k: 2.4 },
      { e: [-77, 2.6, 9.6, 4.8, 0.02], k: 2.6 }, // あご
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
  box: [-94, -24, 97, 26],
  draw(ctx) {
    const T = SNAPPING;
    const S = T.S;
    const edge = '#1a180e';
    const skin = '#6e6a4c';
    const farC = '#46432e';
    const nail = '#26220e';
    groundShadow(ctx, -62, 92, T.G + 0.2);
    // むこうの あしの ゆび（みずかき・するどい つめ）と あし
    webFoot(ctx, [-21, 17.6], 194, 6, 5, 56, farC, edge, { web: '#3a3826', w: 1.6, clawLen: 2.8, nail });
    webFoot(ctx, [9, 17.8], 190, 6, 4, 50, farC, edge, { web: '#3a3826', w: 1.7, clawLen: 2.6, nail });
    farFill(ctx, T.far, farC, edge, 2.6);
    // こうらの 下の ひふと 小さな おなかの こうら（きいろっぽい）
    const under = blob(T.under, { k: 3, step: 0.7 });
    shape(ctx, under, vgrad(ctx, 8, 20, ['#2a2818', '#5a5640', '#6e6a50']), null);
    within(ctx, under, () => {
      shape(ctx, [[-10, 17.4], [0, 18], [9, 17.8], [10, 19.4], [0, 20], [-9, 19.4]], 'rgba(150,140,96,0.55)', null);
      pebbles(ctx, under, 7301, { dens: 120, r: 0.5, light: 'rgba(220,214,170,0.18)', dark: 'rgba(20,18,10,0.26)' });
    });
    shape(ctx, under, null, edge, 0.5);
    // てまえの ゆび
    webFoot(ctx, [-44, 22.4], 190, 9.4, 5, 70, skin, edge, { web: '#7c7856', w: 2.3, clawLen: 3.8, nail, flat: 0.5 });
    webFoot(ctx, [41, 22.6], 352, 9.6, 4, 62, skin, edge, { web: '#7c7856', w: 2.4, clawLen: 3.6, nail, flat: 0.5 });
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
      const belly = [[-94, 3.4], [-84, 5.4], [-74, 6.8], [-64, 5.4], [-54, 6.4], [-42, 9.6], [-40, 26], [-94, 26]];
      shape(ctx, belly, 'rgba(206,190,130,0.85)', null);
      stroke(ctx, belly.slice(0, 6), 'rgba(80,74,44,0.4)', 1.6);
      shape(ctx, [[46, 15.4], [60, 18.6], [74, 21.2], [88, 22.6], [98, 22.4], [98, 26], [44, 26]], 'rgba(196,182,124,0.7)', null);
      // あたまの 上の まだら（こい オリーブ）と はなすじの 光
      blotches(ctx, body, 12, [1, 2.2], [0.8, 1.6], 'rgba(40,38,20,0.3)', 7303, (x, y) => x < -64 && x > -88 && y < 0);
      stroke(ctx, [[-88.4, -6.6], [-83, -10.4], [-76, -12]], 'rgba(230,226,190,0.3)', 1.2);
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
      const neck = resample([[-34, 4], [-44, 0.6], [-54, -2.4], [-62, -4]], 14);
      for (const [x, y] of neck) {
        for (const off of [-4.6, -1.2, 2.4]) {
          const rr = 0.4 + r() * 0.4;
          const cx = x + (r() - 0.5) * 2;
          const cy = y + off + (r() - 0.5) * 1.4;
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
    stroke(ctx, [[-89.6, 1.6], [-87.6, 2.6], [-83, 3.4], [-77, 3.6], [-71, 3.9], [-66.6, 4.6]], 'rgba(16,14,6,0.85)', 0.65);
    stroke(ctx, [[-90.2, -2.6], [-90.4, 0.4], [-89.6, 1.6]], 'rgba(230,224,190,0.35)', 0.6);
    disc(ctx, -87.6, -5.6, 0.55, '#14120a');
    mEye(ctx, -81.6, -7.2, 2.4, { iris: '#9a8a44', pupil: 'round', pr: 0.45, ring: 'rgba(16,14,6,0.9)' });
    stroke(ctx, [[-83.9, -9.5], [-81.6, -10.3], [-79.3, -9.7]], 'rgba(16,14,6,0.4)', 0.55);
    // こうら（ひくく たいら。こい オリーブいろの ちゃいろ。うしろの ふちは のこぎり）
    const fV = 0.38;
    const fM = 1.32;
    const vU = [0.04, 0.22, 0.4, 0.58, 0.77, 0.96];
    const cU = [0.06, 0.29, 0.51, 0.73, 0.94];
    const mU = Array.from({ length: 13 }, (_, i) => 0.02 + (0.96 * i) / 12);
    const sh = serratedOutline(S, mU, [[0.68, 1]], 6.4);
    shape(ctx, sh, lgrad(ctx, -20, -20, 20, 16, ['#5e5a3a', '#46422a', '#2c2a1a']), null);
    within(ctx, sh, () => {
      // 板の まんなかを すこし あかるく（なめらかな こうらの ふくらみ）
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
      // 板の さかい（かすか）と ひくい すじ（キール）
      const line = 'rgba(16,14,6,0.6)';
      const fs = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
      for (const f of [fV, -fV, fM]) S.seam(ctx, fs(30).map((t) => [0.03 + t * 0.94, f]), line, 0.7);
      for (const u of vU.slice(1, -1)) S.seam(ctx, [[u, -fV], [u + 0.01, 0], [u, fV]], line, 0.7);
      for (const u of cU.slice(1, -1)) {
        S.seam(ctx, [[u, fV], [u - 0.02, fM]], line, 0.7);
        S.seam(ctx, [[u, -fV], [u - 0.02, -fM]], line, 0.7);
      }
      for (const u of mU.slice(1, -1)) S.seam(ctx, [[u, fM], [u, PI / 2 + 0.1]], line, 0.6);
      for (const fk of [0, 0.6, -0.6]) {
        S.seam(ctx, fs(24).map((t) => [0.08 + t * 0.84, fk - 0.03]), 'rgba(170,160,110,0.22)', 0.9);
      }
    });
    volume(ctx, sh, { dark: 0.24, wide: 5, light: 0.12 });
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

// ---------- マタマタ（よこから・左むき・こうらは すこし 上から 見て、川の そこを はう） ----------
// 資料の 数字: こうら 30〜45cm（絵は 38cm）。あたまと くびを あわせると こうらと ほぼ 同じ 長さ（絵は こうら 92 に くび 40・あたま 27・はな 6）。
// あたまは とても ひらたい（上から 見ると はばの ひろい 三角＝かれはの 形）。よこから 見ると ひくい くさびで、うしろの 高さは
// くびより ひくい（あたま 14.5・くび 19）。上の 線と 下の 線は まっすぐ 先へ すぼまり、先は にぶく 切れる。
// 先から ストローの ような はな（シュノーケル）が みじかく つきでる（あたまの 長さの 5ぶんの1。肉の 色の つつで、先に はなの あな）。
// 目は とても 小さく、あたまの 前の ほう。口は あたまの うしろの はしまで ひろい 1本の 線。
// ひだは あたまの 下の ふち（あごの ふち）と くびの よこに、大きな まるい 肉の ひだを すこし。あごの 下に みじかい ひげ 3本。
// あたまの 上は なめらか（はの すじの ような 線は 描かない。かれはに 見えるのは 形と くすんだ ちゃいろ だけ）。
// くびは ながく とても 太く、上の りんかくと よこに こぶが ならぶ（でこぼこ なのは くびの ほう）。
// こうらは ひらたく 四角っぽく、ざらざら。せなかに こぶの すじが 3本（板 1まいに こぶ 1つ。ワニガメの とがった でっぱりより ひくく まるい）、
// うしろの ふちは すこし ぎざぎざ。色は くすんだ ちゃいろ〜さびいろ。あしは みじかく みずかき、しっぽは 小さい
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
  const nearH = [[60, 9, 6.2], [66, 14.4, 5], [69.6, 19.6, 3.8]];
  const farH = [[54, 4, 5.2], [50, 10, 4.2], [48, 15.6, 3.2]];
  // くび（ながく とても 太い。まっすぐ 前へ ひくく のばす）
  const neck = [[-8, 6], [-26, 5.2], [-44, 4.6], [-58, 4.4]];
  const neckW = [21, 20.2, 19.6, 19];
  // あたま（ひくい くさび）: 上の 線（うしろ → 先）と 下の 線（先 → うしろ）
  // （すこし 上から 見るので、ひらたい あたまの 上の 面が 三角に 見え、その 下に うすい よこの 面。あたまの うしろの 高さは 14.5 で、
  // 太い くび（19）より ひくい。のどの ところで くびが あたまより 下へ ふくらむ）
  const headTop = [[-58, -5], [-64, -3.8], [-70, -2.4], [-76, -1], [-80.6, 0.1], [-83.4, 0.9]];
  const headBot = [[-83.8, 6], [-80, 6.8], [-74, 7.9], [-68, 8.8], [-62, 9.5]];
  // 上の 面の てまえの ふち（上の 面と よこの 面の さかい。線は 引かず、色の ちがいだけ）
  const plateEdge = [[-84, 3.4], [-78, 3.7], [-70, 4.1], [-62, 4.5], [-57, 4.7]];
  // くびの 上の りんかくの こぶ（x、大きさ）。間・大きさは ふぞろい
  const knobs = [[-51, 1.5], [-44.4, 1.9], [-37.6, 1.3], [-30.6, 2], [-23, 1.5], [-15.6, 1.8]];
  const nTop = (x) => {
    const t = (x + 8) / -50;
    const c = 6 + (4.4 - 6) * t;
    const w = 21 + (19 - 21) * t;
    return [c - w / 2, c + w / 2];
  };
  return {
    G, S, vU, cU, mU, nearF, farF, nearH, farH, neck, headTop, headBot, plateEdge,
    skin: [
      { e: [26, 7, 40, 7] }, // こうらの 中の からだ
      ...tailParts(neck, neckW, { n: 12, k0: 5, k1: 0.6 }),
      // あたま（ひくい くさび。うしろは くびに ひとつづき）
      { p: [...headTop, [-84.4, 2], [-84.6, 4.6], ...headBot, [-56, 10.2], [-52, 12], [-52, -5]], k: 2 },
      // はなの ストロー（みじかい 肉の つつ。あたまの 長さの 5ぶんの1。すこし 上むきで、先が すこし ふくらむ）
      ...chain([[-83, 3.3, 1.6], [-86.2, 2.8, 1.35], [-89.2, 2.4, 1.5]], 0.7),
      // あごの ふちの まるい ひだ（はばが ひろく みじかい。うしろほど 大きい。いちばん うしろは あたまの かどの 大きな ひだ）
      lobe(-78.4, 7.1, 96, 2.2, 2, -0.2, 7451),
      lobe(-71.6, 8.3, 90, 2.6, 2.4, 0.3, 7452),
      lobe(-64.8, 9.2, 86, 2.9, 2.8, -0.3, 7453),
      lobe(-58.8, 10.2, 72, 3.6, 3.8, 1, 7454),
      // あたまの うしろの かどの むこうがわの ひだ（くびとの さかいが わかる ように、上へ すこし のぞく）
      lobe(-58.6, -4.8, 258, 2.6, 2.4, 0.8, 7458),
      // くびの よこの ひだ（くびの 下の ふちから たれる。間・大きさは ふぞろい）
      lobe(-47.4, nTop(-47.4)[1] - 0.4, 92, 3, 2.8, 0.4, 7455),
      lobe(-36.6, nTop(-36.6)[1] - 0.3, 86, 2.6, 2.4, -0.3, 7456),
      lobe(-26, nTop(-26)[1] - 0.2, 94, 2.2, 2, 0.5, 7457),
      // あごの 下の みじかい ひげ（2本。まっすぐ 下へ たれる）
      ...chain([[-81, 6.2, 0.8], [-81.2, 7.9, 0.55], [-81, 9.1, 0.4]], 0.4),
      ...chain([[-75.4, 7.2, 0.8], [-75.3, 9, 0.55], [-75, 10.2, 0.4]], 0.4),
      // くびの 上の りんかくの こぶ
      ...knobs.map(([x, s]) => ({ e: [x, nTop(x)[0] + s * 0.35, s * 1.25, s, 0], k: 0.7 })),
      ...chain(nearF, 2.6),
      { e: [-17, 21, 3.8, 1.8, 0], k: 1.8 },
      ...chain(nearH, 3),
      { e: [70.4, 21.2, 4.2, 1.8, 0], k: 1.8 },
      ...tailParts([[72, 11], [78, 14], [82.4, 16.6]], [5.4, 3.4, 1], { n: 6, k0: 2.6, k1: 0.4 }), // しっぽ（小さい）
    ],
    far: [...chain(farF, 2.2), { e: [3, 17, 3.2, 1.6, 0], k: 1.6 }, ...chain(farH, 2.4), { e: [46.6, 17.2, 3.4, 1.6, 0], k: 1.6 }],
  };
})();
const matamata = {
  group: 'chelid', level: 3, similar: ['alligatorSnappingTurtle', 'snappingTurtle'],
  box: [-91, -24, 88, 24],
  draw(ctx) {
    const T = MATA;
    const S = T.S;
    const edge = '#2a1c10';
    const skin = '#8a6c48';
    const farC = '#5a4630';
    const nail = '#3a2a18';
    groundShadow(ctx, -70, 84, T.G - 0.6);
    // むこうの あし（みじかい。みずかき）
    webFoot(ctx, [3.4, 17], 196, 4.4, 5, 60, farC, edge, { web: '#4a3a26', w: 1.2, clawLen: 1.6, nail });
    webFoot(ctx, [45, 17.2], 190, 4.6, 5, 56, farC, edge, { web: '#4a3a26', w: 1.3, clawLen: 1.6, nail });
    farFill(ctx, T.far, farC, edge, 2.2);
    webFoot(ctx, [-19.4, 21.4], 192, 6, 5, 66, skin, edge, { web: '#9a7c56', w: 1.5, clawLen: 2, nail, flat: 0.5 });
    webFoot(ctx, [72.6, 21.6], 352, 6.2, 5, 60, skin, edge, { web: '#9a7c56', w: 1.6, clawLen: 2, nail, flat: 0.5 });
    // ひふ（あたま・くび・ひだ・あし・しっぽ を ひとつづきに）
    const body = blob(T.skin, { k: 3, step: 0.5 });
    shape(ctx, body, vgrad(ctx, -8, 20, ['#9c7e56', skin, '#76593a', '#6a5236']), null);
    within(ctx, body, () => {
      // あたまの 上の 面（ひらたい。かれはの ような くすんだ あかるい ちゃいろ。線は 入れず、色の 面だけ。うしろは くびへ ぼかす）
      const top = [...T.headTop, [-85, 1], ...T.plateEdge, [-55, 4.7], [-55, -7]];
      shape(ctx, top, lgrad(ctx, -86, 0, -55, 0, ['rgba(200,170,120,0.62)', 'rgba(190,158,108,0.55)', 'rgba(180,148,100,0.35)', 'rgba(170,140,96,0)']), null);
      // あたまの よこの 面の 下と のどは くらい（ひらたい あたまの あつみ）
      shape(ctx, [...T.plateEdge.map(([x, y]) => [x, y + 0.6]), [-52, 6], [-46, 14.4], [-46, 24], [-88, 24], [-88, 4]], 'rgba(60,42,24,0.26)', null);
      shape(ctx, [[-88, 7.4], [-80, 8.4], [-70, 10], [-60, 12.2], [-46, 14.6], [-46, 24], [-88, 24]], 'rgba(50,34,18,0.2)', null);
      // まだら（くすんだ ちゃいろ。ふぞろいに。あたまの 上は すくなめ）
      blotches(ctx, body, 18, [1, 2.4], [0.7, 1.5], 'rgba(50,34,16,0.26)', 7401, (x, y) => x < -8 && x > -52);
      blotches(ctx, body, 6, [1.2, 2.6], [0.8, 1.4], 'rgba(60,40,20,0.18)', 7409, (x, y) => x <= -52 && y > 1);
      blotches(ctx, body, 12, [1, 2.2], [0.7, 1.4], 'rgba(200,170,120,0.2)', 7402, (x) => x < -8 && x > -52);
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
    // ひろい 口（はなの 下から あたまの うしろの かどまで 1本の 線。うしろで すこし 下がる）
    stroke(ctx, [[-84, 4.8], [-79, 5.4], [-72, 6.3], [-65, 7.1], [-60.4, 7.7], [-58.6, 8.6]], 'rgba(30,18,8,0.8)', 0.65);
    // はなの ストローの 先の あいた あな と 小さな 目（あたまの 前の ほう）
    oval(ctx, -90.1, 2.4, 0.5, 0.95, '#1a1008', 'rgba(90,64,36,0.6)', 0.3);
    disc(ctx, -76.6, 2.2, 0.95, '#1a1008', 'rgba(120,90,50,0.6)', 0.3);
    disc(ctx, -76.9, 1.9, 0.27, 'rgba(255,255,255,0.7)');
    // こうら（ひらたく 四角っぽく でこぼこ。くすんだ さびいろの ちゃ。うしろの ふちは すこし ぎざぎざ）
    const fV = 0.4;
    const fM = 1.34;
    const { vU, cU, mU } = T;
    const sh = serratedOutline(S, mU, [[0.6, 1]], 4);
    shape(ctx, sh, lgrad(ctx, 0, -20, 40, 16, ['#7a5c3a', '#5e4630', '#3e2e1e']), null);
    within(ctx, sh, () => {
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
      // こぶ（板 1まいに 1つ）: 形は shellModel の keels で もりあげて あるので、こぶの 左上に ぼかした 光、右下に かげを のせる。
      // こぶの まわりに 年輪の ような うすい わを 1〜2本（ざらざらの 板に 見せる）。大きさは 1つずつ かえる
      const kr = seeded(7408);
      for (const [fk, us, s0] of [[-0.72, cU, 0.9], [0, vU, 1], [0.72, cU, 0.9], [1.22, mU, 0.45]]) {
        for (let i = 0; i < us.length - 1; i++) {
          const u = (us[i] + us[i + 1]) / 2;
          if (!S.vis(u, fk - 0.12)) continue;
          const c = S.P(u, fk);
          const rad = (3.4 + kr() * 1.2) * s0;
          ctx.fillStyle = rgrad(ctx, c[0] + 1.2 * s0, c[1] + 1.8 * s0, rad * 1.3, ['rgba(20,12,6,0.42)', 'rgba(20,12,6,0)']);
          ctx.fillRect(c[0] - rad * 1.2, c[1] - rad, rad * 2.8, rad * 2.8);
          ctx.fillStyle = rgrad(ctx, c[0] - 0.8 * s0, c[1] - 0.6 * s0, rad * 0.9, ['rgba(220,184,132,0.6)', 'rgba(214,176,124,0.2)', 'rgba(214,176,124,0)']);
          ctx.fillRect(c[0] - rad * 1.2, c[1] - rad * 1.2, rad * 2.4, rad * 2.4);
          if (s0 > 0.5) {
            // こぶの まわりの うすい わ 1本（ふぞろいに。こい わを かさねると まとの 形に 見えた）
            const ring = [];
            const k = 1.35 + kr() * 0.25;
            for (let j = 0; j < 12; j++) {
              const a = (j / 12) * PI * 2;
              ring.push([c[0] + 0.4 + Math.cos(a) * rad * k * (1 + (kr() - 0.5) * 0.22), c[1] + 0.3 + Math.sin(a) * rad * k * 0.55 * (1 + (kr() - 0.5) * 0.22)]);
            }
            shape(ctx, ring, null, 'rgba(30,18,8,0.16)', 0.45);
          }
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
// くちは 中くらいの 長さで 先は まるい（アリゲーターより すこし ほそい）。目の 前に、左右の 目を つなぐ よこむきの ほねの もりあがり
// （めがねの つる の よう。名前の もと）。よこから 見ると 目の 前の 小さな こぶと して あたまの りんかくに 出る。
// 目は 大きく もりあがり、まぶたに しわ、こうさいは みどりがかった 色。口を とじると 上の 歯が すこし 見え、下の 歯は かくれる（アリゲーターの なかま）。
// 色は オリーブ〜きいろっぽい はいいろがかった ちゃいろに、せなかと しっぽに こい ちゃ〜くろの よこじま（しっぽで はっきり）。おなかは うすい クリーム色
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
      { e: [-70, -3, 8.6, 6, -0.06] }, // あたまの うしろ
      { c: [-90.4, -0.6, 4.2, -72, -3, 6], k: 3 }, // くち（中くらいの 長さ。アリゲーターより すこし ほそい）
      { e: [-92.2, -0.2, 3.6, 4.4, 0], k: 2.2 }, // はなさき（まるい）
      { e: [-92.4, -3.4, 3, 2.2, 0], k: 1.6 }, // はなの あなの もりあがり
      { c: [-90, 2.4, 2.4, -64, 2.8, 4.8], k: 2.2 }, // 下の あご（上の あごの ふちの 下に かくれる）
      // めがねの でっぱり（目の 前の よこむきの もりあがり）と 大きく もりあがった 目。むこうの 目の もりあがりも すこし のぞく
      { e: [-77.6, -7.6, 3, 3, 0], k: 0.8 },
      { e: [-70.8, -9.6, 3.6, 3.4, 0], k: 1 },
      { e: [-67.4, -10.8, 2.8, 2, 0], k: 1.6 },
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
  box: [-97, -15, 98, 24],
  draw(ctx) {
    const A = CAIMAN;
    const edge = '#1e1e10';
    const olive = '#76724a';
    const farC = '#4a4830';
    const nail = '#22220e';
    const band = 'rgba(40,34,16,0.55)';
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
    shape(ctx, body, vgrad(ctx, -12, 19, ['#625e3a', olive, '#8e885a', '#a49c6a']), null);
    within(ctx, body, () => {
      // おなか・あごの 下の うすい クリーム色
      const belly = [[-96, 3.6], [-84, 4.4], [-70, 5.6], [-58, 7.8], [-44, 9.4], [-26, 9.8], [-12, 9.4], [4, 8.2], [24, 9.8], [44, 11.8], [64, 12.8], [84, 12.8], [98, 12], [98, 21], [-98, 21]];
      shape(ctx, belly, '#ddd4b0', null);
      shape(ctx, belly, null, 'rgba(90,86,56,0.45)', 2);
      for (let x = -62; x < 90; x += 2.6) stroke(ctx, [[x, 8.4], [x + 0.3, 19]], 'rgba(120,112,80,0.35)', 0.35, false);
      for (const part of [[...chain(A.nearF, 3), { e: [-57.6, 18.8, 3.6, 1.7, 0], k: 2 }], [...chain(A.nearH, 3.2), { e: [-11.6, 19, 4.2, 1.7, 0], k: 2 }]]) {
        shape(ctx, blob(part, { k: 3, step: 0.6 }), vgrad(ctx, 2, 21, ['#6e6a44', '#7c7850']), null);
      }
      // こい よこじま（せなかは うすく、しっぽは はっきり。はば・間・かたむきを ふぞろいに。下は ぼやける）
      const r = seeded(7603);
      for (let x = -44 + r() * 4; x < 93; x += 6.6 + r() * 4.6) {
        const w = 2 + r() * 2.6 + (x > 0 ? 1 : 0);
        const y0 = x < -8 ? -9.6 : -8.6 + (x + 8) * 0.085;
        const y1 = x < -8 ? 0 + r() * 3 : y0 + 9 + r() * 4;
        const lean = (r() - 0.5) * 3;
        const a = x < -6 ? 0.22 + r() * 0.1 : 0.5 + r() * 0.15;
        shape(ctx, [[x, y0 - 3], [x + w, y0 - 3], [x + w * 0.8 + lean + (r() - 0.5), y1], [x + w * 0.4 + lean, y1 + 1], [x + lean - 0.6, y1 - r() * 2]], band.replace('0.55)', `${a.toFixed(2)})`), null);
      }
      // あごの よこの こい まだら（カイマンに よく ある）
      blotches(ctx, body, 6, [0.8, 1.6], [0.6, 1.1], 'rgba(40,34,16,0.4)', 7604, (x, y) => x < -64 && y > -1 && y < 4);
      const yAt = (x, f) => {
        const top = x < -8 ? -8.4 + Math.abs(x + 30) * 0.06 : -7.6 + (x + 8) * 0.09;
        const bot = x < -8 ? 9.2 : 9.2 + (x + 8) * 0.04;
        return top + (bot - top) * f;
      };
      flankScales(ctx, yAt, [0.3, 0.45, 0.6, 0.75, 0.9], -46, 92, 7605, { shineC: 'rgba(230,226,190,0.12)' });
      sprinkle(ctx, [[-98, -8], [-60, -12], [-58, 6], [-98, 6]], 80, 0.32, 'rgba(0,0,0,0.3)', 7606);
      // 上の あごの ふちが 下の あごに かぶさる かげ
      stroke(ctx, [[-94.6, 2.6], [-90, 3], [-84, 3.4], [-78, 3.8], [-71, 4.2]], 'rgba(0,0,0,0.34)', 1.4);
    });
    pebbles(ctx, body, 7607, { dens: 80, r: 0.45, light: 'rgba(230,226,190,0.14)', dark: 'rgba(0,0,0,0.24)' });
    volume(ctx, body, { dark: 0.16, wide: 3, light: 0.08 });
    for (const kl of C.near.keels) stroke(ctx, kl, 'rgba(230,226,190,0.22)', 0.5);
    shape(ctx, body, null, edge, 0.55);
    // めがねの でっぱり: 目の 前を まわって 左右の 目を つなぐ ほねの もりあがり（上に 光・下に かげ。りんかくの こぶに かさねる）
    within(ctx, body, () => {
      // （小さな 絵でも わかる ように、でっぱりの 上の 面を あかるい 帯に して、下に こい かげを つける）
      stroke(ctx, [[-80.6, -6.4], [-79, -7.2], [-76.6, -7.6], [-74.2, -7]], 'rgba(0,0,0,0.24)', 1.1);
      shape(ctx, bandShape([[-80.6, -8], [-78.4, -10], [-75.6, -10.6], [-72.4, -12.2], [-69, -13.4]], [1.2, 2, 2, 1.6, 0.8], { n: 16 }), 'rgba(226,220,176,0.62)', null);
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
    const lip = [[-95.2, 1.8], [-92.6, 2.4], [-88.6, 2.2], [-84.6, 2.6], [-80, 3], [-75, 3.2], [-70, 3.4], [-65.6, 3.8]];
    for (const [x, y, l] of [[-91.8, 2.4, 1], [-87.2, 2.2, 0.8], [-84, 2.6, 1.1], [-78.6, 3, 0.75], [-73.2, 3.2, 0.8]]) {
      shape(ctx, [[x - 0.5, y - 0.2, 1], [x, y + l, 1], [x + 0.5, y - 0.2, 1]], '#eee8d2', 'rgba(40,38,30,0.6)', 0.2);
    }
    stroke(ctx, lip, '#0e0e08', 0.7);
    // はなの あな・目（大きく もりあがり、まぶたに しわ。こうさいは みどりがかった きいろ、たてに ほそい ひとみ）
    oval(ctx, -93, -4.8, 0.9, 0.5, '#0a0a04', null);
    mEye(ctx, -70.8, -9.4, 2.3, { iris: '#a8a84a', pupil: 'slit', pr: 0.55, ring: 'rgba(10,10,4,0.9)' });
    stroke(ctx, [[-73.2, -11.8], [-70.8, -12.9], [-68.4, -11.9]], 'rgba(10,10,4,0.4)', 0.6);
    stroke(ctx, [[-72.8, -7], [-70.8, -6.4], [-68.8, -6.9]], 'rgba(10,10,4,0.3)', 0.45);
  },
};

// ---------- シュレーゲルアオガエル（よこから・左むき・すわる） ----------
// 資料の 数字: 3〜5.5cm（絵は 5cm くらいの メス）。ニホンアマガエルより すこし 大きく ほっそり、はなさきが すこし 長い。
// せなかは あかるい 葉っぱの みどりで なめらか。みどりは 目の まわり・こまくの あたりまで かおじゅう つづき、
// 目を とおる こい おびは ない（おびは ニホンアマガエルの しるし）。こうさいは あざやかな きいろ（レモン〜きんいろ）に よこに 長い くろい ひとみ。
// のど・おなかは しろ。ゆびさきに まるい きゅうばん、うしろ足に ほどほどの みずかき
const SCHLEGEL = {
  body: [
    // どう（ほっそり ながく、アマガエルより ねて いる。せなかの 線は ひくく なだらか）
    { e: [0, 15.4, 40, 14.6, 0.24] },
    { e: [24, 28.6, 11.6, 11], k: 7 }, // おしり（アマガエルより 小さく まるみが よわい）
    { e: [-34.6, 1.4, 16.6, 11.2, 0.12], k: 10 }, // あたま（からだに くらべて アマガエルより 小さい）
    { p: [[-44, -8.4], [-54, -5.4], [-61, -0.4], [-59.8, 4.2], [-50, 8.2], [-37, 9.4]], k: 6 }, // はなさき（アマガエルより 長く とがる）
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
  group: 'rhacophorid', level: 2, similar: ['japaneseTreeFrog', 'whitesTreeFrog'],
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
      shape(ctx, [[-62, 3.8], [-51, 7.8], [-39, 9.4], [-29, 12], [-15, 25], [0, 34.6], [16, 41], [42, 44], [42, 52], [-64, 52]], 'rgba(248,248,236,0.96)', null);
      stroke(ctx, [[-29, 13.6], [-15, 26], [0, 35.6], [16, 42]], 'rgba(150,160,120,0.3)', 3);
      // まえあしは みどり
      stroke(ctx, [[-23.4, 21], [-19.4, 30], [-24.6, 39.6], [-28, 41.6]], '#6cba3e', 5.6);
      stroke(ctx, [[-21, 23], [-17, 30], [-22.8, 38.8]], 'rgba(20,70,10,0.28)', 1.5);
      stroke(ctx, [[-25.6, 23], [-21.6, 29.6], [-26.8, 38.2]], 'rgba(240,255,210,0.3)', 1.1);
      // うわくちびるの ふちだけ すこし あかるい みどり（かおは みどり いっしょく。こい おびは 描かない）
      stroke(ctx, [[-59.4, 2.6], [-51, 6.2], [-40, 7.8], [-31, 7.6]], 'rgba(200,236,150,0.45)', 1.4);
      // 口の 線（はなさきから こまくの 下まで まっすぐ とじる）と はなすじの 光
      stroke(ctx, [[-59.8, 3.4], [-51, 7.2], [-40, 8.8], [-30, 8.6], [-24.4, 8.4]], 'rgba(24,50,14,0.8)', 0.6);
      stroke(ctx, [[-55, -5], [-49, -8.8], [-43, -11]], 'rgba(245,255,220,0.38)', 1.2);
      // せなかの つや（なめらかな はだ）
      stroke(ctx, [[-24, -5.6], [-8, -1.6], [8, 5], [20, 14]], 'rgba(240,255,210,0.32)', 2.6);
    });
    volume(ctx, body, { dark: 0.16, wide: 3.4, light: 0.1 });
    shape(ctx, body, null, edge, 0.6);
    // こまく（からだと 同じ みどりで、ふちが うすく 見える だけ。こげちゃに しない）
    disc(ctx, -26, -1, 2.2, 'rgba(96,170,58,0.9)', 'rgba(40,100,24,0.5)', 0.35);
    // 目（上に もりあがる。こうさいは あざやかな きいろ、ひとみは よこに 長い。まわりも みどり）
    mEye(ctx, -36, -9.6, 4.3, { iris: '#f2d424', pupil: 'bar', pr: 0.5, ring: 'rgba(30,50,14,0.9)' });
    stroke(ctx, [[-41.2, -11], [-38.6, -14.4], [-33.6, -14.4], [-31, -11.6]], 'rgba(24,60,14,0.75)', 0.55);
    disc(ctx, -57.6, -2.2, 0.6, '#14300a'); // はなの あな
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
// こまくの すぐ うしろで「く」の 字に 下へ まがってから、まっすぐ うしろ（こし）へ のびる（ここが ニホンアカガエルとの ちがい）。
// うしろあしは ながく、こい ちゃいろの よこじま。うしろ足に みずかき。おなかは しろっぽい
const BROWN = {
  body: [
    { e: [-2, 12.6, 42, 15.4, 0.32] }, // どう（ほっそり）
    { e: [26, 28.4, 12, 11.4], k: 7 }, // おしり
    { e: [-38, -3, 18.4, 11.4, 0.22], k: 10 }, // あたま
    { p: [[-46, -12.6], [-57, -8.8], [-64.6, -3.2], [-63.4, 1], [-54, 4.6], [-40, 5.6]], k: 6 }, // はなさき（とがる）
    { e: [-38.8, -13.2, 6, 5.2], k: 3 }, // 目の もりあがり
    ...chain([[-27, 14, 5.4], [-22, 28, 3.8], [-28, 39.6, 2.8], [-32, 41.8, 2.4]], 3), // 手前の まえあし（ほそい）
  ],
  leg: [
    ...chain([[26, 26, 8.8], [10, 21, 7.2], [-4, 19.4, 5.2]], 4), // もも（ながい）
    ...chain([[-4, 19.4, 5], [16, 31, 4.3], [36.6, 38.4, 3.5]], 3), // すね（ながい）
    ...chain([[36.6, 39.2, 3.1], [15, 41.6, 2.5], [-6, 42.2, 1.9]], 2.5), // 足（ながい）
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
    // むこうの まえあしと ゆび（ほそく、さきは まるい。きゅうばんは ない）
    digits(ctx, [-22, 42.2], [[-28, 43], [-25.6, 44], [-22, 44.2], [-19, 43.4]], { w: 1.1, fill: '#86502e', edge, bend: 0.05 });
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
      shape(ctx, [[-64, 2.4], [-54, 6.2], [-42, 7.8], [-31, 10], [-17, 24], [0, 33], [18, 41], [48, 45], [48, 52], [-66, 52]], 'rgba(246,238,222,0.96)', null);
      stroke(ctx, [[-31, 11.4], [-17, 25], [0, 34], [18, 42]], 'rgba(160,130,100,0.3)', 3);
      // まえあし（ちゃいろ。うすい しま）
      shape(ctx, bandOf([[-26.6, 15], [-22, 28], [-28, 39.6], [-32, 41.8]], [8.4, 8, 6.2, 5.2], 24), '#b06a42', null);
      stroke(ctx, [[-23.6, 20], [-19.4, 28], [-25.4, 38.4]], 'rgba(60,28,12,0.3)', 1.4);
      stroke(ctx, [[-28, 20], [-24, 28], [-30, 38]], 'rgba(255,230,200,0.25)', 1.1);
      crossBands(ctx, bandOf([[-26.6, 15], [-22, 28], [-28, 39.6], [-32, 41.8]], [8.4, 8, 6.2, 5.2], 24), [[[-25, 19], [-22, 29], [0.35, 0.95], 2, 4, 3.4]], 'rgba(70,34,16,0.55)', 7802);
      // 目の うしろの こげちゃの 三角の もよう（目の うしろから こまくを つつんで かたの 前まで。下の ふちは うわくちびるの すじ）
      const mask = [[-35, -9.4], [-29, -7.8], [-23, -6.6], [-19.8, -5.6], [-17.2, -2.8], [-14.2, 1.2, 1], [-19, 3.4], [-26, 4.1], [-32, 3.9], [-36.6, 1.6], [-37.6, -3.6]];
      shape(ctx, mask, lgrad(ctx, -36, -6, -16, 0, ['rgba(74,38,20,0.96)', 'rgba(64,32,16,0.96)', 'rgba(74,40,22,0.9)']), null);
      // うわくちびるの うすい 色の すじ（はなさきから もようの 下を とおって かたへ）
      const lipL = bandOf([[-63, 0.4], [-56, 3.2], [-46, 4.8], [-36, 5], [-26, 5.2], [-17, 4.6], [-12, 5.6]], [0.8, 1.6, 2, 2.2, 2.2, 1.8, 0.6], 30);
      shape(ctx, lipL, 'rgba(240,222,186,0.92)', null);
      // 口の 線（うわくちびるの すじの 下）と はなすじの 光
      stroke(ctx, [[-64, 1.2], [-56, 4.6], [-46, 6.2], [-36, 6.6], [-28, 6.6]], 'rgba(50,24,10,0.85)', 0.6);
      stroke(ctx, [[-59, -6.6], [-52, -10.6], [-45, -13.2]], 'rgba(255,236,210,0.35)', 1.3);
      // 目の 前の こい すじ（はなさきから 目へ。うすく）
      stroke(ctx, [[-61, -3.6], [-54, -6.6], [-45, -9.6]], 'rgba(70,34,16,0.4)', 1.2);
    });
    within(ctx, body, () => sprinkle(ctx, [[-30, -16], [-10, -10], [14, 2], [36, 22], [20, 24], [0, 14], [-20, 4]], 40, 0.35, 'rgba(70,34,16,0.25)', 7803));
    volume(ctx, body, { dark: 0.16, wide: 3.6, light: 0.1 });
    shape(ctx, body, null, edge, 0.6);
    // まえあしの ゆび（4本。ほそく、さきは まるい）
    digits(ctx, [-32, 42.2], [[-39.4, 42.8], [-37, 44], [-33.4, 44.4], [-30, 43.6]], { w: 1.2, fill: '#b06a42', edge, bend: 0.05 });
    // こまく（もようの 中。目より 小さい まるで、ふちが うすく 見える）
    disc(ctx, -24.8, -1.4, 2.5, 'rgba(92,50,28,0.95)', 'rgba(150,100,70,0.6)', 0.4);
    disc(ctx, -25.6, -2.2, 0.8, 'rgba(200,150,110,0.3)');
    // 背側線（あかるい ちゃいろの もりあがった すじ）: 目の うしろ → こまくの 上 → こまくの すぐ うしろで「く」の 字に 下へ まがる → まっすぐ こしへ。
    // もりあがりは 下に かげ・上に 光
    // （せなかの りんかくより 3〜5 下の わきに 引く。りんかくに かさねると すじが 見えなかった）
    const ridge = [[-33.6, -11], [-28.6, -9], [-23.4, -7.8], [-19.6, -6.8, 1], [-16.6, -3], [-8, -0.8], [4, 1.6], [16, 5.2], [26, 10]];
    within(ctx, body, () => {
      stroke(ctx, ridge.map(([x, y]) => [x + 0.3, y + 1.1]), 'rgba(60,28,12,0.45)', 1.8);
      stroke(ctx, ridge, '#dca27a', 1.7);
      stroke(ctx, ridge.map(([x, y]) => [x - 0.1, y - 0.45]), 'rgba(255,240,220,0.55)', 0.6);
    });
    // 目（上に もりあがる。こうさいは きんいろっぽい ちゃいろ、ひとみは よこに 長い）
    mEye(ctx, -38.8, -13, 4, { iris: '#c89a4a', pupil: 'bar', pr: 0.55, ring: 'rgba(40,20,8,0.9)' });
    stroke(ctx, [[-44, -14.4], [-41.2, -17.8], [-36.4, -17.8], [-33.6, -14.8]], 'rgba(60,28,12,0.75)', 0.55);
    disc(ctx, -61, -4.6, 0.6, '#2a1408'); // はなの あな
    // 足（すこし ひらいて みずかきを 見せる）: ゆびは 5本、みずかきは ゆびの なかほどまで
    const foot = [-6, 42.4];
    shape(ctx, [foot, [-17, 40.4], [-22.6, 41.4], [-19, 43], [-23.6, 44.4], [-15.6, 44.8], [-6, 44.2]], 'rgba(150,92,60,0.75)', 'rgba(70,34,16,0.6)', 0.35);
    digits(ctx, foot, [[-23.6, 41], [-25.6, 43.2], [-24, 45], [-19, 45.4], [-14.6, 44.8]], { w: 1.05, fill: '#b06a42', edge, bend: 0.03 });
    // たたんだ うしろあし（ながい。こい ちゃの よこじま）
    const lg = blob(BROWN.leg);
    shape(ctx, lg, lgrad(ctx, 26, 14, 0, 44, ['#c47e50', '#b06a42', '#8a4e2e']), null);
    // もも と すねの さかいの しわ（ウシガエルと 同じ 作り）。しまは それぞれの 中だけに 描く
    const crease = [[-7.6, 24.4], [-1, 25.2], [8, 27.4], [17, 30.8], [26, 33.6], [36, 36]];
    const above = [[-14, 6], [52, 6], [52, 36.6], ...crease.slice().reverse(), [-14, 19]];
    const below = [[-14, 19], ...crease, [52, 36.6], [52, 50], [-14, 50]];
    within(ctx, lg, () => {
      crossBands(ctx, above, [[[26, 26], [-4, 19.4], [0.14, 0.38, 0.62, 0.84], 3.8, 8.8, 5.4]], 'rgba(70,32,14,0.78)', 7804); // もも
      crossBands(ctx, below, [
        [[0, 24.4], [36.6, 39.4], [0.18, 0.4, 0.62, 0.84], 2.7, 5, 3.8], // すね
        [[35, 40], [-4, 42.2], [0.22, 0.5, 0.78], 2.3, 3.2, 2.6], // 足
      ], 'rgba(64,28,12,0.82)', 7805);
      stroke(ctx, [[24, 20.4], [12, 16.6], [-1, 15.4]], 'rgba(255,236,210,0.3)', 1.4);
      stroke(ctx, [[4, 29], [18, 35.4], [35, 42]], 'rgba(40,16,6,0.18)', 2.4);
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
// （よこから 見ると たかさが あり、上と 下の ふちが うすい）。きいろの もようや えらは ない（ファイアサラマンダー・ウーパールーパーとの ちがい）。
// ファイアサラマンダーの 組み方から、どうを ほそく、あたまを まるく、しっぽを ひらたく 長く した。からだは ゆるい S の 字
const TOKYO = (() => {
  const G = 22;
  // あし（みじかく ほそい。ひじ・ひざを よこに はりだして からだを じめんから すこし もちあげる）
  const nearF = [[-58, 10.6, 3.4], [-66, 16, 2.5], [-65, 21, 1.9]];
  const farF = [[-52, 9.6, 3], [-46, 14.6, 2.2], [-48, 19.4, 1.7]];
  const nearH = [[-6, 11, 4], [3, 16, 2.9], [0, 21, 2.1]];
  const farH = [[2, 10, 3.4], [11, 14.6, 2.5], [9, 19.4, 1.9]];
  // どうの 芯（ゆるい S の 字）と しっぽ（たかさの ある ひらたい 板。先へ ほそく）
  const spine = [[-60, 5.6], [-40, 4.4], [-20, 5.2], [-2, 6.6]];
  const tail = [[-2, 6.6], [18, 8.2], [38, 10.6], [58, 11.4], [78, 9.8], [96, 5.6]];
  const tailW = [17.4, 16, 14.6, 12.6, 9.8, 6.6, 3.2, 0.4];
  return {
    G, nearF, farF, nearH, farH, spine, tail, tailW,
    body: [
      { e: [-79.6, 4, 12.6, 8.4, 0.04] }, // あたま（まるく はばが ひろい。すこし ひらたい）
      { e: [-88.4, 5.6, 6, 6.2, 0.1], k: 4 }, // はなさき（まるい）
      { e: [-78.6, 8.6, 11, 4.8, 0.04], k: 4 }, // あご
      { e: [-81.4, -2, 4.2, 3.6, 0], k: 2 }, // とびだした 目の もりあがり
      { c: [-68, 5, 8.2, -58, 5.4, 9.2], k: 4 }, // くび
      ...chain([[-60, 5.6, 9.4], [-40, 4.4, 9.8], [-20, 5.2, 9.6], [-2, 6.6, 9]], 5), // どう（まるい つつ）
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
      // わきの たての みぞ（肋条。まえあしと うしろあしの あいだに 12本。みぞは こい 線、すぐ うしろに 光の 線。
      // からだの まるみに そって すこし まがり、上と 下は うすれる）
      const c = resample(T.spine, 40);
      // （間は ほんの すこし ふぞろいに し、みぞと みぞの あいだの ふくらみに ぼかした 光を のせて、ひふの ひだに 見せる。
      // 線だけを ならべると バーコードに 見えた）
      const gr = seeded(7902);
      const xs = [];
      for (let k = 0, x = -54; k < 12; k++, x += 3.8 + gr() * 0.9) xs.push(x);
      const yOn = (x) => {
        let j = 0;
        while (j < c.length - 2 && c[j + 1][0] < x) j++;
        return c[j][1] + ((c[j + 1][1] - c[j][1]) * (x - c[j][0])) / (c[j + 1][0] - c[j][0] || 1);
      };
      xs.forEach((x, k) => {
        const yc = yOn(x);
        const top = yc - 7.2;
        const bot = yc + 8.2;
        if (k < xs.length - 1) {
          const xm = (x + xs[k + 1]) / 2;
          ctx.fillStyle = rgrad(ctx, xm - 0.4, yc - 1.4, 3.6, ['rgba(230,200,160,0.2)', 'rgba(230,200,160,0)']);
          ctx.fillRect(xm - 4, yc - 6, 8, 12);
        }
        const bend = (gr() - 0.5) * 0.8;
        const groove = [[x + 0.5, top], [x - 0.3 + bend, yc - 2], [x - 0.5 + bend, yc + 2.6], [x + 0.3, bot]];
        stroke(ctx, groove, lgrad(ctx, x, top, x, bot, ['rgba(20,12,6,0)', 'rgba(20,12,6,0.6)', 'rgba(20,12,6,0.55)', 'rgba(20,12,6,0)']), 0.8);
        stroke(ctx, groove.map(([gx, gy]) => [gx + 0.9, gy]), lgrad(ctx, x, top, x, bot, ['rgba(220,190,150,0)', 'rgba(220,190,150,0.3)', 'rgba(220,190,150,0.25)', 'rgba(220,190,150,0)']), 0.6);
      });
      // しっぽの 上と 下の うすい ふち（ひらたい しっぽの へり）と、まんなかの ひくい すじ
      stroke(ctx, [[4, -1.6], [20, 0.4], [40, 3.6], [60, 5.4], [80, 5.6], [94, 4.4]], 'rgba(200,170,130,0.3)', 1.1);
      stroke(ctx, [[8, 9.4], [26, 11.2], [46, 13.2], [66, 13.4], [84, 11.4]], 'rgba(20,12,6,0.22)', 1.2);
      // ごく うすい 小さな てん（ほとんど 見えない）
      sprinkle(ctx, [[-60, 6], [0, 6], [0, 14], [-60, 14]], 24, 0.3, 'rgba(200,180,150,0.25)', 7901);
    });
    volume(ctx, body, { dark: 0.2, wide: 3, light: 0.08 });
    // つや（ぬれた はだ。せなかに そって 光の すじ）
    within(ctx, body, () => {
      stroke(ctx, [[-90, 0.6], [-84, -2.4], [-74, -2], [-62, -2.6], [-44, -3.4], [-26, -2.4], [-8, -1], [12, 0.6], [32, 3.2], [52, 4.8], [72, 4.6]], 'rgba(255,240,220,0.3)', 1.2);
      stroke(ctx, [[-70, -1.6], [-50, -2.8]], 'rgba(255,250,240,0.45)', 0.7);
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

// ---------- ホライモリ（よこから・左むき・どうくつの 水の そこで ゆるく うねって はう） ----------
// 資料の 数字: 20〜30cm（絵は 25cm）。からだは ウナギや ヘビの ように とても ほそながい まるい つつ（太さは 長さの 20ぶんの1 くらい）。
// あしは とても 小さく ほそく、まえと うしろが はなれて つく（まえあしの ゆび 3本、うしろあしの ゆび 2本）。
// はだは 色の ない クリームいろの しろに うすい ピンク（すこし すきとおる）。あたまは ながく ほそく、はなさきは ひらたい へらの 形。
// 目は ひふの 下に うもれて 見えない（ごく 小さな うすい てん だけ）。あたまの うしろの りょうがわに、あかい ふさの えらが 3本ずつ。
// しっぽは わりあい みじかく、よこに ひらたく、上と 下に ひくい ひれ。ウーパールーパーの えらの 描き方を もらい、からだは ずっと ほそく ながく した
const OLM = (() => {
  const G = 16;
  // からだの 芯（ゆるい なみ）。あたま → どう → しっぽ
  const spine = [[-70, 1.4], [-50, -0.6], [-30, 1.6], [-10, 3.4], [10, 1.6], [30, 0.6], [44, 2]];
  const tail = [[44, 2], [58, 3.6], [72, 3.4], [86, 1.6], [97, 0.2]];
  const nearF = [[-64, 4.6, 1.5], [-68.4, 9.4, 1.1], [-66.6, 13.4, 0.9]];
  const farF = [[-60, 4, 1.3], [-56.4, 8.4, 1], [-57.6, 12, 0.8]];
  const nearH = [[30, 5, 1.7], [35, 9.6, 1.2], [33, 13.4, 0.95]];
  const farH = [[34, 4.4, 1.5], [39.6, 8.4, 1.1], [38.6, 12, 0.85]];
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
      { e: [-67.4, 13.8, 1.8, 0.8, 0], k: 0.9 },
      ...chain(nearH, 1.2),
      { e: [32, 13.8, 2, 0.8, 0], k: 0.9 },
    ],
    far: [...chain(farF, 1), { e: [-58.4, 12.4, 1.6, 0.7, 0], k: 0.8 }, ...chain(farH, 1), { e: [37.8, 12.4, 1.8, 0.7, 0], k: 0.8 }],
    // しっぽの 上と 下の ひくい ひれ
    fin: [[40, -2], [52, -3.2], [64, -3.6], [76, -3], [88, -1.8], [97.6, 0.2, 1], [88, 3.6], [76, 6.6], [64, 8.6], [52, 8.8], [42, 7]],
    // えら（つけね、むき（度）、長さ）。3本を 扇に ひろげる
    gills: [[[-69.6, -2.4], -78, 9.6], [[-69, 0.4], -40, 10.6], [[-68.6, 3.2], -6, 9.2]],
  };
})();
const olm = {
  group: 'proteid', level: 3, similar: ['axolotl', 'tokyoSalamander'],
  box: [-97, -15, 98, 16],
  draw(ctx) {
    const O = OLM;
    const edge = '#a88078';
    const skin = '#f4e2d8';
    const farC = '#e2c6bc';
    groundShadow(ctx, -80, 92, O.G - 1.2);
    // むこうがわの えら（すこし うしろ・上に ずれる。こい 色）
    O.gills.forEach(([b, d, l], i) => gill(ctx, [b[0] + 2, b[1] - 0.8], d - 6, l * 0.84, 1.5, '#d8808c', 'rgba(200,50,70,0.85)', 'rgba(140,50,60,0.6)', 7951 + i, 0.6));
    // しっぽの ひれ（うすく すきとおる）
    shape(ctx, O.fin, 'rgba(244,224,216,0.75)', 'rgba(176,130,122,0.55)', 0.4);
    // むこうの あし（ゆび まえ 3本・うしろ 2本）
    thinToes(ctx, [-59, 12.4], 3, 200, 70, 3.6, 0.8, farC, edge, { taper: 0.3 });
    thinToes(ctx, [36.6, 12.4], 2, 196, 50, 3.8, 0.85, farC, edge, { taper: 0.3 });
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
    // てまえの ゆび（まえ 3本・うしろ 2本。ほそく、かぞえられる ように すこし ひらく）
    thinToes(ctx, [-68.8, 14], 3, 196, 84, 4.8, 1, skin, edge, { taper: 0.35 });
    thinToes(ctx, [30.6, 14], 2, 190, 58, 5.2, 1.05, skin, edge, { taper: 0.35 });
    // てまえの えら（3本。ピンクの えに あかい ふさ）
    O.gills.forEach(([b, d, l], i) => gill(ctx, b, d, l, 2.2, '#f0a0ac', 'rgba(222,60,84,0.92)', 'rgba(150,60,70,0.7)', 7961 + i, 0.72, 'rgba(244,220,212,0.85)'));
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
  sulcataTortoise: [[72, 22], [6, -26], [-6, -8], [-55, 6]],
  starTortoise: [[-4, -16], [-10, -44], [-70, -4]],
  snappingTurtle: [[70, 12], [36, 14], [-60, -2]],
  matamata: [[-70, 1], [-64.6, 10.6], [-87.4, 2.6], [-32, 4]],
  nileCrocodile: [[-80, -3.4], [-87.4, 0.6], [-30, -4]],
  spectacledCaiman: [[-76.4, -9.6], [50, 2], [-84, 3]],
  schlegelsFrog: [[-36, -9.6], [-48, -1], [-37.2, 44.2]],
  montaneBrownFrog: [[-29, 0], [-19.6, -6.8], [8, 3], [16, 31]],
  tokyoSalamander: [[-26, 8], [12, 4], [56, 10], [-81, -1.4]],
  olm: [[-10, 3], [-68, -8], [-67, 14], [-91, 1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
