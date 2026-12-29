// catalog/sea24.js — うみの ずかん画（v0.56.0 で 足した 20種の うち 3種: バフンウニ・クモヒトデ・ウメボシイソギンチャク）。
// きまりは catalog/sea.js の 先頭。
// - 3種とも 写真で 体の 比（とげの 長さ・うでの 長さ・しょくしゅの ひろがり）を はかってから 形を 決めた。はかった 数は 種類ごとの コメントに ある。
//   写真は たしかめる ためだけに 使い、りんかくは なぞって いない（しせいも 自分で 決めた）
// - とげ・しょくしゅは 立体の 上に はやし、ななめ 上から 見た 形に 計算で うつす（平らに ならべると、いがぐりや 花に 見える）
// - かずが 多い ものは、おくから 手前へ 何だんかに 分け、同じ 色を 1つの パスに まとめて 描く（1本ずつだと おそい）

import {
  PI, ell, shape, stroke, disc, oval, within, vgrad, lgrad, rgrad, seeded, trace, resample,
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

// バフンウニ（ななめ 上から）。写真 07・09・10 を はかった:
//   ぜんたいの たかさ ÷ はば = 0.93（10 ほぼ 真上）・0.91（07）・0.89（09）。とげの 長さ ÷ ぜんたいの はば = 0.12〜0.17（10）・0.10〜0.13（07）・0.14（09）。
//   からの たかさ ÷ はば は 0.5 くらい。てっぺんは 上から 0.34 の ところ（07）。帯は 10本で、あいだに 細い くらい みぞ。
//   絵は からの はば 124・たかさ 57、ふちの とげ 14〜22（ぜんたいの はばの 0.09〜0.14）、見おろす 角度 50度、ぜんたいの たかさ ÷ はば 0.87。
// - とげは からの 面に まっすぐ はやし、てっぺんから 放射に 10本の 帯に ならべる。5本は あかるく（くだあしの 出る 帯）、5本は こい みどりちゃいろ。
//   帯の さかいの とげは 帯の まんなかへ かたむけて、みぞを 見せる（ぜんぶ 同じ むきだと いがぐりや こけの 玉に 見える）
// - とげの 先は とがらせず、ほとんど 同じ 長さに そろえる（ムラサキウニ・ガンガゼの 長い はりと 分ける。タワシの 感じ）
const bafunUrchin = {
  group: 'echinoderm', level: 2, similar: ['longSpinedUrchin', 'slatePencilUrchin', 'sandDollar'],
  box: [-81, -72, 81, 68],
  draw(ctx) {
    const rnd = seeded(7311);
    const A = 62; // からの はばの はんぶん
    const TOP = 33; // 上の はんぶんの たかさ
    const LOW = 24; // 下の はんぶん（ひらたい）
    const E = 50 * RAD;
    const BANDS = 10;
    const TURN = 2; // 帯が まっすぐ 正面に こない ように ずらす 角度
    const [sE, cE] = [Math.sin(E), Math.cos(E)];
    const flat = (p) => [p[0], -(p[1] * sE + p[2] * cE)];
    const near = (p) => -p[1] * cE + p[2] * sE;
    const LIGHT = [-0.52, -0.28, 0.81];

    // からの 上の 点と、そこから まっすぐ 外へ むく むき（th = てっぺんからの 角度、ph = まわりの 角度）
    const onTest = (th, ph) => {
      const h = th < PI / 2 ? TOP : LOW;
      const [s, c] = [Math.sin(th), Math.cos(th)];
      const n = [(s * Math.cos(ph)) / A, (s * Math.sin(ph)) / A, c / h];
      const len = Math.hypot(...n);
      return { p: [A * s * Math.cos(ph), A * s * Math.sin(ph), h * c], n: n.map((v) => v / len) };
    };

    // とげの 下の 地（すきまから 白が 見えない ように、こい みどりちゃいろ）
    const under = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * PI * 2;
      const s = Math.sin(a);
      under.push([Math.cos(a) * (A + 2), s * Math.hypot(A * sE, (s < 0 ? TOP : LOW) * cE) + s * 2]);
    }
    shape(ctx, under, '#2f2b16', null);
    // からの はだ: 帯ごとの 色と、とげの あいだに 見える とても みじかい とげ（こちらを むいた とげの すきまが 黒い あなに 見えない ように）
    const skin = [[], [], []];
    for (let k = 0; k < BANDS; k++) {
      for (let i = 0; i < 90; i++) {
        const u = (rnd() * 2 - 1) * 0.94;
        const th = (6 + 104 * Math.sqrt(rnd())) * RAD;
        const { p, n } = onTest(th, (k * 36 + TURN + u * 18) * RAD);
        if (-n[1] * cE + n[2] * sE < 0) continue;
        skin[Math.abs(u) > 0.72 ? 2 : k % 2].push([...flat(p), 1.7 + rnd() * 1.5]);
      }
    }
    spots(ctx, skin[2], '#4a3d1f');
    spots(ctx, skin[0], '#8b8350');
    spots(ctx, skin[1], '#6f5a2e');

    // とげを ならべる
    const spines = [];
    for (let k = 0; k < BANDS; k++) {
      const mid = (k * 36 + TURN) * RAD;
      const pale = k % 2 === 0;
      for (let th = 3 * RAD; th < 128 * RAD; th += (4 / (A * 0.86)) * (0.9 + rnd() * 0.2)) {
        const round = (Math.sin(th) * A * PI * 2) / BANDS;
        const m = Math.max(1, Math.round(round / 4));
        for (let j = 0; j < m; j++) {
          // u = 帯の 中の 位置（-1〜1）。みぞの ところは あける
          // （りんかくに 出る とげは あけない。あけると、まっすぐな 切れこみが 入って かぼちゃの 形に 見える）
          const spot = m === 1 ? 0 : ((j + 0.5 + (rnd() - 0.5) * 0.7) / m) * 2 - 1;
          const e0 = onTest(th, mid).n;
          const front = Math.max(0, Math.min(1, (e0[2] * sE - e0[1] * cE) * 2.2));
          const u = spot * (1.02 - 0.12 * front);
          const ph = mid + u * 18 * RAD;
          const { p, n } = onTest(th + (rnd() - 0.5) * 0.05, ph);
          const facing = -n[1] * cE + n[2] * sE;
          if (facing < -0.36) continue;
          // りんかくに 出る とげは 半分くらいに まびいて、長さも ふぞろいに（つめすぎると けの 玉や コケに 見える）
          const fringe = facing < 0.3;
          if (fringe && rnd() < 0.42) continue;
          // かたむき: 帯の まんなかへ すこし、下（外）へ すこし、あとは ばらばら
          const side = [-Math.sin(ph), Math.cos(ph), 0];
          const lean = -(u ** 3) * 0.34 * front + (rnd() - 0.5) * 0.66;
          const down = 0.04 + (rnd() - 0.5) * 0.66;
          const dir = [n[0] + side[0] * lean + Math.cos(ph) * down, n[1] + side[1] * lean + Math.sin(ph) * down, n[2] - 0.05];
          const dl = Math.hypot(...dir);
          const L = (12 + 6.4 * Math.min(1, Math.sin(Math.min(th, PI / 2)) * 1.15)) * (0.78 + rnd() * (fringe ? 0.44 : 0.38)) * (1 - 0.16 * Math.abs(u) ** 3);
          const tip = p.map((v, i) => v + (dir[i] / dl) * L);
          const lit = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
          spines.push({ a: flat(p), b: flat(tip), z: near(p) + near(tip), lit: lit * (1 - 0.55 * Math.abs(u) ** 4) + (rnd() - 0.5) * 0.16, pale, red: rnd() < 0.2 });
        }
      }
    }
    spines.sort((s, t) => s.z - t.z);

    // 1だんぶんの とげ: くらい ふち → からだの 色 → あかるい 先。色は 光の あたりかたで 7だん × 帯 2しゅるい
    const TONES = 7;
    const body = [[[46, 38, 18], [128, 112, 56]], [[66, 64, 34], [196, 194, 128]]];
    const layer = (list) => {
      const quads = list.map(({ a, b }) => {
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const len = Math.hypot(dx, dy) || 1;
        // こちらを むいた とげは 点に 見えるので、先を すこし ふとく のこす
        const [nx, ny] = [-dy / len, dx / len];
        return [a, b, nx, ny];
      });
      const path = (from, to, wa, wb, pick) => {
        ctx.beginPath();
        quads.forEach(([a, b, nx, ny], i) => {
          if (!pick(list[i])) return;
          const [px, py] = [a[0] + (b[0] - a[0]) * from, a[1] + (b[1] - a[1]) * from];
          const [qx, qy] = [a[0] + (b[0] - a[0]) * to, a[1] + (b[1] - a[1]) * to];
          ctx.moveTo(px + nx * wa, py + ny * wa);
          ctx.lineTo(qx + nx * wb, qy + ny * wb);
          ctx.lineTo(qx - nx * wb, qy - ny * wb);
          ctx.lineTo(px - nx * wa, py - ny * wa);
          ctx.closePath();
        });
      };
      // ふちは 線で なぞらず、ひとまわり ふとい 形を 下に ぬる（なん千本も なぞると おそい）
      path(0, 1.02, 1.46, 0.84, () => true);
      ctx.fillStyle = '#2b2611';
      ctx.fill();
      for (let kind = 0; kind < 2; kind++) {
        for (let t = 0; t < TONES; t++) {
          const is = (s) => (s.pale ? 1 : 0) === kind && Math.max(0, Math.min(TONES - 1, Math.floor(s.lit * TONES))) === t;
          if (!list.some(is)) continue;
          const c = mix3(body[kind][0], body[kind][1], t / (TONES - 1));
          path(0, 1, 1.1, 0.46, is);
          ctx.fillStyle = css(c);
          ctx.fill();
          path(0.45, 1, 0.5, 0.4, (s) => is(s) && !s.red);
          ctx.fillStyle = css(mix3(c, [232, 218, 176], 0.5));
          ctx.fill();
          path(0.62, 1, 0.5, 0.32, (s) => is(s) && s.red);
          ctx.fillStyle = css(mix3(c, [150, 96, 66], 0.55));
          ctx.fill();
        }
      }
    };

    // くだあし（先に すいばんの ある 細い 糸）: とげより すこし 長く、あかるい 帯の 下の ほうから 何本か のびる
    const foot = (pts) => {
      stroke(ctx, pts, 'rgba(120,88,72,0.9)', 1.15);
      stroke(ctx, pts, 'rgba(214,186,160,0.95)', 0.6);
      const [x, y] = pts[pts.length - 1];
      disc(ctx, x, y, 1.35, '#d9bfa2', 'rgba(100,70,56,0.9)', 0.4);
    };
    for (const f of [[[-52, 22], [-66, 32], [-74, 43]], [[-44, 32], [-54, 46], [-57, 57]], [[24, 42], [31, 56], [30, 66]], [[55, 18], [69, 27], [79, 30]], [[49, 26], [62, 40], [71, 45]]]) foot(f);

    const STEPS = 12;
    const cut = (i) => Math.floor((spines.length * i) / STEPS);
    for (let i = 0; i < STEPS; i++) {
      layer(spines.slice(cut(i), cut(i + 1)));
      // とげで もって いる 貝がらの かけらと 小石（てまえの とげが 上に かさなる ように、とちゅうで 描く）
      if (i === 6) {
        const chip = [[36, -8, 1], [41, -15], [50, -18.6, 1], [55.6, -13], [55, -6.4, 1], [46, -2.6]];
        shape(ctx, chip.map(([x, y, k]) => (k ? [x + 0.6, y + 1.8, 1] : [x + 0.6, y + 1.8])), 'rgba(24,20,8,0.55)', null);
        shape(ctx, chip, lgrad(ctx, 38, -18, 52, -3, ['#e9e4d8', '#cfc4b4', '#9d9284']), '#5d5448', 0.55);
        within(ctx, chip, () => {
          for (const d of [0, 1, 2, 3]) stroke(ctx, [[36 + d * 3.4, -3 - d * 0.6], [42 + d * 4, -10 - d * 1.6], [47 + d * 5.4, -20 + d]], 'rgba(120,104,90,0.38)', 0.6);
        });
      }
    }
    // てっぺんの 小さな あかるい いた
    oval(ctx, 0, -28.6, 4.6, 2.8, 'rgba(28,24,10,0.4)');
    spots(ctx, [[-1.8, -30, 1.6], [1.5, -30.4, 1.7], [0, -28.2, 1.6], [2.8, -28.4, 1.2], [-2.9, -28.2, 1.1], [0, -31.3, 1.1]], '#c3b48c');
  },
};


