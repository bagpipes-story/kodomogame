// catalog/sea24.js — うみの ずかん画（v0.56.0 で 足した 20種の うち 3種: バフンウニ・クモヒトデ・ウメボシイソギンチャク）。
// きまりは catalog/sea.js の 先頭。
// - 3種とも 写真で 体の 比（とげの 長さ・うでの 長さ・しょくしゅの ひろがり）を はかってから 形を 決めた。はかった 数は 種類ごとの コメントに ある。
//   写真は たしかめる ためだけに 使い、りんかくは なぞって いない（しせいも 自分で 決めた）
// - とげ・しょくしゅは 立体の 上に はやし、ななめ 上から 見た 形に 計算で うつす（平らに ならべると、いがぐりや 花に 見える）
// - かずが 多い とげ・しょくしゅは、おくから 手前へ（または 外の わから うちへ）1本ずつ 重ねる。色は 先に 作って おいて、描く 時間を へらす

import {
  PI, ell, shape, stroke, oval, within, vgrad, lgrad, rgrad, seeded, trace, resample,
} from '../draw.js';

// ---------- 部品（いくつかの 種類で 使う） ----------

const RAD = PI / 180;

// 2つの 色 [r, g, b] の あいだ
const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, al = 1) => `rgba(${c.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join(',')},${al})`;

// 点（だ円）を たくさん 1つの パスで ぬる。list = [[x, y, 半径], ...]
function spots(ctx, list, color) {
  ctx.beginPath();
  for (const [x, y, r] of list) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, PI * 2);
  }
  ctx.fillStyle = color;
  ctx.fill();
}

