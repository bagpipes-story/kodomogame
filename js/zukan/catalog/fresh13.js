// catalog/fresh13.js — たんすいの ずかん画 その12（v0.50.0 で 足した せかいの さかな 5種: ミドリフグ・アフリカハイギョ・たんすいエイ・エレファントノーズ・ヨツメウオ）
// なかま（GROUPS）と タブ（ORDERS）は fresh.js。描く 部品は うみの sea.js（fish・fin・eye・eelBody・ribbonFin）。
// きまり（fresh2.js〜fresh10.js と 同じ）: 真横・左むき（エイだけ 上から・あたまが 左）、りんかくは 種類ごとに せなかと おなかの 点を 手で 決める。
// 5種とも まず かげ（シルエット）で 分かれる ように した:
//   ミドリフグ＝まるい あたまと ほそい おの こん棒形・うしろに よった 小さな ひれ・はらびれ なし／
//   アフリカハイギョ＝ふとい つつ形（ゆるい まがり 1つ だけ）・からだから はなれて たれる 4本の むちの ひれ・まるい はなさき・だんだん ほそく とがる お／
//   たんすいエイ＝ほぼ まるい おさらと、つけねの ふとい みじかい お（フライパンの 形）／
//   エレファントノーズ＝前へ のびる したあご・上下で むかい合う かまの 形の ひれ・とても ほそい おの つけね／
//   ヨツメウオ＝長い つつ形と、あたまの 線より 上に とびでた 2つの め
// たしかめ方: 5種とも 文の 資料だけ（写真の サイトは この ときも、2回めの 直しの ときも 開けなかった）。数字は 種類ごとの コメントに 書いた。写真と まだ くらべて いない

import { PI, ell, trace, shape, stroke, disc, oval, within, vgrad, hgrad, lgrad, rgrad, gloss, seeded, resample, snake, volume, fill3d } from '../draw.js';
import { fin, eye, fish, bothY, edgeY, scales } from './sea.js';

// ---------- 部品（この ファイルだけ） ----------

// 芯に そった 太さの かわる 形（糸の ひれ・しま・ひび）。w は 点ごとの はば
const strip = (spine, w, n = 22) => snake(spine, w, n).outline;

// ふぞろいな まるい てん（まんまるを ならべると シールや みずたまの ぬのに 見えるので、1つずつ ふちを ゆがめる）
function spot(ctx, x, y, rx, ry, color, rnd, { rot = 0, rough = 0.16, soft = null } = {}) {
  const pts = ell(0, 0, 1, 1, 9).map(([a, b]) => {
    const k = 1 - rough / 2 + rnd() * rough;
    const px = a * rx * k;
    const py = b * ry * k;
    return [x + px * Math.cos(rot) - py * Math.sin(rot), y + px * Math.sin(rot) + py * Math.cos(rot)];
  });
  shape(ctx, pts, color, soft, soft ? 0.7 : 0);
}

// おびれを からだの 先と つなぐ。からだの 先の ふちが そのまま 見えると、四角い きりかぶに ひれを さしこんだ ように 見えた。
// ひれを 先の 上に かさね、はだの 色を ひれの つけねへ すこしずつ うすく のばし、りんかくは からだから ひれへ ひとつづきに 引く。
// F.pts ＝ ひれの 外形（上の つけね → 先 → 下の つけね の じゅん）、skin ＝ おの つけねの はだの 色、reach ＝ はだが ひれへ のびる 長さ。
// F.neck ＝ [上の ふち, 下の ふち]（どちらも 前 → うしろ）。つけねが ほそく くびれる 種類で わたす（わたさないと はだの 色が からだの 外へ はみだして にじみに 見えた）
function tailJoin(ctx, F, skin, edge, reach, width = 0.6) {
  const [x0, top] = F.pts[0];
  const bottom = F.pts[F.pts.length - 1][1];
  const mid = (top + bottom) / 2;
  fin(ctx, F.pts.map(([x, y], i) => (i === 0 || i === F.pts.length - 1 ? [x, y, 1] : [x, y])), F.tone, null, { ...F, shade: false });
  const [neckUp, neckDown] = F.neck ?? [[[x0 - 9, top - 0.4]], [[x0 - 9, bottom + 0.4]]];
  within(ctx, [...neckUp, ...F.pts, ...neckDown.slice().reverse()], () => {
    [0.16, 0.2, 0.26, 0.34, 0.5, 0.9].forEach((a, i) => {
      const k = 1 - i / 6;
      const x = x0 - 5 * k - 0.6;
      ctx.globalAlpha = a;
      shape(ctx, [[x, top - 3, 1], [x0 + reach * k * 0.5, top - 3, 1], [x0 + 1 + reach * k * 0.86, (top + mid) / 2], [x0 + 1 + reach * k, mid], [x0 + 1 + reach * k * 0.86, (bottom + mid) / 2], [x0 + reach * k * 0.5, bottom + 3, 1], [x, bottom + 3, 1]], skin);
    });
    ctx.globalAlpha = 1;
    const [B, T] = [resample(F.base, F.n), resample(F.tip, F.n)];
    B.forEach((b, i) => stroke(ctx, [[b[0] + 1.6, b[1]], [b[0] + (T[i][0] - b[0]) * 0.4, b[1] + (T[i][1] - b[1]) * 0.4]], F.ray, 0.3, false));
  });
  stroke(ctx, F.pts, edge, width);
}

// せなかの 色を おなかの 白へ やわらかく つなぐ。line = さかいの 線（左→右）、top = せなかの 上の はし。
// すこしずつ 下げて かさねる（1まいで ぬると さかいが 切り紙の ように かたい）
function backTone(ctx, line, top, tone, alphas = [0.28, 0.34, 0.5, 1], step = 1.3) {
  const [x0] = line[0];
  const [x1] = line[line.length - 1];
  ctx.save();
  alphas.forEach((a, i) => {
    const d = (alphas.length - 1 - i) * step;
    ctx.globalAlpha = a;
    shape(ctx, [[x0 - 4, top, 1], ...line.map(([x, y]) => [x, y + d]), [x1 + 4, top, 1]], tone);
  });
  ctx.restore();
}

// せびれ・しりびれの つけねを はだの 色で ひれへ とけこませる（つけねに はいいろの かげの 帯を おくと、あとから はった シールに 見えた）。
// base ＝ からだの ふちの 線、tip ＝ ひれの 先の 線（同じ むき）
function rootTone(ctx, base, tip, skin) {
  const [B, T] = [resample(base, 7), resample(tip, 7)];
  ctx.save();
  [0.5, 0.38, 0.27, 0.17].forEach((d, i) => {
    ctx.globalAlpha = 0.16 + i * 0.12;
    shape(ctx, [...B.map(([x, y], k) => [x, y, ...(k % 6 ? [] : [1])]), ...B.map(([x, y], k) => [x + (T[k][0] - x) * d, y + (T[k][1] - y) * d, ...(k % 6 ? [] : [1])]).reverse()], skin);
  });
  ctx.restore();
}

// ---------- ミドリフグ ----------
// 資料の 数字（文だけ）: 10〜15cm。まるく ずんぐり。ひたいが ひろく、目は すこし もり上がる。口は 小さい。上は あかるい きみどりに くろい まるい てん、下は まっしろ。
// 編集の 決まり: 高さ ÷ おびれを のぞく 長さ ＝ 0.42〜0.45（この 絵は 0.44）。せびれと しりびれは 小さく まるく、うしろで むかい合う。はらびれは ない。
// トラフグの 白い わの もん・ハリセンボンの 長い とげは 描かない
const PUF = {
  edge: '#3c4a1c',
  lime: ['#f0ec84', '#d2dc58', '#9cb43a'],
  fin: ['rgba(246,248,206,0.95)', 'rgba(222,230,150,0.92)', 'rgba(166,180,86,0.92)'],
  ray: 'rgba(84,98,34,0.42)',
  black: '#1b1d14',
};
// 口: からだの 先が そのまま くちばしの ような 2まいの 歯（上と 下。ぞうげ色）で、まわりを はだの くちびるが かこむ。
// 歯は 先の ほうに すこし だけ のぞかせる（口の 先を ぜんぶ 白く すると、はりつけた 小さな ふえに 見えた）。
// くちびるを うすい はだ色に して 口の はしを 下げると、人の くちびるに 見えた。x, y ＝ 口の まんなか（からだの 先）
function pufferMouth(ctx, body, x, y) {
  within(ctx, body, () => {
    ctx.fillStyle = rgrad(ctx, x + 1.4, y, 5, ['rgba(232,230,168,0.95)', 'rgba(228,226,150,0.6)', 'rgba(228,226,150,0)']);
    ctx.fillRect(x - 4, y - 5.4, 11, 11);
    shape(ctx, [[x - 3, y - 1.5, 1], [x - 0.3, y - 1.3], [x + 0.7, y - 0.7], [x + 1, y + 0.2], [x + 0.7, y + 1], [x - 0.3, y + 1.6], [x - 3, y + 1.8, 1]], '#f3eccf', 'rgba(92,98,36,0.55)', 0.35);
    stroke(ctx, [[x - 2, y + 0.1], [x + 1, y + 0.25], [x + 3.4, y + 0.9]], 'rgba(48,44,22,0.8)', 0.42); // 上の 歯と 下の 歯の さかい → 口の はし
  });
}
// 目の まわりの もり上がり。はっきりした 線だと 漫画の まゆげに 見えたので、はばの ひろい うすい かげだけ
function pufferBrow(ctx, x, y) {
  for (const [w, a] of [[2.4, 0.1], [1.3, 0.13]]) stroke(ctx, [[x - 5.9, y - 1], [x - 4.2, y - 4.6], [x, y - 6.1], [x + 4.2, y - 4.6], [x + 5.8, y - 1.2]], `rgba(78,88,24,${a})`, w);
}
const greenPuffer = {
  group: 'freshPuffer', level: 2, similar: ['archerfish', 'discus'],
  box: [-56, -25, 59, 25],
  draw(ctx) {
    // いちばん 高い ところは 前より（x -26 あたり）。まんなかを 高く すると レモンや マンゴーの 形に 見えた。ひたいは まるく 立てる
    const body = [[-54.6, 0.9], [-54, -0.9], [-52.5, -2.2], [-51.7, -5.4], [-48.8, -11.4], [-42.4, -16.8], [-33, -19.7], [-22, -19.8], [-9, -18], [4, -14.6], [15, -10.8], [25, -7.4], [33, -5.7], [38, -5.2], [38.6, 0.2], [38, 5.4], [32, 6], [23, 8.4], [11, 12.6], [-3, 16.8], [-16, 19.3], [-28, 19.6], [-38.6, 17.4], [-46.4, 12.8], [-50.8, 7.8], [-52.4, 4.8], [-54.2, 3.6]];
    fish(ctx, {
      edge: PUF.edge,
      finTone: PUF.fin,
      back: [
        // せびれと しりびれ（小さく まるい。うしろに よって、上下で むかい合う）
        { pts: [[13.4, -9.6], [16.6, -17.4], [21.2, -22.4], [26.4, -21.8], [28.8, -17.2], [28.4, -11.6], [27, -5]], base: [[13.8, -11], [27, -6]], tip: [[17.4, -19.2], [21.2, -22.4], [26.4, -21.8], [28.8, -13]], n: 11, ray: PUF.ray, branch: true, shade: false },
        { pts: [[14.6, 9.6], [17.4, 18], [22, 22.6], [27, 21.8], [29.4, 17.4], [29, 12], [27.6, 5]], tone: ['rgba(255,255,248,0.96)', 'rgba(238,240,208,0.94)', 'rgba(188,196,130,0.92)'], base: [[15, 11], [28, 6.4]], tip: [[18, 19.6], [22, 22.6], [27, 21.8], [29.4, 13]], n: 11, ray: PUF.ray, branch: true, shade: false },
      ],
      body,
      stops: ['#fdfdf6', '#ffffff', '#ffffff', '#f4f4ee'],
      pattern(c) {
        backTone(c, [[-54, 0.6], [-46, 3.4], [-34, 4.8], [-18, 5.6], [0, 5], [16, 3.6], [28, 2.8], [42, 3.4]], -26, rgrad(c, -34, -14, 66, [...PUF.lime, '#86a032']));
        // ひたいの きんいろ
        c.fillStyle = rgrad(c, -36, -12, 18, ['rgba(255,226,96,0.6)', 'rgba(255,226,96,0)']);
        c.fillRect(-56, -30, 40, 36);
      },
      gill: [[-24.4, 1.4], [-23.6, 4.8], [-24.8, 8.6]],
      nostril: [-48.4, -4.8],
      eye: [-37.6, -5.6, 5, { iris: '#c9b440', pupilR: 0.56 }],
      after(c) {
        // おなかの 白（しるし）を もどす: まるみの かげで はいいろに しずむ ので、ふちの かげだけ のこして 明るく する（むなびれは その あとで 描く）
        within(c, body, () => {
          for (const d of [2.6, 1.6, 0.8]) shape(c, [[-48, 6, 1], [-20, 7.6], [10, 6.6], [32, 4.4, 1], [23, 8.4 - d], [11, 12.6 - d], [-3, 16.8 - d], [-16, 19.3 - d], [-28, 19.4 - d], [-38, 16.4 - d], [-45, 12 - d]], 'rgba(255,255,255,0.42)');
        });
        within(c, body, () => {
          // せなかの てり（さきは ほそく きえる）。てんは その 上に 描く（てりを 上に かさねると くろい てんが はいいろに なった）
          shape(c, strip([[-44, -10.6], [-30, -15.6], [-14, -15.6], [2, -11.8], [16, -7.4]], [0, 3.4, 4.2, 3, 0]), 'rgba(255,255,230,0.2)');
          shape(c, strip([[-41, -12.4], [-28, -16.2], [-14, -16], [0, -12.6]], [0, 1.1, 1.3, 0]), 'rgba(255,255,255,0.3)');
          // くろい まるい てん（ちらばる。列に しない。上の ふちに 近いほど うすく つぶれて 見える）。あたまと おの つけねは 小さい
          const r = seeded(13011);
          for (const [x, y, rx, ry, rot] of [
            [-27, -14.6, 3.4, 2.5, -0.2], [-14.6, -16.4, 4.2, 2.3, 0.04], [-1.4, -14.6, 3.9, 2.8, 0.2], [10.4, -9.6, 3.5, 2.3, 0.35], [-20.6, -7.2, 4.4, 4],
            [-7.4, -8, 4.7, 4.2], [4.6, -5.4, 4.2, 3.9], [16.6, -5.4, 3.4, 3], [-14, 1.8, 3.2, 3.3], [-1.6, 2, 3.6, 3.2], [10.4, 2.4, 2.9, 2.7], [20.6, 0.8, 2.6, 2.4],
            [24.2, -5.4, 1.9, 1.4, 0.2], [27, 1.2, 1.7, 1.6], [29.8, -3.2, 1.5, 1.3], [-37.4, -14.6, 2.1, 1.4, -0.4], [-31.6, 1.6, 2, 1.9], [-28.4, -3.4, 1.5, 1.4], [-44.4, -8.2, 1.3, 1], [-45, -1, 1.2, 1.1],
          ]) spot(c, x, y, rx, ry, PUF.black, r, { rot: rot ?? 0, soft: 'rgba(40,46,16,0.35)' });
        });
        // むなびれ（えらの あなの すぐ うしろの まるい おうぎ）
        fin(c, [[-21.6, 2.2], [-15.4, -0.4], [-9.6, 1.6], [-7.6, 7], [-9.4, 12.6], [-15, 14.4], [-20.6, 11.4], [-22.2, 7.6]], PUF.fin, PUF.edge, { base: [[-21.4, 2.8], [-21.8, 7.6]], tip: [[-15.4, -0.4], [-9.6, 1.6], [-7.6, 7], [-9.4, 12.6], [-15, 14.4], [-20, 11.6]], n: 11, ray: PUF.ray, branch: true, shade: false });
        pufferBrow(c, -37.6, -5.6);
        // おびれ（まるい おうぎ。切れこまない）
        tailJoin(c, { pts: [[36.6, -5.3], [42.4, -7.8], [50.6, -10.8], [56, -6.4], [57.6, 0.2], [56, 6.8], [50.6, 11.2], [42.4, 8.2], [36.6, 5.5]], tone: PUF.fin, base: [[37, -4.6], [37.6, 0.2], [37, 4.8]], tip: [[50.6, -10.8], [56, -6.4], [57.6, 0.2], [56, 6.8], [50.6, 11.2]], n: 11, ray: PUF.ray, branch: true }, vgrad(c, -5.4, 5.6, ['#7a8f31', '#8ba337', '#90a83c', '#a9ba5e', '#d9dfae']), PUF.edge, 14);
        rootTone(c, [[14.6, -11.4], [20, -9.4], [27.2, -6.9]], [[17.4, -19.2], [23.6, -22], [28.6, -14]], '#a4b944');
        rootTone(c, [[15.4, 11.8], [21, 9.4], [28, 7.2]], [[18, 19.6], [24, 22.4], [29.2, 14]], '#eceecb');
        pufferMouth(c, body, -54, 1.2);
      },
    });
  },
};
// 2まいめ: 水を のんで まるく ふくらんだ すがた。おなかだけが まんまるに ふくらみ、せなかと てんは 上の 1/3 に ひきのばされる。
// とげは おなかの ごく みじかい つぶつぶ だけ（長い とげは ハリセンボン）。目と 口の 大きさは 1まいめと 同じに して、同じ さかなが ふくらんだ と わかる ように
const puffedPuffer = {
  box: [-51, -42, 68, 43],
  draw(ctx) {
    const edge = PUF.edge;
    const ray = PUF.ray;
    // 口の すぐ 下で ほんの すこし くびれて（ふかく くびれさせると、ふくろを ぶらさげた ように 見えた）、おなかは 口先と 同じ くらい 前へ ふくらむ（まっすぐ 下げると どんぶりや 気球に 見えた）
    const body = [[-48.6, -13], [-48, -14.9], [-46.4, -16.2], [-44, -19], [-38.8, -25.6], [-30, -31.8], [-18, -35.4], [-4, -36], [10, -33.2], [23, -27.6], [33.6, -21.6], [41, -17.8], [46.4, -16.6], [47, -11.4], [46.4, -5.8], [44, -2.2], [41.8, 4], [38.2, 14], [31.4, 25.4], [18.4, 35.6], [1, 40], [-17.4, 38.4], [-32.6, 31.4], [-42.6, 21], [-47, 9.6], [-47.6, 0.6], [-46.4, -5.6], [-46.4, -9.2], [-48.2, -11]];
    fin(ctx, [[21, -26], [25, -35], [30.8, -39.6], [36.6, -38], [38.2, -32], [36.6, -25], [35, -18.6]], PUF.fin, edge, { base: [[21.6, -27], [35, -19.6]], tip: [[26, -36.4], [30.8, -39.6], [36.6, -38], [38, -26]], n: 11, ray, branch: true, shade: false });
    rootTone(ctx, [[22.6, -28.4], [29, -24.8], [35.4, -21]], [[26, -36.4], [32, -39.4], [37.8, -28]], '#a4b944');
    // しりびれは おの つけねの 下から、おなかの うしろの ふちまで ひろく つながる（ちいさい つけねだと とれかけて 見えた）
    fin(ctx, [[33, 13], [41, 18.4], [48, 18.8], [52.6, 14.4], [53, 7.4], [50.4, 0.6], [46.6, -6.6], [38, -8]], ['rgba(255,255,248,0.96)', 'rgba(238,240,208,0.94)', 'rgba(188,196,130,0.92)'], edge, { base: [[36.6, 12.6], [40.6, 2], [44, -5.4]], tip: [[42, 18.6], [48, 18.8], [52.6, 14.4], [53, 7.4], [50, -0.4]], n: 12, ray, branch: true, shade: false });
    rootTone(ctx, [[37.6, 12.6], [41, 2], [44.6, -5]], [[43, 18.6], [52.4, 13], [50.4, 0.4]], '#f6f7e4');
    // りんかくの とげ（ごく みじかい 三角。白い おなかの ところ だけ。ほそい 線だと ぬいめや 毛に 見えた）
    const rim = resample([[-47.6, 2], [-47.4, 9.6], [-42.6, 21], [-32.6, 31.4], [-17.4, 38.4], [1, 40], [18.4, 35.6], [31.4, 25.4], [36.6, 17]], 38);
    rim.forEach(([x, y], i) => {
      const k = 1 + ((i * 7) % 5) * 0.2; // 長さと むきは ふぞろいに（そろえると はぐるまの はや ぬいめに 見えた）
      const t = Math.atan2(y - 3, x) + (((i * 5) % 7) - 3) * 0.07;
      const [u, v] = [Math.cos(t), Math.sin(t)];
      shape(ctx, [[x - v * 0.6 - u, y + u * 0.6 - v, 1], [x + u * k, y + v * k, 1], [x + v * 0.6 - u, y - u * 0.6 - v, 1]], '#eef0e2', '#7c8460', 0.26);
    });
    shape(ctx, body, rgrad(ctx, -12, 4, 58, ['#ffffff', '#ffffff', '#f6f6f0', '#d6d8ce']), edge, 0.6);
    within(ctx, body, () => {
      // さかいは まんなかが さがった ゆるい まるみ（まっすぐだと ペンキの 線に 見えた）。すこし でこぼこ させる
      backTone(ctx, [[-52, -14], [-45, -10], [-37, -6.6], [-29, -5.4], [-20, -3], [-11, -3.4], [-2, -1.6], [7, -3.4], [15, -3.6], [23, -6.6], [31, -7.2], [39, -9.4], [52, -9]], -46, rgrad(ctx, -30, -30, 74, [...PUF.lime, '#86a032']), [0.06, 0.08, 0.1, 0.12, 0.14, 0.17, 0.2, 0.24, 0.3, 0.4, 0.6, 1], 0.85);
      ctx.fillStyle = rgrad(ctx, -33, -27, 18, ['rgba(255,226,96,0.6)', 'rgba(255,226,96,0)']);
      ctx.fillRect(-52, -46, 38, 38);
      // ひきのばされた てん（1まいめより よこに 長い）
      const r = seeded(13012);
      for (const [x, y, rx, ry, rot] of [
        [-20.4, -32, 4.4, 2, -0.16], [-5.4, -32.8, 5.2, 1.9, 0.04], [9.8, -29.4, 4.6, 2.2, 0.28], [-13.4, -23.4, 5.6, 3.7, -0.05], [2.4, -22.8, 5.8, 3.8, 0.06], [17.6, -20.4, 5, 3.4, 0.2],
        [-5.6, -13.8, 4.7, 2.8], [9.8, -13.2, 4.8, 2.7, 0.05], [24.4, -12.6, 3.8, 2.5], [28.8, -20, 2.7, 1.9, 0.4], [33.4, -15.4, 2, 1.6, 0.1], [36.6, -10.8, 1.6, 1.3],
        [-33.6, -28, 2.3, 1.3, -0.5], [-22.6, -13.2, 2.1, 1.6], [2.6, -4.8, 3.6, 2.5, 0.04], [18.2, -5.8, 2.9, 2, -0.2], [-31.6, -7.6, 1.9, 1.5, 0.2], [-38.6, -20.8, 1.3, 1, -0.4], [-37.8, -13, 1.3, 1],
      ]) spot(ctx, x, y, rx, ry, PUF.black, r, { rot: rot ?? 0, soft: 'rgba(40,46,16,0.35)' });
      // おなかの つぶつぶ（みじかい とげが こちらを むくので 点に 見える）。ふちへ 近いほど つまる
      for (let k = 6; k < 150; k++) {
        const a = k * 2.39996;
        const d = Math.sqrt(k / 150);
        const x = -1 + Math.cos(a) * d * 41;
        const y = 4 + Math.sin(a) * d * 38;
        if (y < 2 - Math.abs(x) * 0.12) continue;
        // まんなかは こちらを むく ので 点、ふちへ 近いほど よこに ねて 短い とげに 見える
        const l = d * d * 1.9;
        disc(ctx, x, y, 0.4, 'rgba(120,122,100,0.6)');
        if (l > 0.5) shape(ctx, strip([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], [0.7, 0.1], 3), 'rgba(120,122,100,0.6)');
      }
    });
    volume(ctx, body, { dark: 0.13, wide: 7, light: 0.1 });
    gloss(ctx, body, -20, 14, 24, 0.5);
    shape(ctx, body, null, edge, 0.6);
    // えらの あなと むなびれ
    stroke(ctx, [[-19.6, -10.2], [-18.8, -6.6], [-20, -2.8]], 'rgba(60,70,30,0.7)', 0.7);
    fin(ctx, [[-16.6, -9.4], [-10.4, -12], [-4.6, -10], [-2.6, -4.6], [-4.4, 1], [-10, 2.8], [-15.6, -0.2], [-17.2, -4]], PUF.fin, edge, { base: [[-16.4, -8.8], [-16.8, -4]], tip: [[-10.4, -12], [-4.6, -10], [-2.6, -4.6], [-4.4, 1], [-10, 2.8], [-15, 0]], n: 11, ray, branch: true, shade: false });
    tailJoin(ctx, { pts: [[44.8, -17], [51, -19.2], [59.6, -21.8], [64.8, -17.4], [66.4, -11], [64.8, -4.6], [59.6, -0.6], [51, -3.4], [44.8, -5.4]], tone: PUF.fin, base: [[45.4, -16], [46, -11.2], [45.4, -6.4]], tip: [[59.6, -21.8], [64.8, -17.4], [66.4, -11], [64.8, -4.6], [59.6, -0.6]], n: 11, ray, branch: true }, vgrad(ctx, -17, -5.4, ['#748b36', '#869f37', '#8aa33d', '#a0b258', '#d6dcab']), edge, 14);
    eye(ctx, -29.4, -20, 5, { iris: '#c9b440', pupilR: 0.56 });
    pufferBrow(ctx, -29.4, -20);
    disc(ctx, -41, -18.6, 0.55, 'rgba(0,0,0,0.6)');
    pufferMouth(ctx, body, -48, -13);
  },
};