// ---------- クモヒトデ（ニホンクモヒトデ） ----------

// ニホンクモヒトデ（真上から）。写真 01・02・05・08 を はかった:
//   うでの 長さ ÷ まんなかの はば = 2.9〜3.2（02。5本とも）、うでの つけねの ふとさ ÷ まんなかの はば = 0.24（02・08）・0.26（01）。
//   こい おびの 長さ ÷ うでの ふとさ = 0.6〜0.7（01・05）、よこの とげの 長さ ÷ うでの ふとさ = 0.2（01）。
//   絵は まんなか 42、うで 122〜130（3.0ばい）、つけね 10.6（0.25）、とげ 2.3。
// - うでは まんなかの ふちから 急に はじまる（ふつうの ヒトデは まんなかから なだらかに ひろがる）。先は 細く とがり、5本とも ちがう まがりかた
// - まんなかは うでの あいだが すこし ふくらむ まる。目や あたまは ない（ふくらみを 大きく すると クモや タコに 見える）
// - うろこの こまかい いた・よこの とげで、ヘビの ように つるつるに 見せない
const brittleStar = {
  group: 'echinoderm', level: 2, similar: ['starfish', 'crownofthorns', 'octopus'],
  box: [-114, -88, 102, 88],
  draw(ctx) {
    const rnd = seeded(4127);
    const N = 58; // うでの ふしの 数
    const R = 21;
    const W0 = 10.6;
    const PALE = [198, 183, 154];
    const DARK = [82, 76, 92];
    const SKIN = [136, 124, 126];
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

      // よこの とげ: 1ふしに 1本ずつ。みじかく、先は うでの 先の ほうへ すこし たおれる。からだの 下から 出す
      const thorns = [];
      for (let i = 5; i < N - 1; i++) {
        for (const s of [-1, 1]) {
          const [x, y] = at(i + (rnd() - 0.5) * 0.3, s * 0.8);
          const n = nor[i];
          const L = (0.8 + 2.3 * (1 - t(i)) ** 0.6) * (0.85 + rnd() * 0.3) + width(t(i)) * 0.1;
          const u = [n[1], -n[0]]; // うでの 先への むき
          const d = [n[0] * s + u[0] * 0.42, n[1] * s + u[1] * 0.42];
          const b = 0.55 + 0.45 * (1 - t(i));
          thorns.push([[x - u[0] * b, y - u[1] * b], [x + d[0] * L, y + d[1] * L], [x + u[0] * b, y + u[1] * b]]);
        }
      }
      ctx.beginPath();
      for (const [p, q, b] of thorns) {
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0], q[1]);
        ctx.lineTo(b[0], b[1]);
      }
      ctx.strokeStyle = '#7a6c62';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = '#e2d3b0';
      ctx.fill();

      shape(ctx, pts, css(PALE), '#4a4250', 0.8);
      within(ctx, pts, () => {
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
        // ふしの いた（うでを またぐ 細い 線）と こまかい てん
        ctx.beginPath();
        for (let k = 3; k < N; k++) trace(ctx, [at(k - 0.25, -1.05), at(k + 0.2, 0), at(k - 0.25, 1.05)], false);
        ctx.strokeStyle = 'rgba(44,38,56,0.34)';
        ctx.lineWidth = 0.45;
        ctx.stroke();
        const [a, b] = [[], []];
        for (let k = 0; k < 130; k++) (k % 3 ? a : b).push([...at(3 + 50 * rnd(), (rnd() * 2 - 1) * 0.86), 0.24 + rnd() * 0.3]);
        spots(ctx, a, 'rgba(48,40,58,0.45)');
        spots(ctx, b, 'rgba(232,220,196,0.45)');
        // まるみ: 光（左上）と はんたいの がわほど ひろく くらい。段が 見えない ように 8枚 かさねる
        for (let k = 0; k < 8; k++) {
          ctx.beginPath();
          for (const s of [-1, 1]) {
            const inner = c.map((_, q) => {
              const away = (nor[q][0] * 0.6 + nor[q][1] * 0.8) * s; // 1 = 右下を むく がわ
              return at(q, s * (1.02 - (0.2 + 0.62 * Math.max(0, away)) * ((k + 1) / 8)));
            });
            const outer = c.map((_, q) => at(q, s * 1.1)).reverse();
            // 点が こまかいので まっすぐ つなぐ（曲線の 計算を しない ぶん はやい）
            [...inner, ...outer].forEach((p, q) => (q ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
          }
          ctx.fillStyle = 'rgba(36,28,42,0.056)';
          ctx.fill();
        }
        // せなかの うすい つや
        const shine = c.map((_, q) => at(q, -(nor[q][0] * 0.6 + nor[q][1] * 0.8) * 0.42));
        for (const k of [0, 1, 2, 3]) stroke(ctx, shine.slice(4 + k * 2, N - 4 - k * 3), 'rgba(255,250,236,0.05)', 3.6 - k * 0.8);
      });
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
      spots(ctx, lo, 'rgba(48,40,60,0.36)');
      spots(ctx, hi, 'rgba(206,194,200,0.26)');
      // うでの つけねへ むかう 2まいずつの いた（うすい すじ）
      for (const a of angle) {
        for (const s of [-1, 1]) stroke(ctx, [[Math.cos(a + s * 0.24) * 20, Math.sin(a + s * 0.24) * 20], [Math.cos(a + s * 0.2) * 13.5, Math.sin(a + s * 0.2) * 13.5]], 'rgba(52,44,64,0.32)', 0.9);
      }
      // クリームいろの てん: まんなかに 1つ、まわりに ふぞろいに
      const cream = [[0.4, 0.2, 1.5]];
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4 + rnd() * 0.5;
        const q = 3.6 + Math.sqrt(i / 22) * 13 + (rnd() - 0.5) * 2;
        cream.push([Math.cos(a) * q, Math.sin(a) * q, 0.5 + rnd() * 0.75]);
      }
      spots(ctx, cream.map(([x, y, q]) => [x, y, q + 0.45]), 'rgba(214,198,168,0.28)');
      spots(ctx, cream, 'rgba(222,206,172,0.78)');
      edgeShade(ctx, body, '40,30,44', 5, 0.3);
    });
    // ふち: うでの あいだだけ。うでの つけねには 線を 入れない（はりつけた ように 見える）
    angle.forEach((g, k) => {
      const from = g + 0.25;
      const to = (k === 4 ? angle[0] + PI * 2 : angle[k + 1]) - 0.25;
      stroke(ctx, Array.from({ length: 12 }, (_, i) => onBody(from + ((to - from) * i) / 11)), '#4a4052', 0.8);
    });
  },
};