// 形を たくさん 1つの パスで ぬる
function fills(ctx, list, color, edge = null, width = 0.4) {
  ctx.beginPath();
  for (const l of list) trace(ctx, l, true);
  ctx.fillStyle = color;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

// ふちの まるみ: 太さの ちがう うすい 線を 何本も かさねて、段の ない かげに する
function edgeShade(ctx, pts, rgb, wide, dark, steps = 12) {
  for (let i = 1; i <= steps; i++) shape(ctx, pts, null, `rgba(${rgb},${dark / steps})`, (wide * i) / steps);
}

// ---------- バフンウニ ----------

// バフンウニ（ななめ 上から）。写真 06・07・09・10・13 を はかった:
//   ぜんたいの たかさ ÷ はば = 0.93（10 ほぼ 真上）・0.91（07）・0.89（09）。とげの 長さ ÷ ぜんたいの はば = 0.12〜0.17（10）・0.10〜0.13（07）・0.14（09）。
//   とげの つけねの ふとさ ÷ ぜんたいの はば = 0.010（10）・0.015（07）、先は その 半分。てっぺんの あかるい ところ ÷ はば = 0.07（06・07）、上から 0.34 の ところ（07）。
//   帯は 10本で、あいだに 細い くらい みぞ（06・07・13）。
//   てっぺんの いたの あつまりは ふちが はっきり しない（06・07・13）。絵は ぜんたいの はば 160・たかさ 144（0.90）、ふちの とげ 14〜21（0.09〜0.13）、とげの つけね 1.7（0.011）・先 0.4、見おろす 角度 56度、てっぺんは 上から 0.38。
// - 手前の はんぶんも、とげは てっぺんの すぐ そばから すきまなく はえる（06・07・13）
// - とげは てっぺんから 外へ なでつけた 毛なみの ように 重ねる。面に まっすぐ はやすと、こちらを むいた とげが 点に つぶれて はだが 見え、きずの ように 見える
// - 外がわの わから 先に 描いて、てっぺんで おわる（やねの かわらの 重なりかた。1つの わの 中では とげが 横に ならぶだけなので、黒い ふち線が なくても 1本ずつに 見える）
// - 1つの 帯は まんなかが あかるく、みぞへ むかって くらい。みぞの きわの とげは ほんの すこし 帯の がわへ たおして、みぞを 見せる（ぜんぶ 同じ 色だと わらの 山や こけの 玉に 見える）
const bafunUrchin = {
  group: 'echinoderm', level: 2, similar: ['longSpinedUrchin', 'slatePencilUrchin', 'sandDollar'],
  box: [-80, -73, 80, 71],
  draw(ctx) {
    const rnd = seeded(7311);
    const A = 62; // からの はばの はんぶん
    const TOP = 33; // 上の はんぶんの たかさ
    const LOW = 22; // 下の はんぶん（ひらたい）
    const E = 56 * RAD;
    const TURN = 7; // みぞが まっすぐ 正面に こない ように ずらす 角度（まんなかの みぞは われめに 見える）
    const [sE, cE] = [Math.sin(E), Math.cos(E)];
    const LIGHT = [-0.5, 0.18, 0.85];
    const clamp = (v) => Math.max(0, Math.min(1, v));

    // 帯の はば（度）: ひろい 帯と すこし せまい 帯が かわりばんこ。u = 帯の 中の 位置（0 = まんなか、±1 = みぞ）
    const bandAt = (ph) => {
      const deg = (((ph / RAD - TURN) % 72) + 72) % 72;
      return deg < 39 ? { kind: 0, u: deg / 19.5 - 1 } : { kind: 1, u: (deg - 39) / 16.5 - 1 };
    };

    // とげの 下の 地（すきまから 白が 見えない ように、こい オリーブいろ）
    const under = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * PI * 2;
      const s = Math.sin(a);
      under.push([Math.cos(a) * (A + 3), s * Math.hypot(A * sE, (s < 0 ? TOP : LOW) * cE) + s * 4.5]);
    }
    shape(ctx, under, rgrad(ctx, 0, -18, 58, ['#8c8050', '#6a6236', '#48431f', '#3c3819']), null);

    const grain = [];
    for (let i = 0; i < 150; i++) {
      const [a, q] = [rnd() * PI * 2, Math.sqrt(rnd()) * 24];
      grain.push([Math.cos(a) * q, -18 + Math.sin(a) * q * 0.85, 0.2 + rnd() * 0.35]);
    }
    spots(ctx, grain.slice(0, 80), 'rgba(52,46,20,0.5)');
    spots(ctx, grain.slice(80), 'rgba(196,186,130,0.6)');

    // くだあし: とげの あいだから ほんの すこし のぞく、すきとおった 細い 糸（長く して 先に 玉を つけると まちばりに 見える）
    for (const [x, y, dx, dy] of [[-57, 24, -13, 9], [-41, 40, -9, 15], [-16, 49, -3, 17], [22, 48, 6, 16], [45, 37, 11, 14], [60, 18, 14, 6]]) {
      stroke(ctx, [[x, y], [x + dx * 0.6, y + dy * 0.5], [x + dx * 1.12, y + dy * 1.12]], 'rgba(150,120,96,0.6)', 0.55);
    }

    // 色: くらい（みぞ・かげ）→ あかるい（帯の まんなか・光の あたる がわ）を 14だん。ひろい 帯は きみどり、せまい 帯は ちゃいろっぽい。
    // 色は 先に ぜんぶ 作って おく。とげは 1本ずつ ぬる（同じ 色を 1つの パスに まとめるより はやかった。となりの とげとも まざらない）
    const TONES = 14;
    const ramps = [
      [[58, 54, 24], [120, 118, 60], [188, 188, 118]],
      [[58, 50, 24], [122, 107, 58], [188, 172, 114]],
    ].map(([lo, mid, hi]) => Array.from({ length: TONES }, (_, t) => {
      const v = (t / (TONES - 1)) * 2;
      const c = v < 1 ? mix3(lo, mid, v) : mix3(mid, hi, v - 1);
      const pale = 0.3 + (0.5 * t) / TONES; // みぞの 中の とげは 先も くらい
      return [css(c), css(mix3(c, [238, 230, 186], pale)), css(mix3(mix3(c, [238, 230, 186], pale), [180, 116, 82], 0.5))];
    }));
    // とげの from から 先まで。from での はば wa（はんぶん）、先は ほそく。つけねは すぼめる（四角い 切り口が 見えると わらに 見える）
    const spike = (a, d, nx, ny, from, wa, color) => {
      const [x, y] = [a[0] + d[0] * from, a[1] + d[1] * from];
      const [tx, ty] = [a[0] + d[0], a[1] + d[1]];
      ctx.beginPath();
      ctx.moveTo(x - d[0] * 0.2, y - d[1] * 0.2);
      ctx.lineTo(x + nx * wa, y + ny * wa);
      ctx.lineTo(tx + nx * 0.18, ty + ny * 0.18);
      ctx.lineTo(tx - nx * 0.18, ty - ny * 0.18);
      ctx.lineTo(x - nx * wa, y - ny * wa);
      ctx.fillStyle = color;
      ctx.fill();
    };

    // 外がわの わから てっぺんへ
    let th = 114 * RAD;
    while (th > 5 * RAD) {
      const h = th < PI / 2 ? TOP : LOW;
      const ring = [];
      const m = Math.max(12, Math.round((Math.sin(th) * A * PI * 2) / 2.85));
      const off = rnd();
      const [sT, cT] = [Math.sin(th), Math.cos(th)];
      const tl = Math.sqrt((A * cT) ** 2 + (h * sT) ** 2);
      const bend = Math.max(0, cT) ** 0.7;
      const reach = Math.sin(Math.min(th, PI / 2));
      for (let j = 0; j < m; j++) {
        const ph = ((j + off + (rnd() - 0.5) * 0.8) / m) * PI * 2;
        // からの 上の 点 p と、そこから まっすぐ 外へ むく むき n（かずが 多いので、ならびを 作らず 数の まま 計算する。はやい）
        const t = th + (rnd() - 0.5) * 0.12;
        const [ht, st, ct] = [t < PI / 2 ? TOP : LOW, Math.sin(t), Math.cos(t)];
        const [cp, sp] = [Math.cos(ph), Math.sin(ph)];
        let [n0, n1, n2] = [(st * cp) / A, (st * sp) / A, ct / ht];
        const nl = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2);
        n0 /= nl;
        n1 /= nl;
        n2 /= nl;
        const facing = -n1 * cE + n2 * sE;
        const { kind, u } = bandAt(ph);
        // りんかくに 出る とげは（みぞの ほかは）まびいて、長さも ふぞろいに（つめて そろえると 刈った わらに 見える）
        const fringe = facing < 0.22;
        if (facing < -0.34 || (fringe && rnd() < 0.4 && Math.abs(u) < 0.7)) continue;
        // むき: 面に まっすぐ ＋ 外（下）へ たおす。ふちに ちかいほど たおさない（たおすと わらの やねの ように 下がる）
        // こちらを むく ところ（てっぺんの すぐ 手前）は もっと たおす。まっすぐ たてると 点に つぶれて、そこだけ はげた ブラシに 見える
        const lean = clamp((facing - 0.6) / 0.35);
        const comb = 0.08 + 0.6 * bend + 0.5 * Math.max(0, 1 - th / 0.6) + 1.3 * lean + (rnd() - 0.5) * 0.6;
        const side = -u * Math.abs(u) * (fringe ? 0 : 0.18) + (rnd() - 0.5) * (0.62 + 0.3 * lean);
        const d0 = n0 + ((A * cT * cp) / tl) * comb - sp * side;
        const d1 = n1 + ((A * cT * sp) / tl) * comb + cp * side;
        const d2 = n2 - ((h * sT) / tl) * comb;
        const L = (6.5 + 11.5 * clamp(reach * 1.1)) * (fringe ? 0.78 + rnd() * 0.44 : 0.8 + rnd() * 0.36) * (1 - 0.24 * u ** 4);
        const k3 = L / Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2);
        const a = [A * st * cp, -(A * st * sp * sE + ht * ct * cE)];
        const d = [d0 * k3, -(d1 * sE + d2 * cE) * k3];
        const b = [a[0] + d[0], a[1] + d[1]];
        const len = Math.sqrt(d[0] * d[0] + d[1] * d[1]) || 1;
        const lit = clamp(n0 * LIGHT[0] + n1 * LIGHT[1] + n2 * LIGHT[2]);
        const v = (0.16 + 0.8 * lit) * (1 - 0.94 * Math.abs(u) ** 2.4) + (rnd() - 0.5) * 0.26;
        const col = ramps[kind][Math.round(clamp(v) * (TONES - 1))];
        const [nx, ny] = [-d[1] / len, d[0] / len];
        // てっぺんの みじかい とげと、こちらを むいて みじかく 見える とげは 細く（同じ ふとさだと うろこや 花びらに 見える）
        const w = Math.min(0.86, 0.3 + len * 0.055);
        spike(a, d, nx, ny, 0.18, w, col[0]);
        spike(a, d, nx, ny, 0.6, w * 0.52, col[rnd() < 0.16 ? 2 : 1]);
        // かげの がわ（右下）だけに 細い 線
        const k = nx * 0.6 + ny * 0.8 > 0 ? 1 : -1;
        ring.push([a[0] + d[0] * 0.1 + nx * k * w, a[1] + d[1] * 0.1 + ny * k * w, b[0] + nx * k * 0.24, b[1] + ny * k * 0.24]);
      }
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of ring) {
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
      }
      ctx.strokeStyle = 'rgba(38,33,10,0.6)';
      ctx.lineWidth = 0.25;
      ctx.lineCap = 'butt';
      ctx.stroke();
      th -= (th < 0.7 ? 2.5 : 3.6) / Math.hypot(A * Math.cos(th), h * Math.sin(th));
    }

    // てっぺん: とげの ない 小さな まるい ところ（おしりの あなを かこむ、こまかい いた）
    const [tx, ty] = [0, -TOP * cE];
    // ふちは ぼかして、こまかい いたの あつまりだけで 見せる（はっきりした ふちと かげを つけると ボタンや きのこに 見える）
    oval(ctx, tx, ty, 7.4, 6, rgrad(ctx, tx, ty, 7.4, ['rgba(186,166,128,1)', 'rgba(176,156,114,1)', 'rgba(142,124,80,0.75)', 'rgba(110,98,54,0)']));
    const plates = [];
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4 + rnd() * 0.5;
      const q = Math.sqrt(i / 34) * 5.2 + rnd() * 0.7;
      plates.push([tx + Math.cos(a) * q, ty + Math.sin(a) * q * 0.8, (0.68 - q * 0.05) * (0.7 + rnd() * 0.6)]);
    }
    spots(ctx, plates.map(([x, y, q]) => [x + 0.25, y + 0.3, q]), 'rgba(84,66,38,0.35)');
    spots(ctx, plates, 'rgba(222,210,174,0.6)');
  },
};