// ---------- アフリカハイギョ（プロトプテルス・アネクテンス） ----------
// 資料の 数字（文だけ）: 80cm〜1m。むなびれは あたまの 長さの 2ばい まで、はらびれの 3ばい まで。せびれの はじまりは、おしりの あなより あたまの うしろに 近い。
// 編集の 決まり: 長さ ÷ 高さ ＝ 8（ウナギより ふとい）、まがりは ゆるく 1つ だけ。4本の ひれは からだから はなして たらす（かげで 見える ように）。
// 2まいめ（どろの なか）は すぐ 下の lane・lungFin・lungSpine・lungBody と sleepFin、1まいめ（およぐ すがた）は lungForm と whipFin で 描く
// （1まいめだけ 描きなおした。2まいめは 前の ままで よい ことに なったので、部品を 分けて ある）
const LUNG = { edge: '#2a2014', back: '#55452c', side: '#8a7350', belly: '#d9cba6', fin: ['#a08860', '#7c6642', '#4e3e26'] };
// からだの 芯に そった 帯（t0〜t1 ＝ せなか 0 → おなか 1、i0〜i1 ＝ 点の 番号）。からだが ほそく なる ほど 帯も ほそく なる。
// （はばの きまった 線で ぬる eelBody だと、ほそい おの 先まで 白い おなかの 帯が のこった）
function lane(B, t0, t1, i0 = 0, i1 = B.c.length - 1) {
  const at = (i, t) => [B.up[i][0] + (B.down[i][0] - B.up[i][0]) * t, B.up[i][1] + (B.down[i][1] - B.up[i][1]) * t];
  const a = [];
  const b = [];
  // あたまの はしは 前へ のばす（まるい 口先に ぬりの はしの 線が 出ない ように）
  const ext = (t) => {
    const [p, q] = [at(0, t), at(3, t)];
    return [p[0] + (p[0] - q[0]) * 1.4, p[1] + (p[1] - q[1]) * 1.4];
  };
  if (i0 === 0) {
    a.push(ext(t0));
    b.push(ext(t1));
  }
  for (let i = i0; i <= i1; i++) {
    a.push(at(i, t0));
    b.push(at(i, t1));
  }
  return [...a, ...b.reverse()];
}
// せびれ → お → しりびれの ふち。i0・i1 ＝ せびれ・しりびれの はじまり、h ＝ いちばん 高い ところ（しりびれは low ばい）。先へ むかって 低く して とがらせる
function lungFin(B, i0, i1, h, { up1 = 22, up2 = 24, low = 1 } = {}) {
  const n = B.c.length - 1;
  const off = (side, i, k) => {
    const dx = B[side][i][0] - B.c[i][0];
    const dy = B[side][i][1] - B.c[i][1];
    const l = Math.hypot(dx, dy) || 1;
    return [B[side][i][0] + (dx / l) * k, B[side][i][1] + (dy / l) * k];
  };
  // なだらかに 始まり、おの まんなかで いちばん 高く、先へ むかって くぼみながら とがる（きゅうに ふくらむと はっぱや ナイフの 形に 見えた）
  const hi = (i, s, up, k) => {
    const soft = (a) => a * a * (3 - 2 * a);
    return h * k * soft(Math.min(1, (i - s) / up)) * (0.05 + 0.95 * soft(Math.min(1, (n - i) / 36)));
  };
  const line = (side, s, up, k) => {
    const out = [];
    for (let i = s; i <= n; i++) out.push(off(side, i, hi(i, s, up, k)));
    return out;
  };
  const up = line('up', i0, up1, 1);
  const down = line('down', i1, up2, low);
  const at = (side, i) => off(side, i - 2, -1.6); // はじまりは からだの 中から（すきまを 作らない）
  const [ex, ey] = B.c[n];
  const [px, py] = B.c[n - 2];
  const l = Math.hypot(ex - px, ey - py) || 1;
  return { up, down, i0, i1, pts: [[...at('up', i0), 1], ...up, [ex + ((ex - px) / l) * 4, ey + ((ey - py) / l) * 4, 1], ...down.slice().reverse(), [...at('down', i1), 1]] };
}
// 口先を まるく（はしの はばを すこしずつ ほそく する。まっすぐ 切れた はしだと かぶとの ように 角が 出た）
function lungSpine(spine, w) {
  const B = snake(spine, w, 84);
  [0.6, 0.79, 0.89, 0.95, 0.98].forEach((k, i) => {
    for (const side of ['up', 'down']) B[side][i] = [B.c[i][0] + (B[side][i][0] - B.c[i][0]) * k, B.c[i][1] + (B[side][i][1] - B.c[i][1]) * k];
  });
  const [tail] = B.outline.slice(85, 86);
  return { ...B, outline: [[B.c[0][0] + (B.c[0][0] - B.c[1][0]) * 1.1, B.c[0][1] + (B.c[0][1] - B.c[1][1]) * 1.1], ...B.up, tail, ...B.down.slice().reverse()] };
}
function lungBody(ctx, B, F, seed, belly = LUNG.belly) {
  const n = B.c.length;
  fill3d(ctx, F.pts, LUNG.fin, LUNG.edge, 0.5, [0.3, 0.2]);
  within(ctx, F.pts, () => {
    F.up.forEach((p, k) => stroke(ctx, [B.up[F.i0 + k], [p[0] + 0.8, p[1]]], 'rgba(36,26,12,0.34)', 0.4, false));
    F.down.forEach((p, k) => stroke(ctx, [B.down[F.i1 + k], [p[0] + 0.8, p[1]]], 'rgba(36,26,12,0.34)', 0.4, false));
    const r = seeded(seed + 1);
    for (let k = 14; k < F.up.length - 4; k += 4 + Math.floor(r() * 4)) spot(ctx, (F.up[k][0] + B.up[F.i0 + k][0]) / 2, (F.up[k][1] + B.up[F.i0 + k][1]) / 2, 1.5 + r() * 1.4, 1 + r() * 0.8, 'rgba(38,28,14,0.55)', r, { rough: 0.7 });
  });
  shape(ctx, B.outline, LUNG.side, null);
  within(ctx, B.outline, () => {
    for (const [t, a] of [[0.6, 0.3], [0.68, 0.4], [0.76, 0.6]]) {
      ctx.globalAlpha = a;
      shape(ctx, lane(B, t, 1.1, 0, Math.round(n * 0.9)), belly);
    }
    for (const [t, a] of [[0.5, 0.3], [0.4, 0.4], [0.28, 0.6]]) {
      ctx.globalAlpha = a;
      shape(ctx, lane(B, -0.1, t), LUNG.back);
    }
    ctx.globalAlpha = 1;
    // うもれた 小さな うろこ（ごく うすい。からだに そって まがる 列に する。ぎざぎざの 線だと ヘビの はだに 見えた）
    ctx.strokeStyle = 'rgba(48,34,14,0.2)';
    ctx.lineWidth = 0.32;
    ctx.beginPath();
    for (let i = 15; i < n - 5; i++) for (let k = 0; k < 9; k++) {
      const at = (j, t) => [B.up[j][0] + (B.down[j][0] - B.up[j][0]) * t, B.up[j][1] + (B.down[j][1] - B.up[j][1]) * t];
      const t = 0.07 + (k + (i % 2) * 0.5) / 10;
      const [p, q, e] = [at(i, t), at(i + 1, t + 0.05), at(i, t + 0.1)];
      ctx.moveTo(p[0], p[1]);
      ctx.bezierCurveTo((p[0] + 2 * q[0]) / 3, (p[1] + 2 * q[1]) / 3, (e[0] + 2 * q[0]) / 3, (e[1] + 2 * q[1]) / 3, e[0], e[1]);
    }
    ctx.stroke();
    // くらい もよう（大きさも 形も ふぞろい。せなかと わき だけで、おなかには ない）
    const r = seeded(seed);
    for (let i = 0; i < 48; i++) {
      const j = 11 + Math.floor(r() * (n - 15));
      const t = 0.06 + r() * 0.54;
      const [u, d] = [B.up[j], B.down[j]];
      const k = 0.45 + (1 - j / n) * 0.6;
      spot(ctx, u[0] + (d[0] - u[0]) * t, u[1] + (d[1] - u[1]) * t, (1.4 + r() * 3) * k, (1 + r() * 1.8) * k, `rgba(40,28,12,${(0.36 + r() * 0.3).toFixed(2)})`, r, { rough: 0.8, rot: -0.3 + r() * 0.6 });
    }
    shape(ctx, lane(B, 0.2, 0.32, 10, n - 8), 'rgba(255,246,220,0.13)'); // ぬめりの てり
    shape(ctx, B.outline, null, 'rgba(0,0,0,0.12)', 3.4);
  });
  shape(ctx, B.outline, null, LUNG.edge, 0.6);
}
// ---- 1まいめ（およぐ すがた）の 部品 ----
// からだは 芯の 線 1本と、口先からの 長さ s ごとの「芯から せなかまで・おなかまで」の 数で 決める。
// せなかと おなかを べつの 数に するのは、あたまの 上が 平たく のどが ふくらむ 顔を 左右の そろった つつに しない ため。
// 長さは 178（あたま ＝ 25 ＝ 1/7、いちばん 高い ところ ＝ 22 ＝ 1/8）。ひれを 足しても うしろへ いくほど かならず ほそく なる（前の 絵は おが 広がって サツマイモや はっぱに 見えた）。
// おの ほうは からだを ほそめに して、その ぶん ひれの まくを 高く とる（まくが ひくいと 魚では なく サンショウウオに 見えた）
const LUNGFISH_L = 178;
const LUNG_AXIS = [[-85, 1], [-61, -3.6], [-35, -6.6], [-7, -7.6], [21, -8.2], [47, -9.4], [69, -11.8], [82, -12.8], [92, -12.2]];
const LUNG_UP = [[0, 3.4], [1.6, 4.9], [4.4, 6.1], [9, 7.1], [14, 7.8], [20, 8.8], [26, 9.7], [36, 10.4], [54, 10.6], [74, 10.3], [92, 9.3], [108, 7.5], [124, 5.3], [142, 3], [160, 1.3], [178, 0.05]];
const LUNG_DOWN = [[0, 3.1], [1.6, 4.5], [4.4, 5.7], [9, 7], [14, 8], [20, 8.8], [26, 9], [36, 9.7], [54, 11.2], [74, 11.6], [92, 10.4], [108, 8.1], [124, 5.2], [142, 2.8], [160, 1.2], [178, 0.05]];
const LUNG_FINUP = [[70, 0], [80, 0.4], [92, 1.8], [106, 3.3], [122, 4.2], [140, 3.6], [156, 2.4], [168, 1.2], [178, 0]];
const LUNG_FINDOWN = [[113, 0], [120, 0.8], [132, 2], [146, 2.2], [158, 1.7], [169, 0.8], [178, 0]];
function lungForm() {
  const N = 120;
  const c = resample(LUNG_AXIS, N);
  const table = (list) => {
    const D = resample(list, 90);
    return Array.from({ length: N }, (_, i) => {
      const s = (LUNGFISH_L * i) / (N - 1);
      return s < list[0][0] ? 0 : Math.max(0, edgeY(D, s));
    });
  };
  const nor = c.map((_, i) => {
    const [a, b] = [c[Math.max(0, i - 1)], c[Math.min(N - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
  const off = (list, sign) => c.map(([x, y], i) => [x + nor[i][0] * list[i] * sign, y + nor[i][1] * list[i] * sign]);
  const [u, d, fu, fd] = [LUNG_UP, LUNG_DOWN, LUNG_FINUP, LUNG_FINDOWN].map(table);
  const sum = (a, b) => a.map((v, i) => v + b[i]);
  const [up, down, finUp, finDown] = [off(u, 1), off(d, -1), off(sum(u, fu), 1), off(sum(d, fd), -1)];
  const at = (s, v) => { // s ＝ 口先からの 長さ、v ＝ -1（せなか）〜 1（おなか）
    if (s < 0) { // 口先より 前へ まっすぐ のばす（ぬりの はしが はなさきの 中に 見えない ように）
      const [a, b] = [at(0, v), at(3, 0)];
      const m = at(0, 0);
      return [a[0] + ((b[0] - m[0]) / 3) * s, a[1] + ((b[1] - m[1]) / 3) * s];
    }
    const k = Math.max(0, Math.min(N - 1.001, (s / LUNGFISH_L) * (N - 1)));
    const i = Math.floor(k);
    const f = k - i;
    const side = v < 0 ? up : down;
    const a = Math.abs(v);
    const p = (j) => [c[j][0] + (side[j][0] - c[j][0]) * a, c[j][1] + (side[j][1] - c[j][1]) * a];
    const [m, n] = [p(i), p(i + 1)];
    return [m[0] + (n[0] - m[0]) * f, m[1] + (n[1] - m[1]) * f];
  };
  const snout = [[c[0][0] - 1.6, c[0][1] - 1.8], [c[0][0] - 2.3, c[0][1]], [c[0][0] - 1.6, c[0][1] + 1.9]];
  const thin = (q) => q.filter((_, i) => i % 3 === 0 || i === N - 1); // ぬりと 切りぬきの 点は 3つに 1つで たりる（こまかいと おもい）
  const ring = (a, b) => [...a, ...b.slice().reverse(), ...snout.slice().reverse()];
  return { N, c, up, down, finUp, finDown, snout, at, body: ring(thin(up), thin(down)), all: ring(thin(finUp), thin(finDown)), i: (s) => Math.round((s / LUNGFISH_L) * (N - 1)) };
}
// ふとさの かわる 線（りんかく・口・えらの あな）。おなじ 太さの 線で ぐるりと かこむと 切り紙に 見えたので、光の あたる せなかは ほそく、かげの おなかは ふとく する
const lungLine = (ctx, pts, w, color, n = 40) => shape(ctx, strip(pts, w, n), color);
// からだの よこの 色（せなか → おなか）。まるい つつに 見える ように、せなかの すぐ 下に あかるい ところ、おなかの 下に かげと うすい てりかえしを おく
const LUNG_TONE = [[-1, 66, 54, 34], [-0.8, 84, 69, 44], [-0.5, 118, 101, 68], [-0.2, 128, 109, 73], [0.15, 141, 121, 82], [0.45, 174, 153, 110], [0.68, 206, 188, 146], [0.82, 203, 186, 145], [0.92, 180, 162, 121], [1, 186, 167, 126]];
const lungTone = (v) => {
  const k = Math.max(1, LUNG_TONE.findIndex(([a]) => a >= v));
  const [p, q] = [LUNG_TONE[k - 1], LUNG_TONE[k]];
  const f = (v - p[0]) / (q[0] - p[0]);
  return `rgb(${[1, 2, 3].map((j) => Math.round(p[j] + (q[j] - p[j]) * f)).join(',')})`;
};
// からだに そった 帯（s0〜s1、v0〜v1）。taper ＝ 両はしを ほそく（てりの 光が 切り紙に ならない ように）
function lungBand(F, s0, s1, v0, v1, { n = 40, taper = false } = {}) {
  const [a, b] = [[], []];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const s = s0 + (s1 - s0) * t;
    const k = taper ? Math.sin(PI * t) ** 0.7 : 1;
    const m = (v0 + v1) / 2;
    a.push(F.at(s, m + (v0 - m) * k));
    b.push(F.at(s, m + (v1 - m) * k));
  }
  return [...a, ...b.reverse()];
}
// ふぞろいな くらい もよう: 小さな しみを 3〜5こ よせて 1つの まだらに する（まるを 1つずつ おくと 水玉に 見える）。
// layers[i] ＝ i ばんめの しみを ためる ところ。おなじ こさの しみは あとで 1回で ぬる（1つずつ ぬると おもい）
function lungBlotch(layers, x, y, size, dir, rnd) {
  const n = 4 + Math.floor(rnd() * 4);
  for (let i = 0; i < n; i++) {
    const [a, b] = [(rnd() - 0.5) * size * 3.4, (rnd() - 0.5) * size * 1.7];
    const r = size * (0.4 + rnd() * 0.5);
    const turn = dir + (rnd() - 0.5) * 0.9;
    const [cx, cy] = [x + a * Math.cos(dir) - b * Math.sin(dir), y + a * Math.sin(dir) + b * Math.cos(dir)];
    layers[i % layers.length].push(ell(0, 0, 1, 1, 7).map(([p, q]) => {
      const k = 0.62 + rnd() * 0.72;
      const [u, w] = [p * r * 1.3 * k, q * r * 0.85 * k];
      return [cx + u * Math.cos(turn) - w * Math.sin(turn), cy + u * Math.sin(turn) + w * Math.cos(turn)];
    }));
  }
}
// せびれ・おびれ・しりびれの まく: つけねは はだの 色、ふちへ いくほど うすく すきとおる 色。すじは こまかく ふぞろいに する（おなじ 間の すじだと くしの はに 見えた）
function lungFinFold(ctx, F, base, edge, s, tones, rnd) {
  const mix = (i, h) => [base[i][0] + (edge[i][0] - base[i][0]) * h, base[i][1] + (edge[i][1] - base[i][1]) * h];
  const idx = Array.from({ length: Math.ceil((F.N - s) / 3) }, (_, i) => F.N - 1 - i * 3).reverse();
  tones.forEach((color, k) => {
    const h = [-0.5, 0.18, 0.42, 0.68][k];
    shape(ctx, [...idx.map((i) => mix(i, h)), ...idx.map((i) => mix(i, 1.2)).reverse()], color);
  });
  const rays = [[], []];
  for (let i = s + 1; i < F.N - 2; i++) for (const h of [0, 0.5]) {
    const o = h + rnd() * 0.4;
    const a = [base[i][0] + (base[i + 1][0] - base[i][0]) * o, base[i][1] + (base[i + 1][1] - base[i][1]) * o];
    // 先も おなじ だけ ずらす（ばらばらに ずらすと すじが まじわって、きずに 見えた）
    const j = Math.min(F.N - 2, i + 2);
    const top = 0.66 + rnd() * 0.32;
    const [p, q] = [mix(j, top), mix(j + 1, top)];
    const b = [p[0] + (q[0] - p[0]) * o, p[1] + (q[1] - p[1]) * o];
    rays[rnd() < 0.4 ? 0 : 1].push([a, b]);
  }
  rays.forEach((list, k) => {
    ctx.strokeStyle = ['rgba(44,32,14,0.36)', 'rgba(52,38,18,0.22)'][k];
    ctx.lineWidth = 0.22;
    ctx.beginPath();
    for (const [a, b] of list) {
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
    }
    ctx.stroke();
  });
}
// むちの ような ひれ: にくの ある ふとい つけねから 先へ、とぎれず ほそく なり、先は かみの けほど。fringe ＝ かたほうの ふちの ほそい まく（資料: むなびれの つけねの ふちどり）
function whipFin(ctx, spine, w, { far = false, fringe = 0, side = 'down', seed = 1 } = {}) {
  const S = snake(spine, [0.5, 1.4, 1.1, 0.8, 0.62, 0.51, 0.41, 0.31, 0.21, 0.12, 0.05].map((k) => k * w), 48);
  const [root, mid] = [S.c[0], S.c[14]];
  const edge = far ? '#6b583a' : '#3a2c18';
  const rnd = seeded(seed);
  if (fringe) {
    const rim = [];
    for (let i = 6; i <= 36; i++) {
      const [q, c] = [S[side][i], S.c[i]];
      const l = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1;
      const t = (i - 6) / 30;
      const k = fringe * Math.sin(PI * Math.min(1, t * 1.02)) ** 0.7 * (1 - t * 0.55) * (0.88 + rnd() * 0.2);
      rim.push([q[0] + ((q[0] - c[0]) / l) * k, q[1] + ((q[1] - c[1]) / l) * k]);
    }
    shape(ctx, [...rim, ...S.c.slice(6, 37).reverse()], far ? '#a28e64' : '#b19b6a');
    lungLine(ctx, rim, [0.04, 0.2, 0.22, 0.16, 0.04], far ? 'rgba(107,88,58,0.7)' : 'rgba(74,56,30,0.75)');
    ctx.strokeStyle = 'rgba(70,50,22,0.26)';
    ctx.lineWidth = 0.17;
    ctx.beginPath();
    for (let i = 8; i < 33; i++) for (const h of [0, 0.5]) { // すじは ななめに 後ろへ（まっすぐ だと はしごに 見えた）
      const [a, b, c, d] = [S[side][i], S[side][i + 1], rim[i - 4], rim[i - 3]];
      const o = h + rnd() * 0.4;
      ctx.moveTo(a[0] + (b[0] - a[0]) * o, a[1] + (b[1] - a[1]) * o);
      ctx.lineTo(c[0] + (d[0] - c[0]) * o, c[1] + (d[1] - c[1]) * o);
    }
    ctx.stroke();
  }
  // 手前の ひれの つけねは すきとおらせて からだの はだに とけこませる（ぬりの はしが 見えると ぼうを さした ように 見えた）。
  // むこうがわの ひれは おなかの かげの 中から 出て、手前より うすい 色に する（おなじ こさだと 4本の 足に 見えた）
  const skin = far ? ['#5d4c2e', '#857148', '#9b8860', '#a08d65'] : ['rgba(172,150,106,0)', 'rgba(164,142,98,0.72)', '#988255', '#8b754b', '#927c51', '#9a8456'];
  if (!far) lungLine(ctx, S.c.slice(0, 6), [0.4, 1.7, 1.6, 0.4].map((q) => q * w), 'rgba(60,40,12,0.08)', 14); // つけねの まわりの やわらかい かげ
  shape(ctx, S.outline, lgrad(ctx, root[0], root[1], mid[0], mid[1], skin));
  within(ctx, S.outline, () => {
    // まるい ひもの まるみ（下がわの かげと 上がわの てり）
    for (const [k, o] of [[0.95, 0.12], [0.6, far ? 0.12 : 0.22]]) lungLine(ctx, S.down.slice(far ? 0 : 4), [far ? 1 : 0.05, 1, 0.9, 0.7, 0.5].map((q) => q * k * w), `rgba(40,26,8,${o})`, 30);
    const lit = S.c.slice(6, 40).map(([x, y], i) => [x + (S.up[i + 6][0] - x) * 0.45, y + (S.up[i + 6][1] - y) * 0.45]);
    lungLine(ctx, lit, [0.05, 0.2, 0.14, 0.07, 0.02].map((k) => k * w), far ? 'rgba(255,244,214,0.2)' : 'rgba(255,246,220,0.42)', 24);
    // からだと おなじ はだに 見える ように、うすい しみを ちらす
    ctx.fillStyle = far ? 'rgba(48,34,14,0.16)' : 'rgba(40,28,12,0.3)';
    ctx.beginPath();
    for (let i = 0; i < 15; i++) {
      const k = 6 + Math.floor(rnd() * 34);
      const [x, y] = S.c[k];
      const o = (rnd() - 0.5) * 1.1;
      trace(ctx, ell(x + (S.up[k][0] - x) * o, y + (S.up[k][1] - y) * o, w * (0.18 + rnd() * 0.22), w * (0.12 + rnd() * 0.12), 7, rnd() * 3));
    }
    ctx.fill();
  });
  // りんかくは つけねで きえて からだに とけこむ（ぐるりと ひくと はりつけた 足に 見えた）。先へ いくほど ほそく
  const k = far ? 0 : 4;
  lungLine(ctx, S.up.slice(k), far ? [0.24, 0.26, 0.22, 0.16] : [0.02, 0.3, 0.34, 0.28, 0.2], edge);
  lungLine(ctx, S.down.slice(k), far ? [0.3, 0.34, 0.28, 0.16] : [0.02, 0.42, 0.46, 0.34, 0.2], edge);
}
const lungfish = {
  group: 'lungfish', level: 2, similar: ['eel', 'electricEel', 'polypterus'],
  box: [-88, -20, 92, 32],
  draw(ctx) {
    const F = lungForm();
    const from = (q, list) => list.map(([x, y]) => [q[0] + x, q[1] + y]);
    const line = (list) => list.map(([s, v]) => F.at(s, v));
    const rnd = seeded(13050);
    // むこうがわの 2本。4本とも うしろへ だらりと ながし、長さと まがりを かえる（まっすぐ 下へ たれると トカゲの 足に 見えた）
    whipFin(ctx, from(F.at(31, 0.5), [[0, 0], [0.9, 8], [4, 16.6], [10.6, 23.6], [19.8, 27], [29, 27.6], [36.6, 31.2]]), 3, { far: true, fringe: 0.9, seed: 5 });
    whipFin(ctx, from(F.at(115, 0.3), [[0, 0], [7.4, 7.6], [16.4, 12], [26, 13.4], [35, 12], [43, 12.8]]), 2.5, { far: true, seed: 9 });
    // せびれ・おびれ・しりびれ: おの 先を まわる ひとつづきの まく
    shape(ctx, F.all, '#8a754c');
    within(ctx, F.all, () => {
      lungFinFold(ctx, F, F.up, F.finUp, F.i(70), ['#655434', '#7a673f', '#8f7b4f', '#a59164'], rnd);
      lungFinFold(ctx, F, F.down, F.finDown, F.i(113), ['#a48f62', '#ab9668', '#b5a174', '#c0ad80'], rnd);
    });
    // からだ
    within(ctx, F.body, () => {
      for (let i = 0; i < 28; i++) shape(ctx, lungBand(F, -4, LUNGFISH_L, -1.12 + i * 0.075, -0.9 + i * 0.075, { n: 16 }), lungTone(Math.max(-0.99, Math.min(1, -1.04 + i * 0.075))));
    });
    // くらい もよう。顔と ひれの まくにも うすく つづける（どこも おなじ はだに 見せる）
    const r = seeded(13024);
    const stains = [[], [], []];
    const faint = [[], [], []];
    const freckles = [];
    for (let i = 0; i < 46; i++) {
      const s = 12 + (i / 46) * 160 + r() * 6;
      const v = [-0.72, 0.02, -0.36, -0.9, 0.2][i % 5] + (r() - 0.5) * 0.36;
      const [x, y] = F.at(s, v);
      const [x2, y2] = F.at(s + 3, v);
      const big = r() < 0.4 ? 1.5 : 0.7; // 大きい まだらと 小さい しみを まぜる（同じ 大きさが ならぶと 点の もように 見えた）
      lungBlotch(s < 30 ? faint : stains, x, y, (1.3 + r() * 1.3) * big * (s < 30 ? 0.6 : 1 - (s / 178) ** 3 * 0.55) * (v > 0.1 ? 0.65 : 1), Math.atan2(y2 - y, x2 - x), r);
    }
    for (const [s, v, size] of [[128, 0.2, 1.7], [139, -0.3, 1.3]]) lungBlotch(stains, ...F.at(s, v), size, 0, r); // おの つけねにも 大きい まだら（ここだけ 小さい 点に なって いた）
    for (let i = 0; i < 70; i++) {
      const [x, y] = F.at(5 + r() * 168, -0.95 + r() * 1.25);
      freckles.push(ell(x, y, 0.35 + r() * 0.5, 0.25 + r() * 0.3, 7, r()));
    }
    for (const [s, v, size] of [[5, -0.7, 0.8], [8, -0.35, 0.6], [17, -0.75, 1.1], [21, -0.1, 0.9], [17, 0.3, 0.6], [100, -1.22, 1], [112, -1.3, 1.1], [121, -1.45, 0.8], [131, -1.5, 1.2], [143, -1.7, 1], [152, -1.9, 1], [160, -2.2, 0.7], [136, 1.4, 0.8], [148, 1.6, 0.9]]) lungBlotch(faint, ...F.at(s, v), size, -0.1, r);
    // しみの まわりに、ひとまわり 大きい うすい しみを しいて ふちを にじませる（はっきりした ふちだと はんこを おした ように 見えた。線で ぼかすと おもい）
    const halo = stains.flat().map((pts) => {
      const [cx, cy] = [0, 1].map((a) => pts.reduce((t, p) => t + p[a], 0) / pts.length);
      return pts.filter((_, i) => i !== 3).map(([x, y]) => [cx + (x - cx) * 1.55, cy + (y - cy) * 1.55]);
    });
    within(ctx, F.all, () => {
      [halo, ...stains, freckles, faint.flat()].forEach((list, i) => {
        ctx.fillStyle = `rgba(38,28,13,${[0.14, 0.34, 0.3, 0.27, 0.34, 0.2][i]})`;
        ctx.beginPath();
        for (const pts of list) trace(ctx, pts);
        ctx.fill();
      });
    });
    // ひふに うもれた 小さな うろこ。列は からだの まるみに そって まげ、せなかと おなかの ふちほど つめる（つつの まるみ）。大きさ・こさは ばらばらに して、
    // ぬめりに かくれて 見えない ところも つくる（そろった あみに すると ぬのの もように 見えた）。すべて からだの 内がわに おさまるので 切りぬきは しない（おもい）
    const marks = [[], [], []];
    const lights = [];
    const hide = (s, v) => Math.sin(s * 0.19 + v * 2.6) + Math.sin(s * 0.071 - v * 4.1 + 1.3) + (rnd() - 0.5) * 1.5; // むらの ある こさ
    for (let g = 0, s0 = 27; s0 < 136; g++) {
      const step = 2.15 - s0 * 0.0055; // おへ いくほど 小さい うろこ
      for (let k = 0; k < 11; k++) {
        const [a, b] = [k + (g % 2) * 0.5, k + 1 + (g % 2) * 0.5].map((q) => -1.3 + (q / 11.5) * 2.42); // かくど
        const [v0, v1] = [Math.sin(a), Math.sin(b)];
        const v = (v0 + v1) / 2;
        const s = s0 + (1 - v * v) * 1.7 + (rnd() - 0.5) * 0.4;
        const fade = Math.min(1, (s0 - 24) / 14) * Math.min(1, (138 - s0) / 48) * (v > 0.45 ? 1 - (v - 0.45) * 1.3 : 1);
        const h = hide(s, v) * 0.32 + 0.35 + fade - 0.75;
        if (h < 0) continue;
        const out = step * (1.12 + rnd() * 0.3);
        const [p, q, q2, e] = [F.at(s, v0), F.at(s + out, v0 + (v1 - v0) * 0.13), F.at(s + out, v0 + (v1 - v0) * 0.87), F.at(s, v1)];
        marks[h > 0.72 ? 0 : h > 0.36 ? 1 : 2].push([p, q, q2, e]);
        if (h > 0.62 && v < 0.35) lights.push([p, q, q2, e]);
      }
      s0 += step;
    }
    const arcs = (list, dx, color, w) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      // みじかい パスに わける（ぜんぶを 1つの 大きな パスで ひくと、かえって おもかった）
      for (let i = 0; i < list.length; i += 36) {
        ctx.beginPath();
        for (const [p, q, q2, e] of list.slice(i, i + 36)) {
          ctx.moveTo(p[0] + dx, p[1]);
          ctx.bezierCurveTo(q[0] + dx, q[1], q2[0] + dx, q2[1], e[0] + dx, e[1]);
        }
        ctx.stroke();
      }
    };
    arcs(lights, -0.5, 'rgba(255,244,212,0.13)', 0.36);
    marks.forEach((list, i) => arcs(list, 0, `rgba(40,28,10,${[0.24, 0.16, 0.09][i]})`, 0.27));
    within(ctx, F.body, () => {
      // 側線: ほそく、ところどころ とぎれる
      for (const [a, b, o] of [[27, 52, 0.4], [53, 71, 0.3], [72.4, 104, 0.36], [105, 128, 0.28], [129.5, 166, 0.2]]) stroke(ctx, line([[a, -0.08], [(a * 2 + b) / 3, -0.1], [(a + b * 2) / 3, -0.09], [b, -0.08]]), `rgba(30,20,8,${o})`, 0.32);
      // ぬめりの てり: 1本の 長い 帯だと みがいた プラスチックに 見えたので、うすい ぼんやりした 光の 上に、うろこの 大きさの 小さな 光を とぎれとぎれに ちらす
      for (const [a, b, v, h, o] of [[5, 21, -0.62, 0.3, 0.1], [7, 17, -0.64, 0.14, 0.13], [29, 70, -0.6, 0.34, 0.07], [34, 58, -0.62, 0.18, 0.09], [68, 112, -0.6, 0.3, 0.07], [82, 101, -0.62, 0.16, 0.08], [118, 158, -0.5, 0.3, 0.08]]) shape(ctx, lungBand(F, a, b, v - h / 2, v + h / 2, { n: 14, taper: true }), `rgba(255,250,232,${o})`);
      ctx.fillStyle = 'rgba(255,252,238,0.3)';
      ctx.beginPath();
      for (let i = 0; i < 70; i++) {
        const s = 25 + rnd() * 92;
        if (Math.sin(s * 0.24) + Math.sin(s * 0.11 + 2) < -0.2) continue;
        const v = -0.62 + (rnd() - 0.5) * 0.36;
        const w = 0.4 + rnd() * 1.1;
        trace(ctx, lungBand(F, s, s + w, v - 0.014, v + 0.014, { n: 5, taper: true }));
      }
      ctx.fill();
      shape(ctx, lungBand(F, 14, 150, 0.9, 0.97, { n: 24, taper: true }), 'rgba(236,226,192,0.3)'); // おなかの 下の てりかえし
      // えらの あな: むなびれの すぐ 前の みじかい さけめ。ひふの ふたが かぶさり、うしろへ うすい かげを おとす
      const flap = (d, w, color) => lungLine(ctx, line([[25 + d, -0.02], [26.3 + d, 0.2], [26.4 + d, 0.42], [25.6 + d, 0.62], [24.6 + d, 0.78]]), [0.05, 0.75, 1, 0.75, 0.05].map((k) => k * w), color, 16);
      flap(1.3, 2.8, 'rgba(34,22,8,0.09)');
      flap(0.7, 1.6, 'rgba(34,22,8,0.13)');
      flap(-1.6, 2.2, 'rgba(250,238,206,0.09)');
      flap(0, 0.5, 'rgba(34,22,8,0.72)');
      // 口: 目の うしろまで とどく ひろい 口。上くちびるの あつみと その 下の かげで 見せる（こい 線 1本で 口の はしが 下がると おこった 顔に、上がると わらった 顔に 見えたので、ほぼ たいらに する）
      const lip = [[-2.4, 0.16], [1.4, 0.19], [4.6, 0.27], [8, 0.35], [10.8, 0.41], [12.9, 0.45]];
      const soft = (dv, w, color, n = 6) => lungLine(ctx, line(lip.slice(0, n).map(([s, v]) => [s, v + dv])), [0.8, 1, 1, 0.8, 0.05].map((k) => k * w), color, 18);
      soft(-0.19, 1.7, 'rgba(238,220,178,0.15)');
      soft(-0.2, 0.8, 'rgba(250,238,206,0.17)', 5);
      soft(0.12, 1.6, 'rgba(58,36,14,0.13)'); // 上くちびるの かげ
      soft(0.07, 0.9, 'rgba(58,36,14,0.2)');
      soft(0.29, 1.4, 'rgba(250,238,208,0.28)', 5);
      soft(0.28, 0.6, 'rgba(255,248,226,0.3)', 4);
      lungLine(ctx, line([[1.6, 0.74], [5, 0.75], [8.6, 0.77], [12, 0.72]]), [0.05, 0.5, 0.5, 0.05], 'rgba(70,46,18,0.26)', 16); // 下くちびるの 下の みぞ
      lungLine(ctx, line(lip), [0.34, 0.36, 0.4, 0.44, 0.36, 0.1], '#3a2712', 20);
      // 口の はしの やわらかい ひだ
      const fold = line([[8.8, 0.05], [11.6, 0.1], [13.6, 0.24], [14.3, 0.46], [13.2, 0.68]]);
      lungLine(ctx, fold, [0.05, 0.9, 1.1, 0.8, 0.05], 'rgba(52,32,12,0.14)', 16);
      lungLine(ctx, fold, [0.03, 0.2, 0.4, 0.34, 0.05], 'rgba(48,30,12,0.34)', 16);
      // かんかくの あなと みじかい みぞ（はなさきから ほおへ）。大きさと 間を そろえない（そろうと ぬいめに 見えた）
      ctx.fillStyle = 'rgba(32,20,6,0.5)';
      ctx.strokeStyle = 'rgba(32,20,6,0.28)';
      ctx.lineWidth = 0.26;
      for (const [l, n] of [[[[3.4, -0.5], [8, -0.66], [13.6, -0.62], [18.6, -0.44], [24.4, -0.32]], 11], [[[12.6, -0.12], [15.8, 0.08], [18, 0.32], [19.8, 0.6]], 8], [[[2.4, -0.06], [5.2, 0.02], [8.6, 0.04]], 5], [[[14, -0.3], [17.6, -0.22], [21.4, -0.2]], 4]]) {
        const pts = resample(line(l), n * 4);
        for (let i = 0; i < n; i++) {
          const k = Math.min(n * 4 - 3, Math.round(i * 4 + rnd() * 2.6));
          const [x, y] = [pts[k][0] + (rnd() - 0.5) * 0.5, pts[k][1] + (rnd() - 0.5) * 0.5];
          ctx.beginPath();
          if (rnd() < 0.36) {
            ctx.moveTo(x, y);
            ctx.lineTo(x + pts[k + 2][0] - pts[k][0], y + pts[k + 2][1] - pts[k][1]);
            ctx.stroke();
          } else {
            ctx.arc(x, y, 0.12 + rnd() * 0.15, 0, PI * 2);
            ctx.fill();
          }
        }
      }
      disc(ctx, ...F.at(1.7, -0.14), 0.36, 'rgba(24,14,2,0.62)'); // はなの あな
      // 目: 小さく、くすんだ 茶色で はだに なじませる（黄色い わを つけると びっくりした 顔に 見えた）。上に まぶたの ひだ
      const e = F.at(9.2, -0.26);
      disc(ctx, e[0], e[1], 2, 'rgba(46,32,14,0.2)');
      disc(ctx, e[0], e[1], 1.3, rgrad(ctx, e[0], e[1], 1.3, ['#6e5632', '#6e5632', '#5a4526', '#33240f']));
      disc(ctx, e[0], e[1], 0.78, '#0d0904');
      disc(ctx, e[0] - 0.32, e[1] - 0.38, 0.22, 'rgba(255,255,255,0.88)');
      stroke(ctx, ell(e[0], e[1], 1.75, 1.6, 20).slice(11, 20), 'rgba(30,18,6,0.42)', 0.36);
      stroke(ctx, ell(e[0], e[1], 1.7, 1.65, 20).slice(2, 9), 'rgba(246,230,190,0.22)', 0.4);
    });
    // りんかく: ひとつづきの ほそい 線に、かげに なる あごから おなかだけ ふとさを 足す
    shape(ctx, F.all, null, '#4b3a20', 0.26);
    lungLine(ctx, [...F.snout, ...F.finDown.slice(1, F.i(168)).filter((_, i) => i % 2 === 0)], [0.2, 0.5, 0.56, 0.6, 0.6, 0.56, 0.5, 0.4, 0.3, 0.1], LUNG.edge, 70);
    lungLine(ctx, [F.snout[1], F.snout[0], ...F.finUp.slice(1, F.i(100)).filter((_, i) => i % 2 === 0)], [0.3, 0.46, 0.4, 0.34, 0.28, 0.12], '#3a2b16', 50);
    // 手前の 2本: からだの よこの 下から 生えて、うしろへ ながれる
    whipFin(ctx, from(F.at(28.6, 0.52), [[0, 0], [6.4, 7.4], [14.6, 12.8], [24, 15], [32.6, 14.4], [40, 14.6], [47, 17.4]]), 3.4, { fringe: 1.7, seed: 21 });
    whipFin(ctx, from(F.at(108, 0.5), [[0, 0], [4, 8.2], [10, 15.4], [18, 20], [27, 22.4], [35, 26.4]]), 3, { fringe: 1.1, seed: 33 });
  },
};
// ねむる すがたの 糸の ひれ。つけねは ひろく、はだの 色から すこしずつ ひれの 色に なり、りんかくは つけねから ほそく 始まる
// （つけねを きゅうに ぬり始めると、うろこの 上に はりつけた 糸に 見えた）。far ＝ むこうがわ（まくと 光は なし）
function sleepFin(ctx, spine, w, { far = false, fringe = 0, side = 'up' } = {}) {
  const S = snake(spine, [w * 2.3, w * 1.9, w * 1.45, w * 1.15, w, w * 0.85, w * 0.6, w * 0.25], 34);
  const other = side === 'up' ? 'down' : 'up';
  const rim = S[side].map(([x, y], i) => {
    const l = Math.hypot(x - S.c[i][0], y - S.c[i][1]) || 1;
    const t = i / 24;
    const k = t < 1 ? fringe * Math.min(1, t * 2.6) * (1 - t) ** 0.7 : 0; // つけねの がわ だけの ほそい まく（資料の ふちどりの ひだ）
    return [x + ((x - S.c[i][0]) / l) * k, y + ((y - S.c[i][1]) / l) * k];
  });
  const pts = [...rim, ...S[other].slice().reverse()];
  const [a, b] = [S.c[0], S.c[9]];
  if (!far) for (const [wide, dark] of [[3, 0.1], [1.4, 0.14]]) stroke(ctx, S[other].slice(1, 26).map(([x, y]) => [x + 0.3, y + 0.8]), `rgba(30,20,8,${dark})`, wide); // からだに おちる かげ
  shape(ctx, pts, far ? '#6d5a3c' : lgrad(ctx, a[0], a[1], b[0], b[1], ['rgba(140,114,74,0.1)', 'rgba(142,117,76,0.8)', '#977c4e', '#9c8152']));
  within(ctx, pts, () => {
    if (fringe) for (let i = 3; i < 23; i++) stroke(ctx, [S.c[i], rim[i + 1]], `rgba(60,42,18,${(0.45 * Math.min(1, i / 8)).toFixed(2)})`, 0.28, false);
    if (!far) shape(ctx, strip(S.c.slice(4), [0, w * 0.5, w * 0.4, 0.1]), 'rgba(255,240,206,0.4)');
  });
  for (const line of [rim, S[other]]) {
    for (let i = 1; i < 9; i++) stroke(ctx, [line[i], line[i + 1]], `rgba(42,32,20,${(0.2 + i * 0.085).toFixed(2)})`, 0.2 + i * 0.03, false);
    stroke(ctx, line.slice(9), far ? 'rgba(42,32,20,0.8)' : LUNG.edge, 0.46);
  }
}
// 2まいめ: かわいた どろの なかで まゆに くるまって ねむる ところ（どろを まっすぐ 切って 見た 絵）。
// 白い カードの 上なので、どろは ふちの はっきりした かたまりに して、まんなかの フラスコ形の あなと 上への 空気の 道を 見せる。
// まるい つつに して よこの すじを ひくと 木の きりかぶに 見えたので、はばの ひろい じめんの 板に し、小石と ひびで どろに 見せる。
// からだを まるめて おの 先を はなさきの すぐ 上まで まわし、口は 空気の 道の ほうへ むける（文の 資料の とおり。写真とは くらべて いない）
const lungSleep = {
  box: [-82, -51, 82, 88],
  draw(ctx) {
    const mudEdge = '#5e452a';
    const front = [[-78, -34, 1], [-77, -8], [-79, 16], [-76, 40], [-78, 53, 1], [-60, 55], [-44, 52], [-22, 57], [2, 54.6], [24, 58], [46, 54], [62, 56], [77, 52, 1], [78, 30], [76, 8], [78, -34, 1], [40, -40], [0, -40], [-40, -40]].map(([x, y, c]) => (c || y > 0 ? [x, y > 40 ? y + 28 : y, ...(c ? [1] : [])] : [x, y]));
    const top = [[-78, -34, 1], [-64, -47, 1], [-30, -48.4], [0, -47.2], [30, -48.8], [64, -47, 1], [78, -34, 1], [54, -31.4], [36, -33.6], [12, -31.2], [-14, -33.2], [-38, -31], [-58, -33.4]];
    shape(ctx, front, vgrad(ctx, -36, 86, ['#c2a076', '#a98458', '#8e6b46', '#755638']), mudEdge, 0.8);
    within(ctx, front, () => {
      const r = seeded(13031);
      for (let k = 0; k < 26; k++) spot(ctx, -76 + r() * 152, -28 + r() * 110, 4 + r() * 9, 2 + r() * 4, k % 2 ? 'rgba(255,232,190,0.1)' : 'rgba(64,40,16,0.1)', r, { rough: 0.7, rot: r() });
      for (let k = 0; k < 48; k++) spot(ctx, -76 + r() * 152, -26 + r() * 108, 0.6 + r() * 1.7, 0.5 + r() * 1.2, ['rgba(70,46,22,0.5)', 'rgba(240,222,186,0.5)', 'rgba(150,132,108,0.8)'][k % 3], r, { rough: 0.6, rot: r() * 3 });
      // かわいて われた ひび（上から 下へ ほそく。まがりながら）
      for (const [x, l, d] of [[-62, 34, 6], [-43, 20, -4], [38, 24, 5], [58, 40, -6]]) shape(ctx, [[x - 2.2, -36, 1], [x + 2.2, -36, 1], [x + d * 0.8 + 1, -32 + l * 0.3], [x + d * 0.2 + 0.9, -32 + l * 0.62], [x + d, -32 + l, 1], [x + d * 0.2 - 0.6, -32 + l * 0.6], [x + d * 0.8 - 1, -32 + l * 0.3]], 'rgba(60,38,18,0.85)');
    });
    shape(ctx, top, vgrad(ctx, -49, -31, ['#ecd8ae', '#dcc292', '#c9a978']), mudEdge, 0.7);
    within(ctx, top, () => {
      // じめんの ひびわれ（ふぞろいな 多角形。ひびは すこし はばが ある）
      for (const l of [[[-80, -43], [-63, -43.6], [-52, -39], [-43, -31]], [[-63, -43.6], [-57, -49], [-52, -56]], [[-52, -39], [-34, -41.4], [-24, -47], [-27, -56]], [[-34, -41.4], [-22, -36.6], [-20, -31]], [[-24, -47], [-6, -47.4], [8, -48.6], [14, -56]], [[8, -48.6], [21, -43], [17, -36], [23, -30]], [[-22, -36.6], [-9, -40], [-6, -47.4]], [[21, -43], [38, -44.6], [49, -38.6], [38, -31]], [[38, -44.6], [42, -56]], [[49, -38.6], [62, -41], [59, -31]], [[62, -41], [72, -44]]]) {
        stroke(ctx, l.map(([x, y]) => [x, y + 0.9]), 'rgba(255,246,218,0.7)', 1, false);
        stroke(ctx, l, 'rgba(80,52,24,0.9)', 1.3, false);
      }
    });
    // あなから さかなまでは 1.12ばいに ひろげる（どろの 茶いろの なかで さかなが 小さく しずんで 見えた ので、絵の なかの わりあいを 大きく した）
    ctx.save();
    ctx.translate(0, 4.44);
    ctx.scale(1.12, 1.12);
    // あな（フラスコ形。かべは ふぞろいに でこぼこ）と、空気の とおる ほそい 道（じめんの あなまで。すこし まがる）。
    // 左右の そろった まるに 明るい ふちを つけると、つぼ・なべ・たまごに 見えた
    const hole = [[-2.6, -37, 1], [2.2, -37, 1], [3.4, -31], [2.4, -26.8], [9, -23.2], [20, -20], [33, -11], [44, -2], [47, 12], [45, 25], [48, 37], [40, 50], [27, 60.4], [10, 62], [-6, 65], [-24, 61], [-39, 52], [-45, 40], [-51.6, 27], [-49, 11], [-50, -4], [-41, -17], [-28, -25.6], [-12, -25.4], [-3.6, -27.4], [-1.2, -31.6]];
    shape(ctx, hole, rgrad(ctx, 0, 16, 60, ['#6b4c2c', '#5d4024', '#472e17']), '#33200f', 0.8);
    within(ctx, hole, () => {
      shape(ctx, hole, null, 'rgba(30,16,4,0.4)', 5);
      shape(ctx, [[-3.6, -40, 1], [4, -40, 1], [4.6, -24], [-4, -24]], 'rgba(40,24,10,0.6)');
    });
    // まゆ: からだに ぴったり まきつく、紙の ような うすちゃいろの まく（しわが よる）。口の ところは 空気の 道へ むかって あく
    const cocoon = [[-28, -21.8], [-14, -23.2], [-2, -21.6], [7, -17.2], [18, -12], [31, -3], [39.6, 9], [42, 25], [38, 41], [27, 53], [11, 58.4], [-8, 58.6], [-26, 53], [-38, 42], [-45, 27], [-46.4, 9], [-43.4, -5], [-36.6, -14.6]];
    shape(ctx, cocoon, rgrad(ctx, -6, 12, 56, ['#dcc294', '#c9aa76', '#ab8752']), '#7b5a32', 0.6);
    within(ctx, cocoon, () => {
      // しわは からだに まきつく むきに、みじかく ふぞろいに（まんなかから そとへ 放射に ひくと 木の きりかぶに 見えた）
      const r = seeded(13033);
      for (let k = 0; k < 34; k++) {
        const a = r() * PI * 2;
        const d = 0.8 + r() * 0.2;
        const q = (w, m) => [-2 + Math.cos(a + w) * 45 * (d + m), 19 + Math.sin(a + w) * 41 * (d + m)];
        const len = 0.1 + r() * 0.22;
        stroke(ctx, [q(0, 0), q(len * 0.5, 0.02 - r() * 0.05), q(len, r() * 0.06 - 0.02)], k % 2 ? 'rgba(255,242,212,0.6)' : 'rgba(92,62,28,0.4)', 0.4 + r() * 0.5);
      }
      shape(ctx, cocoon, null, 'rgba(92,62,28,0.22)', 4);
    });
    // さかな: 1まいめと 同じ むきの 顔（左むき・はなさきは 空気の 道の ほうへ すこし 上）を いちばん 上に 見せ、
    // からだは 右 → 下 → 左へ ひとまわりして、おの 先は はなさきの すぐ 上で 止まる（あたまの 上に かさねると、どこが おか すぐに わからなかった）。
    // おには すじの ある はばの ひろい ひれを つける: ひれが 見えないと とぐろを まく ヘビに 見えた
    // （あたまを 内がわで まっすぐ 上へ むけると、くちばしの ある 鳥の ひなや イルカに 見え、からだの つながりも たどれなかった）
    const spine = [[-19, -1.6], [-8, -1.4], [4, 0], [16, 4], [25, 13], [27.4, 25.4], [21, 38], [7, 44.4], [-9, 43.8], [-22.6, 37], [-31, 25], [-34.4, 11], [-33.6, -2], [-28, -11.4], [-16.4, -16]];
    const W = [17, 21, 22.6, 23, 22.8, 22.4, 21.6, 20.4, 18.6, 16, 13, 9.8, 6.8, 3.8, 0.8];
    const B = lungSpine(spine, W);
    const at = (i, t) => [B.up[i][0] + (B.down[i][0] - B.up[i][0]) * t, B.up[i][1] + (B.down[i][1] - B.up[i][1]) * t];
    within(ctx, hole, () => {
      // からだの かげ（やわらかく）
      for (const [d, a] of [[8, 0.18], [3.6, 0.24]]) shape(ctx, strip(spine.map(([x, y]) => [x + 0.8, y + 1.4]), W.map((w) => w + d * Math.min(1, w / 10)), 40), `rgba(50,30,10,${a})`);
    });
    // むこうがわの むなびれと はらびれ（からだの うしろから 出る。ほそく くらい）
    sleepFin(ctx, [at(14, 0.8), [2.6, 11.6], [-5, 13.4], [-12.6, 12.6], [-19.4, 14.6]], 1.05, { far: true });
    sleepFin(ctx, [at(35, 0.8), [9, 31.6], [2, 29.4], [-5, 30.4], [-12, 28.8]], 1, { far: true });
    lungBody(ctx, B, lungFin(B, 32, 50, 6.4, { low: 0.75 }), 13032);
    within(ctx, B.outline, () => {
      // からだと おを すこし しずめ、あたまを 明るく する（顔が さいしょに 目に 入る ように）
      ctx.fillStyle = rgrad(ctx, ...at(8, 0.5), 76, ['rgba(26,17,6,0)', 'rgba(26,17,6,0)', 'rgba(26,17,6,0.07)', 'rgba(26,17,6,0.12)', 'rgba(26,17,6,0.15)']);
      ctx.fillRect(-60, -40, 120, 110);
      ctx.fillStyle = rgrad(ctx, ...at(6, 0.4), 17, ['rgba(206,180,130,0.4)', 'rgba(206,180,130,0.22)', 'rgba(206,180,130,0)']);
      ctx.fillRect(-40, -26, 50, 48);
      stroke(ctx, [at(0, 0.62), at(2, 0.68), at(4, 0.72), at(6, 0.79)], 'rgba(24,14,4,0.85)', 0.8); // とじた 口
      stroke(ctx, [at(1, 0.74), at(3, 0.78), at(5, 0.85)], 'rgba(255,240,206,0.4)', 0.9);
      // えらの あな: みじかい やわらかい ひだ（まえの ふちに 光、うしろに かげ。こい かぎ形の 線だと はずれた 糸に 見えた）
      shape(ctx, strip([at(13, 0.34), at(14, 0.5), at(14, 0.68), at(13, 0.84)], [0.4, 2.4, 2.6, 0.4]), 'rgba(24,16,6,0.22)');
      shape(ctx, strip([at(12, 0.34), at(13, 0.5), at(13, 0.68), at(12, 0.84)], [0.1, 0.9, 1, 0.1]), 'rgba(24,16,6,0.72)');
      stroke(ctx, [at(11, 0.4), at(12, 0.52), at(12, 0.68), at(11, 0.8)], 'rgba(255,240,206,0.3)', 0.7);
      stroke(ctx, [at(5, 0.24), at(9, 0.2), at(13, 0.24)], 'rgba(30,18,6,0.35)', 0.5);
    });
    disc(ctx, ...at(1, 0.42), 0.55, 'rgba(0,0,0,0.6)');
    eye(ctx, ...at(7, 0.42), 2.2, { iris: '#b89a5c', pupilR: 0.6 });
    // 手前の むなびれ（えらの あなの すぐ うしろから）と はらびれ（からだに そって おの ほうへ ながれ、先だけ すきまへ 出る）
    sleepFin(ctx, [at(16, 0.6), at(17, 0.86), [6.6, 16], [0, 19.4], [-7, 19.6], [-13.6, 22.4]], 1.6, { fringe: 2.8, side: 'up' });
    sleepFin(ctx, [at(42, 0.62), at(46, 0.62), at(50, 0.72), at(54, 0.94), at(57, 1.2), at(60, 1.36)], 1.5, { fringe: 2.4, side: 'down' });
    ctx.restore();
    oval(ctx, 0, -38, 4.8, 2, '#33200f', 'rgba(110,76,40,0.9)', 0.6);
  },
};

// ---------- たんすいエイ（ポタモトリゴン・レオポルディ。上から 見た すがた・あたまが 左） ----------
// 資料の 数字（文だけ）: からだの はば 40〜60cm。からだは ほぼ まるい。せなかは くろく、白〜クリームいろの まるい てんが ちらばり、おにも てんが ある。
// 編集の 決まり: おは からだの はばより みじかく、つけねが ふとい（この 絵は からだの ふちから 先まで はばの 0.7）。はなさきも つばさの 先も とがらせない（アカエイ・マダラトビエイとの ちがい）。
// てんは まんなかほど 大きく、ふちに 小さな てんが ならぶ
const freshwaterRay = {
  group: 'freshwaterRay', level: 2, similar: ['softshellTurtle', 'discus'],
  box: [-64, -47, 95, 47],
  draw(ctx) {
    const edge = '#0e1012';
    const cream = '#f3eedb';
    const r = seeded(13041);
    // はらびれ（まるく、おの つけねの 左右から のぞく）。おより 先に 描いて、おの ふとい つけねを かくさない
    bothY(ctx, () => fin(ctx, [[16, -9], [24, -22], [34, -25.4], [42.6, -20.4], [42, -11.6], [32, -4]], ['#4a4f55', '#34383d', '#1d2023'], edge, { base: [[18, -9], [30, -5]], tip: [[28, -24.4], [37, -24.6], [42.8, -14]], n: 10, width: 0.5, ray: 'rgba(170,180,190,0.22)', shade: false }));
    // お（つけねは ふとく、からだから くぼんだ 肩で そのまま つながる。先の はんぶんに ひくい ひだ）
    const T = snake([[14, 0], [30, 0], [44, -0.6], [57, -2.2], [70, -4.2], [81, -4.6], [92.4, -2]], [38, 26.4, 19.4, 14.8, 11, 7.8, 4.8, 0.8], 44);
    const fold = (side, d) => T[side].slice(22).map(([x, y], i) => [x, y - d * 0.9 + d * 2.1 * Math.sin(Math.min(1, i / 7) * PI * 0.5) * Math.min(1, (22 - i) / 9), ...(i ? [] : [1])]);
    shape(ctx, [...fold('up', -1), [94.4, -1.6, 1], ...fold('down', 1).reverse()], '#565b62', edge, 0.4);
    const skin = vgrad(ctx, -12, 10, ['#555a61', '#33373c', '#1a1c1f']); // からだとの つなぎめでも 同じ 色を つかう
    shape(ctx, T.outline, skin, edge, 0.6);
    within(ctx, T.outline, () => {
      shape(ctx, strip(T.c.slice(11, 40).map(([x, y]) => [x, y - 1.2]), [0, 2.4, 3, 2.4, 1.6, 0]), 'rgba(220,226,232,0.16)'); // せすじの てり（りょうはしは ほそく きえる）
      const dots = [[35.6, -5.6, 2.1, 1.7], [36.6, 5.4, 1.9, 1.5], [41, 1, 2.2, 1.8], [46, -4.4, 1.9, 1.5], [47.4, 4, 1.6, 1.2], [53, 0.6, 1.8, 1.4], [57, -6, 1.4, 1.1], [61.4, 1.7, 1.4, 1], [70.6, -1.7, 1.2, 0.9], [76.4, -5.8, 1.1, 0.8], [83, -5.6, 0.9, 0.6]];
      for (const [x, y, a, b] of dots) spot(ctx, x, y, a, b, cream, r);
      // 小さな とげの 列（せすじ。白い てんや どくの とげとは かさねない: かさなると よごれに 見えた）
      for (let i = 12; i < 41; i++) {
        const [x, y] = [T.c[i][0], T.c[i][1] + (i % 2 ? 0.5 : -0.5)];
        if ((x > 47 && x < 70) || dots.some(([p, q, a]) => Math.hypot(p - x, q - y) < a + 0.9)) continue;
        disc(ctx, x, y, 0.32, 'rgba(210,214,216,0.6)');
      }
    });
    // どくの とげ: 1本 だけ、おの まんなかの せなかに ねて いる。骨の 色の ほそい とがった 形に うすい ふちどりを つける
    // （白く ぬって くろく ふとく ふちどると さけた きずに、ぼかすと よごれに 見えた）。つけねは みじかい はだの さやから 出す
    const sting = [[51.4, -2], [56, -2.8], [62, -3.7], [69, -4.7]];
    shape(ctx, strip(sting.map(([x, y]) => [x + 0.4, y + 0.8]), [1.7, 2, 1.4, 0.2]), 'rgba(0,0,0,0.4)');
    shape(ctx, strip(sting, [1.7, 1.9, 1.3, 0.1]), '#d3cbb4', '#25282b', 0.32);
    stroke(ctx, [[54, -2.6], [60, -3.5], [65, -4.2]], 'rgba(255,253,240,0.75)', 0.35);
    shape(ctx, strip([[47.4, -1.3], [50.4, -1.8], [53.6, -2.4]], [0.2, 2.6, 2.2]), hgrad(ctx, 47.4, 53.6, ['rgba(74,80,87,0)', '#4b5158', '#383d43']));
    // からだ（ほぼ まる。ふちは やわらかく 小さく なみうつ）
    // ふちの なみ: 左右の ひれの ところほど 大きく、はなさきと おの つけねは しずか（泳ぐ ときに 波うつ ひれ）
    const rip = (t) => Math.sin(t * 15 + 0.7 + Math.sin(t * 3) * 1.1) * Math.abs(Math.sin(t)) ** 0.7;
    const disk = [];
    for (let i = 0; i < 96; i++) {
      const t = (i / 96) * PI * 2;
      // なみは 大きさの ちがう 2つを かさねる（きそく正しい ぎざぎざは クッキーや レースに、大きすぎる なみは かくばった 多角形に 見えた）。はなさきだけ ほんの すこし 前へ ふくらむ
      const k = 1 + rip(t) * 0.0065 + 0.02 * Math.max(0, -Math.cos(t)) ** 8;
      disk.push([-14.6 + Math.cos(t) * 45.6 * k, Math.sin(t) * 44.2 * k]);
    }
    shape(ctx, disk, rgrad(ctx, -24, -10, 62, ['#53585f', '#3a3e44', '#26292d', '#17191b']), edge, 0.7);
    within(ctx, disk, () => {
      // まんなかの からだの もりあがり（あたま → むね → おの つけね）
      shape(ctx, [[-48, 0], [-42, -11], [-26, -16.4], [-6, -15], [14, -9], [33, -7], [33, 7], [14, 9], [-6, 15], [-26, 16.4], [-42, 11]], 'rgba(196,206,216,0.1)');
      shape(ctx, [[-40, 0], [-34, -6.6], [-18, -9.6], [2, -8], [30, -4], [30, 4], [2, 8], [-18, 9.6], [-34, 6.6]], 'rgba(196,206,216,0.09)');
      // ひれの すじ（ごく うすく）
      for (let a = 0; a < 40; a++) {
        const t = (a / 40) * PI * 2 + 0.05;
        stroke(ctx, [[-14 + Math.cos(t) * 24, Math.sin(t) * 22], [-14 + Math.cos(t) * 48, Math.sin(t) * 46]], 'rgba(0,0,0,0.16)', 0.6, false);
      }
      // なみの 山と 谷（ふちの 近くだけ）: かたい おさらや なべでは なく、やわらかい ひれに 見せる
      for (let a = 0; a < 72; a++) {
        const t = (a / 72) * PI * 2;
        const v = rip(t);
        const at = (d, w = 0) => [-14.6 + Math.cos(t + w) * 45.6 * d, Math.sin(t + w) * 44.2 * d];
        shape(ctx, [at(0.72), at(0.86, -0.03), at(1.03, -0.05), at(1.03, 0.05), at(0.86, 0.03)], v > 0 ? `rgba(196,208,220,${(v * 0.17).toFixed(2)})` : `rgba(0,0,0,${(-v * 0.34).toFixed(2)})`);
      }
      // 白い みずたま: となりと かさならない ように 場所を さがして おく。まんなかほど 大きい。目と 息の あなの 上には おかない
      const put = [[-35, -9.4, 9.4], [-35, 9.4, 9.4], [-26, -10.6, 5], [-26, 10.6, 5]];
      const eyes = put.length;
      for (let n = 0; n < 1500 && put.length < 124; n++) {
        const a = r() * PI * 2;
        const d = Math.sqrt(r());
        const x = -14.6 + Math.cos(a) * d * 41.6;
        const y = Math.sin(a) * d * 40.4;
        if (x > 13 && Math.abs(y) < 13) continue; // おの つけねには あとで 手で おく（半分だけ かくれた てんを 作らない）
        const s = (d < 0.62 ? 3.5 : d < 0.84 ? 2.5 : 1.7) * (0.76 + r() * 0.4) * (n < 700 ? 1 : 0.62);
        if (put.some((p) => Math.hypot(p[0] - x, p[1] - y) < p[2] + s + 1.9)) continue;
        put.push([x, y, s]);
      }
      for (const [x, y, s] of put.slice(eyes)) {
        if (x > 14 && Math.abs(y) < 16) continue; // おの つけねの 色に 半分 うもれる てんは 描かない
        const a = Math.atan2(y, x + 14.6);
        const flat = 1 - 0.3 * Math.min(1, Math.hypot(x + 14.6, y) / 44) ** 3; // ふちは かたむくので つぶれて 見える
        spot(ctx, x, y, s * flat, s, cream, r, { rot: a, rough: 0.2, soft: 'rgba(120,122,120,0.5)' });
      }
      // ふちに ならぶ 小さな てん（大きさと あいだを すこしずつ かえる）
      for (let k = 0; k < 58; k++) {
        const a = (k / 58) * PI * 2 + r() * 0.05;
        if (Math.cos(a) > 0.95) continue;
        spot(ctx, -14.6 + Math.cos(a) * 43.4, Math.sin(a) * 42.2, 0.7 + r() * 0.3, 0.9 + r() * 0.5, cream, r, { rot: a });
      }
    });
    volume(ctx, disk, { dark: 0.2, wide: 5, light: 0.05 });
    // からだの ふちの 線が おの つけねを よこぎると、おさらに えを つけた フライパンに 見えた。つけねは からだから ひとつづきに する
    within(ctx, T.outline, () => {
      // 1まいの なめらかな グラデーションに 見える ように、うすい 色を こまかく かさねる（4まい だと たての しまに なった）
      for (let i = 0; i < 16; i++) {
        ctx.globalAlpha = 0.07 + i * 0.022;
        const x = 16 + i * 0.9;
        shape(ctx, [[x, -20, 1], [32.4, -20, 1], [32.4, 20, 1], [x, 20, 1]], skin);
      }
      ctx.globalAlpha = 1;
    });
    within(ctx, disk, () => {
      for (const [x, y, a, b] of [[20.6, -9.4, 1.7, 1.6], [21, 9.6, 1.9, 1.7], [17, -4.6, 2.9, 2.6], [18.6, 4.4, 2.4, 2.2], [26, -3.4, 2.4, 2], [28.4, 3.6, 1.9, 1.6]]) spot(ctx, x, y, a, b, cream, r);
    });
    // 目（こぶの ように もりあがる）と、すぐ うしろの 息を する あな
    bothY(ctx, () => {
      // 息の あな: 目の こぶの すぐ うしろに 口を あける まるい くぼみ。ふちは ぼかす（ほそい 三日月に 線を つけると まゆげや 耳に 見えた）
      oval(ctx, -26.6, -10.4, 6.4, 5.6, 'rgba(120,130,140,0.3)', null, 0, 0.3);
      oval(ctx, -26.4, -10.2, 5.3, 4.5, 'rgba(14,16,19,0.55)', null, 0, 0.3);
      oval(ctx, -26.2, -10, 4.3, 3.5, '#08090b', null, 0, 0.3);
      oval(ctx, -33.4, -8.2, 7, 5.6, 'rgba(0,0,0,0.4)', null, 0, 0.1);
      // こぶは からだと 同じ くらい 色で、ふちは ほそく（あかるい 色に こい ふちを つけると、あとから のせた ゴーグルに 見えた）
      oval(ctx, -34.6, -9.2, 6.4, 5.2, rgrad(ctx, -36, -11, 8, ['#7f878f', '#555b62', '#2f3338']), 'rgba(14,16,18,0.7)', 0.4, 0.1);
    });
    for (const d of [-1, 1]) eye(ctx, -36.4, 10 * d, 3, { iris: '#a8904c', pupilR: 0.6 }); // 光は どちらも 左上（うつすと 下の 目だけ 光が 下に なる）
    gloss(ctx, disk, -30, -20, 26, 0.12);
  },
};

// ---------- エレファントノーズフィッシュ（グナトネムス・ペテルシー） ----------
// 資料の 数字（文だけ。オランダの 博物館の モルミルス科の 解説）: 高さは 長さの 22〜29%（いちばん 高いのは はらびれと しりびれの あいだ）、あたまの 長さ 24〜28%、
//   あたまの 高さ 17〜22%、はなさきは まるみの ある とがり、下あごの 先に 長く ふとい つつ形の ひげ（前へ むける）。せびれの すじ 25〜31本・しりびれ 32〜36本（しりびれが すこし 長い）。
//   こい ちゃいろで、せびれと しりびれの あいだに あかるい 帯 2本
// この 絵: 高さ 25%、あたま 25%、あごの 先 ＝ あたまの 高さと 同じ くらい。口は あごの つけねの 上（あごの 先に 口や あなを 描くと「はな」に なる）。
// まっくろだと 小さい 絵で つぶれるので こい ちゃいろに し、せなかに むらさきの 光
const elephantnose = {
  group: 'elephantnose', level: 2, similar: ['electricEel', 'alligatorGar', 'blackGhost'],
  box: [-85, -28, 89, 30],
  draw(ctx) {
    const edge = '#140e12';
    const tone = ['#9c8680', '#6e5a56', '#3c2e2c'];
    const ray = 'rgba(28,16,18,0.5)';
    fish(ctx, {
      edge,
      finTone: tone,
      back: [
        // せびれ（かまの 形。前が 高く、うしろの ふちは くぼむ。とがった 高い ひれに すると イルカの せびれに 見えたので、ひくめに して 先を まるめ、すじを はっきり 見せる）
        { pts: [[5, -11, 1], [11, -14.8], [16.4, -19.6], [21.2, -23.8], [25.2, -25], [27.6, -22.8], [29.6, -17.8], [33.8, -12.8], [40, -8.6], [46, -5], [50, -2, 1], [30, -3]], base: [[9, -13], [48, -2.6]], tip: [[22, -24], [25.2, -25], [27.6, -22.8], [29.6, -17.8], [33.8, -12.8], [40, -8.6], [49, -3]], n: 24, ray, shade: false },
        // しりびれ（せびれと 上下で むかい合う。すこし 前から はじまる）
        { pts: [[0, 12.6, 1], [6, 16.6], [11.6, 21.4], [16.6, 26], [20.8, 27.4], [23.4, 25], [25.4, 19.8], [30, 14.4], [37, 9.8], [45, 5.4], [50, 2, 1], [28, 5]], base: [[4, 14.6], [48, 2.8]], tip: [[17.4, 26.6], [20.8, 27.4], [23.4, 25], [25.4, 19.8], [30, 14.4], [37, 9.8], [49, 3.2]], n: 27, ray, shade: false },
        // はらびれ（小さい）
        { pts: [[-13, 14.4], [-9, 21], [-3.4, 24.4, 1], [-2.6, 18], [-5, 14]], base: [[-12.6, 14.6], [-5.4, 14.4]], tip: [[-3.6, 24], [-2.8, 18]], n: 7, ray, shade: false },
      ],
      // りんかく: ひたいは まるく、下あごの 先は からだの 線の つづきとして 前へ のびる（つぎめを 作らない）
      body: [[-59.8, 5.6], [-60, 2.6], [-57, -2.6], [-51, -7.6], [-44, -10.8], [-34, -13.2], [-20, -14.8], [-6, -15.2], [8, -13.8], [22, -10.4], [34, -6.2], [42, -3.6], [49, -2.6], [57, -2.3], [64, -2.5], [66, -2.4, 1], [66, 2.4, 1], [64, 2.5], [57, 2.4], [49, 2.7], [42, 4], [34, 7], [22, 11.6], [8, 15], [-6, 16.2], [-20, 15.6], [-32, 14.2], [-41, 13], [-48.4, 12.8], [-55, 14.2], [-61, 17], [-67, 20.8], [-73, 24.2], [-78.6, 26], [-82, 25], [-82, 22.2], [-78, 20.4], [-72.6, 17.6], [-67, 13.4], [-62, 9.6], [-57.4, 7]],
      stops: ['#6a5868', '#5e4c4a', '#523f3a', '#4e3c36', '#5e4a44', '#4e3d3a'],
      pattern(c) {
        // うしろの 2本の 帯の あいだは くろい
        c.fillStyle = 'rgba(16,10,12,0.5)';
        shape(c, [[13, -16], [9.6, -6], [9, 4], [12, 17], [30, 12], [36, 2], [33, -9]], 'rgba(16,10,12,0.55)');
        // しろっぽい すじ（かっこ（ ）の ように 外へ ふくらむ）
        const bar = (pts) => {
          shape(c, strip(pts, [3.6, 4.4, 4.4, 3.6]), 'rgba(236,222,190,0.35)');
          shape(c, strip(pts, [2.3, 3.2, 3.2, 2.3]), '#f0e6c8');
        };
        bar([[14.6, -13.6], [10.2, -5], [9.6, 4], [12.4, 15.4]]);
        bar([[32.4, -8], [36, -2.6], [36.2, 2.4], [32.8, 8.6]]);
        // あごの 先は すこし あかるい（やわらかい はだ）
        c.fillStyle = lgrad(c, -56, 12, -82, 27, ['rgba(160,130,140,0)', 'rgba(176,146,156,0.5)']);
        c.fillRect(-84, 4, 32, 26);
      },
      scales: { size: 2.6, color: 'rgba(10,6,10,0.42)', light: 'rgba(222,200,226,0.26)', box: [-32, -16, 60, 17], width: 0.36 },
      gill: [[-33.4, -6.6], [-30.8, -0.6], [-32, 6], [-36, 11]],
      nostril: [-55, -1],
      mouth: [[-59, 6.4], [-55.4, 7.8], [-50.4, 7.4]],
      over(c) {
        // わきばらの てり（りょうはしは ほそく きえる。まるい はしが のこると ソーセージの ように 見えた）
        shape(c, strip([[-50, -5.6], [-30, -9.8], [-6, -10.6], [16, -7.6], [33, -3.4]], [0, 3, 3.4, 2.4, 0]), 'rgba(255,255,255,0.17)');
        shape(c, strip([[-46, -7.2], [-28, -10.4], [-6, -11.2], [12, -8.8]], [0, 0.9, 1, 0]), 'rgba(255,255,255,0.28)');
      },
      front: [
        // むなびれ（ほそ長い。すこし 高い ところから）
        { pts: [[-30.6, -2], [-24, -2.4], [-15, 0.2], [-7, 4.6], [-2.4, 8.8], [-4.4, 10.8], [-11, 11.2], [-19, 10], [-26, 7.4], [-30.8, 4.2]], tone: ['#7d6862', '#5e4a46', '#3a2d2a'], base: [[-30.4, -1.4], [-30.6, 3.6]], tip: [[-7, 4.8], [-2.4, 8.8], [-4.4, 10.8], [-11, 11.2], [-18, 9.8]], n: 11, ray: 'rgba(226,206,214,0.42)', branch: true, shade: false },
      ],
      eye: [-48.6, -2.4, 2.7, { iris: '#8c8492', pupilR: 0.56 }],
      after(c) {
        // せなかの ふちの むらさきの 光
        shape(c, strip([[-54, -4], [-44, -9.7], [-32, -12.2], [-16, -13.9], [-2, -14], [8, -12.8]], [0, 0.9, 1.2, 1.2, 0.9, 0]), 'rgba(190,160,224,0.6)');
        shape(c, strip([[38, -4], [48, -2], [58, -1.6], [64, -1.9]], [0, 0.7, 0.7, 0]), 'rgba(190,160,224,0.55)');
        // おびれ（小さく、ふかい ふたまた）
        tailJoin(c, { pts: [[63.4, -2.5], [69, -5.4], [77, -11.4], [83.6, -14.2], [86, -12.6], [82.6, -6.6], [75, 0], [82.6, 7], [86, 13.2], [83.6, 14.8], [77, 11.8], [69, 5.6], [63.4, 2.5]], tone, neck: [[[49, -2.4, 1], [57, -2.1]], [[49, 2.5, 1], [57, 2.2]]], base: [[64, -2.1], [64.6, 0], [64, 2.1]], tip: [[85, -14], [75, 0], [85, 14.6]], n: 15, ray }, vgrad(c, -2.6, 2.6, ['#4a3c40', '#4f3f3b', '#453631', '#3a2d2a']), edge, 7);
        // あごの 先の やわらかい まるみ
        stroke(c, [[-63, 11.6], [-69, 16.4], [-75, 20], [-80, 22.4]], 'rgba(255,236,244,0.26)', 1);
        // 口の おくの かど（口は あごの つけねの 上に ある）
        shape(c, strip([[-59, 6.5], [-55.2, 7.9], [-50, 7.4]], [0.5, 1.1, 0.2]), '#120b0d'); // うえの くちびると あごの あいだの 口（長い ところが 舌や くちばしに 見えない ように）
        stroke(c, [[-58.6, 5], [-55.4, 6.3], [-51, 6]], 'rgba(236,210,218,0.45)', 0.7);
      },
    });
  },
};

// ---------- ヨツメウオ（アナブレプス・アナブレプス） ----------
// 資料の 数字（文だけ）: 15〜30cm。ほそ長い つつ形、あたまは ひらたい。目は 1つずつが よこの 帯で 上と 下に くぎられ、それぞれに ひとみが ある。むなびれは 大きく うちわの よう。せなかは オリーブ茶、わきは クリームいろ。
// 編集の 決まり: 長さ ÷ 高さ ＝ 7。目は あたまの 線より はっきり 上に 出す。水面は 目の まんなかの 帯の 高さ。むらさきの すじは たてでは なく、からだに そって 3本。
// せびれの 場所（うしろから 1/4）は にた 種類の 資料からで、この 種類の 写真では 確かめて いない
const FOUR = { edge: '#2c2a20', band: '#d2b878', iris: ['#a08a58', '#7a6438', '#463618'], violet: '59,55,102' };
// 上下に くぎられた 目（目の 玉だけ。まぶたは あたまの りんかくの ふくらみとして 描く側で 作る）。上の ひとみは 水の 上、下の ひとみは 水の なか。
// まるい わを 2重に かくと カメラの レンズや ゴーグルに 見えたので、玉は すこし よこ長で 上が ひらたく、ふちは 上の まぶたの かげだけ（下は はだに とけこむ）
function splitEye(ctx, x, y, r) {
  const P = (list) => list.map(([a, b]) => [x + a * r, y + b * r]);
  const ball = P([[-1, 0.02], [-0.93, -0.4], [-0.62, -0.74], [-0.12, -0.86], [0.42, -0.81], [0.84, -0.5], [1, -0.04], [0.92, 0.4], [0.58, 0.72], [0.04, 0.82], [-0.52, 0.74], [-0.9, 0.42]]);
  shape(ctx, ball, rgrad(ctx, x - r * 0.1, y - r * 0.1, r * 1.15, FOUR.iris));
  within(ctx, ball, () => {
    // ひとみ 2つ（上は 大きく、下は すこし 小さい。かたちは すこし いびつ）
    shape(ctx, P([[-0.7, -0.08], [-0.66, -0.4], [-0.36, -0.7], [0.1, -0.74], [0.52, -0.52], [0.66, -0.1], [0, 0]]), '#0a0908');
    shape(ctx, P([[-0.58, 0.12], [0, 0.04], [0.55, 0.1], [0.48, 0.4], [0.2, 0.62], [-0.2, 0.62], [-0.5, 0.4]]), '#0a0908');
    // まんなかの 帯: 前と うしろから のびた こうさいの ひだが、まんなかで 出会う（まんなかほど ほそく、すこし まがる）
    const band = (d, w) => P([[-1.1, -0.17 + d], [-0.7, -0.15 + d], [-0.36, -0.1 + d], [-0.04, -0.055 + d], [0.3, -0.1 + d], [0.68, -0.13 + d], [1.1, -0.19 + d], [1.1, 0.17 + d], [0.66, 0.15 + d + w], [0.3, 0.115 + d], [0, 0.085 + d], [-0.32, 0.12 + d + w], [-0.7, 0.16 + d], [-1.1, 0.19 + d]]);
    shape(ctx, band(0, 0.02), FOUR.band);
    stroke(ctx, P([[-1, -0.15], [-0.7, -0.14], [-0.36, -0.09], [-0.04, -0.045], [0.3, -0.09], [0.68, -0.12], [1, -0.16]]), 'rgba(60,42,14,0.5)', Math.max(0.25, r * 0.028));
    // 上の まぶたの かげ（下へ いくほど うすく）
    for (const [w, a] of [[0.4, 0.09], [0.2, 0.13]]) stroke(ctx, P([[-1.02, 0.02], [-0.93, -0.42], [-0.62, -0.76], [-0.12, -0.88], [0.42, -0.83], [0.85, -0.52], [1.02, -0.02]]), `rgba(30,18,4,${a})`, r * w);
  });
  // ふちどり: 上の まぶただけ（さきは ほそく きえる）。下は やわらかい はだの しわ 1本
  shape(ctx, strip(P([[-0.99, 0.2], [-0.95, -0.36], [-0.64, -0.75], [-0.12, -0.88], [0.43, -0.83], [0.87, -0.5], [1, 0.16]]), [0, 0.06, 0.075, 0.08, 0.075, 0.06, 0].map((w) => w * r), 30), FOUR.edge);
  stroke(ctx, P([[-0.96, 0.34], [-0.56, 0.78], [0.04, 0.88], [0.6, 0.77], [0.95, 0.36]]), 'rgba(60,50,24,0.3)', r * 0.05);
  shape(ctx, P([[-0.42, -0.42], [-0.3, -0.56], [-0.13, -0.57], [-0.17, -0.44], [-0.32, -0.36]]), 'rgba(255,255,255,0.88)');
}
// むらさきの すじ 1本: はばは うろこの 列ごとに すこし でこぼこ、りょうはしは うすく きえる
// （まっすぐで 同じ はばの こい 線を ならべると、はりつけた シールの 線に 見えた）
function violetLine(ctx, spine, w, seed) {
  const S = snake(spine, w, 34);
  const rnd = seeded(seed);
  const wob = (side) => S[side].map(([x, y], i) => {
    const k = 0.98 + (rnd() - 0.5) * 0.5;
    return [S.c[i][0] + (x - S.c[i][0]) * k, S.c[i][1] + (y - S.c[i][1]) * k];
  });
  const pts = [...wob('up'), ...wob('down').reverse()];
  const x0 = spine[0][0];
  const x1 = spine[spine.length - 1][0];
  const col = (a) => `rgba(${FOUR.violet},${a})`;
  shape(ctx, pts, hgrad(ctx, x0, x1, [col(0), col(0.8), col(0.92), col(0.92), col(0.88), col(0.7), col(0)]));
}
function anableps(ctx) {
    const edge = FOUR.edge;
    const clear = ['rgba(236,232,214,0.95)', 'rgba(204,200,178,0.92)', 'rgba(150,146,122,0.92)'];
    const ray = 'rgba(74,70,50,0.45)';
    const WY = -10.6; // 水面の 高さ（目の 帯と 同じ）
    const four = { size: 4.4, color: 'rgba(50,44,24,0.3)', light: 'rgba(255,255,255,0.26)', width: 0.34 }; // うろこ
    // むこうがわの 目: 前がわに のぞかせ、上の ひとみと こうさいも 見せる（目の ない こぶだけ だと 耳や ぼうしに 見えた）
    // 手前の 目の すぐ 前に すこしだけ（大きく はなして 2つ ならべると、正面を むく カエルの 顔に 見えた）
    // 1まいめは 絵が 小さい ので、目を すこし 大きく して 2つの ひとみが 見える ように する
    const far = [[-71.6, -3], [-73.6, -7], [-74.2, -10.8], [-73, -14.2], [-70.2, -16], [-67, -15.6], [-64, -12.4], [-62, -5]];
    const farBump = far.map(([x, y]) => [x - 0.9, y < -9 ? y - 0.7 : y]);
    shape(ctx, farBump, vgrad(ctx, -16, -5, ['#6c6342', '#847a56', '#8f8662']), edge, 0.6);
    within(ctx, farBump, () => {
      splitEye(ctx, -70.6, WY, 4.5);
    });
    fish(ctx, {
      edge,
      finTone: clear,
      back: [
        { pts: [[40, -7], [43.6, -13.6], [48, -15.4], [51.6, -12], [51, -5.6]], base: [[40.6, -7], [50.6, -6]], tip: [[44, -14], [48, -15.4], [51.4, -11]], n: 7, ray }, // せびれ（とても 小さい）
        { pts: [[33, 8], [36, 14.4], [41, 17.6], [45.6, 14.6], [45, 6.6]], base: [[33.6, 8], [44.4, 6.8]], tip: [[36.6, 15.2], [41, 17.6], [45.4, 13.6]], n: 7, ray }, // しりびれ
        { pts: [[-6, 11], [-2, 16.4], [3.4, 18.6], [6, 14.6], [3, 10.4]], base: [[-5.4, 11], [2.6, 10.6]], tip: [[-1.4, 16.8], [3.4, 18.6], [5.8, 14]], n: 6, ray }, // はらびれ
      ],
      // 目の まわりの もりあがりは からだの りんかくの 一部（まるい 目を あたまに のせると ボタンや ロボットの 目に 見えた）
      body: [[-84.6, 1.6], [-83.8, -2], [-80, -4.6], [-75, -6.4], [-72.4, -8.4], [-70.8, -12], [-68.4, -16.4], [-64.4, -18.4], [-60.2, -17.7], [-57, -14.2], [-55.2, -10.8], [-52.6, -9.4], [-46, -10.2], [-22, -11.6], [4, -11.4], [28, -9.8], [46, -7.6], [58, -6], [63, -5.6], [63.6, 0], [63, 5.2], [50, 6.6], [32, 8.8], [10, 11], [-14, 12.2], [-38, 12], [-56, 10.4], [-69, 8.4], [-78, 6.4], [-83, 4.4]],
      stops: ['#5e563a', '#6a6244', '#867c58', '#aaa07c', '#dcd4b8', '#f6f1e0', '#fffdf4'],
      pattern(c) {
        // むらさきの すじ 3本（からだに そって あたまの うしろから おの つけねまで。上は せなかの まるみ、下は おなかの まるみに そって、おへ むかって よる）
        violetLine(c, [[-48.6, -5], [-26, -6.9], [-2, -7.2], [22, -6], [42, -4], [60, -1.8]], [1.6, 3, 3.6, 3.4, 2.8, 2, 1], 13054);
        violetLine(c, [[-47.6, 0.6], [-20, -0.4], [10, -0.4], [34, -0.4], [57, -0.2]], [1.2, 2.8, 3.4, 3, 2.6, 1.8, 0.8], 13055);
        violetLine(c, [[-45, 5], [-12, 6.2], [14, 6], [34, 4], [54, 1.8]], [1, 2.2, 2.8, 2.5, 2, 1.4, 0.7], 13056);
      },
      // うろこは えらぶたの うしろから（ほおまで つづくと、あたまが 描きかけに 見えた）
      over: (c) => scales(c, [[-53.6, -16, 1], [-51.2, -5.6], [-49, 0], [-50.4, 5.6], [-55, 10, 1], [-55, 16, 1], [66, 16, 1], [66, -16, 1]], { ...four, box: [-59, -12, 62, 13] }),
      gill: [[-51.6, -5.6], [-49.4, 0], [-50.8, 5.6], [-55, 9.6]],
      mouth: [[-84.6, 1.4], [-80.6, 2.4], [-76.4, 2.8]],
      nostril: [-81, -2.4],
      shine: [[-78, -3], [-50, -7.4], [-20, -8.4], [20, -7.6], [54, -4.6]],
      front: [
        // むなびれ（大きい。からだに そって うしろへ ながす: 下へ ひろげると トビハゼの 歩く ひれに 見えた）
        { pts: [[-49, 4.6], [-41, 4], [-30, 6.6], [-20.6, 11.4], [-17.4, 15.6], [-21.6, 17.4], [-31, 16.6], [-41, 13.6], [-48.4, 9.8]], base: [[-48.4, 5.2], [-48, 9.2]], tip: [[-30, 6.6], [-20.6, 11.4], [-17.4, 15.6], [-21.6, 17.4], [-31, 16.6]], n: 12, ray, branch: true, shade: false },
      ],
      after(c) {
        // おびれ（うしろが まるい）
        tailJoin(c, { pts: [[61.4, -5.7], [67, -7.6], [76, -10.6], [84, -7.2], [86.6, 0.4], [84, 8.2], [76, 11], [67, 7.6], [61.4, 5.3]], tone: clear, base: [[62, -5], [62.6, 0], [62, 4.6]], tip: [[76, -10.6], [84, -7.2], [86.6, 0.4], [84, 8.2], [76, 11]], n: 13, ray, branch: true }, vgrad(c, -6, 5.6, ['#8d8464', '#a59b78', '#b9b090', '#d6cfb6', '#e6e0cc']), edge, 9);
        splitEye(c, -63.8, WY, 6.3);
      },
    });
}
const fourEyedFish = {
  group: 'livebearer', level: 2, similar: ['mosquitofish', 'medaka'],
  box: [-88, -20, 89, 20],
  draw(ctx) {
    // 水面: 目の まんなかの 帯を とおる ゆるい なみの 線を、さかなの うしろに 描く
    // （まっすぐで みじかい 線を からだの 前に 引くと、よけいな 線の かきまちがいに 見えた）。
    // ゲームの かげは こさが 4ばいに なるので、線の りょうはしは ほそく して だんだん けし（ぶつっと 切ると、くしに さした さかなに 見えた）、
    // 水の 色は ぬらない（ごく うすく ぬっても、かげでは 四角い はいいろの もやに なった）
    const WY = -10.6;
    const wave = (x) => WY + 0.5 * Math.sin((x + 63.8) * 0.13) + 0.22 * Math.sin((x + 63.8) * 0.31);
    const line = (x0, x1, n) => Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * i) / (n - 1)).map((x) => [x, wave(x)]);
    const blue = (a) => `rgba(70,150,208,${a})`;
    // こさ（ひだり → みぎ、およそ 6 ごと）。はしほど ゆっくり うすく し、おの がわは せびれから 先を ながく ぼかす（おの つけねの くびれを かげで ふさがない）
    const alphas = [0, 0.04, 0.12, 0.45, ...Array(18).fill(0.8), 0.72, 0.55, 0.34, 0.2, 0.11, 0.06, 0.02, 0, 0];
    shape(ctx, strip(line(-88, 89, 46), [0.1, 0.5, 0.8, 0.8, 0.8, 0.8, 0.8, 0.5, 0.1], 60), hgrad(ctx, -88, 89, alphas.map(blue)));
    anableps(ctx);
    // からだの 前を とおる 水面は、ほそく あかるい 線 だけ（せなかは ほんの すこし 水の 上）。目の 玉の 上には 引かない
    stroke(ctx, line(-55.4, 15, 18), 'rgba(196,228,244,0.85)', 0.55);
  },
};
// 2まいめ: めの 大うつし。1まいめでは 目の なかの くぎりが 数ピクセルしか なく、「4つに みえる」わけが わからない。
// まえの 絵は あたま ぜんたいを かどの まるい わくに 入れて いて、水から のぞく カエルに 見え、ひとみも 小さかった。わくを やめ、からだは えらの うしろで 白へ きえる ように した。
// 長さの 決まり（水面を y = 0 に おく）: あたま（口の 先〜えらぶたの うしろ）95 ／ 目の はば 28（あたまの 3わり。4わり ちかいと 目だけの おばけや カエルに 見えた）／
//   目の まんなかは 口の 先から あたまの 48% ／ えらの ところの 高さ 41（あたまは ひらたい）／ 目の 上 半分だけが 水の 上
const CU = {
  x: -10, rx: 14.2, ry: 13.2, // 目の 玉（すこし よこ長。まんまるは ゴーグルに 見えた）
  // せなかがわの 線と おなかがわの 線。うろこは この 2本の あいだを わりふって ならべる（からだの まるみに そわせる ため）
  top: [[-54, 11], [-46, 6], [-36, 3.6], [-26, 2], [-8, 1.4], [12, 1.4], [24, 1.7], [40, 1.6], [73, 1.4]],
  bot: [[-54, 19], [-46, 26.4], [-34, 32.2], [-18, 37], [0, 40.2], [18, 42.2], [36, 43.2], [54, 43.4], [73, 43]],
};
const cuAt = (x, v) => { const t = edgeY(CU.top, x); return [x, t + (edgeY(CU.bot, x) - t) * v]; };

// うろこ: うしろの まるい ふちが つぎの うろこに かさなる。よこばらで 大きく、せなか・おなか・ほおへ いくほど 小さく うすく なり、目より 前は うろこの ない なめらかな はだ
// （口の 先まで 同じ こさで ならべると、ワニや トカゲの 顔に 見えた）。こさの だんごとに 1つの 線に まとめて ひく（1まいずつ ぬると おもい）
function closeScales(ctx) {
  const rnd = seeded(13061);
  const rows = 11;
  const lists = [[], [], [], []];
  const tones = [[], [], []];
  for (let r = 0; r <= rows; r++) {
    for (let x0 = 72; x0 > -26;) {
      const step = 3.7 + 1.5 * Math.max(0, Math.min(1, (x0 + 10) / 46));
      const x = x0 - (r % 2) * step * 0.5 + (rnd() - 0.5) * 0.6;
      x0 -= step;
      const t = (r + (rnd() - 0.5) * 0.12) / rows;
      const v = t - 0.05 * Math.sin(t * PI * 2);
      const [, y] = cuAt(x, v);
      const h = (edgeY(CU.bot, x) - edgeY(CU.top, x)) / rows * (0.72 + 0.44 * Math.sin(Math.min(1, t) * PI)) * (0.96 + rnd() * 0.1);
      const near = Math.hypot((x - CU.x) / CU.rx, y / CU.ry); // 目の まわりも なめらか
      const fade = Math.min(1, Math.max(0, (x + 20 - Math.max(0, y - 20) * 0.35) / 44)) * Math.min(1, Math.max(0, (near - 1.35) / 0.8)) * (1 - 0.45 * Math.max(0, t - 0.7) / 0.3) * (0.8 + rnd() * 0.2);
      if (fade < 0.07 || t > 1.02) continue;
      const sl = (cuAt(x + 4, v)[1] - y) / 4; // からだの かたむき
      const s = [x, y, h * 0.58, sl, step * 0.56];
      lists[Math.min(3, Math.floor(fade * 4))].push(s);
      // 明るい うろこと 暗い うろこは ゆるく まとまって ならぶ（1まいごとに ばらばらだと いちまつもように 見えた）
      const lit = Math.sin(x * 0.17 + y * 0.29) + 0.8 * Math.sin(x * 0.41 - y * 0.23 + 2) + (rnd() - 0.5) * 1.6;
      if (fade > 0.35 && Math.abs(lit) > 0.75) tones[lit < 0 ? 0 : lit < 1.4 ? 1 : 2].push(s);
    }
  }
  const rim = (list, dx, s, full = false) => { // full ＝ 見えている 面 ぜんたい（ぬる とき。前がわを まっすぐに 切ると たての しまに 見えた）
    ctx.beginPath();
    for (const [x, y, q, sl, w] of list) {
      const P = (a, b) => [x + a + dx, y + b + (a + dx) * sl];
      ctx.moveTo(...P(-w * 0.1, -q * s));
      ctx.bezierCurveTo(...P(w * 0.95 * s, -q * 0.94 * s), ...P(w * 1.05 * s, q * 0.9 * s), ...P(-w * 0.1, q * s));
      if (full) {
        ctx.bezierCurveTo(...P(-w * 0.5, q * 0.5), ...P(-w * 0.9, q * 0.3), ...P(-w * 0.9, 0));
        ctx.bezierCurveTo(...P(-w * 0.9, -q * 0.3), ...P(-w * 0.5, -q * 0.5), ...P(-w * 0.1, -q));
      }
    }
  };
  ['rgba(52,48,24,0.13)', 'rgba(255,254,236,0.14)', 'rgba(255,254,240,0.26)'].forEach((c, i) => { rim(tones[i], 0, 1, true); ctx.fillStyle = c; ctx.fill(); });
  lists.forEach((list, i) => {
    const a = (i + 0.6) / 4;
    // うすい うろこは ふちの 線だけ（かげと 光は 見えない のに 時間が かかる）
    for (const [dx, s, color, width] of [[0.6, 1, `rgba(40,36,18,${a * 0.2})`, 1], [-0.7, 0.86, `rgba(255,255,246,${a * 0.27})`, 0.7], [0, 1, `rgba(58,52,30,${a * 0.58})`, 0.34]].slice(i ? 0 : 2)) {
      rim(list, dx, s);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'butt';
      ctx.stroke();
    }
  });
}

// むらさきの すじ: はしを ぼかした おび。うろこより 先に ぬり、うろこを 上に かさねる（あとから のせると はりつけた リボンに 見えた）。はじまりは うすく きえる
function closeStripe(ctx, spine, w) {
  for (const [d, a] of [[1.4, 0.18], [0.7, 0.32], [-0.1, 0.42], [-1, 0.4]]) {
    shape(ctx, strip(spine, w.map((v) => Math.max(0.2, v + d)), 16), hgrad(ctx, spine[0][0], spine[0][0] + 30, [0, 0.55, 0.9, 1].map((k) => `rgba(${FOUR.violet},${a * k})`)));
  }
}

// 大うつしの 目。1つの 目の 玉の なかで、こうさいの ひだが 前と うしろから まんなかへ のびて、ひとみを 上と 下の 2つに 分ける。水面の 高さに くろい 帯が とおる
function closeEye(ctx) {
  const P = (list) => list.map(([a, b]) => [CU.x + a * CU.rx, b * CU.ry]);
  const ball = P([[-1, 0], [-0.95, -0.42], [-0.74, -0.76], [-0.4, -0.94], [0, -1], [0.4, -0.95], [0.75, -0.74], [0.96, -0.4], [1, 0], [0.93, 0.38], [0.71, 0.7], [0.37, 0.9], [0, 0.97], [-0.39, 0.91], [-0.73, 0.7], [-0.94, 0.38]]);
  shape(ctx, ball, rgrad(ctx, CU.x, 0, CU.rx, ['#e8c878', '#dcb65e', '#c0913c', '#8f662a', '#563a18']));
  within(ctx, ball, () => {
    // こうさいの すじ（2色を 1つずつの 線に まとめて ひく。長さも あいだも ふぞろい）
    const rnd = seeded(13062);
    for (const [n, color, w] of [[84, 'rgba(92,58,16,0.42)', 0.36], [70, 'rgba(255,236,172,0.42)', 0.3]]) {
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        const a = (k + rnd()) / n * PI * 2;
        const p = 0.5 + rnd() * 0.26;
        const q = p + 0.1 + rnd() * 0.2;
        const [m, e] = P([[Math.cos(a) * p, Math.sin(a) * p], [Math.cos(a + 0.05) * q, Math.sin(a + 0.05) * q]]);
        ctx.moveTo(m[0], m[1]);
        ctx.lineTo(e[0], e[1]);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    // こうさいの こまかい そばかす
    ctx.fillStyle = 'rgba(74,44,10,0.42)';
    for (let k = 0; k < 40; k++) {
      const a = rnd() * PI * 2;
      const q = 0.68 + rnd() * 0.26;
      const [[x, y]] = P([[Math.cos(a) * q, Math.sin(a) * q]]);
      ctx.fillRect(x, y, 0.3 + rnd() * 0.4, 0.3 + rnd() * 0.3);
    }
    // ひとみ 2つ: 上は 大きく 空を、下は 小さく 水の なかを 見る。まんなかがわの ふちが ひだの さきへ むかって すこし のびる（もとは 1つの ひとみ だと わかる）
    const up = P([[-0.62, -0.24], [-0.7, -0.42], [-0.58, -0.66], [-0.3, -0.81], [0.04, -0.85], [0.38, -0.78], [0.63, -0.58], [0.71, -0.38], [0.6, -0.23], [0.32, -0.19], [0.04, -0.12], [-0.28, -0.17]]);
    const low = P([[-0.46, 0.24], [-0.22, 0.18], [0.02, 0.13], [0.26, 0.17], [0.48, 0.23], [0.54, 0.38], [0.42, 0.57], [0.17, 0.69], [-0.1, 0.69], [-0.37, 0.56], [-0.52, 0.38]]);
    shape(ctx, up, '#0b0a0a', '#f0d284', 0.75);
    shape(ctx, low, '#0c1115', '#e6ca82', 0.65);
    within(ctx, up, () => { ctx.fillStyle = rgrad(ctx, CU.x + 3, -3.4, 8, ['rgba(74,66,70,0.6)', 'rgba(20,16,16,0)']); ctx.fillRect(CU.x - 12, -13, 24, 12); });
    within(ctx, low, () => { ctx.fillStyle = rgrad(ctx, CU.x + 2, 8.6, 7, ['rgba(56,106,124,0.7)', 'rgba(16,26,32,0)']); ctx.fillRect(CU.x - 12, 1, 24, 12); });
    // こうさいの ひだ 2まい（ねもとは 太く、さきは ほそい。ふちは すこし でこぼこ。うしろの ひだの 先に 前の ひだの 先が すこし かさなる）
    const back = [[1.05, -0.33], [0.8, -0.25], [0.6, -0.235], [0.4, -0.17], [0.2, -0.155], [0.02, -0.08], [-0.05, 0], [0.02, 0.09], [0.2, 0.15], [0.42, 0.165], [0.62, 0.235], [0.82, 0.25], [1.05, 0.34]];
    const front = [[-1.05, -0.34], [-0.82, -0.26], [-0.62, -0.23], [-0.44, -0.18], [-0.2, -0.165], [0.02, -0.12], [0.12, -0.03], [0.09, 0.07], [-0.08, 0.135], [-0.26, 0.16], [-0.46, 0.225], [-0.7, 0.24], [-1.05, 0.33]];
    const tone = vgrad(ctx, -3.6, 3.6, ['#dcb560', '#b98c42', '#80571f', '#b0833c', '#d8b264']);
    for (const f of [back, front]) {
      shape(ctx, P(f.map(([a, b]) => [a, b + 0.045])), 'rgba(30,16,4,0.28)'); // ひだが 玉に おとす かげ
      shape(ctx, P(f), tone, 'rgba(80,50,14,0.5)', 0.28);
    }
    ctx.beginPath(); // ひだの こまかい すじ
    for (let k = 0; k < 34; k++) {
      const s = k % 2 ? 1 : -1;
      const a = 0.2 + rnd() * 0.7;
      const b = (rnd() - 0.5) * 0.36;
      const [m, e] = P([[a * s, b * (0.5 + a * 0.6)], [(a + 0.12 + rnd() * 0.1) * s, b * (0.6 + a * 0.75)]]);
      ctx.moveTo(m[0], m[1]);
      ctx.lineTo(e[0], e[1]);
    }
    ctx.strokeStyle = 'rgba(84,52,14,0.4)';
    ctx.lineWidth = 0.28;
    ctx.stroke();
    // 水面の 高さの くろい 帯（ふちは すこし ゆらぐ。まっすぐな 帯は ベルトに 見えた）
    shape(ctx, P([[-1.05, -0.115], [-0.72, -0.075], [-0.45, -0.085], [-0.15, -0.06], [0.16, -0.07], [0.46, -0.06], [0.75, -0.085], [1.05, -0.115], [1.05, 0.11], [0.7, 0.085], [0.42, 0.07], [0.14, 0.08], [-0.16, 0.065], [-0.46, 0.085], [-0.76, 0.08], [-1.05, 0.115]]), '#2e1d0c', 'rgba(60,38,12,0.45)', 0.5);
    // 水の なかの 半分は すこし 青く くらい
    ctx.fillStyle = vgrad(ctx, 1, CU.ry, ['rgba(104,166,184,0.2)', 'rgba(84,146,170,0.34)']);
    ctx.fillRect(CU.x - CU.rx, 1, CU.rx * 2, CU.ry);
    // 玉の まるみ: ふちへ むかって くらく
    for (const [w, a] of [[5, 0.12], [2, 0.22]]) shape(ctx, ball, null, `rgba(28,16,4,${a})`, w);
    ctx.fillStyle = rgrad(ctx, CU.x - 6, -7.6, 12, ['rgba(255,255,255,0.24)', 'rgba(255,255,255,0)']);
    ctx.fillRect(CU.x - 18, -20, 26, 26);
  });
  // ふち: 上は まぶたの かげで こく、下は はだへ とけこむ（ぐるりと 同じ 太さの わを かくと レンズや ゴーグルに 見えた）
  shape(ctx, strip(P([[-0.97, 0.36], [-1, 0], [-0.95, -0.42], [-0.74, -0.76], [-0.4, -0.94], [0, -1], [0.4, -0.95], [0.75, -0.74], [0.96, -0.4], [1, 0], [0.96, 0.34]]), [0.1, 0.45, 0.6, 0.65, 0.65, 0.5, 0.1], 30), FOUR.edge);
  stroke(ctx, P([[-0.93, 0.38], [-0.72, 0.7], [-0.38, 0.91], [0, 0.97], [0.36, 0.9], [0.7, 0.7], [0.92, 0.38]]), 'rgba(44,34,14,0.45)', 0.45);
  // ひかり: ひとみごとに 1つ（上は 空の つよい 光、下は 水を とおった よわい 光）と、ぬれた 玉の うえを はしる ほそい つや
  shape(ctx, strip(P([[0.36, -0.86], [0.6, -0.72], [0.78, -0.5], [0.85, -0.28]]), [0.1, 0.7, 0.7, 0.1], 16), 'rgba(255,255,255,0.5)');
  shape(ctx, P([[-0.47, -0.48], [-0.37, -0.64], [-0.19, -0.73], [-0.12, -0.61], [-0.24, -0.5], [-0.38, -0.4]]), 'rgba(255,255,255,0.95)');
  shape(ctx, P([[-0.32, 0.37], [-0.22, 0.3], [-0.06, 0.29], [-0.09, 0.37], [-0.24, 0.45]]), 'rgba(226,244,250,0.85)');
}
const splitEyeClose = {
  box: [-58, -20, 72, 50],
  draw(ctx) {
    const skin = ['#5a5434', '#736c46', '#938c66', '#b8b191', '#dad4bb', '#f2ecd9', '#fcf7ea'];
    const [l, r] = [CU.x - CU.rx, CU.x + CU.rx];
    // 水面（目の きわでは 水が すこし はい上がって 帯に つながる）
    const wave = (x) => {
      const d = Math.max(0, Math.abs(x - CU.x) - CU.rx);
      return (0.5 + 0.55 * Math.sin(x * 0.21 + 0.6) + 0.25 * Math.sin(x * 0.47)) * Math.min(1, d / 9) - 0.5 * Math.exp(-d / 2);
    };
    const surf = [];
    for (let x = -58; x <= 74; x += 3) surf.push([x, wave(x)]);
    // 水: 四角い 水そうに 見えない ように、左・右・そこを 白へ なめらかに とかす（形を かさねて ぼかすと、だんだんの しまが 見えた）
    const melt = [0, 0.05, 0.18, 0.4, 0.66, 0.88, 1].map((a) => `rgba(255,255,255,${a})`);
    shape(ctx, [[-58, wave(-58), 1], ...surf.slice(1, -1), [74, wave(74), 1], [74, 50, 1], [-58, 50, 1]], vgrad(ctx, 0, 50, ['#cde8ec', '#bcdfe6', '#b4dae2']));
    ctx.fillStyle = hgrad(ctx, -40, -58, melt);
    ctx.fillRect(-60, -3, 22, 54);
    ctx.fillStyle = vgrad(ctx, 24, 49.6, melt);
    ctx.fillRect(-60, 24, 136, 28);
    // むこうがわの 目: 手前の 目の 前に ひくく のぞく。こうさいと 上の ひとみも 見せる（色の ない こぶ だけだと なにか わからなかった。大きく はなすと カエルの 顔に 見えた）
    const far = [[-37, 6], [-35.2, 1.6], [-33.6, -3], [-30.8, -7.2], [-26.4, -9.6], [-21.6, -9.4], [-14, -4], [-16, 6]];
    shape(ctx, far, vgrad(ctx, -10, 5, ['#635e3f', '#807b56', '#928d66']));
    within(ctx, far, () => {
      const E = (list) => list.map(([a, b]) => [-24.8 + a * 7.4, b * 7.2]);
      shape(ctx, E([[-1, 0.1], [-0.96, -0.4], [-0.7, -0.84], [-0.2, -1.08], [0.5, -1.05], [1, -0.6], [1, 0.6], [0, 0.8], [-0.8, 0.6]]), vgrad(ctx, -8, 5, ['#8a6228', '#c4964a', '#a87c38', '#8a7a52']), 'rgba(44,34,14,0.8)', 0.45);
      shape(ctx, E([[-0.68, -0.26], [-0.6, -0.58], [-0.3, -0.82], [0.3, -0.86], [0.8, -0.5], [0.8, -0.24], [0, -0.2]]), '#0d0b0a', '#dcbc70', 0.5);
      shape(ctx, E([[-1.1, -0.1], [0, -0.07], [1, -0.08], [1, 0.12], [0, 0.1], [-1.1, 0.12]]), '#33210e');
      shape(ctx, E([[-0.5, -0.52], [-0.34, -0.66], [-0.24, -0.58], [-0.38, -0.44]]), 'rgba(255,255,255,0.8)');
    });
    stroke(ctx, far.slice(0, 6), FOUR.edge, 0.55);
    // からだ: 口の 先から 目の 玉の 上を とおって せなかまで 1本の 線（はなさきは まるく あつい。とがらせると カメの くちばしに 見えた）
    const upLine = [[-53.4, 18.2, 1], [-55.4, 16.8], [-56.2, 14], [-55.4, 10.8], [-52.8, 8], [-48.6, 6.1], [-42, 4.8], [-35, 3.8], [-30.4, 2.4], [-27.6, -0.6], [-25.6, -5], [-22, -10.4], [-16.6, -14.4], [-10, -15.8], [-3, -14.6], [2.6, -10.8], [6, -5.8], [8.8, -1.4], [13.4, 1], [22, 1.7], [40, 1.6], [56, 1.5], [73, 1.4, 1]];
    const lowLine = [[73, 43, 1], [54, 43.4], [36, 43.2], [18, 42.2], [0, 40.2], [-18, 37], [-34, 32.2], [-44, 27.6], [-50, 23.8], [-53.2, 20.8]];
    const body = [...upLine, ...lowLine];
    shape(ctx, body, vgrad(ctx, -1, 43, skin));
    within(ctx, body, () => {
      // ほおと わきばらの やわらかい まるみ（うろこより 先に ぬり、うろこを 上に のせる）
      for (const [gx, gy, gr, c, a] of [[-34, 15, 20, '255,254,236', 0.32], [18, 20, 22, '255,254,240', 0.22], [-22, 40, 26, '104,108,84', 0.2], [60, 40, 24, '104,108,84', 0.16]]) {
        ctx.fillStyle = rgrad(ctx, gx, gy, gr, [`rgba(${c},${a})`, `rgba(${c},0)`]);
        ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
      }
      // むらさきの すじ: 1本めは 目の うしろから、あとの 2本は えらの うしろから
      closeStripe(ctx, [[8, 7.6], [24, 8.2], [46, 9.2], [73, 9.4]], [1.4, 3.6, 4.6, 4.8]);
      closeStripe(ctx, [[34, 19.4], [52, 20.2], [73, 20.4]], [3, 4, 4.4]);
      closeStripe(ctx, [[32, 33.4], [54, 34.6], [73, 34.6]], [2.2, 3, 3.2]);
      closeScales(ctx);
      // はだの こまかい てん（目より 前は うろこの かわりに これだけ）
      const rnd = seeded(13063);
      for (const [n, v0, v1, a] of [[60, 0.03, 0.24, 0.36], [50, 0.2, 0.5, 0.24], [34, 0.45, 0.8, 0.13]]) {
        ctx.beginPath();
        for (let k = 0; k < n; k++) {
          const [x, y] = cuAt(-53 + rnd() ** 0.9 * 58, v0 + rnd() * (v1 - v0));
          const q = 0.13 + rnd() ** 3 * 0.34;
          ctx.moveTo(x + q, y);
          ctx.arc(x, y, q, 0, PI * 2);
        }
        ctx.fillStyle = `rgba(54,48,24,${a})`;
        ctx.fill();
      }
      // むなびれ: えらぶたの すぐ うしろの 肉の つけねから、まるい うちわの ように うしろへ ひろがる（ほそい おびだと はりつけた 紙に 見えた）
      const pec = [[38.4, 21.6], [44, 20.4], [52, 20.2], [60, 21.6], [66.6, 25], [69.4, 30], [67.4, 35.4], [60, 38.8], [51, 39], [42.4, 36.8], [35.6, 33.4], [38, 28]];
      for (const [d, a] of [[2.4, 0.08], [1.2, 0.12]]) shape(ctx, pec.map(([x, y]) => [x + d * 0.4, y + d]), `rgba(34,30,14,${a})`);
      fin(ctx, pec, ['rgba(238,232,208,0.86)', 'rgba(222,214,184,0.72)', 'rgba(196,190,162,0.66)'], 'rgba(60,54,32,0.6)', { base: [[41, 23], [42, 27.6], [39.4, 33]], tip: [[52, 20.2], [60, 21.6], [66.6, 25], [69.4, 30], [67.4, 35.4], [60, 38.8], [51, 39]], n: 13, ray: 'rgba(84,76,48,0.42)', branch: true, shade: false });
      const root = [[38.4, 21, 1], [42.4, 21.8], [46, 25], [47, 28.8], [44.6, 33], [40.6, 35], [35, 34, 1], [38, 29]];
      within(ctx, root, () => { ctx.fillStyle = hgrad(ctx, 37, 46.6, ['rgba(176,172,142,1)', 'rgba(196,190,160,0.75)', 'rgba(214,208,180,0)']); ctx.fillRect(32, 20, 16, 16); });
      // えらぶた: うしろへ まるく はり出す 1まいの 板。下と うしろに かげが おちる
      const plate = [[28, 4.4], [34.6, 8], [38.6, 15], [39, 23.6], [35.6, 31.4], [28, 37], [16, 39.4]];
      const lid = [...plate, [4, 34], [0, 24], [12, 12]];
      for (const [d, w, a] of [[2.8, 4.8, 0.08], [1.5, 2.6, 0.16]]) stroke(ctx, plate.map(([x, y]) => [x + d, y + d * 0.3]), `rgba(30,26,10,${a})`, w);
      within(ctx, lid, () => {
        ctx.fillStyle = lgrad(ctx, 12, 12, 40, 30, ['rgba(206,204,178,0)', 'rgba(206,204,178,0.3)', 'rgba(226,222,200,0.5)']);
        ctx.fillRect(0, 2, 44, 42);
      });
      shape(ctx, strip(plate, [0.2, 0.8, 1, 1.1, 1, 0.7, 0.2], 30), 'rgba(40,34,16,0.8)');
      stroke(ctx, plate.map(([x, y]) => [x - 1.2, y - 0.2]), 'rgba(255,255,246,0.5)', 0.9);
      const pre = [[15, 13], [19, 19], [18, 26.4], [11, 31.6], [0, 32]];
      stroke(ctx, pre.map(([x, y]) => [x + 0.9, y + 0.6]), 'rgba(40,34,16,0.1)', 2.4);
      stroke(ctx, pre, 'rgba(50,44,22,0.26)', 0.5);
      // からだの まるみ
      for (const [w, a] of [[15, 0.04], [9, 0.05], [4, 0.08]]) shape(ctx, body, null, `rgba(24,20,6,${a})`, w);
      // 目の くぼみの かげ（玉が はだから もり上がって 見える）と、下の やわらかい まぶたの しわ
      for (const [w, a] of [[9, 0.06], [5.4, 0.1], [2.2, 0.17]]) oval(ctx, CU.x, 0, CU.rx + w * 0.4, CU.ry + w * 0.4, `rgba(30,24,8,${a})`);
      stroke(ctx, ell(CU.x, -0.6, CU.rx + 2, CU.ry + 1.9, 28).slice(2, 13), 'rgba(250,246,222,0.3)', 0.9);
      stroke(ctx, ell(CU.x, -0.6, CU.rx + 3.3, CU.ry + 3.3, 28).slice(3, 12), 'rgba(50,42,18,0.2)', 0.45);
      // はなの 上の ひらたい 面の 光
      for (const [w, a] of [[2, 0.1], [1.2, 0.12], [0.5, 0.16]]) shape(ctx, strip([[-53, 10], [-49, 8], [-42, 6.6], [-33, 5.6]], [0.1, w, w, 0.1], 18), `rgba(255,255,244,${a})`);
      // 口: 前の はしに みじかく。上くちびるは あつく やわらかい（長い 切れ目だと ワニに 見えた）
      const lip = [[-58, 12.6], [-54, 12.4], [-50.4, 13.2], [-47.2, 15], [-45, 17.6], [-44.6, 19.4], [-48.4, 19], [-53, 18.2], [-58, 17.6]];
      shape(ctx, lip, lgrad(ctx, -52, 11.8, -49, 19.6, ['rgba(172,166,134,0.55)', 'rgba(224,216,188,0.85)', 'rgba(150,142,112,0.85)']));
      stroke(ctx, [[-55.6, 12.6], [-53.6, 12.4], [-50.2, 13.2], [-47, 15], [-44.8, 17.6]], 'rgba(46,38,16,0.34)', 0.55);
      stroke(ctx, [[-53.6, 14.6], [-51, 14.8], [-48.6, 16]], 'rgba(255,255,244,0.6)', 1);
      stroke(ctx, [[-51.6, 21], [-48, 21.7], [-44.4, 21.6]], 'rgba(255,255,244,0.5)', 1.1);
      stroke(ctx, [[-50.4, 23.6], [-46.6, 24.4], [-42.8, 23.6], [-41.4, 21.6]], 'rgba(50,42,18,0.24)', 0.55);
      shape(ctx, strip([[-54.2, 17.9], [-50.6, 19], [-46.6, 19.9], [-43.4, 20.9]], [1.1, 1, 0.8, 0.15], 16), '#2a2212');
      // はなの あな: 前へ すこし つき出た 小さな くだ
      shape(ctx, [[-50.6, 10], [-49.8, 8.6], [-48, 8.2], [-46.8, 9.2], [-47, 10.6], [-48.8, 11.2]], vgrad(ctx, 8, 11, ['#d6d0ac', '#9a946e']), 'rgba(46,38,16,0.4)', 0.35);
      oval(ctx, -49.2, 9.7, 0.85, 0.6, '#1d170a');
      // 水の なかの からだは すこし 青みがかり、せなかには なみを とおった 日の 光が ゆれる
      ctx.fillStyle = vgrad(ctx, 0, 44, ['rgba(110,186,204,0.12)', 'rgba(130,196,210,0.07)', 'rgba(150,208,218,0.08)']);
      ctx.fillRect(-60, 1, 136, 44);
      for (const [pts, a] of [[[[-45, 6.4], [-40, 7], [-34, 5.2], [-30, 5.8]], 0.2], [[[14, 3.4], [19, 4.4], [25, 3.4], [32, 4.8]], 0.24], [[[40, 5.6], [44, 6.2], [49, 5.2], [54, 5.8]], 0.2], [[[46, 3.6], [52, 4.8], [59, 3.6]], 0.24]]) shape(ctx, strip(pts, [0.1, 0.9, 0.7, 0.1], 16), `rgba(250,255,250,${a})`);
    });
    closeEye(ctx);
    // 目の 上の うすい まぶたの つや（ここを くらい ままに すると、小さい 絵で くろい ぼうしに 見えた）
    stroke(ctx, [[-24.6, -5], [-21.6, -9.4], [-16.4, -13.2], [-10, -14.5], [-3.4, -13.4], [1.8, -9.8], [5, -5]], hgrad(ctx, -25, 6, ['rgba(176,176,136,0.1)', 'rgba(192,190,150,0.85)', 'rgba(160,158,118,0.6)', 'rgba(140,138,100,0.15)']), 0.95);
    // りんかく: 光の あたる せなかは ほそく、あごの 下は すこし 太い（ぐるりと 同じ 太さの くろい 線だと ぬりえに 見えた）
    const n = upLine.length;
    shape(ctx, strip(upLine.slice(0, n - 1), [0.5, 0.55, 0.46, 0.4, 0.46, 0.5, 0.46, 0.38, 0.32, 0.28], 70), FOUR.edge);
    shape(ctx, strip([upLine[0], ...[...lowLine.slice(1)].reverse(), [71, 43.1]], [0.5, 0.62, 0.6, 0.5, 0.4, 0.34, 0.28], 50), hgrad(ctx, -54, 74, ['#2c2a20', '#3a3626', '#4c4732', '#5e583e']));
    // うしろを 白へ とかす
    ctx.fillStyle = hgrad(ctx, 52, 72, melt);
    ctx.fillRect(52, -4, 28, 56);
    // 水面: 目の 帯の りょうはしに ぴったり つながる、ほそい なみの 線（上が 青く、下に あかるい 光）
    const soft = (c, a) => hgrad(ctx, -58, 72, [0, a, a, a, a, a, 0].map((k) => `rgba(${c},${k})`));
    for (const side of [[...surf.filter(([x]) => x < l - 1), [l + 0.3, wave(l)]], [[r - 0.3, wave(r)], ...surf.filter(([x]) => x > r + 1)]]) {
      const thick = side.map(([x]) => 0.8 + 0.3 * Math.sin(x * 0.33 + 1) + 0.15 * Math.sin(x * 0.8));
      shape(ctx, [...side, ...side.map(([x, y], i) => [x, y + 0.9 + thick[i] * 0.9]).reverse()], soft('244,253,254', 0.95));
      stroke(ctx, side.map(([x, y], i) => [x, y + 1 + thick[i] * 0.9]), soft('70,140,164', 0.35), 0.35);
      stroke(ctx, side, soft('58,138,172', 0.95), 0.75);
    }
  },
};

export const SPECIES = { greenPuffer, lungfish, freshwaterRay, elephantnose, fourEyedFish };

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。3つめの 値 ＝ 番号を 出す がわ: -1 左・1 右）。
// 番号から 印まで よこ線が ひかれるので、線が 目や ほかの 印の 上を とおらない 高さと がわを えらぶ
// （ミドリフグの てんは 目より 右の てんから 右へ、エレファントノーズの すじは おの つけねを さけて 左へ）
export const MARK_POINTS = {
  greenPuffer: [[16.6, -5.4, 1], [-44.6, -13], [-28, 14], [-53, 1.4]],
  lungfish: [[-43.6, 24], [52, -15.7], [42.6, -9.2, 1]],
  freshwaterRay: [[-3.8, 15.9, -1], [-20, 41], [31, 7.5], [-36.4, -10]],
  elephantnose: [[-75, 21.4], [10.4, 8, -1], [-20, -8], [54, 0]],
  fourEyedFish: [[-61.4, -17.2, 1], [-63.8, -10.6, -1], [6, -0.4], [-20, 9]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;

// 2まいめの 絵（marks ＝ [見分けポイントの 番号（0から）, x, y, がわ]）。その 絵でも ほんとうに 見える しるし だけを のせる
greenPuffer.alt = { ...puffedPuffer, marks: [[0, 17.6, -20.4, 1], [2, 4, 30], [3, -47, -13]] };
lungfish.alt = { ...lungSleep, marks: [[2, 39.2, 27, 1]] };
fourEyedFish.alt = { ...splitEyeClose, marks: [[0, -2, -13.4, 1], [1, -17.6, 1.5, -1], [2, 46, 9.2, 1]] };