// ---------- ウメボシイソギンチャク ----------

// ウメボシイソギンチャク（ななめ 上から）。写真 45・52・53 を はかった:
//   しょくしゅの かんむりの はば ÷ つつの はば = 1.7（52・53）・1.4（45）、しょくしゅの 長さ ÷ つつの はば = 0.45〜0.5、
//   しょくしゅの つけねの ふとさ ÷ 長さ = 0.14〜0.17（52）、しょくしゅの ない まんなか ÷ かんむり = 0.33（52）、つつの たかさ ÷ はば = 0.8〜1。
//   絵は つつ 84（こし 76・あし 100）、かんむり 140（1.67）、しょくしゅ 32〜38、つけね 5。
// - しょくしゅは 192本（6・6・12・24・48・96 の 6つの わ。本物と 同じ 数え）。うちの わほど 立ち、そとの わほど よこへ ひろがって たれる
// - ぜんぶ 同じ あか。つつは こい ワインいろ、しょくしゅは あかるい あか。もようは ない（てんてんの ある ものは べつの 種類）
// - しょくしゅの すぐ 下に、あおい 小さな つぶ（周辺球）が すこしだけ のぞく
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
  box: [-78, -72, 78, 78],
  draw(ctx) {
    const rnd = seeded(9157);
    const E = 36 * RAD;
    const [sE, cE] = [Math.sin(E), Math.cos(E)];
    const TOPY = -14; // しょくしゅの ある 面（口盤）の まんなか
    const RD = 40;

    // いわ: あしの まわりに すこしだけ（りんかくを でこぼこに。まるい 板に すると お皿や おきものの 台に 見える）
    rock(ctx, [[-57, 60], [-53, 54], [-44, 51], [-30, 50], [0, 48], [34, 49], [46, 52], [54, 54], [59, 60], [55, 66], [43, 69], [27, 72.6], [6, 71], [-14, 73.4], [-31, 70.4], [-44, 70], [-55, 66]], rnd);
    shape(ctx, [[-52, 58], [-30, 50], [30, 50], [53, 57], [48, 65], [22, 69.6], [-16, 70.4], [-42, 65.6]], 'rgba(40,20,18,0.34)', null);

    // からだの つつ: 上が すこし ひろく、こしで くびれ、あしは いわの 上へ ひろがる。右と 左を すこし ちがえ、あしの ふちは なみうつ
    const col = [[-40, -14], [-42, 0], [-42.4, 12], [-40, 24], [-38.6, 34], [-41, 43], [-46.4, 50], [-49.6, 56], [-44, 60.4], [-36, 60], [-27, 64.6], [-14, 64], [-3, 67.4], [10, 65.8], [21, 67], [31, 63], [40, 62.6], [47, 57.4], [45.4, 50], [40.4, 42], [38.4, 32], [40.6, 20], [42.6, 8], [41, -14], [0, -30]];
    shape(ctx, col, lgrad(ctx, -46, 0, 46, 8, ['#8a121f', '#b01d2a', '#981522', '#700a17', '#4a060f']), RED_EDGE, 0.8);
    within(ctx, col, () => {
      // しょくしゅの かげ（上）と、あしの うすい ふち
      ctx.fillStyle = vgrad(ctx, 0, 32, ['rgba(40,2,8,0.72)', 'rgba(40,2,8,0.26)', 'rgba(40,2,8,0)']);
      ctx.fillRect(-60, -30, 120, 62);
      ctx.fillStyle = vgrad(ctx, 42, 68, ['rgba(30,0,6,0)', 'rgba(30,0,6,0.3)']);
      ctx.fillRect(-60, 42, 120, 30);
      // よこに めぐる とても うすい しわ（つるつるの まま、まるみだけ 見せる）
      for (let i = 0; i < 9; i++) {
        const y = 18 + i * 4.6;
        const [x0, x1] = [-34 + rnd() * 26, 6 + rnd() * 28];
        const sag = (x) => y + 6 * Math.sqrt(Math.max(0, 1 - (x / 46) ** 2)) - 3;
        const m = (x0 + x1) / 2;
        stroke(ctx, [[x0, sag(x0)], [(x0 + m) / 2, sag((x0 + m) / 2) + rnd() * 0.6], [m, sag(m)], [x1, sag(x1)]], `rgba(255,150,140,${0.05 + rnd() * 0.05})`, 0.9);
      }
      edgeShade(ctx, col, '34,0,8', 13, 0.5, 16);
      // ぬれた つや: 左の ほうに ぼんやりした ひかりと、とぎれとぎれの つよい ひかり（1本の まっすぐな 帯に すると ガラスびんに 見える）
      for (let k = 0; k < 10; k++) stroke(ctx, [[-23, 20 + k * 0.6], [-25, 30], [-23.6, 41 - k * 0.6]], 'rgba(255,200,190,0.045)', 12 - k);
      fills(ctx, [
        [[-29, 23], [-26, 21.6], [-23.4, 23.4], [-23, 26.4], [-25.4, 27.4], [-28.4, 26.4]],
        [[-22, 28], [-20, 28.4], [-20.6, 30.6], [-22.6, 30.4]],
        [[-28.6, 30.6], [-25.6, 30], [-24.6, 32.6], [-26.4, 36.4], [-28.4, 35]],
        [[-22.4, 35], [-21.2, 35.2], [-21.6, 37], [-22.8, 36.6]],
        [[-29, 52.6], [-22, 55.8], [-14, 57], [-14.4, 58.2], [-22.6, 57.2], [-29.6, 54]],
        [[14, 46], [18, 45], [18.4, 46], [14.6, 47]],
      ], 'rgba(255,240,236,0.66)');
    });

    // しょくしゅの すぐ 下の あおい つぶ（しょくしゅの すきまから ところどころ のぞく。きれいに ならべると くびかざりに 見える）
    for (let i = 0; i < 13; i++) {
      const a = (20 + i * 11.6 + (rnd() - 0.5) * 9) * RAD;
      const [x, y] = [Math.cos(a) * 41.6, 6 + Math.sin(a) * 21 + (rnd() - 0.5) * 1.4];
      const q = 1.05 + rnd() * 0.45;
      disc(ctx, x, y, q, rgrad(ctx, x - 0.4, y - 0.5, q * 1.5, ['#8fb2dc', '#5078b8', '#34437e']), 'rgba(40,14,50,0.7)', 0.35);
    }

    // しょくしゅの ある 面: まんなかは なめらかで、口が すこし もりあがる
    const top = ell(0, TOPY, RD * 1.02, RD * sE * 1.02, 30);
    shape(ctx, top, '#7d0f1b', null);
    for (let i = 0; i < 14; i++) shape(ctx, ell(0, TOPY, RD * (0.9 - i * 0.024), RD * sE * (0.9 - i * 0.024), 24), `rgba(206,70,60,${0.05 + i * 0.012})`, null);
    ctx.beginPath();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * PI * 2 + rnd() * 0.06;
      ctx.moveTo(Math.cos(a) * 8, TOPY - 1 + Math.sin(a) * 4.4);
      ctx.lineTo(Math.cos(a) * 23, TOPY + Math.sin(a) * 13.4);
    }
    ctx.strokeStyle = 'rgba(120,14,24,0.24)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
    oval(ctx, 0, TOPY - 1.4, 8, 4.6, rgrad(ctx, -2, TOPY - 4, 10, ['#e57460', '#c94840', '#ad2c30']), 'rgba(110,10,20,0.3)', 0.4);
    shape(ctx, [[-5, TOPY - 1.6], [-2, TOPY - 2.8], [2.4, TOPY - 2.7], [5, TOPY - 1.2], [2, TOPY - 0.2], [-2.4, TOPY - 0.4]], '#5c0812', null);

    // しょくしゅ: 6つの わ。[はえる ところ（ふちを 1）, 本数, つけねの 立ちあがり, 先の 立ちあがり（度）, 長さ]
    const rings = [[0.56, 6, 80, 62, 32], [0.63, 6, 74, 52, 34], [0.71, 12, 66, 42, 36], [0.8, 24, 54, 26, 37], [0.9, 48, 40, 6, 36], [1, 96, 22, -22, 33]];
    const list = [];
    for (const [q, n, up0, up1, len] of rings) {
      const off = rnd();
      for (let i = 0; i < n; i++) {
        const a = ((i + off + (rnd() - 0.5) * 0.7) / n) * PI * 2;
        const L = len * (0.82 + rnd() * 0.3);
        // 手前の しょくしゅは、見る 人の ほうへ まっすぐ むくと 点に つぶれる。うちの わは 上へ 立て、そとの 2つの わは 下へ たらす
        const f = Math.max(0, -Math.sin(a)) ** 1.5; // sin が マイナス = 手前
        const e0 = up0 + (q < 0.85 ? 86 - up0 : q < 0.95 ? -48 : -30) * f + (rnd() - 0.5) * 22 * (1 - f * 0.4);
        const e1 = up1 + (q < 0.85 ? 80 - up1 : q < 0.95 ? -52 : -30) * f + (rnd() - 0.5) * 34 * (1 - f * 0.4);
        const twist = (rnd() - 0.5) * 0.5;
        let p = [Math.cos(a) * RD * q, Math.sin(a) * RD * q, 0];
        const line = [];
        for (let k = 0; k <= 5; k++) {
          line.push([p[0], TOPY - (p[1] * sE + p[2] * cE)]);
          const t = k / 5;
          const e = (e0 + (e1 - e0) * t) * RAD;
          const b = a + twist * t;
          p = [p[0] + Math.cos(e) * Math.cos(b) * (L / 5), p[1] + Math.cos(e) * Math.sin(b) * (L / 5), p[2] + Math.sin(e) * (L / 5)];
        }
        list.push({ line, y: Math.sin(a) * q, q, w: 4.7 - q * 0.5 + rnd() * 0.6, tone: rnd() });
      }
    }
    list.sort((p, q) => q.y - p.y);
    for (const { line, w, y, q, tone } of list) {
      const n = line.length;
      const [l, r] = [[], []];
      line.forEach((p, i) => {
        const a = line[Math.max(0, i - 1)];
        const b = line[Math.min(n - 1, i + 1)];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const h = (w * (1 - 0.72 * (i / (n - 1)) ** 1.25)) / 2;
        const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
        l.push([p[0] + nx * h, p[1] + ny * h]);
        r.push([p[0] - nx * h, p[1] - ny * h]);
      });
      const [s, e] = [line[0], line[n - 1]];
      const tip = [e[0] + (e[0] - line[n - 2][0]) * 0.12, e[1] + (e[1] - line[n - 2][1]) * 0.12];
      // むこうがわ ほど すこし くらい。つけねは こく、先は あかるい
      const k = 0.5 - y * 0.32 + (tone - 0.5) * 0.36;
      const pts = [...l, tip, ...r.reverse()];
      shape(ctx, pts, lgrad(ctx, ...s, ...e, [css(mix3([184, 50, 48], [126, 12, 24], Math.max(0, Math.min(1, (q - 0.7) / 0.28)))), css(mix3([176, 24, 34], [212, 44, 46], k)), css(mix3([204, 48, 48], [234, 88, 74], k))]), null);
      // ふちは つけねに 入れない（口の 面から 生えて いる ように）
      stroke(ctx, [...pts.slice(1, n), tip, ...pts.slice(n + 1, -1)], 'rgba(84,4,14,0.62)', 0.45);
      const lit = line.map((p, i) => [p[0] - w * 0.16 * (1 - i / n), p[1] - w * 0.12]);
      stroke(ctx, lit.slice(1, n - 1), 'rgba(255,190,172,0.3)', 0.6);
    }
  },
};