// ---------- クモヒトデ（ニホンクモヒトデ） ----------

// ニホンクモヒトデ（真上から）。写真 01・02・05・08 を はかった:
//   うでの 長さ ÷ まんなかの はば = 2.9〜3.2（02。5本とも）、うでの つけねの ふとさ ÷ まんなかの はば = 0.24（02・08）・0.26（01）。
//   こい おびの 長さ ÷ うでの ふとさ = 0.6〜0.7（01・05）、よこの とげの 長さ ÷ うでの ふとさ = 0.2（01）。
//   絵は まんなか 38、うで 112〜125（まんなかの ふちから。2.9〜3.3ばい）、つけね 9.8（0.26）、とげは その ばしょの うでの ふとさの 0.2（先へ いくほど みじかい）。
//   まんなかの クリームいろの てんは、まんなかの 6わりの 中に あつまり、いちばん 大きいもので まんなかの はばの 0.05（01）。
// - うでは まんなかの ふちから 急に はじまる（ふつうの ヒトデは まんなかから なだらかに ひろがる）。先は 細く とがり、5本とも ちがう まがりかた
// - まんなかは うでの あいだが すこし ふくらむ まる。目や あたまは ない（ふくらみを 大きく すると クモや タコに 見える）
// - うろこの こまかい いた・よこの とげで、ヘビの ように つるつるに 見せない
const brittleStar = {
  group: 'echinoderm', level: 2, similar: ['starfish', 'crownofthorns', 'octopus'],
  box: [-114, -88, 102, 88],
  draw(ctx) {
    const rnd = seeded(4127);
    const N = 58; // うでの ふしの 数
    const R = 19;
    const W0 = 9.8;
    const PALE = [198, 183, 154];
    const DARK = [82, 76, 92];
    const SKIN = [128, 116, 121];
    const width = (t) => W0 * (0.06 + 0.94 * (1 - t) ** 0.82) * (t < 0.06 ? 1.06 : 1);
    const arms = [
      [[-3, -12], [-9, -33], [-24, -50], [-28, -71], [-13, -86], [5, -80], [12, -70]],
      [[10, -7], [31, -14], [49, -31], [71, -37], [90, -25], [90, -5], [77, 6]],
      [[9, 9], [27, 25], [33, 46], [50, 62], [72, 58], [90, 66], [97, 78]],
      [[-5, 12], [-17, 31], [-13, 52], [-27, 70], [-49, 70], [-66, 74], [-79, 86]],
      [[-12, 0], [-33, -4], [-51, -19], [-73, -19], [-88, -4], [-102, 4], [-111, -4]],
    ];

    for (const line of arms) {
      const c = resample(line, N + 1);
      const t = (i) => i / N;
      const half = c.map((_, i) => width(t(i)) * 0.5);
      const nor = c.map((p, i) => {
        const a = c[Math.max(0, i - 1)];
        const b = c[Math.min(N, i + 1)];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
      });
      const at = (i, f) => {
        const k = Math.max(0, Math.min(N, i));
        const j = Math.min(N - 1, Math.floor(k));
        const g = k - j;
        const w = (half[j] + (half[j + 1] - half[j]) * g) * f;
        return [0, 1].map((d) => c[j][d] + (c[j + 1][d] - c[j][d]) * g + (nor[j][d] + (nor[j + 1][d] - nor[j][d]) * g) * w);
      };
      // りんかく（ふしごとに ほんの すこし ふくらむ）
      const rim = (s) => c.map((_, i) => at(i, s * (i % 2 ? 1.03 : 0.98)));
      const pts = [...rim(1), ...rim(-1).reverse()];

      // よこの とげ: 1ふしに 1本ずつ。うでの ふとさの 0.2 だけ 出て、先は まるく、うでの 先の ほうへ たおれる。からだの 下から 出す
      // （ながく とがらせると ムカデや いばらに 見える）
      const thorns = [];
      for (let i = 5; i < N - 1; i++) {
        for (const s of [-1, 1]) {
          const [x, y] = at(i + (rnd() - 0.5) * 0.3, s * 0.8);
          const n = nor[i];
          const w = width(t(i));
          const L = w * 0.17 * (0.85 + rnd() * 0.3) + w * 0.1 + 0.2;
          const u = [n[1], -n[0]]; // うでの 先への むき
          const d = [n[0] * s + u[0] * 0.5, n[1] * s + u[1] * 0.5];
          const b = 0.26 + 0.06 * w;
          thorns.push([[x - u[0] * b, y - u[1] * b], [x + d[0] * L - u[0] * b * 0.25, y + d[1] * L - u[1] * b * 0.25], [x + d[0] * L + u[0] * b * 0.25, y + d[1] * L + u[1] * b * 0.25], [x + u[0] * b, y + u[1] * b]]);
        }
      }
      const cones = (dx, dy) => {
        ctx.beginPath();
        for (const q of thorns) q.forEach((v, k) => (k ? ctx.lineTo(v[0] + dx, v[1] + dy) : ctx.moveTo(v[0] + dx, v[1] + dy)));
      };
      cones(0, 0);
      ctx.lineJoin = 'bevel';
      ctx.strokeStyle = 'rgba(112,98,96,0.8)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
      ctx.fillStyle = '#d9cbab';
      ctx.fill();

      // りんかくの 点は こまかいので まっすぐ つなぐ（ぬり・ふち・切りぬきに 3回 使うので、曲線に すると 時間が かかる）
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = css(PALE);
      ctx.fill();
      ctx.strokeStyle = '#4f4755';
      ctx.lineWidth = 0.6;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.save();
      ctx.clip();
      {
        // こい おび 10本くらい: 長さも さかいも ふぞろい。先へ いくほど うでが 細いので、おびも みじかい
        let i = 6 + rnd() * 1.5;
        while (i < N - 2) {
          const w = width(t(i)) / (126 / N);
          const len = Math.max(1.5, w * (0.5 + rnd() * 0.24));
          const edge = (at0, k) => [-1.2, -0.6, 0, 0.6, 1.2].map((f) => at(at0 + (rnd() - 0.5) * 0.7 * k + (1 - f * f) * 0.35, f));
          const band = [...edge(i, 1), ...edge(i + len, 1).reverse()];
          shape(ctx, band, css(DARK, 0.5), css(DARK, 0.35), 1.3);
          shape(ctx, band, css(DARK, 0.82), null);
          i += len + Math.max(1.8, w * (0.6 + rnd() * 0.34));
        }
        // つけねは まんなかの からだの 色へ とける
        shape(ctx, [at(0, 1.6), at(4, 1.6), at(10, 1.6), at(10, -1.6), at(4, -1.6), at(0, -1.6)], lgrad(ctx, ...at(3.6, 0), ...at(10, 0), [css(SKIN), css(SKIN, 0.8), css(SKIN, 0.35), css(SKIN, 0)]), null);
        // つけねの うえにも まんなかと 同じ うろこを すこしずつ へらしながら のせる（はりつけた うでに 見えない ように）
        const root = [];
        for (let k = 0; k < 48; k++) {
          const q = 2.5 + rnd() * rnd() * 9;
          root.push([...at(q, (rnd() * 2 - 1) * 0.94), 0.62 - q * 0.03]);
        }
        spots(ctx, root, 'rgba(48,40,60,0.2)');
        spots(ctx, root.map(([x, y, q]) => [x - 0.2, y - 0.24, q * 0.7]), 'rgba(206,194,200,0.2)');
        // ふしの いた（うでを またぐ 細い 線）と こまかい てん
        ctx.beginPath();
        for (let k = 3; k < N; k++) trace(ctx, [at(k - 0.25, -1.05), at(k + 0.2, 0), at(k - 0.25, 1.05)], false);
        ctx.strokeStyle = 'rgba(44,38,56,0.34)';
        ctx.lineWidth = 0.45;
        ctx.stroke();
        const [a, b] = [[], []];
        for (let k = 0; k < 96; k++) (k % 3 ? a : b).push([...at(3 + 50 * rnd(), (rnd() * 2 - 1) * 0.86), 0.24 + rnd() * 0.3]);
        spots(ctx, a, 'rgba(48,40,58,0.45)');
        spots(ctx, b, 'rgba(232,220,196,0.45)');
        // まるみ: 光（左上）と はんたいの がわほど ひろく くらい。段が 見えない ように 6枚 かさねる
        for (let k = 0; k < 6; k++) {
          ctx.beginPath();
          for (const s of [-1, 1]) {
            const inner = c.map((_, q) => {
              const away = (nor[q][0] * 0.6 + nor[q][1] * 0.8) * s; // 1 = 右下を むく がわ
              return at(q, s * (1.02 - (0.2 + 0.62 * Math.max(0, away)) * ((k + 1) / 6)));
            });
            const outer = c.map((_, q) => at(q, s * 1.1)).reverse();
            // 点が こまかいので まっすぐ つなぐ（曲線の 計算を しない ぶん はやい）
            [...inner, ...outer].forEach((p, q) => (q ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
          }
          ctx.fillStyle = 'rgba(36,28,42,0.075)';
          ctx.fill();
        }
        // せなかの うすい つや
        const shine = c.map((_, q) => at(q, -(nor[q][0] * 0.6 + nor[q][1] * 0.8) * 0.42));
        for (const k of [0, 1, 2]) stroke(ctx, shine.slice(4 + k * 3, N - 4 - k * 4), 'rgba(255,250,236,0.065)', 3.4 - k, false);
      }
      ctx.restore();
    }

    // まんなかの からだ: うでの つけねで すこし へこみ、あいだが ふくらむ
    const angle = arms.map((l) => Math.atan2(l[1][1], l[1][0])).sort((p, q) => p - q);
    const onBody = (a) => {
      const gap = Math.min(...angle.map((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g)))));
      const r = R * (0.9 + 0.14 * Math.sin(Math.min(1, gap / 0.5) * PI * 0.5) + 0.012 * Math.sin(a * 7 + 1));
      return [Math.cos(a) * r, Math.sin(a) * r];
    };
    const body = [];
    for (let i = 0; i < 60; i++) body.push(onBody((i / 60) * PI * 2));
    shape(ctx, body, rgrad(ctx, -7, -9, 34, ['#a89b9a', '#978a8c', '#857880', '#6f6370']), null);
    within(ctx, body, () => {
      // 皮の ような こまかい うろこ
      const [lo, hi] = [[], []];
      for (let j = -14; j <= 14; j++) {
        for (let i = -14; i <= 14; i++) {
          const x = (i + (j & 1) * 0.5) * 1.62 + (rnd() - 0.5) * 1.5;
          const y = j * 1.4 + (rnd() - 0.5) * 1.4;
          if (Math.hypot(x, y) > R * 1.04) continue;
          lo.push([x + 0.2, y + 0.26, 0.74]);
          hi.push([x, y, 0.5 + rnd() * 0.16]);
        }
      }
      spots(ctx, lo, 'rgba(48,40,60,0.27)');
      spots(ctx, hi, 'rgba(206,194,200,0.2)');
      // うでの つけねへ むかう 2まいずつの いた（うすい すじ）
      for (const a of angle) {
        for (const s of [-1, 1]) stroke(ctx, [[Math.cos(a + s * 0.24) * 18.4, Math.sin(a + s * 0.24) * 18.4], [Math.cos(a + s * 0.2) * 12.5, Math.sin(a + s * 0.2) * 12.5]], 'rgba(52,44,64,0.24)', 0.7);
      }
      // クリームいろの てん: まんなかに 1つ、まわりに ふぞろいに。まんなかの 6わりの 中だけ。ふちは 3だんで ぼかす
      const cream = [[0.4, 0.2, 0.9]];
      for (let i = 0; i < 20; i++) {
        const a = i * 2.4 + rnd() * 0.7;
        const q = 2.8 + Math.sqrt(i / 20) * 8.6 + (rnd() - 0.5) * 2;
        cream.push([Math.cos(a) * q, Math.sin(a) * q, 0.3 + rnd() * 0.5]);
      }
      for (const [k, al] of [[0.5, 0.16], [0.24, 0.26], [0, 0.5]]) spots(ctx, cream.map(([x, y, q]) => [x, y, q + k]), `rgba(222,206,172,${al})`);
      // ふちの かげ: うでの つけねには 入れない（かげが あると うでが 下に さしこまれた ように 見える）
      angle.forEach((g, k) => {
        const to = k === 4 ? angle[0] + PI * 2 : angle[k + 1];
        for (let i = 1; i <= 7; i++) {
          const pad = 0.25 + (i / 7) * 0.12;
          stroke(ctx, Array.from({ length: 8 }, (_, q) => onBody(g + pad + ((to - g - pad * 2) * q) / 7)), 'rgba(40,30,44,0.048)', (5.4 * i) / 7);
        }
      });
    });
    // ふち: うでの あいだだけ。うでの つけねには 線を 入れない（はりつけた ように 見える）
    angle.forEach((g, k) => {
      const from = g + 0.25;
      const to = (k === 4 ? angle[0] + PI * 2 : angle[k + 1]) - 0.25;
      stroke(ctx, Array.from({ length: 12 }, (_, i) => onBody(from + ((to - from) * i) / 11)), '#4f4755', 0.6);
    });
  },
};


// ---------- ウメボシイソギンチャク ----------

// ウメボシイソギンチャク（ななめ 上から）。写真 45・52・53 を はかった:
//   しょくしゅの かんむりの はば ÷ つつの はば = 1.7（52・53）・1.4（45）、しょくしゅの 長さ ÷ つつの はば = 0.45〜0.5、
//   しょくしゅの ふとさ ÷ かんむりの はば = つけね 0.04・まんなか 0.027（52）、しょくしゅの ない まんなか ÷ かんむり = 0.33（52）、
//   見えて いる つつの たかさ ÷ はば = 0.2（52）〜0.6（45・53）。
//   絵は つつ 81（あし 92）、かんむり 140（1.7）、しょくしゅ 31〜36、つけね 5.5（0.04）・まんなか 4、見おろす 角度 42度、見えて いる つつ 0.35。
// - しょくしゅは 132本（6・6・12・22・24・28・34 の 7つの わ。本物は 192本 くらいまで あるが、1本ずつの 太さを 写真に あわせると この くらいで いっぱいに なる）。
//   うちの わほど 立ち、そとの わほど よこへ ひろがって たれる。つけねの 切り口や、しょくしゅの ない ふちを 見せない（かごや ブラシに 見える）
// - ぜんぶ 同じ あか。つつは こい ワインいろ、しょくしゅは あかるい あか。もようは ない（てんてんの ある ものは べつの 種類）
// - しょくしゅの すぐ 下の あおい つぶ（周辺球）は 描かない（赤い ものの 写真 10・11・45・52・53 では 見えず、絵でも はぐれた ビーズに 見えた）
const RED_EDGE = '#4a060d';