// 2まいめ: しおが ひいて しょくしゅを しまった ところ。写真 14・49・50・59 を はかった:
//   たかさ ÷ はば = 0.78（49）・0.9（14。たてに なって いる）、てっぺんの くぼみ ÷ はば = 0.2〜0.25（50）。絵は はば 92・たかさ 74（ななめ 上から 見た 分も 入る）、くぼみ 21。
// - つるつるの こい あかの 玉。よこの 面は ほとんど まっすぐ 立ち、あしが いわに ひろがる（ただの 玉に すると トマトや うめぼしの 実に 見える）
// - てっぺんは すぼまった 口: うすい わの しわと、中に しまった しょくしゅの 先が すこし 見える
// - ぬれた しろい ひかりは ふぞろいに。となりに 小さい もう 1ぴきと フジツボを おいて、いその いわの 上だと わかる ように
function closedAnemone(ctx, cx, cy, k, rnd, wide = 1) {
  const at = (list) => list.map(([x, y, c]) => (c ? [cx + x * k * wide, cy + y * k, c] : [cx + x * k * wide, cy + y * k]));
  // 左の かたが 高く、右へ すこし なだれる（左右を そろえると ゼリーや ヘルメットに 見える）
  const body = at([[-45.4, 12], [-47.6, -3], [-46, -19], [-38.6, -34], [-26, -43.6], [-12, -46], [-3, -44.8], [6, -45.4], [19, -42.6], [32.6, -33.4], [42, -19], [46, -3], [44.6, 11], [49, 18.4], [46, 23.4], [36, 24.6], [27, 28.6], [13, 28], [1, 30.6], [-14, 28.4], [-25, 29.4], [-35, 25], [-45, 24.4], [-51, 18.6]]);
  const S = (v) => v * k;
  // いわに おちる かげ
  shape(ctx, at([[-55, 18], [-30, 12], [30, 12], [56, 18], [50, 28], [14, 34], [-26, 33], [-50, 28]]), 'rgba(38,18,16,0.34)', null);
  shape(ctx, body, rgrad(ctx, cx - S(16), cy - S(20), S(74), ['#bb2f2e', '#a62427', '#86161f', '#5e0c16', '#420810']), RED_EDGE, 0.8);
  within(ctx, body, () => {
    // くぼみを とりかこむ とても うすい わの しわ
    for (let i = 0; i < 9; i++) {
      const q = 15 + i * 4.4;
      const a0 = rnd() * 6;
      ctx.beginPath();
      trace(ctx, Array.from({ length: 12 }, (_, j) => {
        const a = a0 + j * (0.2 + (i % 3) * 0.05);
        return at([[-3 + Math.cos(a) * q, -32 + i * 1.7 + Math.sin(a) * q * 0.5]])[0];
      }), false);
      ctx.strokeStyle = i % 2 ? 'rgba(50,0,8,0.16)' : 'rgba(255,140,126,0.12)';
      ctx.lineWidth = S(1);
      ctx.stroke();
    }
    ctx.fillStyle = vgrad(ctx, cy + S(6), cy + S(31), ['rgba(30,0,6,0)', 'rgba(30,0,6,0.36)']);
    ctx.fillRect(cx - S(60) * wide, cy + S(6), S(120) * wide, S(30));
    edgeShade(ctx, body, '34,0,8', S(16), 0.5, 18);
    // 下の ほうの、いわから はねかえる うすい ひかり
    for (let i = 0; i < 6; i++) stroke(ctx, at([[-34 + i * 3, 19 + i * 0.6], [-14, 23.6], [8, 24.4], [30 - i * 3, 20.6 + i * 0.5]]), 'rgba(255,130,110,0.03)', S(6 - i * 0.8));
  });
  // てっぺんの くぼみ: すぼまった くちびる → くらい あな → しまった しょくしゅの 先
  const [dx, dy] = at([[-3, -32]])[0];
  for (let i = 0; i < 16; i++) oval(ctx, dx, dy + S(0.4), S(17.5 - i * 0.5), S(8 - i * 0.24), 'rgba(48,0,8,0.034)');
  oval(ctx, dx, dy, S(10.6), S(4.7), lgrad(ctx, dx, dy - S(5), dx, dy + S(5), ['#8f1822', '#b32a2f', '#c9483f']));
  ctx.beginPath();
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * PI * 2 + (rnd() - 0.5) * 0.14;
    ctx.moveTo(dx + Math.cos(a) * S(4.4), dy + Math.sin(a) * S(2));
    ctx.lineTo(dx + Math.cos(a) * S(9.6 + rnd()), dy + Math.sin(a) * S(4.2));
  }
  ctx.strokeStyle = 'rgba(70,2,12,0.5)';
  ctx.lineWidth = S(0.7);
  ctx.stroke();
  shape(ctx, [[-5.4, 0.2], [-3, -1.8], [0.4, -2.3], [3.8, -1.6], [5.6, 0.3], [3, 1.9], [-0.6, 2.3], [-3.8, 1.6]].map(([x, y]) => [dx + S(x), dy + S(y)]), '#2e0309', null);
  for (const [x, y, q] of [[-3, 0.4, 1.1], [-1.1, -0.7, 1.05], [0.8, 0.6, 1.2], [2.6, -0.4, 1.05], [-0.9, 1.1, 0.9], [3.6, 0.6, 0.8]]) oval(ctx, dx + S(x), dy + S(y), S(q), S(q * 0.75), rgrad(ctx, dx + S(x - 0.4), dy + S(y - 0.4), S(1.4), ['#ec6a58', '#c42c32', '#8c1420']));
  // ぬれた ひかり
  for (let i = 0; i < 12; i++) stroke(ctx, at([[-31, -21 + i * 0.7], [-34, -9], [-32.6, 3 - i * 0.7]]), 'rgba(255,206,196,0.037)', S(15 - i * 1.1));
  for (let i = 0; i < 8; i++) stroke(ctx, at([[15 + i * 0.6, -33], [24, -28], [31 - i * 0.6, -20]]), 'rgba(255,206,196,0.028)', S(10 - i));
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
  bafunUrchin: [[-60, 30], [10, 10], [70, -2], [-20, 0]],
  brittleStar: [[-73, -19], [0, 0], [71, -37], [36, 51]],
  beadletAnemone: [[10, 44], [46, -30], [-37, 37, -1]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
beadletAnemone.alt = { ...beadletClosed, marks: [[0, 14, -8]] };