// いわ（ひくく 小さく。生きものの じゃまに ならない はいちゃいろ）
function rock(ctx, pts, rnd) {
  const [x0, x1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
  const [y0, y1] = [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
  shape(ctx, pts, vgrad(ctx, y0, y1, ['#b3a896', '#93897a', '#6c6458']), '#5a5248', 0.7);
  within(ctx, pts, () => {
    const [a, b] = [[], []];
    for (let i = 0; i < 260; i++) (i % 2 ? a : b).push([x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 0.35 + rnd() * rnd() * 1.6]);
    spots(ctx, a, 'rgba(70,62,52,0.3)');
    spots(ctx, b, 'rgba(236,228,210,0.28)');
    edgeShade(ctx, pts, '52,44,36', 6, 0.3, 8);
  });
}

const beadletAnemone = {
  group: 'anthozoa', level: 2, similar: ['seaanemone', 'seasquirt', 'coral'],
  box: [-74, -72, 74, 56],
  draw(ctx) {
    const rnd = seeded(9157);
    const E = 42 * RAD;
    const [sE, cE] = [Math.sin(E), Math.cos(E)];
    const TOPY = -15; // しょくしゅの ある 面（口盤）の まんなか
    const RD = 40;

    // いわ: あしの まわりに すこしだけ（りんかくを でこぼこに。まるい 板に すると お皿や おきものの 台に 見える）
    rock(ctx, [[-56, 29], [-53, 20], [-44, 12], [-24, 6], [4, 4], [30, 7], [46, 14], [53, 20], [60, 26], [58, 34], [49, 39], [40, 45], [26, 46.6], [12, 49.6], [-4, 47.6], [-18, 50], [-33, 45.4], [-46, 42], [-54, 36.6]], rnd);
    shape(ctx, [[-47, 28], [-36, 34], [-20, 40], [6, 43], [30, 39], [46, 28], [53, 28], [50, 34], [32, 43], [8, 46], [-18, 44], [-38, 38], [-49, 33]], 'rgba(40,20,18,0.36)', null);

    // からだの つつ: ひくく ふとい。かんむりの 下から ほぼ まっすぐ おりて、あしだけ すこし いわへ ひろがる
    // （こしを くびれさせて せを 高く すると、花びんや 植木ばちに 花を いけた ように 見える）
    const col = [[-39, -16], [-40.4, -4], [-40, 7], [-40.6, 16], [-43.4, 23], [-46.4, 28], [-42, 32.4], [-35, 34.4], [-27, 38.8], [-16, 40], [-5, 42.4], [7, 41.2], [18, 41.8], [28, 38], [37, 35.6], [44, 30.6], [46, 26], [42, 20.4], [40.4, 13], [41.4, 3], [40, -16], [0, -30]];
    shape(ctx, col, lgrad(ctx, -46, 0, 46, 8, ['#8a121f', '#ab1c29', '#921421', '#6c0a16', '#48060f']), RED_EDGE, 0.7);
    within(ctx, col, () => {
      // しょくしゅの かげ（上）と、あしの うすい ふち
      ctx.fillStyle = vgrad(ctx, 4, 34, ['rgba(40,2,8,0.74)', 'rgba(40,2,8,0.34)', 'rgba(40,2,8,0)']);
      ctx.fillRect(-60, -30, 120, 64);
      ctx.fillStyle = vgrad(ctx, 26, 44, ['rgba(30,0,6,0)', 'rgba(30,0,6,0.3)']);
      ctx.fillRect(-60, 26, 120, 20);
      edgeShade(ctx, col, '34,0,8', 13, 0.5, 16);
      // ぬれた つや: 左の ほうに ぼんやりした ひかりと、とぎれとぎれの つよい ひかり（1本の まっすぐな 帯に すると ガラスびんに 見える）
      for (let k = 0; k < 18; k++) stroke(ctx, [[-31 + k * 0.24, 21], [-25, 29], [-14 - k * 0.36, 33.6]], 'rgba(255,200,190,0.022)', 12 - k * 0.6);
      fills(ctx, [
        [[-31, 21.4], [-28.4, 23.2], [-25, 26.8], [-25.6, 28], [-29, 26.4], [-31.6, 23.4]],
        [[-22.6, 28.6], [-19, 30.2], [-19.4, 31.2], [-22.8, 30]],
        [[-15, 32.2], [-9, 33.2], [-9.2, 34.2], [-15, 33.4]],
        [[17, 35.6], [21, 34.6], [21.4, 35.4], [17.4, 36.6]],
      ], 'rgba(255,240,236,0.6)');
    });

    // しょくしゅの つけねの うしろ（むこうがわの すきまから 白が 見えない ように）
    shape(ctx, ell(0, TOPY - 2, RD * 1.05, RD * sE * 1.06, 30), '#6e0b17', null);
    // しょくしゅの ある 面: まんなかは なめらかで、口が すこし もりあがる
    shape(ctx, ell(0, TOPY, RD * 1.02, RD * sE * 1.02, 30), '#8e1420', null);
    for (let i = 0; i < 14; i++) shape(ctx, ell(0, TOPY, RD * (0.92 - i * 0.024), RD * sE * (0.92 - i * 0.024), 24), `rgba(206,70,60,${0.05 + i * 0.012})`, null);
    ctx.beginPath();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * PI * 2 + rnd() * 0.06;
      ctx.moveTo(Math.cos(a) * 8, TOPY - 1 + Math.sin(a) * 5);
      ctx.lineTo(Math.cos(a) * 23, TOPY + Math.sin(a) * 15);
    }
    ctx.strokeStyle = 'rgba(120,14,24,0.2)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
    oval(ctx, 0, TOPY - 1.4, 8, 5.2, rgrad(ctx, -2, TOPY - 4, 10, ['#e57460', '#c94840', '#ad2c30']), 'rgba(110,10,20,0.22)', 0.4);
    shape(ctx, [[-5, TOPY - 1.6], [-2, TOPY - 2.9], [2.4, TOPY - 2.8], [5, TOPY - 1.2], [2, TOPY], [-2.4, TOPY - 0.2]], '#5c0812', null);

    // しょくしゅ: 7つの わ。[はえる ところ（ふちを 1）, 本数, つけねの 立ちあがり, 先の 立ちあがり（度）, 長さ, 手前での つけね・先の 立ちあがり]
    // 手前の ものは 見る 人の ほうへ（42度に ちかく）むくと 点に つぶれる。うちの わは 立て、まんなかの わは こちらへ のり出し、そとの わは たらす
    const rings = [
      [0.56, 6, 82, 62, 31, 92, 84], [0.64, 6, 76, 54, 33, 88, 78], [0.72, 12, 68, 44, 35, 82, 70], [0.8, 22, 56, 28, 36, 72, 64],
      [0.87, 24, 46, 14, 35, 34, -14], [0.94, 28, 34, 0, 34, 14, -34], [1, 34, 20, -18, 32, -4, -48],
    ];
    const list = [];
    for (const [ring, n, up0, up1, len, front0, front1] of rings) {
      const off = rnd();
      for (let i = 0; i < n; i++) {
        const a = ((i + off + (rnd() - 0.5) * 0.7) / n) * PI * 2;
        const q = ring + (rnd() - 0.5) * 0.05;
        const f = Math.max(0, -Math.sin(a)) ** 1.2; // sin が マイナス = 手前
        // いちばん うちがわの、口の ま手前の ものは みじかく（口に かさなると、口から しょくしゅが 出て いる ように 見える）
        const L = len * (0.82 + rnd() * 0.3) * (ring < 0.7 ? 1 - 0.36 * f ** 8 : 1);
        const e0 = up0 + (front0 - up0) * f + (rnd() - 0.5) * 18;
        const e1 = up1 + (front1 - up1) * f + (rnd() - 0.5) * 34;
        const twist = (rnd() - 0.5) * 0.9; // 1本ずつ ちがう むきへ ゆるく まがる
        let p = [Math.cos(a) * RD * q, Math.sin(a) * RD * q, 0];
        const line = [];
        for (let k = 0; k <= 6; k++) {
          line.push([p[0], TOPY - (p[1] * sE + p[2] * cE)]);
          const t = k / 6;
          const e = (e0 + (e1 - e0) * t * (0.6 + 0.4 * t)) * RAD;
          const b = a + twist * t * t;
          p = [p[0] + Math.cos(e) * Math.cos(b) * (L / 6), p[1] + Math.cos(e) * Math.sin(b) * (L / 6), p[2] + Math.sin(e) * (L / 6)];
        }
        list.push({ line, y: Math.sin(a) * q, ring, w: 5.5 - ring * 0.3 + rnd() * 0.7, tone: rnd() });
      }
    }
    // そとの わから 先に 描く（手前では、うちの わが そとの わの つけねの 上へ かぶさる。ぎゃくに すると つけねの 切り口が ならんで 見える）
    list.sort((p, q) => q.ring - p.ring || q.y - p.y);
    for (const { line, w, y, ring, tone } of list) {
      const n = line.length;
      const [l, r] = [[], []];
      line.forEach((p, i) => {
        const a = line[Math.max(0, i - 1)];
        const b = line[Math.min(n - 1, i + 1)];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const t = i / (n - 1);
        const h = (w * (i ? 1 - 0.5 * t - 0.3 * t ** 3 : 0.6)) / 2; // つけねは すぼめて、四角い かどを 見せない
        const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
        l.push([p[0] + nx * h, p[1] + ny * h]);
        r.push([p[0] - nx * h, p[1] - ny * h]);
      });
      const [s, e] = [line[0], line[n - 1]];
      const tip = [e[0] + (e[0] - line[n - 2][0]) * 0.22, e[1] + (e[1] - line[n - 2][1]) * 0.22];
      // むこうがわ ほど すこし くらい。先は あかるい。つけねは 口の 面の 色へ とけこむ
      const k = 0.5 - y * 0.34 + (tone - 0.5) * 0.4;
      const pts = [...l, tip, ...r.reverse()];
      const base = mix3([192, 56, 50], [150, 18, 30], Math.max(0, Math.min(1, (ring - 0.62) / 0.3)));
      shape(ctx, pts, lgrad(ctx, ...s, ...e, [css(base, ring < 0.85 ? 0 : 1), css(mix3([172, 22, 32], [206, 40, 42], k)), css(mix3([188, 32, 40], [222, 60, 54], k)), css(mix3([200, 44, 46], [236, 92, 78], k))]), null);
      stroke(ctx, [...pts.slice(1, n), tip, ...pts.slice(n + 1, -1)], 'rgba(84,4,14,0.6)', 0.42);
      const lit = line.map((p, i) => [p[0] - w * 0.17 * (1 - i / n), p[1] - w * 0.13]);
      stroke(ctx, lit.slice(1, n - 1), 'rgba(255,190,172,0.3)', 0.8);
    }
  },
};


// 2まいめ: しおが ひいて しょくしゅを しまった ところ。写真 14・49・50・59 を はかった:
//   たかさ ÷ はば = 0.78（49）・0.9（14。たてに なって いる）、てっぺんの とじた ところの くぼみ ÷ はば = 0.25〜0.3（55 の 3びき）、すきま ÷ はば = 0.09〜0.16（50。ふぞろいな 星の 形）、
//   あしの ふちの はりだし ÷ はば = 0.03〜0.05（14）。絵は はば 92・たかさ 74（ななめ 上から 見た 分も 入る）、くぼみ 27（0.29）・すきま 12.6（0.14）、あしの ふち 3。
// - つるつるの こい あかの 玉。よこの 面は ほとんど まっすぐ 立ち、あしは いわに ぴったり つく うすい ふち（あつく たらすと とけた ろうそくに 見える）
// - てっぺんは もりあがらず、くぼんで すぼまる（55）。ふぞろいな すきまの 中に、しまった しょくしゅの 先が すこし 見える（50）
//   （もりあがった まるい ふちを つけると ボタンに、しわを 同じ 間かくに ならべると きかいに 見える）
// - からだを めぐる すじは てっぺんの ちかくだけ、とぎれとぎれに とても うすく（まるく つなげると まとの ように 見える）
// - ぬれた しろい ひかりは ふぞろいに。となりに 小さい もう 1ぴきと フジツボを おいて、いその いわの 上だと わかる ように
function closedAnemone(ctx, cx, cy, k, rnd, wide = 1) {
  const at = (list) => list.map(([x, y, c]) => (c ? [cx + x * k * wide, cy + y * k, c] : [cx + x * k * wide, cy + y * k]));
  const S = (v) => v * k;
  // 左の かたが 高く、右へ なだれて、右の 下が すこし たるむ（左右を そろえると ゼリーや ヘルメットに 見える）
  const body = at([[-45.6, 16], [-47, 4], [-46.6, -9], [-43, -23], [-35, -35], [-24, -42.6], [-12, -45.4], [-2, -44], [8, -43], [19, -39.4], [30, -31.6], [38.6, -20.6], [43.6, -8], [46.6, 4], [46.4, 14], [43.6, 20], [35, 24.4], [24, 27], [12, 28.8], [0, 29.4], [-13, 28.6], [-25, 26.8], [-36, 23.6], [-43, 20.4]]);
  // いわに おちる かげ
  shape(ctx, at([[-54, 18], [-30, 12], [30, 12], [55, 18], [49, 27], [14, 34], [-26, 33], [-49, 27]]), 'rgba(38,18,16,0.34)', null);
  // あしの うすい ふち（ふぞろいな なみ。からだの 下から 少しだけ のぞく）
  const hem = at([[-45, 13], [-49, 17.6], [-47, 21], [-42.6, 22.6], [-38.4, 25], [-32, 26], [-26, 28.8], [-17, 29.6], [-10, 31.4], [-2, 30.8], [6, 31.8], [14, 30.2], [21, 30], [29, 27], [36, 26], [41, 23], [46.6, 21], [49, 16.6], [46, 12], [0, 8]]);
  shape(ctx, hem, lgrad(ctx, cx - S(48) * wide, cy, cx + S(48) * wide, cy, ['#5c0c16', '#66101a', '#5a0c16', '#4a0811', '#3c060d']), RED_EDGE, 0.5);
  shape(ctx, body, rgrad(ctx, cx - S(16), cy - S(20), S(74), ['#b52e2d', '#a12427', '#83161f', '#5e0c16', '#440810']), null);
  // ふちの 線は いわに つく ところには 入れない（あしの ふちと ひとつづきに 見える ように）
  stroke(ctx, [...body.slice(20), ...body.slice(0, 15)], RED_EDGE, 0.7);
  within(ctx, body, () => {
    // てっぺんの まわりの とても うすい わの しわ（外ほど うすく きえる）
    for (let i = 0; i < 8; i++) {
      const q = 12 + i * 1.9;
      const a0 = rnd() * 6;
      ctx.beginPath();
      trace(ctx, Array.from({ length: 9 }, (_, j) => {
        const a = a0 + j * (0.08 + (i % 3) * 0.03);
        return at([[-3 + Math.cos(a) * q, -31.4 + i * 0.6 + Math.sin(a) * q * 0.5]])[0];
      }), false);
      ctx.strokeStyle = i % 2 ? `rgba(50,0,8,${0.07 - i * 0.007})` : `rgba(255,140,126,${0.05 - i * 0.005})`;
      ctx.lineWidth = S(0.6);
      ctx.stroke();
    }
    // かたから 下への ゆるい ふくらみ（右の よこに やわらかい くぼみを 1つ。まん丸な 玉に しない）
    for (let i = 0; i < 9; i++) stroke(ctx, at([[27 - i * 0.3, -27], [31, -12], [30 - i * 0.3, 4], [32, 17]]), 'rgba(44,0,8,0.016)', S(13 - i * 1.3));
    for (let i = 0; i < 7; i++) stroke(ctx, at([[38.6, -10], [40.6, 1], [39.6, 11]]), 'rgba(255,120,104,0.012)', S(8 - i));
    ctx.fillStyle = vgrad(ctx, cy + S(6), cy + S(31), ['rgba(30,0,6,0)', 'rgba(30,0,6,0.34)']);
    ctx.fillRect(cx - S(60) * wide, cy + S(6), S(120) * wide, S(30));
    edgeShade(ctx, body, '34,0,8', S(16), 0.5, 18);
    // 下の ほうの、いわから はねかえる うすい ひかり
    for (let i = 0; i < 6; i++) stroke(ctx, at([[-32 + i * 3, 18 + i * 0.5], [-14, 22.4], [8, 23.2], [30 - i * 3, 19.4 + i * 0.5]]), 'rgba(255,130,110,0.03)', S(6 - i * 0.8));
  });
  // てっぺん: まわりの うすい くぼみ → ふぞろいな すきま → 中の しょくしゅの 先。
  // うえの ふちに ひかりを 入れたり、まるい ふちどりを つけたり しない（もりあがった ボタンに 見える）
  const [dx, dy] = at([[-3, -31.6]])[0];
  const P = (list) => list.map(([x, y]) => [dx + S(x), dy + S(y)]);
  for (let i = 0; i < 20; i++) oval(ctx, dx + S(0.6 - i * 0.02), dy + S(0.3 - i * 0.03), S(14.6 - i * 0.42), S(5.9 - i * 0.18), 'rgba(48,0,8,0.032)');
  // すきまから 外へ のびる やわらかい ひだ: 手前がわに かたよせ、みじかく ぼかす（まわり じゅうに とがらせて ならべると、われめや きずに 見える）
  for (const [x0, y0, x1, y1, w] of [[-6.4, 0.9, -9.4, 1.9, 1.3], [-4.3, 1.8, -6.6, 3.9, 1.5], [-1.4, 2.6, -2.2, 4.7, 1.3], [1.6, 2.3, 2, 4.4, 1.5], [4.4, 1.9, 6.2, 3.7, 1.4], [6.8, 0.6, 9.4, 1.4, 1.2], [3.6, -2.2, 4.8, -3.3, 1.1], [-2.6, -2.3, -3.8, -3.2, 1]]) {
    for (let i = 0; i < 6; i++) {
      const q = 1 - i * 0.13;
      stroke(ctx, P([[x0, y0], [x0 + (x1 - x0) * q * 0.5 + 0.2, y0 + (y1 - y0) * q * 0.5], [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q]]), 'rgba(58,0,10,0.062)', S(w * (1.3 - i * 0.17)));
    }
  }
  const slit = P([[-6, 0.9], [-4.6, -0.5], [-3.4, -1.9], [-1.2, -2.3], [0.4, -3.2], [2, -2.5], [4.4, -2], [5.2, -0.7], [6.6, 0.3], [4.8, 1.2], [3.7, 2.4], [1.6, 2.4], [0.2, 3.1], [-1.4, 2.3], [-3.6, 2.2], [-4.4, 1.3]]);
  for (let i = 0; i < 5; i++) shape(ctx, slit, null, 'rgba(52,2,10,0.1)', S(2.6 - i * 0.5));
  shape(ctx, slit, '#36040b', null);
  // しまった しょくしゅの 先: くらい すきまの まんなかに、まるい ゆびの 形が 小さく かたまる（50）。まわりは くらい まま のこす。
  // すきまの ふちに そって ならべると 口と 歯に 見え、つやを つけると つぶつぶの 玉に 見える
  within(ctx, slit, () => {
    for (const [x, y, x1, y1, w, c] of [[-0.4, 0, -2.3, -0.9, 1.3, '#6a141a'], [0.6, -0.2, 0.9, -1.7, 1.3, '#6a141a'], [1.2, 0.1, 3, -0.6, 1.3, '#70161c'], [-0.6, 0.5, -2.6, 0.7, 1.4, '#7c1b20'], [1.4, 0.5, 2.8, 0.9, 1.4, '#7c1b20'], [0, 0.4, -0.7, -0.7, 1.5, '#8e2427'], [1, 0.6, 1.3, -0.3, 1.5, '#8a2226'], [0.2, 0.8, 0.1, 1.3, 1.5, '#96282a']]) {
      stroke(ctx, P([[x, y], [x1, y1]]), 'rgba(40,0,8,0.6)', S(w + 0.45), false);
      stroke(ctx, P([[x, y], [x1, y1]]), c, S(w), false);
    }
  });
  // ぬれた ひかり
  for (let i = 0; i < 24; i++) stroke(ctx, at([[-31, -21 + i * 0.5], [-34, -9], [-32.6, 3 - i * 0.5]]), 'rgba(255,206,196,0.018)', S(17 - i * 0.66));
  for (let i = 0; i < 16; i++) stroke(ctx, at([[17 + i * 0.3, -32], [24, -28], [30 - i * 0.3, -21]]), 'rgba(255,206,196,0.014)', S(11 - i * 0.62));
  fills(ctx, [
    at([[-35, -24], [-31.6, -29.6], [-26.4, -33.4], [-24.4, -32.6], [-26.6, -29], [-25.6, -26.6], [-29.4, -23.6], [-29.8, -20], [-33, -17.4], [-35.8, -19]]),
    at([[-36.4, -14], [-34.4, -14.8], [-32.4, -11], [-33.6, -7.6], [-32.8, -4.6], [-35, -2.8], [-36.6, -8]]),
    at([[-29.6, -15.4], [-27.6, -16], [-27.4, -13.4], [-29.2, -12.4]]),
    at([[19, -32.4], [23.4, -30.6], [28, -26.6], [29.4, -23.4], [27.2, -24.2], [23.4, -28.2], [19.4, -30.6]]),
    at([[-25, 23.6], [-15, 25.8], [-14.8, 26.6], [-25.4, 24.8]]),
  ], 'rgba(255,240,236,0.68)');
  // こまかい 水の つぶの ひかり（ひかりの まわりに ちらばる。大きな 白い 面だけだと プラスチックに 見える）
  const drops = [];
  for (let i = 0; i < 46; i++) {
    const [x, y] = i % 3 ? [-30 + (rnd() + rnd() - 1) * 13, -13 + (rnd() + rnd() - 1) * 24] : [22 + (rnd() + rnd() - 1) * 13, -22 + (rnd() + rnd() - 1) * 15];
    drops.push([...at([[x, y]])[0], S(0.25 + rnd() * rnd() * 0.6)]);
  }
  spots(ctx, drops, 'rgba(255,236,230,0.7)');
}

// フジツボ（ひくい 山の 形。6まいの いたと、まんなかの ひしがたの ふた）
function barnacle(ctx, x, y, q, turn) {
  const P = (list) => list.map(([a, b]) => [x + a * q, y + b * q]);
  shape(ctx, P([[-5.4, 2], [-4, -1.4], [-2.4, -3.2], [2.2, -3.4], [4, -1.2], [5.6, 2], [3.4, 3.8], [0, 4.4], [-3.6, 3.7]]), lgrad(ctx, x - 5 * q, y - 3 * q, x + 5 * q, y + 4 * q, ['#f0ebdf', '#d3cbba', '#a49a88']), '#6e6557', 0.45);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = turn + (i / 6) * PI * 2;
    ctx.moveTo(x + Math.cos(a) * 2 * q, y + (-1.6 + Math.sin(a) * 1.1) * q);
    ctx.lineTo(x + Math.cos(a) * 5 * q, y + (0.6 + Math.sin(a) * 3.4) * q);
  }
  ctx.strokeStyle = 'rgba(96,86,72,0.6)';
  ctx.lineWidth = 0.45;
  ctx.stroke();
  oval(ctx, x, y - 1.6 * q, 2.1 * q, 1.2 * q, '#5b5148', '#8d8372', 0.4);
  stroke(ctx, [[x - 1.5 * q, y - 1.6 * q], [x + 1.5 * q, y - 1.7 * q]], '#c9c0ae', 0.45);
}

const beadletClosed = {
  box: [-74, -44, 85, 48],
  draw(ctx) {
    const rnd = seeded(2683);
    rock(ctx, [[-70, 26], [-66, 17], [-52, 12], [-34, 13], [0, 8], [34, 7], [58, 3], [77, 7], [85, 17], [83, 26], [77, 35], [60, 42], [40, 40], [22, 46], [-4, 43], [-26, 47], [-44, 41], [-60, 41], [-72, 35]], rnd);
    closedAnemone(ctx, 60, 12, 0.38, rnd, 1.12);
    closedAnemone(ctx, -9, 6, 1, rnd);
    for (const [x, y, q, t] of [[-61, 27, 1.05, 0.3], [-53.6, 33.4, 0.8, 1.1], [44, 33.6, 1.05, 0.7], [53.6, 30.6, 0.78, 0.1], [36, 38, 0.62, 0.5], [-66, 33.4, 0.62, 0.9]]) barnacle(ctx, x, y, q, t);
  },
};

export const SPECIES = {
  bafunUrchin,
  brittleStar,
  beadletAnemone,
};
export const MARK_POINTS = {
  bafunUrchin: [[-62, 14], [38, 30], [66, -12], [-22, 18]],
  brittleStar: [[-73, -19], [0, 0], [71, -37], [34, 48]],
  beadletAnemone: [[52, 0], [-44, -36, -1], [-34, 27, -1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
beadletAnemone.alt = { ...beadletClosed, marks: [[0, 14, -8]] };
