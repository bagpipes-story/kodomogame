// catalog/sea6.js — うみの ずかん画（v0.32.0 で 足した 10種: セイウチ・アカウミガメ・エビ カニ ほか 3・イカ タコ かい 3・イソギンチャク サンゴ 2）。きまりは catalog/sea.js の 先頭。
// - かわいさより「その種類だと 見分けられる」こと。見分けポイント（i18n/zukan/sea.js の marks）を 先に 決めて その とおりに 描く
// - まず すがたと 比率を その 種類らしく（OKを もらった 近い 種類の 作り方から 組み、色だけ かえて おわりに しない）
// - 形を べつべつに かさねて つなぎめに 線を 出さない。もようは ふぞろいに（同じ はんこを ならべない）
// - 色で 見分ける ところは 細い 線に しない（はば 250 の カードでも 面で 見える 大きさ）
// - ctx.rotate・ctx.rect は 使わない（テストの にせものの ctx に ない）。かたむけたい ときは 点の 計算で かたむける

import {
  PI, sym, ell, shape, stroke, disc, oval, within, both,
  vgrad, lgrad, rgrad, gloss, limb, seeded, fill3d, bbox, resample,
  sprinkle, volume, fur, snake,
} from '../draw.js';
import { mirrorY, bothY } from './sea.js';

// ---------- 部品 ----------

// しわ（ふかい ひだ）: 両はしが ほそく なる 三日月形の かげ（ひだの おく）と、すぐ 左上（光の がわ）の あかるい ふくらみ。
// 同じ 太さの 線だと ペンで 引いた みぞや しまに 見えたので、はばの かわる ぼかした 面に した
function crease(ctx, pts, w, dark = '80,36,26', light = '255,224,206') {
  const lit = snake(pts.map(([x, y]) => [x - w * 0.7, y - w * 0.8]), [0.2, w * 1.5, w * 1.7, 0.2], 24);
  shape(ctx, lit.outline, `rgba(${light},0.16)`, null);
  const sh = snake(pts, [0.2, w * 1.6, w * 1.4, 0.2], 24);
  shape(ctx, sh.outline, `rgba(${dark},0.13)`, null);
  const core = snake(pts.map(([x, y]) => [x + w * 0.15, y + w * 0.2]), [0.1, w * 0.55, w * 0.45, 0.1], 24);
  shape(ctx, core.outline, `rgba(${dark},0.22)`, null);
}

// あみめの うろこ（ウミガメの ひれ・あたま）: ずらした 六角の ます目の 角を、となりの ますと 同じ だけ ずらす（すきまも かさなりも 出ない）。
// うろこを ぬった あと、ふちを うすい 色の 線で なぞると あみめに 見える。big = 大きな うろこ（あたまの 板 など）を べつに 足す
function netScales(ctx, pts, size, seed, fillCol, lineCol, lw = 0.45, big = []) {
  const [x0, y0, x1, y1] = bbox(pts);
  const R = size / Math.sqrt(3);
  const jit = (x, y) => {
    // 角の 位置から きまる ずれ（となりの ますと 同じ 角は 同じ ずれ）
    const h = Math.sin(Math.round(x * 10) * 12.9898 + Math.round(y * 10) * 78.233 + seed) * 43758.5453;
    const f = h - Math.floor(h);
    const g = (h * 7.13) - Math.floor(h * 7.13);
    return [x + (f - 0.5) * size * 0.32, y + (g - 0.5) * size * 0.32];
  };
  within(ctx, pts, () => {
    ctx.beginPath();
    let row = 0;
    for (let y = y0 - size; y <= y1 + size; y += size * 0.866, row++) {
      for (let x = x0 - size + (row % 2) * size * 0.5; x <= x1 + size; x += size) {
        for (let k = 0; k <= 6; k++) {
          const a = PI / 6 + (k * PI) / 3;
          const [vx, vy] = jit(x + Math.cos(a) * R, y + Math.sin(a) * R);
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
      }
    }
    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.strokeStyle = lineCol;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // 大きな うろこは 上に かさねて ぬる（同じ パスに 入れると まきの むきで 穴に なる）
    if (big.length) {
      ctx.beginPath();
      for (const b of big) {
        ctx.moveTo(b[0][0], b[0][1]);
        for (let k = 1; k < b.length; k++) ctx.lineTo(b[k][0], b[k][1]);
        ctx.closePath();
      }
      ctx.fill();
      ctx.lineWidth = lw * 1.3;
      ctx.stroke();
    }
  });
}

// ---------- ほにゅうるい ----------

// セイウチ（オス・よこから・左むき）: こおりの 上で まえあしの ひれを つっぱって むねを おこし、あたまを もちあげた すがた。
// 比率: 全長（はなさき〜しっぽ）166 に 対して、からだの ふかさ（むね）71 ＝ 0.43（資料 40〜45%）。
//   あたまは 小さく 長さ 28 ＝ 全長の 1/6（資料 約1/7）。はなづらは はばひろく 平らな 四角
// - きば（上の 犬歯）: うわくちびるから まっすぐ 下へ、すこし うしろへ まがる。長さ 34 ＝ あたまの 1.2ばい・全長の 1/5。
//   2本とも 見せる（むこうの 1本は すこし うしろに ずらし、すこし くらく）。むねの 前の 白い 紙の 上に 出す（むねに かさねると 見えにくい）
// - ひげ: はなづらの クッションに みじかく かたい ひげが 何列も びっしり。下の ふちから すこし はみだす（かげの 絵でも ふさに 見える）
// - 目は 小さく、あたまの 上の ほう。耳たぶは ない（アシカとの ちがい）
// - はだ: あつく、くびと むねに ふかい しわ（しまに ならない ように、長さも 間かくも ふぞろいに）。オスは くび・かたに こぶ。
//   ピンクがかった ちゃいろ（むね・くびは もっと ピンク）。毛は まばら
// - うしろあしは 前へ まげて からだの 下（アザラシは うしろへ のばした まま）。アシカより ずっと ふとく、くびが みじかい
const walrus = {
  group: 'seal', level: 2, similar: ['sealion', 'seal', 'dugong'],
  box: [-87, -50, 86, 47],
  draw(ctx) {
    const edge = '#4a2a1e';
    // こおり（ひくく 平らな 板）
    const ice = [[-86, 40], [-60, 38.6], [-10, 39.4], [40, 38.8], [86, 40], [84, 46.4], [40, 47], [-40, 47], [-84, 46.4]];
    fill3d(ctx, ice, ['#ffffff', '#e4eef4', '#aac2d4'], '#86a2b8', 0.5, [0.3, 0.1]);
    within(ctx, ice, () => stroke(ctx, [[-84, 43.4], [-30, 44.4], [30, 43.6], [84, 44]], 'rgba(120,160,190,0.45)', 0.6));
    const skin = lgrad(ctx, -70, -48, 70, 40, ['#d6a28a', '#c48a72', '#ad7660', '#8e5c4a']);
    const dark = ['#b88068', '#8e5c48', '#5a3628'];
    // むこうがわの まえあし（すこし くらい。手前の ひれの うしろから ゆびさきだけ 見える）
    const farFore = [[-36, 26], [-38, 34], [-44, 39.4], [-54, 41.4], [-62, 41], [-60, 38.4], [-48, 36], [-42, 30]];
    fill3d(ctx, farFore, dark, edge, 0.5);
    // きば（上の 犬歯）: うわくちびるの 下から まっすぐ 下へ、すこし うしろへ まがる。bx = つけねの まんなか、w = つけねの はば
    const tuskPts = (bx, tipx, tipy, w) => {
      const y0 = -16;
      const P = (t, s) => {
        const ww = w * (1 - t * 0.78) * 0.5;
        const x = bx + (tipx - bx) * t * t * 0.7 + (tipx - bx) * t * 0.3;
        return [x + s * ww, y0 + (tipy - y0) * t];
      };
      return [P(0, -1), P(0.3, -1), P(0.62, -1), P(0.86, -1), [tipx, tipy, 1], P(0.86, 1), P(0.62, 1), P(0.3, 1), P(0, 1)];
    };
    const drawTusk = (t, bx, tipx, tipy, w, tone) => {
      shape(ctx, t, lgrad(ctx, bx - w, 0, bx + w, 0, tone), '#7a6448', 0.5);
      within(ctx, t, () => {
        // つけねは くちびるの かげで くらく、先は あかるい。ながさの 方向に うすい すじ
        ctx.fillStyle = vgrad(ctx, -13, -2, ['rgba(110,70,40,0.5)', 'rgba(110,70,40,0)']);
        ctx.fillRect(bx - w - 2, -17, w * 2 + 14, 16);
        stroke(ctx, [[bx - w * 0.2, -12], [bx - w * 0.14 + (tipx - bx) * 0.35, -16 + (tipy + 16) * 0.5], [tipx - w * 0.12, tipy - 5]], 'rgba(255,255,250,0.8)', w * 0.24);
        stroke(ctx, [[bx + w * 0.26, -12], [bx + w * 0.2 + (tipx - bx) * 0.4, -16 + (tipy + 16) * 0.55]], 'rgba(120,90,50,0.28)', 0.4);
      });
    };
    // むこうの きば（のどに すこし かくれる ので からだより 先に 描く）
    const farT = tuskPts(-71, -63.6, 19, 4.6);
    drawTusk(farT, -71, -63.6, 19, 4.6, ['#cdbf9e', '#e0d5b8', '#b0a280']);
    // からだ（あたま〜しっぽ。ひとつづきの りんかく）
    const body = [[-86, -23], [-85.4, -30.6], [-82, -37.6], [-75, -43.6], [-66, -47.6], [-57, -47.8], [-49.6, -45.6], [-43, -44], [-34, -44.8], [-20, -42.4], [-4, -38], [14, -31.4], [32, -22.8], [48, -12.6], [61, -1.6], [71, 9.6], [78.6, 20], [83, 28], [84, 33.6], [80, 37.6], [70, 40.2], [50, 41], [28, 41], [8, 40], [-8, 37], [-22, 32], [-34, 26], [-44, 19], [-52, 11], [-58, 3], [-62.6, -3.6], [-66.6, -8.6], [-71, -11.6], [-77, -12.6], [-82, -14.6], [-85, -18]];
    // うしろあし（前へ まげて からだの 下。ゆびの さきが 5つに わかれる）
    const hind = [[80, 30], [68, 32.6], [56, 36], [46, 39.4], [39, 42.4], [40, 45.4], [45, 44.2, 1], [47.6, 46.2], [52.6, 44.6, 1], [55.4, 46.2], [60.6, 44.6, 1], [64, 45.6], [68.6, 43.6, 1], [76, 42], [82, 37]];
    // 手前の まえあし（むねの 下から 出て、ひらを こおりに つく。ゆびは 前むき）
    const fore = [[-48, 14], [-36, 18], [-30, 26], [-31, 33], [-36, 38.6], [-46, 41.6], [-58, 43.6], [-68, 44.6], [-72.6, 43], [-68, 40.4], [-58, 37.6], [-50, 33.6], [-48, 26]];
    // そとの りんかくを 先に 引いて、あとで 同じ はだの 色で ぬる（ぬりが うちがわの 線を かくし、つなぎめが 出ない）
    for (const pts of [body, hind, fore]) shape(ctx, pts, null, edge, 1);
    for (const pts of [body, hind, fore]) shape(ctx, pts, skin, null);
    within(ctx, body, () => {
      // くび・むねは もっと ピンク
      ctx.fillStyle = rgrad(ctx, -50, -4, 38, ['rgba(236,160,150,0.42)', 'rgba(236,160,150,0)']);
      ctx.fillRect(-90, -44, 80, 80);
      // まるみ: せなかの ひかり、おなかと むねの 下の かげ
      stroke(ctx, [[-60, -42], [-36, -40], [-10, -35], [18, -26], [44, -12], [66, 6]], 'rgba(255,226,206,0.2)', 7);
      stroke(ctx, [[-30, 22], [-12, 33], [10, 38], [40, 39.6], [74, 36]], 'rgba(70,30,20,0.24)', 9);
      stroke(ctx, [[-62, -2], [-54, 8], [-46, 16], [-36, 24]], 'rgba(70,30,20,0.16)', 6);
      // あたまの うしろを まく ふかい ひだ（あたまと ふとい くびの さかい）と、くびの しわ（長さも 間かくも ふぞろい）
      crease(ctx, [[-50, -45], [-50.4, -36], [-53, -25], [-57.6, -14], [-63, -6.6]], 2);
      crease(ctx, [[-42, -42], [-41.6, -33], [-43.6, -23]], 1.5);
      crease(ctx, [[-45.4, -17], [-47.6, -7], [-52, 3]], 1.7);
      crease(ctx, [[-34, -39], [-33.6, -30]], 1.2);
      crease(ctx, [[-37.4, -12], [-40, -1], [-44.6, 10]], 1.6);
      // むねの しわ（むねの ふくらみに そって 下へ まがる）
      crease(ctx, [[-27, -4], [-30.4, 6], [-35, 15]], 1.4);
      crease(ctx, [[-17, 2], [-19.6, 12], [-24, 22]], 1.2);
      crease(ctx, [[-58, 1], [-51, 3.6], [-44.6, 3]], 1.1);
      // おなかと わきばらの しわ（よわく）
      crease(ctx, [[4, 18], [9, 28], [10, 36]], 1.1);
      crease(ctx, [[54, 6], [59, 20], [61, 32]], 1.2);
      crease(ctx, [[-6, -31], [-2, -22]], 0.9);
      // オスの こぶ（くび・かた）: ひくい ふくらみの 光（左上）と かげ（右下）。大きさも 間かくも ふぞろい
      const rb = seeded(6101);
      for (const [x, y, r] of [[-38, -37, 4.6], [-28, -38, 3.6], [-31, -30, 4], [-21, -31, 3.2], [-37, -24.6, 3.4], [-25, -21, 3.8], [-15, -26, 2.8], [-31, -13, 3]]) {
        const rr = r * (0.85 + rb() * 0.3);
        ctx.fillStyle = rgrad(ctx, x + rr * 0.4, y + rr * 0.45, rr * 1.2, ['rgba(90,40,28,0.16)', 'rgba(90,40,28,0)']);
        ctx.fillRect(x - rr * 1.2, y - rr * 1.2, rr * 3, rr * 3);
        ctx.fillStyle = rgrad(ctx, x - rr * 0.3, y - rr * 0.35, rr, ['rgba(255,222,204,0.3)', 'rgba(255,222,204,0)']);
        ctx.fillRect(x - rr * 1.4, y - rr * 1.4, rr * 2.4, rr * 2.4);
      }
      // きずあと（あかるい みじかい すじ）
      for (const l of [[[-8, -26], [4, -24]], [[12, -18], [22, -13]], [[30, -8], [40, -4.6]], [[6, 4], [16, 6]], [[36, 10], [46, 14]], [[-22, 6], [-15, 8.6]]]) stroke(ctx, l, 'rgba(255,232,220,0.28)', 0.5, false);
    });
    sprinkle(ctx, body, 260, 0.32, 'rgba(90,46,32,0.28)', 6102);
    fur(ctx, body, 260, 1.3, 0.5, 'rgba(120,70,50,0.2)', 6103, 0.9, 0.25);
    volume(ctx, body, { dark: 0.12, wide: 4, light: 0.06 });
    // まえあし・うしろあしの ゆびの すじと ひらの かげ
    within(ctx, fore, () => {
      stroke(ctx, [[-44, 18], [-36, 22], [-33, 30]], 'rgba(255,222,204,0.2)', 4);
      for (const l of [[[-38, 36], [-52, 39.6], [-66, 42.4]], [[-36, 38.4], [-50, 41.6], [-64, 44]], [[-42, 34], [-56, 37.6], [-68, 40.6]]]) stroke(ctx, l, 'rgba(80,36,26,0.3)', 0.45);
      stroke(ctx, [[-32, 32], [-40, 39], [-56, 42.6]], 'rgba(80,36,26,0.26)', 2.4);
    });
    stroke(ctx, [[-30, 26], [-31, 33], [-36, 38.6], [-46, 41.6], [-58, 43.6], [-68, 44.6], [-72.6, 43], [-68, 40.4], [-58, 37.6], [-50, 33.6]], edge, 0.5);
    for (const [x, y] of [[-71, 42.6], [-67.6, 43.8], [-64, 44.4]]) stroke(ctx, [[x, y], [x - 1.4, y + 0.4]], 'rgba(60,30,20,0.7)', 0.6, false);
    within(ctx, hind, () => {
      for (const l of [[[74, 36], [62, 40], [48, 43]], [[78, 38.6], [66, 42], [56, 44.6]], [[72, 33.6], [60, 37], [44, 41]]]) stroke(ctx, l, 'rgba(80,36,26,0.3)', 0.45);
      stroke(ctx, [[78, 32], [64, 35], [50, 39]], 'rgba(255,222,204,0.18)', 2.4);
    });
    stroke(ctx, [[80, 30], [68, 32.6], [56, 36], [46, 39.4], [39, 42.4], [40, 45.4], [45, 44.2], [47.6, 46.2], [52.6, 44.6], [55.4, 46.2], [60.6, 44.6], [64, 45.6], [68.6, 43.6], [76, 42]], edge, 0.5);
    // はなづらの クッション（ひげの はえる ところ。はばひろく 平らな 四角で、すこし ふくらんで あかるい）
    const pad = [[-86.2, -27], [-85, -32], [-80.6, -34.4], [-74, -33.4], [-69, -29], [-67, -22], [-68, -15.6], [-71.6, -12.2], [-78, -12.8], [-83.4, -15.4], [-86.2, -20]];
    within(ctx, body, () => {
      shape(ctx, pad, 'rgba(228,186,164,0.6)', null);
      within(ctx, pad, () => {
        ctx.fillStyle = vgrad(ctx, -34, -12, ['rgba(255,236,224,0.32)', 'rgba(255,236,224,0)', 'rgba(90,44,30,0.28)']);
        ctx.fillRect(-88, -36, 22, 26);
      });
      // ほおの ふくらみの かげ（クッションの うしろ）
      crease(ctx, [[-73, -34], [-68.6, -28], [-67, -21], [-68.4, -14.6], [-71, -11.4]], 1.3);
    });
    // 手前の きば: からだの あとに 描き、うわくちびるより 下だけ 見せる（つけねは くちびるの 下に もぐる）
    const below = [[-92, -18], [-86, -18], [-82, -14.6], [-77, -12.6], [-71, -11.6], [-66.6, -8.6], [-62.6, -3.6], [-58, 3], [-50, 30], [-92, 30]];
    within(ctx, below, () => drawTusk(tuskPts(-75, -68.4, 21.4, 5.2), -75, -68.4, 21.4, 5.2, ['#f4eed8', '#fffcf0', '#d8cca8']));
    // くちびるの ふちの かげ（きばの つけねに おちる）と 口の 線
    stroke(ctx, [[-83, -14.4], [-77, -12], [-71, -11], [-66.4, -8]], 'rgba(60,28,18,0.55)', 0.7);
    // はなの あな（はなづらの 上の 前。みじかい すじ）
    stroke(ctx, [[-84.4, -31], [-83, -32.4]], '#3a1e14', 1.1, false);
    stroke(ctx, [[-82.6, -30.4], [-81.4, -31.6]], 'rgba(58,30,20,0.6)', 0.6, false);
    // かたい ひげ: 毛あなの 列（こい 点）と、みじかく ふとい あかるい ひげ（下へ、すこし 前へ）。下の 列ほど 長く、ふちから はみだす（ふさに 見える）
    const rw = seeded(6104);
    const tips = [];
    for (let row = 0; row < 9; row++) {
      const y = -29.4 + row * 2;
      const x0 = -85.6 + (row < 2 ? (2 - row) * 0.8 : 0) + (row > 6 ? (row - 6) * 1.2 : 0);
      const x1 = -68.6 - (row < 2 ? (2 - row) * 2.2 : 0) - (row > 6 ? (row - 6) * 1.8 : 0);
      for (let x = x0 + (row % 2) * 0.7 + rw() * 0.4; x < x1; x += 1.3 + rw() * 0.5) {
        const yy = y + (rw() - 0.5) * 0.8;
        const len = 2 + row * 0.3 + rw() * 1.2;
        const a = PI / 2 + 0.3 + (rw() - 0.5) * 0.4 - (x - x0) * 0.008;
        tips.push([x, yy, x + Math.cos(a) * len, yy + Math.sin(a) * len]);
      }
    }
    ctx.fillStyle = 'rgba(80,36,24,0.5)';
    ctx.beginPath();
    for (const [x, y] of tips) { ctx.moveTo(x + 0.4, y); ctx.arc(x, y, 0.4, 0, PI * 2); }
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [x, y, x2, y2] of tips) { ctx.moveTo(x, y); ctx.lineTo(x2, y2); }
    ctx.strokeStyle = 'rgba(120,84,60,0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = '#f2e6cc';
    ctx.lineWidth = 0.66;
    ctx.stroke();
    // 目（小さく、あたまの 上の ほう）と まぶたの しわ。耳たぶは ない（耳の あなだけ）
    disc(ctx, -63.6, -38.4, 1.6, '#1a0c08', 'rgba(150,80,64,0.7)', 0.4);
    disc(ctx, -64.1, -38.9, 0.45, 'rgba(255,255,255,0.8)');
    stroke(ctx, [[-66.6, -39.6], [-63.6, -41], [-60.6, -39.8]], 'rgba(80,36,26,0.45)', 0.5);
    stroke(ctx, [[-66, -36.4], [-63, -35.6], [-60.4, -36.6]], 'rgba(80,36,26,0.3)', 0.45);
    disc(ctx, -54.6, -38, 0.6, 'rgba(60,28,18,0.6)');
  },
};

// ---------- ウミガメ ----------

// アカウミガメ（上から 見た すがた・あたまが 左。アオウミガメと 同じ 見せ方）: こうらは あかちゃいろの ハート形
// （前の かたが いちばん ひろく、うしろへ すぼまって とがる。うしろの ふちは すこし ぎざぎざ）。
// 比率: こうらの 長さ 77・はば 58（はば ÷ 長さ ＝ 0.75。資料 0.76〜0.86 の 下の ほう＝ハート形を つよく）。
//   あたまは とても 大きく はば 21（こうらの はばの 0.36。アオウミガメの 絵は 0.25）、あごの ほねの ところが いちばん ひろい。
// - こうらの 板: まんなかの 板（椎甲板）5まい、よこの 板（肋甲板）左右 5まいずつ（いちばん 前は 小さく、くびの うしろの 板＝項甲板に さわる）。
//   ふちの 板（縁甲板）は 左右 11まいずつ。板は かさならない。板の 中に こい ちゃいろの すじ（ほうしゃ状）
// - あたまの 上: 目の あいだの うろこ（前額板）が 2つい＝4まい（アオウミガメは 1つい）。うろこは あかちゃいろで ふちが うすい きいろ（あみめ）
// - まえあしは アオウミガメより すこし みじかく はばひろい。前の ふちに 小さな つめが 2つ。うしろあしは 小さく まるい
const loggerhead = {
  group: 'turtle', level: 2, similar: ['turtle', 'leatherback'],
  box: [-64, -59, 54, 59],
  draw(ctx) {
    const edge = '#3a1a0a';
    // うろこは あかちゃいろで ふちが うすい きいろ（あみめ）
    const scaly = (pts, seed, size, big = []) => {
      shape(ctx, pts, '#e2c48e', edge, 0.5);
      netScales(ctx, pts, size, seed, '#9a4c26', 'rgba(236,204,148,0.95)', size * 0.14, big);
      // まるみ（左上が あかるい）
      const [bx0, by0, bx1, by1] = bbox(pts);
      within(ctx, pts, () => {
        ctx.fillStyle = rgrad(ctx, bx0 + (bx1 - bx0) * 0.3, by0 + (by1 - by0) * 0.3, Math.hypot(bx1 - bx0, by1 - by0) * 0.7, ['rgba(255,236,200,0.2)', 'rgba(255,236,200,0)', 'rgba(50,20,6,0.34)']);
        ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
      });
      shape(ctx, pts, null, edge, 0.5);
    };
    // しっぽ（オス。こうらの うしろから すこし 出る）と うしろあし（小さく まるい）
    scaly(mirrorY([[40, 0], [42, -3.4], [50, -2.6], [55, 0]]), 6201, 2.4);
    bothY(ctx, () => {
      scaly([[28, -17], [33, -25], [40, -29.4], [47, -27], [46.6, -20.6], [40, -14.6], [33, -12]], 6202, 3);
    });
    // まえあし（はばの ひろい ひれ。前の ふちは あつく、さきは うしろへ まがって とがる）と、前の ふちの つめ 2つ
    bothY(ctx, () => {
      const fore = [[-23, -15], [-29, -22], [-34.4, -32], [-35.6, -42], [-31, -51.4], [-22, -58.4, 1], [-18.6, -50], [-15.6, -40], [-12.6, -30], [-9, -21], [-8, -16]];
      // 前の ふちの 大きな うろこ（1れつ）
      const rim = [];
      const R = resample([[-28.4, -21.6], [-33.6, -31.6], [-34.8, -42], [-30.4, -51]], 6);
      for (let i = 0; i < 5; i++) {
        const [ax, ay] = R[i];
        const [bx, by] = R[i + 1];
        rim.push([[ax + 0.6, ay], [bx + 0.6, by], [bx + 3.4, by + 0.6], [ax + 3.6, ay + 0.4]]);
      }
      scaly(fore, 6203, 3.2, rim);
      for (const [x, y] of [[-35, -36], [-35.4, -41.6]]) shape(ctx, [[x + 0.6, y - 1.4], [x - 2.2, y - 0.6, 1], [x + 0.6, y + 1]], '#5a3a20', edge, 0.3);
    });
    // あたま（とても 大きい。あごの ほねの ところが いちばん ひろく、はなさきは まるく にぶい）
    const headHalf = [[-64.6, 0], [-64.2, -4.4], [-62, -8], [-57.6, -10.2], [-51, -11.4], [-44, -11.8], [-37.6, -11], [-32, -8.8], [-26, -7.4], [-24, 0]];
    const head = mirrorY(headHalf);
    // あたまの 上の 大きな うろこ（左右 対称）: 前額板 2つい（4まい）、前頭板、前頭頭頂板、頭頂板、目の うしろの 板
    const plates = [];
    const pair = (half) => { plates.push(half, half.map(([x, y]) => [x, -y])); };
    pair([[-62, -0.5], [-56.4, -0.5], [-56, -5.4], [-60.4, -5.8]]); // 前の 前額板
    pair([[-55.6, -0.5], [-50, -0.5], [-49.4, -6.4], [-55.2, -6]]); // うしろの 前額板
    plates.push([[-48.8, -3.2], [-43.6, -3.6], [-41.8, 0], [-43.6, 3.6], [-48.8, 3.2], [-48.2, 0]]); // 前頭板
    plates.push([[-41, 0], [-39, -4.2], [-34, -3.8], [-32.6, 0], [-34, 3.8], [-39, 4.2]]); // 前頭頭頂板
    pair([[-38.4, -5], [-33.4, -4.6], [-31.4, -8], [-36.6, -9.4]]); // 頭頂板
    pair([[-48, -4.6], [-42.4, -4.8], [-40.2, -9], [-44, -10.6], [-47.4, -9.6]]); // 目の うしろ
    pair([[-31.6, -0.6], [-27.6, -0.6], [-27.6, -5.6], [-30.6, -7]]);
    scaly(head, 6204, 2.6, plates);
    within(ctx, head, () => {
      // あごの ほねの もりあがり（よこへ はりだす）の 光と、はなさきへ さがる かげ
      bothY(ctx, () => {
        stroke(ctx, [[-50, -9.6], [-42, -10.6], [-34, -9.6]], 'rgba(255,236,200,0.2)', 2.4);
        stroke(ctx, [[-62, -6.4], [-57, -9.6]], 'rgba(60,24,8,0.4)', 1.2);
      });
      // くびの しわ（こうらの きわ）
      stroke(ctx, [[-27, -7], [-25.6, 0], [-27, 7]], 'rgba(60,24,8,0.35)', 1.4);
    });
    // 目（あたまの よこ。上から 見ると ふちに すこし もりあがる）と はなの あな
    bothY(ctx, () => {
      oval(ctx, -52.6, -9.4, 2.6, 1.5, '#2a1608', 'rgba(232,200,150,0.8)', 0.45, 0.12);
      oval(ctx, -53, -9.8, 0.7, 0.42, 'rgba(255,255,255,0.7)');
    });
    for (const y of [-1.4, 1.4]) disc(ctx, -63, y, 0.45, '#1a0a04');
    // こうら（ハート形）
    const half = [[-31.6, 0], [-32.4, -3], [-31, -10], [-26.6, -18.6], [-19, -25.4], [-8, -28.8], [4, -28.6], [15, -26], [24, -21], [31, -15.4], [36.6, -9.6], [40, -5.4], [43, -2], [45.4, 0, 1]];
    const shell = mirrorY(half);
    const tone = ['#cf7c48', '#9a4a20', '#52220a'];
    fill3d(ctx, shell, tone, edge, 0.7, [0.3, 0.3]);
    // ふちの 板の うちがわの 線（りんかくを すこし 内へ）
    const inner = shell.map(([x, y]) => [x * 0.9 + 0.8, y * 0.84]);
    const seam = 'rgba(52,20,6,0.85)';
    within(ctx, shell, () => {
      // 板ごとの もようと もりあがり: 板の うしろの かどから ひろがる こい すじ（ふぞろい）
      const rnd = seeded(6205);
      // こい すじ: 板の 成長の 中心（うしろ寄り）から ひろがる。長さ・太さ・まがりを ふぞろいに（とりの 足あとの ような 同じ 形を ならべない）
      const fan = (cx, cy, r, n, a0, a1) => {
        for (let i = 0; i < n; i++) {
          const a = a0 + ((a1 - a0) * (i + 0.2 + rnd() * 0.6)) / n;
          const l = r * (0.55 + rnd() * 0.5);
          const bend = (rnd() - 0.5) * 0.6;
          const sx = cx + (rnd() - 0.5) * 3;
          const sy = cy + (rnd() - 0.5) * 3;
          stroke(ctx, [[sx, sy], [sx + Math.cos(a + bend) * l * 0.5, sy + Math.sin(a + bend) * l * 0.45], [sx + Math.cos(a) * l, sy + Math.sin(a) * l * 0.9]], `rgba(64,22,6,${0.12 + rnd() * 0.16})`, 0.35 + rnd() * 0.6);
        }
      };
      // 椎甲板 5まい（まんなか）の 中心と、肋甲板 5まい（左右）の 中心
      const V = [[-21, 0], [-8.6, 0], [4.4, 0], [17.4, 0], [30.4, 0]];
      const C = [[-24.6, -12.6], [-14.6, -17.4], [-2, -19.6], [11, -18.6], [24.4, -13.6]];
      for (const [cx, cy] of V) {
        oval(ctx, cx - 1, cy, 5.4, 5, 'rgba(240,170,110,0.18)');
        fan(cx + 4, cy, 10, 9, PI * 0.6, PI * 1.4);
      }
      bothY(ctx, () => {
        C.forEach(([cx, cy], i) => {
          oval(ctx, cx - 1, cy - 1, i ? 5.6 : 3, i ? 4.4 : 2.6, 'rgba(240,170,110,0.18)');
          fan(cx + 3, cy + 3, i ? 11 : 5, i ? 9 : 4, PI * 0.8, PI * 1.6);
        });
      });
      // 板の さかい: 椎甲板の よこの ジグザグ、肋甲板どうしの さかい、ふちの 板
      bothY(ctx, () => {
        const zig = [[-27.4, -4.6], [-21, -8.4], [-15, -6.6], [-8.6, -9.4], [-2.2, -7], [4.4, -9.6], [11, -7.2], [17.4, -9.2], [23.6, -6.6], [30.4, -7.6], [37.6, -3.6]];
        stroke(ctx, zig, seam, 0.75, false);
        // 肋甲板どうしの さかい（いちばん 前の 小さな 板は 項甲板の すぐ うしろ）
        for (const [a, b] of [[[-21, -8.4], [-25.4, -17]], [[-8.6, -9.4], [-9.6, -24.6]], [[4.4, -9.6], [5, -25]], [[17.4, -9.2], [19, -21.6]]]) stroke(ctx, [a, [(a[0] + b[0]) / 2 + 0.6, (a[1] + b[1]) / 2], b], seam, 0.75);
        stroke(ctx, [[-27.4, -4.6], [-28.6, -9]], seam, 0.7, false);
      });
      for (const x of [-15, -2.2, 11, 23.6]) stroke(ctx, [[x, -6.6], [x - 0.8, 0], [x, 6.6]], seam, 0.75);
      stroke(ctx, [[-27.4, -4.6], [-28.6, 0], [-27.4, 4.6]], seam, 0.75);
      stroke(ctx, [[37.6, -3.6], [39, 0], [37.6, 3.6]], seam, 0.7);
      shape(ctx, inner, null, seam, 0.7);
      // ふちの 板（左右 11まいずつ）の くぎり。うしろの ほうが すこし ぎざぎざ
      const O = resample(half.slice(1), 13);
      const I = resample(half.slice(1).map(([x, y]) => [x * 0.9 + 0.8, y * 0.84]), 13);
      bothY(ctx, () => {
        for (let i = 1; i < 12; i++) stroke(ctx, [I[i], O[i]], seam, 0.6, false);
        // ふちの 板の 光（板ごとに もりあがる）
        for (let i = 0; i < 12; i++) {
          const m = [(O[i][0] + O[i + 1][0] + I[i][0] + I[i + 1][0]) / 4, (O[i][1] + O[i + 1][1] + I[i][1] + I[i + 1][1]) / 4];
          oval(ctx, m[0] - 0.4, m[1], 1.8, 1.2, 'rgba(250,200,140,0.16)');
        }
      });
      // 項甲板（くびの うしろの まんなかの 小さな 板）
      stroke(ctx, [[-31.2, -3], [-27.4, -4.6]], seam, 0.6, false);
      stroke(ctx, [[-31.2, 3], [-27.4, 4.6]], seam, 0.6, false);
      // まだらの こい ところ（すこし ふぞろいに）
      for (let i = 0; i < 26; i++) oval(ctx, -28 + rnd() * 68, -26 + rnd() * 52, 1.4 + rnd() * 2.6, 0.8 + rnd() * 1.2, 'rgba(70,26,8,0.12)', null, 0, rnd() * PI);
    });
    volume(ctx, shell, { dark: 0.18, wide: 5, light: 0.05 });
    gloss(ctx, shell, -12, -10, 18, 0.2);
    // うしろの ふちの ぎざぎざ（ふちの 板の さかいで すこし へこむ）
    bothY(ctx, () => {
      const O = resample(half.slice(1), 13);
      for (let i = 8; i < 12; i++) shape(ctx, [[O[i][0] - 0.6, O[i][1] + 0.4], [O[i][0] + 0.6, O[i][1] - 0.9], [O[i][0] + 1.4, O[i][1] + 0.6]], '#fff', null);
    });
    shape(ctx, shell, null, edge, 0.7);
  },
};

// ---------- エビ・カニ ほか ----------

// カブトガニ（オス・上から。前が 左）: カニでは なく クモ・サソリに ちかい なかま。まえの こうら（前体）・うしろの こうら（後体）・
// しっぽ（尾剣）の 3つに 分かれる。前を 左に した のは、全長が はばの 2ばい ある ので よこ長の カードに 大きく 入る ため。
// 比率: まえの こうら はば 89・長さ 52、うしろの こうら 長さ 36、しっぽ 84（2つの こうらを あわせた 長さ 88 と ほぼ 同じ）。
// - まえの こうら: なめらかに もりあがった 半円（かぶとの 形）。まんなかの すじと 左右の すじが U の 字。
//   左右の すじの 外がわ・まんなかより すこし うしろに まめの 形の 目（複眼）。前の すじの 先に 小さな 目が 2つ。
//   オスは 前の ふちに 左右 1つずつ あさい くぼみ（メスは なめらかな 弧）
// - うしろの こうら: 六角形に ちかく せまい。ふちに うごく とげが 左右 6本ずつ（オス）。まんなかの すじに みじかい とげ
// - しっぽ: まっすぐな 剣（オス）。三角の 断面で、せなかに すじ（りょう）
// - あしと えらは こうらの 下に かくれて 上からは 見えない（カニ・タラバガニとの ちがい）。色は オリーブがかった こい ちゃいろで つや
const horseshoecrab = {
  group: 'horseshoe', level: 2, similar: ['crab', 'kingcrab', 'ray'],
  box: [-87, -46, 87, 46],
  draw(ctx) {
    const edge = '#241a0a';
    const tone = ['#a8986a', '#6e5e36', '#2c2410'];
    const hi = 'rgba(255,246,214,';
    const lo = 'rgba(30,22,6,';
    // しっぽ（剣）: つけねは うしろの こうらの きりこみに 入る。上（光の がわ）の 面と 下の 面を りょうで 分ける
    const telson = [[-4, -4.4], [20, -3.6], [50, -2.2], [74, -0.9], [86.4, 0, 1], [74, 0.9], [50, 2.2], [20, 3.6], [-4, 4.4]];
    shape(ctx, telson, tone[1], edge, 0.6);
    within(ctx, telson, () => {
      shape(ctx, [[-4, -4.4], [20, -3.6], [50, -2.2], [74, -0.9], [86.4, 0], [86.4, 0.2], [-4, 0.2]], lgrad(ctx, 0, -4, 0, 0, ['#b6a676', '#8a7a4c']), null);
      shape(ctx, [[-4, 0.2], [86.4, 0.2], [74, 0.9], [50, 2.2], [20, 3.6], [-4, 4.4]], lgrad(ctx, 0, 0, 0, 4, ['#4e4222', '#2e2610']), null);
      stroke(ctx, [[-2, -0.2], [40, -0.2], [84, -0.1]], `${hi}0.55)`, 0.6, false);
      stroke(ctx, [[-2, -2.6], [30, -2.2], [60, -1.2]], `${hi}0.22)`, 1.2);
    });
    // りょうの 小さな とげ（つけね ちかく）
    for (const x of [6, 13, 21]) shape(ctx, [[x - 1, -0.4], [x + 1.6, -0.2, 1], [x - 1, 0.4]], '#5a4c28', edge, 0.3);
    // うしろの こうら（後体）: ふちの うごく とげ 6本ずつ と、うしろの きりこみ
    const O = (t, s) => {
      // ふちの 線（前の かど → うしろの かど）。t = 0〜1
      const x = -33 + t * 31;
      const y = s * (31 - t * 17 - Math.sin(t * PI) * 1.6);
      return [x, y];
    };
    const opHalf = [];
    const spines = [];
    for (let k = 0; k <= 24; k++) {
      const t = k / 24;
      const [x, y] = O(t, -1);
      // とげの つけねは ふちが すこし へこむ（とげが ふちから 生える ように 見える）
      const dent = Math.max(0, Math.cos(((t - 0.06) * 6 / 0.84) * PI * 2) ** 8) * 0.9;
      opHalf.push([x + dent * 0.3, y + dent]);
    }
    for (let i = 0; i < 6; i++) {
      const t = 0.08 + (i * 0.84) / 5.4;
      const [x, y] = O(t, -1);
      const len = 10.5 - i * 0.9;
      // ふちに ほぼ 直角、すこし うしろへ
      const a = -PI / 2 + 0.55 + i * 0.06;
      spines.push({ x, y, a, len });
    }
    const op = [[-35, 0], [-35, -29.4], ...opHalf, [1.6, -11.4, 1], [-0.4, -8.6], [2.4, -6.6, 1], [-1.2, -4.6], [-1.2, 0]];
    const opFull = op.concat(op.slice(1, -1).reverse().map(([x, y, c]) => (c ? [x, -y, c] : [x, -y])));
    // うごく とげ（ほそい 三角。ふちから 外へ）
    bothY(ctx, () => {
      for (const { x, y, a, len } of spines) {
        const ux = Math.cos(a);
        const uy = Math.sin(a);
        const w = 1.5;
        // つけねは ふちより すこし 内がわ（こうらの 下から 生える）。はばは つけね 3 → 先 0
        const bx = x - ux * 1.2;
        const by = y - uy * 1.2;
        shape(ctx, [[bx - uy * w, by + ux * w], [x + ux * len * 0.55 - uy * w * 0.5, y + uy * len * 0.55 + ux * w * 0.5], [x + ux * len, y + uy * len, 1], [x + ux * len * 0.55 + uy * w * 0.5, y + uy * len * 0.55 - ux * w * 0.5], [bx + uy * w, by - ux * w]], lgrad(ctx, x, y, x + ux * len, y + uy * len, ['#4e4220', '#7a6a40', '#4a3e1c']), edge, 0.35);
        stroke(ctx, [[x + ux * 1, y + uy * 1 - 0.3], [x + ux * len * 0.7, y + uy * len * 0.7 - 0.2]], `${hi}0.3)`, 0.4, false);
      }
    });
    fill3d(ctx, opFull, tone, edge, 0.6, [0.3, 0.25]);
    within(ctx, opFull, () => {
      // ふちの ひらたい ところ と まんなかの もりあがりの さかい（左右）、まんなかの すじ、きんにくの つく くぼみ（6つずつ）
      bothY(ctx, (s) => {
        stroke(ctx, [[-33, -21], [-22, -18.6], [-12, -14.6], [-4, -10]], `${lo}0.32)`, 1.4);
        stroke(ctx, [[-33, -22.4], [-22, -20], [-12, -16], [-4, -11.4]], `${hi}${s > 0 ? 0.22 : 0.1})`, 0.8);
        for (let i = 0; i < 6; i++) {
          const x = -29 + i * 4.8;
          const y = -15.6 + i * 1.6;
          oval(ctx, x, y, 1.3, 0.8, `${lo}0.38)`, null, 0, 0.3);
          oval(ctx, x - 0.3, y - 0.4, 0.8, 0.4, `${hi}0.2)`, null, 0, 0.3);
        }
      });
      stroke(ctx, [[-35, 0], [-2, 0]], `${lo}0.3)`, 2.2, false);
      stroke(ctx, [[-35, -0.8], [-2, -0.6]], `${hi}0.3)`, 0.7, false);
      ctx.fillStyle = rgrad(ctx, -22, -10, 18, [`${hi}0.22)`, `${hi}0)`]);
      ctx.fillRect(-40, -30, 40, 30);
    });
    shape(ctx, opFull, null, edge, 0.6);
    // まんなかの すじの みじかい とげ（3つ）
    for (const x of [-26, -16, -7]) {
      shape(ctx, [[x - 1.4, -0.8], [x + 2.2, 0, 1], [x - 1.4, 0.8]], '#7a6a3e', edge, 0.3);
      stroke(ctx, [[x - 1, -0.3], [x + 1.4, -0.1]], `${hi}0.5)`, 0.3, false);
    }
    // まえの こうら（前体）: 半円。オスは 前の ふちに あさい くぼみが 左右 1つずつ
    const pro = [];
    const N = 40;
    for (let k = 0; k <= N; k++) {
      const a = PI + (k / N) * PI * 0.5;
      const dent = 1 - 0.04 * Math.exp(-(((a - PI * 1.13) / 0.07) ** 2));
      pro.push([-33 + Math.cos(a) * 53 * dent, Math.sin(a) * 44 * dent]);
    }
    // うしろの かど（ほお の とげ）→ うしろの ふち（後体との つなぎめ）
    const proHalf = [...pro, [-27, -44.6], [-23.4, -44.2, 1], [-27.6, -40.4], [-31, -35], [-33.4, -29], [-34.4, -16], [-34.6, 0]];
    const proFull = proHalf.concat(proHalf.slice(1, -1).reverse().map(([x, y, c]) => (c ? [x, -y, c] : [x, -y])));
    shape(ctx, proFull, rgrad(ctx, -64, -20, 70, ['#b4a474', '#7c6c40', '#4a3e1e', '#2a220e']), edge, 0.7);
    within(ctx, proFull, () => {
      // ふちの ひらたい つば（すこし あかるい）と、U の 字の すじ（左右の すじ・まんなかの すじ）
      const ridge = [[-77, -5], [-71, -13], [-62, -19.4], [-50, -22.4], [-34, -23.6]];
      bothY(ctx, (s) => {
        const lit = s > 0;
        // すじの 外がわは さがる 面（光の がわは あかるく、反対は くらい）
        stroke(ctx, ridge.map(([x, y]) => [x - 1.6, y - 2.6]), lit ? `${hi}0.2)` : `${lo}0.3)`, 4.4);
        stroke(ctx, ridge, `${hi}${lit ? 0.42 : 0.22})`, 1);
        stroke(ctx, ridge.map(([x, y]) => [x + 0.8, y + 1.2]), `${lo}0.34)`, 1.2);
        // つばの さかい（ふちに そって）
        stroke(ctx, pro.slice(3, N - 2).map(([x, y]) => [-33 + (x + 33) * 0.86, y * 0.86]), `${lo}${lit ? 0.18 : 0.26})`, 1.6);
        // うしろの かどへの すじ
        stroke(ctx, [[-36, -36], [-30.6, -40.6], [-26, -43.4]], `${lo}0.25)`, 0.8);
      });
      // まんなかの すじ（前の 小さな 目の うしろから 後体まで）
      stroke(ctx, [[-74, 0.6], [-60, 0.8], [-34, 0.8]], `${lo}0.36)`, 1.6, false);
      stroke(ctx, [[-74, -0.6], [-60, -0.7], [-34, -0.7]], `${hi}0.45)`, 0.8, false);
      // まるみ: まんなか（U の 内がわ）が いちばん 高く あかるい
      ctx.fillStyle = rgrad(ctx, -58, -8, 22, [`${hi}0.3)`, `${hi}0)`]);
      ctx.fillRect(-86, -40, 60, 60);
      // つや（左上に ながい 光）
      stroke(ctx, [[-78, -18], [-70, -26], [-58, -32.6], [-46, -35.6]], `${hi}0.3)`, 2.2);
      stroke(ctx, [[-79, -12], [-77, -16]], `${hi}0.3)`, 1.4);
      sprinkle(ctx, proFull, 140, 0.3, `${lo}0.25)`, 6301);
    });
    shape(ctx, proFull, null, edge, 0.7);
    // まめの 形の 目（複眼）: 左右の すじの 外がわ、まんなかより すこし うしろ
    bothY(ctx, () => {
      const eye = ell(-51.6, -25.4, 3.8, 1.8, 16, -0.12);
      shape(ctx, eye, '#1c160a', 'rgba(220,206,160,0.6)', 0.4);
      within(ctx, eye, () => {
        ctx.fillStyle = rgrad(ctx, -53, -26.2, 3.6, ['rgba(255,250,230,0.45)', 'rgba(255,250,230,0)']);
        ctx.fillRect(-56, -28, 8, 5);
      });
      // 前の 小さな 目（まんなかの すじの 先）
      disc(ctx, -73.4, -1.3, 0.55, '#1c160a');
    });
  },
};

// 関節の 点（つけね と、[長さ, 角度（度。0 ＝ 右、＋ ＝ 下）] の 列）。deep4.js の spiderCrab の joints と 同じ 考え方
function joints(base, segs) {
  const J = [base];
  let [x, y] = base;
  for (const [l, a] of segs) {
    x += Math.cos((a * PI) / 180) * l;
    y += Math.sin((a * PI) / 180) * l;
    J.push([x, y]);
  }
  return J;
}

// ふし 1つ（a → b、太さ wa → wb）の りんかく。まんなかが すこし ふくらむ（deep4.js の tkSeg を もとに した）
function segPts(a, b, wa, wb, swell = 0.08) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  const nx = -uy;
  const ny = ux;
  const side = (s) => {
    const out = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const w = ((wa + (wb - wa) * t) * (1 + swell * Math.sin(PI * t))) / 2;
      out.push([a[0] + dx * t + nx * w * s, a[1] + dy * t + ny * w * s]);
    }
    return out;
  };
  return { pts: [...side(1), [b[0] + ux * wb * 0.3, b[1] + uy * wb * 0.3], ...side(-1).reverse(), [a[0] - ux * wa * 0.25, a[1] - uy * wa * 0.25]], ux, uy, nx, ny, l };
}

// ふちの 毛（りんかくから 外へ みじかい 毛を ならべる。かげの 絵でも けば立って 見える）。
// 1本ずつ 描かず 1つの パスに まとめる（数百本でも かるい）
function fringe(ctx, pts, n, len, color, width, seed, cx = null, cy = null) {
  const rnd = seeded(seed);
  const R = resample([...pts, pts[0]], n);
  const [x0, y0, x1, y1] = bbox(pts);
  const mx = cx ?? (x0 + x1) / 2;
  const my = cy ?? (y0 + y1) / 2;
  ctx.beginPath();
  for (let i = 0; i < n - 1; i++) {
    const [ax, ay] = R[i];
    const [bx, by] = R[i + 1];
    let nx = -(by - ay);
    let ny = bx - ax;
    const l = Math.hypot(nx, ny) || 1;
    nx /= l;
    ny /= l;
    if (nx * (ax - mx) + ny * (ay - my) < 0) { nx = -nx; ny = -ny; }
    const a = Math.atan2(ny, nx) + (rnd() - 0.5) * 0.7;
    const ll = len * (0.5 + rnd() * 0.8);
    const sx = ax - nx * 0.4;
    const sy = ay - ny * 0.4;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(a) * ll, sy + Math.sin(a) * ll);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// みじかい 毛（draw.js の fur と 同じ 毛を、クリップを 作らずに 描く。よぶ がわの within の 中で 使う。クリップを 何十回も 作ると おそい ため）
function hairs(ctx, pts, count, len, angle, color, seed, spread = 1.2, width = 0.3) {
  const rnd = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const x = x0 + rnd() * (x1 - x0);
    const y = y0 + rnd() * (y1 - y0);
    const a = angle + (rnd() - 0.5) * spread;
    const l = len * (0.6 + rnd() * 0.8);
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
  }
  ctx.stroke();
}

// ケガニの あし 1本（上から）。J = 関節の 点、W = 関節ごとの 太さ。先の ふしから 描いて、つけねがわの ふしが 上に かさなる。
// つなぎめに 玉や わっかを 描かず、ふしの はしを すこし かさねるだけ（タカアシガニの 見なおし）。先の ふし（つめ）は とがって 毛が ない
function hairyLeg(ctx, J, W, C, seed, { chela = false } = {}) {
  const n = J.length;
  const rnd = seeded(seed);
  // つめ（または はさみの ゆび）
  const a = J[n - 2];
  const b = J[n - 1];
  const s = segPts(a, b, W[n - 2], 0.4, 0.05);
  if (!chela) {
    const tip = [...s.pts.slice(0, 6), [b[0], b[1], 1], ...s.pts.slice(9, 15)];
    shape(ctx, tip, lgrad(ctx, a[0], a[1], b[0], b[1], [C.base, C.dark, '#2a1206']), C.edge, 0.4);
    fringe(ctx, tip.slice(0, 5), 8, 1.4, C.hair, 0.35, seed + 1, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  }
  for (let i = n - 3; i >= 0; i--) {
    const p = J[i];
    const q = J[i + 1];
    const sg = segPts(p, q, W[i], W[i + 1]);
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    // ふちの 毛（ふしの 両がわ）
    fringe(ctx, sg.pts, Math.round(sg.l * 1.8), 2.2, C.hairDark, 0.45, seed + i * 3, mid[0], mid[1]);
    fringe(ctx, sg.pts, Math.round(sg.l * 1.5), 2, C.hair, 0.35, seed + i * 3 + 1, mid[0], mid[1]);
    shape(ctx, sg.pts, C.base, null);
    within(ctx, sg.pts, () => {
      // まるみ: 光（左上）の がわを あかるく、反対を くらく
      for (const sd of [1, -1]) {
        const lit = -(sg.nx * sd * 0.55 + sg.ny * sd * 0.83);
        const e0 = [p[0] + sg.nx * sd * W[i] * 0.5, p[1] + sg.ny * sd * W[i] * 0.5];
        const e1 = [q[0] + sg.nx * sd * W[i + 1] * 0.5, q[1] + sg.ny * sd * W[i + 1] * 0.5];
        if (lit > 0.1) stroke(ctx, [e0, e1], C.hi, W[i] * 0.5, false);
        else if (lit < -0.1) stroke(ctx, [e0, e1], C.lo, W[i] * 0.8, false);
      }
      // つけねがわは 前の ふしの かげ
      disc(ctx, p[0], p[1], W[i] * 0.62, 'rgba(40,14,4,0.22)');
      // いぼ（1つの パスに まとめる）と みじかい 毛（ふしの 面。2色を 同じ クリップの 中で）
      ctx.beginPath();
      for (let k = 0; k < sg.l * 0.5; k++) {
        const t = rnd();
        const o = (rnd() - 0.5) * W[i] * 0.8;
        const r = 0.35 + rnd() * 0.3;
        const x = p[0] + sg.ux * sg.l * t + sg.nx * o;
        const y = p[1] + sg.uy * sg.l * t + sg.ny * o;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, PI * 2);
      }
      ctx.fillStyle = 'rgba(255,214,170,0.35)';
      ctx.fill();
      hairs(ctx, sg.pts, Math.round(sg.l * W[i] * 0.42), 1.3, Math.atan2(sg.uy, sg.ux), C.hair, seed + i * 5);
      hairs(ctx, sg.pts, Math.round(sg.l * W[i] * 0.26), 1.2, Math.atan2(sg.uy, sg.ux), C.hairDark, seed + i * 5 + 2);
    });
    shape(ctx, sg.pts, null, C.edgeSoft, 0.35);
  }
}

// ケガニ（オス・上から・前が 上）: こうらも あしも みじかい かたい 毛で びっしり（ビロードの ような けば立ち）。
// 毛の 下には 小さな いぼの あつまりが 左右 対称に ならぶ。オスの こうらは まるく、すこし たてながの たまご形（メスは はばひろく 円に ちかい）。
// 比率: こうらの はば 62・長さ 68（長さ ÷ はば ＝ 1.1）。あしは ふとく みじかい（いちばん 長い あしでも 先まで こうらの はばの 2ばい弱）。
// はさみの あし 1つい（左右 ほぼ 同じ）と あるく あし 4つい ＝ 10ぽん。前の ふちの 目の あいだに 小さな 歯 2つ、よこの ふちに 小さな 歯。
// 生きて いる ときは ちゃいろ〜あかちゃいろ。ズワイガニ（あしが ほそく 長い・毛が ない）や タラバガニ（とげだらけ・あし 8本）と ちがう
const hairycrab = {
  group: 'crab', level: 2, similar: ['crab', 'kingcrab', 'swimmingcrab'],
  box: [-66, -59, 66, 58],
  draw(ctx) {
    const C = {
      edge: '#3a1608',
      edgeSoft: 'rgba(58,22,8,0.55)',
      base: '#a4553a',
      dark: '#6a2c18',
      hi: 'rgba(255,206,170,0.3)',
      lo: 'rgba(60,18,6,0.38)',
      hair: 'rgba(236,184,140,0.55)',
      hairDark: 'rgba(70,26,10,0.55)',
    };
    // あるく あし 4つい（右がわ。左は 角度を うつして すこし かえる）。ふし: 長節 → 腕節 → 前節 → 指節（つめ）
    const R = [
      { base: [22, -6], segs: [[17, -30], [6.5, -8], [10.5, 18], [8.6, 46]], W: [9.4, 8.4, 7.6, 6.2] },
      { base: [26, 4], segs: [[18, -6], [6.5, 14], [11, 36], [8.6, 62]], W: [9.8, 8.6, 7.8, 6.4] },
      { base: [25, 14], segs: [[17, 18], [6.5, 38], [10.5, 58], [8.4, 80]], W: [9.4, 8.4, 7.6, 6.2] },
      { base: [19, 23], segs: [[14, 44], [6, 64], [9.5, 84], [7.6, 102]], W: [8.4, 7.6, 7, 5.6] },
    ];
    const tweak = [[-3, 4, 2, -2], [3, -4, -3, 2], [-2, 3, 4, 2], [2, -3, -2, -3]];
    const L = R.map((l, i) => ({ base: [-l.base[0], l.base[1]], segs: l.segs.map(([len, ang], k) => [len, 180 - ang + tweak[i][k]]), W: l.W }));
    for (let i = 3; i >= 0; i--) {
      hairyLeg(ctx, joints(L[i].base, L[i].segs), L[i].W, C, 6400 + i * 11);
      hairyLeg(ctx, joints(R[i].base, R[i].segs), R[i].W, C, 6450 + i * 11);
    }
    // はさみの あし（みじかく ふとい。てのひらは まるく、ゆびは みじかく 先が くろい。左右 ほぼ 同じ）
    for (const sd of [1, -1]) {
      const J = joints([sd * 13, -24], [[10, sd > 0 ? -60 : -120], [7, sd > 0 ? -100 : -80], [13.6, sd > 0 ? -132 : -48]]);
      hairyLeg(ctx, [...J, J[3]], [9, 9.6, 11, 11], C, 6500 + sd * 7, { chela: true });
      // てのひら（ふくらんだ だ円）と 2本の ゆび
      const [px, py] = J[3];
      const ux = (J[3][0] - J[2][0]) / 13.6;
      const uy = (J[3][1] - J[2][1]) / 13.6;
      const nx = -uy;
      const ny = ux;
      const P = (u, v) => [px + ux * u + nx * v, py + uy * u + ny * v];
      const finger = (s) => [P(-1, s * 4.4), P(3, s * 4.6), P(6.4, s * 3.4), [...P(9.4, s * 0.8), 1], P(6.6, s * 0.9), P(3, s * 1), P(0, s * 0.8)];
      for (const fs of [1, -1]) {
        const f = finger(fs);
        shape(ctx, f, lgrad(ctx, px, py, ...P(9.4, 0), [C.base, C.dark, '#1e0c04']), C.edge, 0.4);
        for (const u of [2.6, 4.4, 6]) disc(ctx, ...P(u, fs * 1.1), 0.45, 'rgba(255,226,196,0.7)');
      }
      const palm = segPts(J[2], P(0.6, 0), 10.6, 9.4, 0.22);
      fringe(ctx, palm.pts, 40, 2.2, C.hairDark, 0.45, 6520 + sd);
      fringe(ctx, palm.pts, 34, 2, C.hair, 0.35, 6521 + sd);
      shape(ctx, palm.pts, rgrad(ctx, J[2][0] - 3, J[2][1] - 4, 16, ['#c47a56', C.base, C.dark]), null);
      within(ctx, palm.pts, () => hairs(ctx, palm.pts, 120, 1.3, Math.atan2(uy, ux), C.hair, 6522 + sd));
      sprinkle(ctx, palm.pts, 24, 0.5, 'rgba(255,214,170,0.45)', 6524 + sd);
      shape(ctx, palm.pts, null, C.edgeSoft, 0.35);
    }
    // 目（前の ふちの くぼみから みじかい えで 出る）と、目の あいだの 小さな 歯 2つ
    for (const sd of [1, -1]) {
      stroke(ctx, [[sd * 6.4, -31.6], [sd * 9, -35.4]], C.dark, 2.2, false);
      disc(ctx, sd * 9.4, -36, 1.7, '#1a0a04', 'rgba(255,200,160,0.4)', 0.3);
      disc(ctx, sd * 8.9, -36.6, 0.45, 'rgba(255,255,255,0.7)');
      shape(ctx, [[sd * 0.6, -33.6], [sd * 2.4, -37.4, 1], [sd * 4.2, -33.6]], C.base, C.edge, 0.4);
      // 小さな 触角
      stroke(ctx, [[sd * 2.4, -34], [sd * 3.6, -39.6], [sd * 3, -43]], 'rgba(120,50,24,0.9)', 0.5);
    }
    // こうら（すこし たてながの たまご形。前が すこし せまい）
    const half = [[0, -34.4], [5, -34], [10.6, -32.4], [16.6, -29], [22.6, -23], [27.4, -14.6], [30.4, -5], [31, 5], [29.6, 15], [25.6, 23.4], [19, 29.6], [10, 33.2], [0, 34.2]];
    const cara = sym(half);
    fringe(ctx, cara, 150, 2.6, C.hairDark, 0.5, 6530, 0, 0);
    fringe(ctx, cara, 130, 2.4, C.hair, 0.4, 6531, 0, 0);
    shape(ctx, cara, rgrad(ctx, -9, -12, 44, ['#c27450', '#a4553a', '#83402a', '#5a2414']), null);
    within(ctx, cara, () => {
      // ふくらみ（胃・心ぞう・左右の えらの ところ）の 光と みぞの かげ
      for (const [x, y, r, al] of [[0, -14, 11, 0.24], [-15, 4, 12, 0.22], [15, 4, 12, 0.12], [0, 14, 7, 0.16]]) {
        ctx.fillStyle = rgrad(ctx, x - 2, y - 2, r, [`rgba(255,214,180,${al})`, 'rgba(255,214,180,0)']);
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      both(ctx, () => {
        stroke(ctx, [[5.6, -24], [8, -14], [6.4, -4], [8, 6], [7, 16]], 'rgba(50,14,4,0.34)', 1.8);
        stroke(ctx, [[8, -6], [16, -10], [24, -12]], 'rgba(50,14,4,0.22)', 1.4);
      });
      // いぼの あつまり（左右 対称の 場所に、大きさ ふぞろいに）: 小さな まるい いぼの 光と かげ
      const rb = seeded(6532);
      const clusters = [[0, -24, 5], [0, -12, 6], [0, 4, 4], [0, 15, 4.6], [12, -22, 4.6], [18, -10, 5], [22, 2, 5.4], [14, 8, 5], [20, 16, 4.6], [10, 24, 4], [24, -2, 3.6]];
      ctx.beginPath();
      const lights = [];
      for (const [cx, cy, r] of clusters) {
        for (const sd of cx === 0 ? [1] : [1, -1]) {
          for (let k = 0; k < r * 2.4; k++) {
            const a = rb() * PI * 2;
            const d = Math.sqrt(rb()) * r;
            const x = sd * cx + Math.cos(a) * d;
            const y = cy + Math.sin(a) * d;
            const rr = 0.5 + rb() * 0.5;
            ctx.moveTo(x + 0.3 + rr, y + 0.35);
            ctx.arc(x + 0.3, y + 0.35, rr, 0, PI * 2);
            lights.push([x - 0.15, y - 0.2, rr * 0.7]);
          }
        }
      }
      ctx.fillStyle = 'rgba(60,18,6,0.42)';
      ctx.fill();
      ctx.beginPath();
      for (const [x, y, r] of lights) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, PI * 2); }
      ctx.fillStyle = 'rgba(236,160,120,0.85)';
      ctx.fill();
    });
    // みじかい かたい 毛（こうら ぜんたい。あかるい 毛先 と こい 毛）
    within(ctx, cara, () => {
      hairs(ctx, cara, 850, 1.5, -PI / 2, C.hair, 6533, PI * 2, 0.32);
      hairs(ctx, cara, 440, 1.4, -PI / 2, C.hairDark, 6534, PI * 2, 0.34);
    });
    volume(ctx, cara, { dark: 0.2, wide: 4, light: 0.05 });
    shape(ctx, cara, null, C.edgeSoft, 0.4);
    // よこの ふちの 小さな 歯（ならびは 毛に かくれ ぎみ）
    both(ctx, () => {
      for (const [x, y, a] of [[16, -29.4, -0.9], [21, -24.6, -0.7], [25.6, -17.6, -0.5], [28.8, -9.4, -0.3], [30.6, -1, -0.1], [30.8, 7.6, 0.1]]) {
        const ux = Math.cos(a);
        const uy = Math.sin(a);
        shape(ctx, [[x - uy * 1.2 - ux * 0.6, y + ux * 1.2 - uy * 0.6], [x + ux * 2.4, y + uy * 2.4, 1], [x + uy * 1.2 - ux * 0.6, y - ux * 1.2 - uy * 0.6]], C.base, C.edgeSoft, 0.35);
      }
    });
  },
};

// アメリカンロブスター（上から・前が 左。からだは まっすぐ、尾は ひろげる）: 上から 見せると 左右で ちがう 大きな はさみが よく 見え、
// よこから 描いた イセエビとも はっきり 分かれる。前を 左に した のは、はさみと 尾で よこに 長く、よこ長の カードに 大きく 入る ため。
// 比率: からだ（つのの 先〜尾の 先）128。こうら 52（40%）・はら 76（60%）。はさみの あし（うで〜ゆびの 先）は こうらより 長い 60。
// - はさみ: 右（上がわ）は ふとい「くだく はさみ」（てのひらが はばひろく、ゆびは みじかく ふとく、かみあわせに まるい こぶ）、
//   左（下がわ）は ほそい「きる はさみ」（ゆびが 長く ほそく、こまかい 歯が ならぶ。すこし ひらく）
// - こうらは なめらかで とげが 少ない。目の あいだに とがった つの（よこに 小さな 歯）。目は えの 先に つく くろい 目
// - 触角は ほそく 長く（からだと 同じ くらい）、うしろへ ながれる。みじかい 2本に 分かれた 小さな 触角が 2本
// - あるく あしは 4つい（ほそい）。はらは 6つの ふし、尾は 5まいの うちわ
// - 生きて いる 色: せなかは こい みどりちゃいろ〜あおみの ある くろ。ふしの つなぎめ・はさみの こぶ・とげの 先は オレンジ、触角は あかい オレンジ（赤いのは ゆでた とき）
const americanlobster = {
  group: 'shrimp', level: 2, similar: ['lobster', 'prawn', 'mantisshrimp'],
  box: [-114, -48, 66, 48],
  draw(ctx) {
    const edge = '#121a0e';
    const tone = ['#6e7a52', '#3c4628', '#161c0e'];
    const orange = '#d8743a';
    const shell = (pts, light = [0.32, 0.28]) => fill3d(ctx, pts, tone, edge, 0.5, light);
    const tipGlow = (x, y, r, a = 0.75) => {
      ctx.fillStyle = rgrad(ctx, x, y, r, [`rgba(226,120,58,${a})`, 'rgba(226,120,58,0)']);
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    // 触角（長く ほそい。つけねは ふとく、外へ ひろがって うしろへ ながれる。左右で まがり方を かえる）
    const antenna = (pts) => {
      const A = resample(pts, 44);
      for (let i = 0; i < 43; i++) stroke(ctx, [A[i], A[i + 1]], i < 5 ? '#a64e26' : '#c4643a', 2.1 - (i / 43) * 1.7, false);
      stroke(ctx, A.slice(1, 18), 'rgba(255,214,170,0.35)', 0.4);
    };
    antenna([[-60, -5.6], [-69, -11], [-74, -19], [-72, -28], [-62, -36], [-44, -41], [-20, -43.6], [6, -44.6], [34, -43]]);
    antenna([[-60, 5.6], [-70, 12], [-77, 21], [-76, 31], [-66, 39], [-46, 44.6], [-20, 47], [6, 46.6], [26, 44.6]]);
    bothY(ctx, () => {
      // 触角の つけねの うろこ（とがった 板）と みじかい 触角（2本に 分かれる）
      shape(ctx, [[-58, -6.6], [-66, -9.6], [-69.4, -12.6, 1], [-63, -10.6], [-57, -8.4]], tone[1], edge, 0.35);
      stroke(ctx, [[-62, -2], [-68, -2.6], [-74, -4.6], [-80, -6.2]], '#b65a2e', 0.7);
      stroke(ctx, [[-68, -2.6], [-74, -1.6], [-79, -2.2]], '#b65a2e', 0.55);
    });
    // あるく あし 4つい（こうらの 下から 出て、ひざで まがり、先へ ほそく なる。ふしの つなぎめに 玉は 描かず、先へ むかって すこし オレンジ）
    const legSeg = (a, b, wa, wb) => {
      limb(ctx, a, b, wa, wb, lgrad(ctx, a[0], a[1], b[0], b[1], [tone[1], '#46502e', '#8a5a30']), edge, 0.35);
    };
    bothY(ctx, () => {
      const L = [
        [[-38, -11], [8, -138], [3.6, -112], [6, -150], [3.4, -165]],
        [[-31, -11.6], [9, -112], [3.8, -88], [6.2, -128], [3.4, -140]],
        [[-24, -11.8], [9.4, -74], [3.8, -52], [6.2, -86], [3.4, -100]],
        [[-17, -11.4], [8.6, -42], [3.6, -18], [6, -54], [3.2, -66]],
      ];
      L.forEach(([base, ...segs], i) => {
        const J = joints(base, segs);
        const w = [3.4, 2.9, 2.6, 2, 0.6];
        for (let k = 3; k >= 0; k--) {
          if (k === 3) {
            const [a, b] = [J[3], J[4]];
            shape(ctx, [[a[0] + (b[1] - a[1]) * 0.28, a[1] - (b[0] - a[0]) * 0.28], [b[0], b[1], 1], [a[0] - (b[1] - a[1]) * 0.28, a[1] + (b[0] - a[0]) * 0.28]], '#9a5a30', edge, 0.3);
          } else legSeg(J[k], J[k + 1], w[k], w[k + 1]);
        }
        // 前の 2ついは 先に 小さな はさみ
        if (i < 2) stroke(ctx, [[J[3][0] + 0.6, J[3][1] - 0.4], [J[4][0] + 1.4, J[4][1] + 0.4]], '#8a4a26', 0.5, false);
      });
    });
    // はさみの あし: 長節 → 腕節 → てのひら → 2本の ゆび。P(u, v) = てのひらの むきに そった 点
    const seg = (a, b) => {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      return { ux: dx / l, uy: dy / l, nx: -dy / l, ny: dx / l, l };
    };
    const claw = ({ J, palmW, fingerL, crusher, seed }) => {
      const [m0, m1, c1, p1] = J;
      // 長節（ふとい つつ。先へ すこし ふとく）と 腕節（ふちに とげ、先は オレンジ）
      limb(ctx, m0, m1, 6.4, 7.6, lgrad(ctx, m0[0], m0[1], m1[0], m1[1], [tone[1], '#46502e', '#7a5a34']), edge, 0.45);
      const sm = seg(m0, m1);
      stroke(ctx, [[m0[0] - sm.ny * 1.6 * Math.sign(sm.ny || 1), m0[1] - 1.2], [m1[0], m1[1] - 1.6]], 'rgba(200,214,170,0.16)', 1.6, false);
      const sc = seg(m1, c1);
      const carpus = [];
      for (const [u, v] of [[-1.4, -3.8], [2, -4.8], [sc.l * 0.6, -5], [sc.l + 1.2, -4.2], [sc.l + 1.6, 4.2], [sc.l * 0.6, 5], [2, 4.8], [-1.4, 3.8]]) carpus.push([m1[0] + sc.ux * u + sc.nx * v, m1[1] + sc.uy * u + sc.ny * v]);
      for (const [u, sd] of [[2.6, -1], [6, -1], [4, 1]]) {
        const bx = m1[0] + sc.ux * u + sc.nx * sd * 4.6;
        const by = m1[1] + sc.uy * u + sc.ny * sd * 4.6;
        shape(ctx, [[bx - sc.ux * 1.2, by - sc.uy * 1.2], [bx + sc.nx * sd * 2.4 + sc.ux * 1.4, by + sc.ny * sd * 2.4 + sc.uy * 1.4, 1], [bx + sc.ux * 1.2, by + sc.uy * 1.2]], orange, edge, 0.3);
      }
      shell(carpus);
      within(ctx, carpus, () => tipGlow(c1[0], c1[1], 4, 0.5));
      // てのひら＋固定指（ひとつづきの りんかく）と、うごく 指（指節）。P(u, v) = てのひらの むきに そった 点
      const sp = seg(c1, p1);
      const P = (u, v) => [c1[0] + sp.ux * u + sp.nx * v, c1[1] + sp.uy * u + sp.ny * v];
      const L = sp.l;
      const W = palmW / 2;
      const F = fingerL;
      const gap = crusher ? 0.25 : 1;
      const k = crusher ? 2.4 : 1.3;
      // 指の そとの ふち（t = 0 → 1）と うちの ふち（かみあわせ）。くだく はさみは ふとく 先が まるい、きる はさみは ほそく とがる
      const outerV = (t) => gap + (W * 0.84 - gap) * (1 - t ** k) + (crusher ? Math.sin(t * PI) * W * 0.1 : 0);
      const innerV = (t) => gap + (crusher ? 0 : t * (1 - t) * 3);
      const tipV = crusher ? gap + W * 0.16 : -0.5;
      const ts = [0, 0.2, 0.4, 0.6, 0.8, 0.92];
      const dact = [P(L - 4, -W * 0.8), ...ts.map((t) => P(L + F * t, -outerV(t))), crusher ? P(L + F, -tipV) : [...P(L + F + 0.4, -tipV), 1], ...ts.slice().reverse().map((t) => P(L + F * t, -innerV(t))), P(L - 4, -gap)];
      const body = [
        P(-1.4, -W * 0.5), P(L * 0.16, -W * 0.92), P(L * 0.5, -W * 1.02), P(L * 0.84, -W * 0.98), P(L + 0.4, -W * 0.84), P(L + 1.2, -W * 0.42), [...P(L + 0.8, -gap * 0.4), 1],
        ...ts.slice(1).map((t) => P(L + F * t, innerV(t))), crusher ? P(L + F, tipV) : [...P(L + F + 0.4, tipV), 1], ...ts.slice().reverse().map((t) => P(L + F * t, outerV(t))),
        P(L * 0.84, W * 0.98), P(L * 0.5, W * 1.02), P(L * 0.16, W * 0.92), P(-1.4, W * 0.5),
      ];
      const fingerShade = (pts, sgn) => within(ctx, pts, () => {
        // 指の 先は オレンジ（いきて いる ときの 色）と、ふくらみの 光
        ctx.fillStyle = lgrad(ctx, ...P(L + F * 0.45, 0), ...P(L + F, 0), ['rgba(200,100,46,0)', 'rgba(210,110,50,0.75)']);
        ctx.fillRect(Math.min(P(L, 0)[0], P(L + F, 0)[0]) - W - 4, Math.min(P(L, 0)[1], P(L + F, 0)[1]) - W - 4, F + W * 2 + 8, F + W * 2 + 8);
        stroke(ctx, [P(L + 1, sgn * W * 0.55), P(L + F * 0.6, sgn * (outerV(0.6) * 0.6 + gap))], 'rgba(210,224,180,0.18)', crusher ? 2.4 : 1.2);
        // かみあわせの 歯: くだく はさみは ひくく まるい こぶ（ふちに 半分 うまる）、きる はさみは こまかく とがった 歯
        if (crusher) {
          const rnd = seeded(seed + (sgn > 0 ? 3 : 7));
          for (const t of [0.08, 0.26, 0.45, 0.63, 0.8]) {
            const r = (1.6 - t * 0.7) * (0.85 + rnd() * 0.3);
            const [x, y] = P(L + F * t + (rnd() - 0.5), sgn * (innerV(t) + r * 0.3));
            oval(ctx, x, y, r * 1.1, r * 0.7, 'rgba(226,166,116,0.85)', null, 0, Math.atan2(sp.uy, sp.ux));
            oval(ctx, x - r * 0.25, y - r * 0.25, r * 0.45, r * 0.25, 'rgba(255,236,214,0.45)', null, 0, Math.atan2(sp.uy, sp.ux));
          }
        }
      });
      shell(dact, [0.3, 0.3]);
      fingerShade(dact, -1);
      shape(ctx, body, rgrad(ctx, ...P(L * 0.35, -W * 0.4), L + F, [tone[0], tone[1], tone[2]]), edge, 0.5);
      fingerShade(body, 1);
      within(ctx, body, () => {
        // てのひらの こぶ（ふぞろい。先が オレンジ）と もりあがりの 光・かげ
        const rnd = seeded(seed);
        for (let i = 0; i < (crusher ? 30 : 16); i++) {
          const t = 0.1 + rnd() * 0.82;
          const v = (rnd() - 0.5) * 1.8 * W;
          const [x, y] = P(L * t, v);
          const r = (crusher ? 0.5 : 0.35) + rnd() * 0.45;
          disc(ctx, x + 0.3, y + 0.3, r + 0.2, 'rgba(10,14,6,0.35)');
          disc(ctx, x - 0.1, y - 0.1, r, 'rgba(226,130,70,0.7)');
        }
        stroke(ctx, [P(L * 0.08, -W * 0.4), P(L * 0.5, -W * 0.5), P(L * 0.92, -W * 0.36)], 'rgba(210,224,180,0.2)', W * 0.5);
        stroke(ctx, [P(L * 0.1, W * 0.6), P(L * 0.5, W * 0.72), P(L * 0.9, W * 0.6)], 'rgba(0,0,0,0.25)', W * 0.4);
      });
      shape(ctx, body, null, edge, 0.5);
      // きる はさみ: かみあわせに こまかく とがった 歯（すきまへ 出る。ふちと 同じ 線で つながる）
      if (!crusher) {
        for (const sgn of [1, -1]) {
          for (let i = 0; i < 10; i++) {
            const t = 0.08 + i * 0.085;
            const v = innerV(t);
            shape(ctx, [P(L + F * t - 0.5, sgn * (v + 0.2)), [...P(L + F * t + 0.25, sgn * (v - 0.6)), 1], P(L + F * t + 0.5, sgn * (v + 0.2))], '#d8b088', 'rgba(18,26,14,0.5)', 0.2);
          }
        }
      }
    };
    claw({ J: [[-46, -9], [-56, -17], [-64.4, -21.4], [-91, -28.6]], palmW: 22, fingerL: 17, crusher: true, seed: 6601 });
    claw({ J: [[-46, 9], [-56, 16], [-64.4, 19.4], [-88.4, 23.6]], palmW: 14, fingerL: 24, crusher: false, seed: 6602 });
    // 尾の うちわ: 外の 2まい（外肢。とちゅうに よこの すじ）、内の 2まい、まんなかの 尾節（先が すこし オレンジ）
    bothY(ctx, () => {
      const outer = [[42, -6.2], [50, -11.6], [57.6, -17.6], [63, -19], [64.8, -15], [62.6, -9.6], [56, -6]];
      const innerU = [[43, -3.2], [52, -6], [59.6, -9.8], [64.4, -9.8], [64.6, -5], [58, -2.2]];
      for (const u of [outer, innerU]) {
        shell(u, [0.2, 0.2]);
        within(ctx, u, () => {
          ctx.fillStyle = lgrad(ctx, 52, 0, 66, 0, ['rgba(226,120,58,0)', 'rgba(226,120,58,0.38)']);
          ctx.fillRect(40, -24, 28, 24);
          for (let k = 0; k < 6; k++) stroke(ctx, [[46, -4 - k * 0.6], [64, -6 - k * 2.4]], 'rgba(200,210,170,0.14)', 0.4, false);
        });
      }
      stroke(ctx, [[58.6, -9.2], [60.4, -13.4], [60.8, -18.6]], 'rgba(10,14,6,0.6)', 0.5);
    });
    const telson = [[43, -4.6], [55, -5.6], [62, -5], [65, -2.4], [65.6, 0], [65, 2.4], [62, 5], [55, 5.6], [43, 4.6]];
    shell(telson, [0.2, 0.2]);
    within(ctx, telson, () => {
      ctx.fillStyle = lgrad(ctx, 54, 0, 66, 0, ['rgba(226,120,58,0)', 'rgba(226,120,58,0.38)']);
      ctx.fillRect(50, -8, 18, 16);
      stroke(ctx, [[46, -2.2], [62, -1.8]], 'rgba(200,214,170,0.2)', 1);
    });
    // はら（6つの ふし）: うしろの ふしから 描いて、前の ふしが 上に かさなる。よこの ふち（側板）は まるい ひだ
    const ab = [[-10, 11.2], [-1, 11.4], [8, 11.2], [17, 10.6], [26, 9.6], [35, 8.4], [44, 6.8]];
    for (let i = 5; i >= 0; i--) {
      const [xa, wa] = ab[i];
      const [xb, wb] = ab[i + 1];
      const lobe = (s) => [[xa - 1, s * (wa - 0.6)], [xa + 1, s * (wa + 0.8)], [(xa + xb) / 2 + 1, s * (wa + 1.4)], [xb + 0.6, s * (wb + 0.8)], [xb + 1.4, s * (wb - 0.4)]];
      const ring = [...lobe(-1), [xb + 1.6, 0], ...lobe(1).reverse(), [xa - 1.6, 0]];
      shell(ring, [0.3, 0.2]);
      within(ctx, ring, () => {
        // ふしの まるみ（まんなかが 高い）と 側板の さかいの みぞ
        ctx.fillStyle = vgrad(ctx, -wa, wa, ['rgba(200,214,170,0.12)', 'rgba(200,214,170,0.24)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.32)']);
        ctx.fillRect(xa - 2, -wa - 3, xb - xa + 4, wa * 2 + 6);
        stroke(ctx, [[xa + 1, -wa * 0.72], [(xa + xb) / 2 + 1, -wa * 0.8], [xb + 1, -wb * 0.74]], 'rgba(10,14,6,0.4)', 0.5);
        stroke(ctx, [[xa + 1, wa * 0.72], [(xa + xb) / 2 + 1, wa * 0.8], [xb + 1, wb * 0.74]], 'rgba(10,14,6,0.4)', 0.5);
        stroke(ctx, [[xa + 1.6, -wa * 0.5], [xa + 1.2, 0], [xa + 1.6, wa * 0.5]], 'rgba(10,14,6,0.22)', 1.2);
        // ふしの うしろの ふちの オレンジ（つなぎめの 色）
        stroke(ctx, [[xb + 0.4, -wb * 0.9], [xb + 1.2, 0], [xb + 0.4, wb * 0.9]], 'rgba(200,100,50,0.28)', 1);
        sprinkle(ctx, ring, 14, 0.35, 'rgba(160,180,130,0.4)', 6610 + i);
      });
    }
    // こうら（なめらか。前に とがった つの、首の みぞ、うしろの ふち）
    const half = [[-67, 0], [-62, -1.2, 1], [-61, -2.6], [-58.4, -1.8, 1], [-57, -3], [-56, -6.6], [-50, -9], [-42, -11], [-32, -12.6], [-20, -13], [-10.6, -12.6], [-8, -10], [-7.4, 0]];
    const cara = mirrorY(half);
    shape(ctx, cara, rgrad(ctx, -40, -8, 40, ['#7a8660', '#4a5432', '#262e18', '#141a0c']), edge, 0.6);
    within(ctx, cara, () => {
      // 首の みぞ（V の みぞ）と よこの みぞ
      stroke(ctx, [[-30, -12.6], [-33, -6], [-36, 0], [-33, 6], [-30, 12.6]], 'rgba(8,12,4,0.55)', 0.9);
      stroke(ctx, [[-29.2, -12], [-32.2, -5.6], [-35.2, 0]], 'rgba(200,214,170,0.22)', 0.7);
      bothY(ctx, () => stroke(ctx, [[-24, -12.6], [-22, -8], [-14, -6.6], [-10, -8]], 'rgba(8,12,4,0.3)', 0.6));
      // せなかの まんなかの ひかり（なめらかな つや）
      stroke(ctx, [[-60, -1.6], [-44, -4], [-24, -4.6], [-10, -4]], 'rgba(220,230,190,0.2)', 3.4);
      stroke(ctx, [[-52, -3], [-40, -4.6], [-26, -5]], 'rgba(240,246,220,0.3)', 1);
      // あおみ（いきて いる 色の すこし あおい ところ）と こまかい てん
      ctx.fillStyle = rgrad(ctx, -22, 6, 16, ['rgba(60,90,120,0.22)', 'rgba(60,90,120,0)']);
      ctx.fillRect(-40, -10, 36, 24);
      sprinkle(ctx, cara, 80, 0.35, 'rgba(180,196,150,0.35)', 6620);
      sprinkle(ctx, cara, 30, 0.6, 'rgba(10,14,6,0.3)', 6621);
    });
    shape(ctx, cara, null, edge, 0.6);
    // つのの よこの 小さな 歯（先が オレンジ）と 目（えの 先の くろい 目）
    bothY(ctx, () => {
      shape(ctx, [[-60, -2.2], [-61.6, -3.6, 1], [-59.4, -2.8]], orange, edge, 0.25);
      stroke(ctx, [[-57, -4.6], [-60, -7]], tone[1], 2.4, false);
      disc(ctx, -60.4, -7.4, 1.8, '#0c0c08', 'rgba(220,170,110,0.5)', 0.3);
      disc(ctx, -61, -7.9, 0.45, 'rgba(255,255,255,0.6)');
    });
  },
};

// ---------- イカ・タコ・かい ----------

// 点が 形（点の ならび）の 中に あるか（まきの 数で しらべる）と、形の ふちまでの きょり。
// もようの わを 形の 中に おさめる ため（うでの あいだの すきまに うかせない）
function inPoly(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function edgeDist(pts, x, y) {
  let d = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    d = Math.min(d, Math.hypot(ax + dx * t - x, ay + dy * t - y));
  }
  return d;
}

// うでの さき: だんだん きつく まく うずまき（s = まく むき）。sea.js の octopus の curl と 同じ（ファイルの 中だけの 部品なので うつした）
function curl(pts, r, s, n = 7) {
  const a = pts[pts.length - 2];
  const b = pts[pts.length - 1];
  let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  let [x, y] = b;
  const out = pts.slice();
  let step = r;
  for (let k = 0; k < n; k++) {
    ang += s * 0.7;
    x += Math.cos(ang) * step;
    y += Math.sin(ang) * step;
    out.push([x, y]);
    step *= 0.82;
  }
  return out;
}

// ヒョウモンダコ（上から・胴が 上）: 小さな タコ（うでを ひろげて 10センチ くらい。胴の 長さ 3〜4.5センチ）。
// マダコの 形を 使いまわさず、うでを ゆるい 星形に ひろげ、先を まるめた すがたに した。
// 比率: 胴（ふくろ）の 長さ 32・はば 28、うでは 胴の 1.6〜2ばい（52〜64）。うでの つけねは みじかい まくで つながる。
// - きけんを かんじた ときの 色（見分けポイントは この 色）: きいろっぽい 黄土色の 地に こい ちゃいろの まだら。
//   胴と あたまの 青い もようは「すじ」（くねくね、ところどころ 枝分かれ）＝ 日本の ヒョウモンダコ（ふつうは 地味な まだらで 青は 見えない）。
//   うでと まくの 青い もようは 小さな「わ」が ならぶ（となりの わと つながる ことも ある）。ぜんしんが 大きな わ なのは 沖縄の オオマルモンダコ
// - 青は 面で 見える 太さに（はば 250 の カードでも 見える）。青の ふちは こい 色で うすく くぎる
// - 顔は おだやか（目は ふつうの タコの 目。かむ すがたに しない）
const blueringedoctopus = {
  group: 'cephalopod', level: 2, similar: ['octopus', 'cuttlefish', 'squid'],
  box: [-78, -50, 78, 60],
  draw(ctx) {
    const edge = '#4a3208';
    const K = [0, -3]; // うでの つけねの まんなか
    const skin = rgrad(ctx, -14, -34, 96, ['#f2d88a', '#dcb45c', '#c09a44', '#9c7a30']);
    // K から はなれるほど こく なる 色（つけねでは 線や かげを 出さない）
    const fade = (rgb, a, r0 = 8, r1 = 17) => rgrad(ctx, K[0], K[1], r1, [`rgba(${rgb},0)`, `rgba(${rgb},${a})`], K[0], K[1], r0);
    const W = [10.4, 9.8, 8.6, 7.2, 5.8, 4.5, 3.4, 2.5, 1.8, 1.2, 0.7];
    const M = 56;
    // うでの 芯（ゆるい 星形。左右で すこし ちがう まがり方）
    const defs = [
      curl([[-5, -6], [-18, -10], [-32, -15], [-46, -16], [-58, -12], [-66, -6]], 4, -1),
      curl([[5, -6], [18, -11], [32, -14], [46, -13], [57, -8], [63, -1]], 4, 1),
      curl([[-6, -2], [-20, 2], [-35, 4], [-50, 8], [-62, 16], [-68, 26]], 4, -1),
      curl([[6, -2], [20, 1], [36, 4], [52, 10], [63, 18], [67, 28]], 4, 1),
      curl([[-5, 1], [-14, 12], [-24, 24], [-36, 34], [-44, 44], [-44, 53]], 3.8, -1),
      curl([[5, 1], [15, 12], [26, 22], [38, 31], [48, 40], [50, 50]], 3.8, 1),
      curl([[-2, 2], [-6, 16], [-10, 30], [-12, 42], [-8, 52]], 3.6, 1),
      curl([[2, 2], [7, 15], [12, 28], [14, 40], [20, 49]], 3.6, -1),
    ];
    const arms = defs.map((sp) => snake(sp, W, M));
    // うでの つけねを つなぐ みじかい まく
    const ring = [0, 2, 4, 6, 7, 5, 3, 1].map((k) => arms[k]);
    const web = [];
    ring.forEach((A, n) => {
      web.push(A.c[11]);
      if (n < ring.length - 1) web.push([(A.c[7][0] + ring[n + 1].c[7][0]) / 2, (A.c[7][1] + ring[n + 1].c[7][1]) / 2]);
    });
    web.push([K[0], K[1] - 6]);
    // 胴（ふくろ）と あたま: 胴は まるく なめらか、あたまの 左右に 目の もりあがり
    const bodyHalf = [[0, -48.6], [7.6, -47.4], [13, -43], [15.6, -36], [15.6, -28], [13.4, -21.6], [11.2, -18.4], [13.6, -14.6], [14.2, -10], [12, -5.6], [7, -2.4], [0, -1.4]];
    const body = sym(bodyHalf);
    // ① そとの りんかくを 先に ぜんぶ 引く（ぬりが うちがわの 線を かくし、つなぎめが 出ない）
    for (const pts of [web, ...arms.map((A) => A.outline), body]) shape(ctx, pts, null, edge, 0.8);
    // ② まく → うで → 胴と あたま（ぜんぶ 同じ はだの ぬり）
    shape(ctx, web, skin, null);
    within(ctx, web, () => {
      ctx.fillStyle = rgrad(ctx, 0, 6, 26, ['rgba(120,84,20,0.1)', 'rgba(120,84,20,0.3)']);
      ctx.fillRect(-40, -20, 80, 60);
    });
    const rnd = seeded(6701);
    // 青い わ（ひらたい 色の わ。光の 点や かげは つけない＝シールや ボタンに 見えた ため）。
    // r = そとの はんけい（うでの はばの 0.28〜0.35 ＝ 直径で 55〜70%）、ov = たての つぶれ、rot = むき。
    // わの 下に こい ちゃいろの まだら、わの ふちは こい 色で ほそく くぎり、まんなかは うでの 色の まま（ちゃいろの しみ）
    const blueRing = (x, y, r, ov = 1, rot = 0) => {
      oval(ctx, x, y, r * 1.3, r * 1.3 * ov, 'rgba(120,76,18,0.3)', null, 0, rot);
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.76, r * 0.76 * ov, rot, 0, PI * 2);
      ctx.strokeStyle = 'rgba(24,44,96,0.6)';
      ctx.lineWidth = r * 0.5;
      ctx.stroke();
      ctx.strokeStyle = '#2e8ef4';
      ctx.lineWidth = r * 0.36;
      ctx.stroke();
      oval(ctx, x, y, r * 0.4, r * 0.4 * ov, 'rgba(126,84,22,0.32)', null, 0, rot);
    };
    // まくの 上の わ: まくの 形の 中で、ふちから はんけい より 内に ある ものだけ（うでの あいだの すきまに うかせない）
    for (const [x, y, r] of [[-17, 4, 2.2], [17, 5, 2.2], [-11, 14, 2], [11, 14, 2], [-20, -2, 1.8], [21, -1, 1.8], [0, 12, 1.8], [-5, 20, 1.6], [6, 21, 1.6]]) {
      if (inPoly(web, x, y) && edgeDist(web, x, y) > r * 1.4) blueRing(x, y, r, 0.85 + rnd() * 0.2, rnd() * PI);
    }
    arms.forEach((A) => {
      shape(ctx, A.outline, skin, null);
      within(ctx, A.outline, () => {
        // こい ちゃいろの まだら（ふぞろい）
        for (let k = 0; k < 9; k++) {
          const i = 4 + Math.floor(rnd() * (M - 16));
          const w = A.wAt(i / (M - 1));
          oval(ctx, A.c[i][0] + (rnd() - 0.5) * w * 0.6, A.c[i][1] + (rnd() - 0.5) * w * 0.6, w * (0.3 + rnd() * 0.3), w * (0.2 + rnd() * 0.2), 'rgba(120,80,20,0.28)', null, 0, rnd() * PI);
        }
        // まるみ: 両ふちを くらく（つけねでは 出さない）、光の がわに てり
        stroke(ctx, A.down, fade('110,70,14', 0.45), 1.8);
        stroke(ctx, A.up, fade('110,70,14', 0.3), 1.4);
        const hi = A.c.map(([x, y], i) => [x - 0.2 * A.wAt(i / (M - 1)), y - 0.25 * A.wAt(i / (M - 1))]);
        stroke(ctx, hi.slice(4, M - 10), fade('255,246,214', 0.35), 1);
      });
      // うでの 青い わ（つけね → 先。だんだん 小さく）。太い つけねでは 2れつに ずらし、先は 1れつ。
      // 大きさ・間かく・まるさを ふぞろいに し、ときどき となりの わと かさなって つながる（スタンプの れつに しない）。
      // わの 中心は うでの ふちから はんけい より 内がわ（うでから はみださない）
      const ds = Math.hypot(A.c[1][0] - A.c[0][0], A.c[1][1] - A.c[0][1]) || 1;
      let i = 9 + rnd() * 2;
      let row = rnd() < 0.5 ? 1 : -1;
      within(ctx, A.outline, () => {
        while (i < M * 0.8) {
          const w = A.wAt(i / (M - 1));
          const two = w > 6.6;
          const r = w * (two ? 0.2 : 0.29) * (0.86 + rnd() * 0.26);
          const p = A.c[Math.round(i)];
          const q = A.c[Math.min(M - 1, Math.round(i) + 1)];
          const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
          const nx = -(q[1] - p[1]) / len;
          const ny = (q[0] - p[0]) / len;
          const room = w / 2 - r * 1.05;
          const off = Math.max(-room, Math.min(room, (two ? row * w * 0.21 : 0) + (rnd() - 0.5) * w * 0.16));
          blueRing(p[0] + nx * off, p[1] + ny * off, r, 0.78 + rnd() * 0.3, Math.atan2(q[1] - p[1], q[0] - p[0]) + (rnd() - 0.5) * 0.6);
          row = -row;
          // 2れつの ところは つぎの わを ななめ前に（ずらして ならべる）。1れつの ところは わ 1つぶん（ときどき かさなる）
          i += (r * (two ? 1.15 + rnd() * 0.7 : 1.75 + rnd() * 0.85)) / ds;
        }
      });
      stroke(ctx, [...A.up, A.outline[M + 1], ...A.down.slice().reverse()], fade('74,50,8', 1), 0.45);
    });
    // 胴と あたま
    shape(ctx, body, skin, null);
    within(ctx, body, () => {
      // こい ちゃいろの まだら（地の 色）
      for (let k = 0; k < 16; k++) oval(ctx, -13 + rnd() * 26, -46 + rnd() * 42, 1.6 + rnd() * 3, 1.2 + rnd() * 2, 'rgba(120,80,20,0.22)', null, 0, rnd() * PI);
      // まるみ（ふちへ くらく、左上に つや）
      for (const [w, a] of [[9, 0.08], [5, 0.1], [2.4, 0.12]]) stroke(ctx, bodyHalf.concat(sym(bodyHalf).slice(bodyHalf.length)), `rgba(110,70,14,${a})`, w);
      // 胴の 青い すじ（くねくね、ところどころ 枝分かれ。ふちは こい 色で くぎる）
      const lines = [
        [[-3, -46.4], [-6, -42], [-3.6, -37.6], [-7, -33], [-5, -27.6]],
        [[4, -46], [8.4, -42.6], [6, -38], [9.6, -33.6], [7.6, -28]],
        [[-10.4, -42], [-13.4, -37.4], [-11, -33]],
        [[12.4, -40], [13.6, -34.6], [11.6, -29.4], [13, -24]],
        [[-0.6, -38], [1.6, -33.4], [-1, -29], [1.4, -23.6]],
        [[-7, -33], [-10.6, -29.4], [-9.4, -24.6], [-12.6, -22.6]],
        [[9.6, -33.6], [5.6, -31], [4.6, -26]],
        [[-13.4, -37.4], [-14.8, -31]],
        [[1.6, -33.4], [5, -36.6]],
        [[-3.6, -37.6], [0, -41.6]],
      ];
      // あたまの すじ（目の まわりを まわる）
      const head = [
        [[-6, -16], [-3, -13.6], [-4.4, -9.4], [-2, -6]],
        [[6.6, -16.4], [3.6, -13], [5, -9], [2.4, -5.4]],
        [[-11, -19.6], [-14.6, -16.4], [-15, -11], [-11.6, -6.6]],
        [[11.2, -19.6], [14.6, -16], [14.8, -11], [11.4, -6.6]],
      ];
      // ところどころ となりの すじと つながる みじかい つなぎ
      const links = [
        [[-5, -27.6], [-2.4, -25.6], [1.4, -23.6]],
        [[7.6, -28], [10.6, -25.4], [13, -24]],
        [[-11, -33], [-9.4, -35.4], [-6, -42]],
      ];
      const all = [...lines, ...links, ...head];
      // すじの 下の こい ちゃいろの まだら（青い すじは ちゃいろの 地の 上に 出る）
      // （すじに そった 帯に すると かげの ふちどりに 見えたので、すじの 点の まわりに 大きさ ふぞろいの しみを おく）
      for (const l of all) for (const [x, y] of l) oval(ctx, x + (rnd() - 0.5) * 2, y + (rnd() - 0.5) * 2, 2 + rnd() * 2.2, 1.6 + rnd() * 1.6, 'rgba(120,76,18,0.2)', null, 0, rnd() * PI);
      // すじは 前より ほそく（前の 6わり）、ふちは こい 色で うすく くぎる。光の すじは つけない（ぷっくりした ひもに 見えた ため）
      for (const l of all) stroke(ctx, l, 'rgba(24,44,96,0.62)', 1.7);
      for (const l of all) stroke(ctx, l, '#2e8ef4', 1.1);
      gloss(ctx, body, -5, -40, 12, 0.32);
    });
    shape(ctx, body, null, edge, 0.5);
    // 目（あたまの 左右の もりあがり。ひとみは よこに ながい）
    for (const sd of [1, -1]) {
      const x = sd * 10.6;
      const y = -13;
      oval(ctx, x, y, 3, 2.4, '#d8b860', 'rgba(70,46,8,0.85)', 0.4);
      stroke(ctx, [[x - 1.6, y + 0.1], [x + 1.6, y + 0.1]], '#14100a', 1.2, false);
      disc(ctx, x - 1, y - 0.9, 0.4, 'rgba(255,255,255,0.85)');
      stroke(ctx, [[x - 3.4, y - 1.4], [x, y - 3.2], [x + 3.4, y - 1.4]], 'rgba(90,60,12,0.55)', 0.4);
    }
  },
};

// アサリ（左の から を よこから。前＝左）: すなに すこし うもれて、からの うしろの すきまから 水管を のばす すがた。
// 比率: からの 長さ 112・高さ 80（1.4：1 の よこながの たまご形）。殻頂（からの 先の とがり）は 上の 前寄り（前から 37%）。
//   前は みじかく まるく、うしろは 長く すこし 四角っぽい。水管は からの 長さの 1/3（38）で、水平から 15° ほど 上へ
// - からの 表面は つやの ない こまかい 布目: 殻頂から ひろがる たての すじ（放射肋）と、ふちに そった よこの すじ（成長線）が まじわる。
//   布目は うすく（こいと 方眼紙や あみに 見えた）、成長線は 間かくも こさも ふぞろいで ふちほど つよく、放射肋は 殻頂ほど ほそい
// - 色は はいいろがかった ベージュの 地に、こげちゃの もようを 1つだけ（山形の ジグザグ ＋ 殻頂から ひろがる こい おび 2〜3本）。
//   1こずつ ちがう もようなので、きちんと そろった もように しない
// - 水管: うすい クリーム色で すきとおる 2本が よこに くっついた ひとつの やわらかい ふくろ（まんなかに うすい みぞ）。先だけ 分かれて あなが 2つ。
//   下の 入水管が すこし 太く、先に 小さな 触手の ふさ。先は すこし ちゃいろの てん。
//   （かたい 2本の つつを ななめ上に 立てると、ホースや カタツムリの 目の つのに 見えた（見なおし）ので、ひらたく やわらかく）
// - からの 下の ふち（腹がわ）は まるく 見せ、いちばん 下だけ すなに すこし しずめる（平らに 切ると おにぎりや 山に 見えた）。
//   （前の 下から のぞく しろい あしも ためしたが、からの 下に はさまった 棒に 見えたので 描かない）
// - ハマグリ（つやつや・殻頂が まんなか・三角っぽい）や ホタテ（おうぎ形で 耳と 太い すじ）と ちがう ところを はっきり
const manilaclam = {
  group: 'bivalve', level: 2, similar: ['shell', 'turban'],
  box: [-72, -45, 90, 40],
  draw(ctx) {
    const edge = '#4a3a2a';
    const U = [-21, -43]; // 殻頂
    const valve = [[-21, -43.6, 1], [-10, -41.4], [6, -37.6], [22, -32], [36, -24.4], [46, -14.6], [50.4, -4], [50.2, 6.6], [46, 16.4], [36, 25.6], [20, 32.6], [0, 36.4], [-20, 35.8], [-38, 30.6], [-52, 21.6], [-60.4, 10], [-62.6, -2], [-59, -14], [-51, -24.4], [-42, -32], [-33, -38], [-26, -41.6]];
    // ---- 水管（からの うしろの すきまから。からより 先に 描いて、つけねは からの うしろに かくれる）----
    // P(t, v): t = つけね 0 → 先 1（長さ 40）、v = 芯からの よこの ずれ（＋ が 下）。ほんの すこし 上へ そる
    const dir = [Math.cos(-0.26), Math.sin(-0.26)];
    const nrm = [-dir[1], dir[0]];
    const P = (t, v) => {
      const vv = v - Math.sin(t * PI) * 1.2;
      return [40 + dir[0] * 44 * t + nrm[0] * vv, 2 + dir[1] * 44 * t + nrm[1] * vv];
    };
    // 先の 2わり だけで 2本に 分かれる
    const split = (t) => Math.max(0, (t - 0.8) / 0.2) ** 2;
    const tube = (v0, dv, w0, w1) => {
      const ts = [0, 0.2, 0.4, 0.6, 0.75, 0.88, 1];
      return snake(ts.map((t) => P(t, v0 + dv * split(t))), ts.map((t) => w0 + (w1 - w0) * t), 40);
    };
    const up = tube(-3.4, -1.9, 8.4, 7.2); // 出水管（上・すこし ほそい）
    const low = tube(3.6, 2.1, 9.4, 8.2); // 入水管（下・すこし 太い。先に 触手）
    // そとの りんかくを 先に 引き、あとで 同じ ぬりで 2本を ぬる（くっついた ところに 線が 出ない）
    const sipFill = lgrad(ctx, ...P(0.5, -9), ...P(0.5, 10), ['#fdf8ea', '#f3e6cc', '#dcc6a0']);
    for (const S of [up, low]) shape(ctx, S.outline, null, 'rgba(162,130,94,0.85)', 0.8);
    for (const S of [up, low]) shape(ctx, S.outline, sipFill, null);
    for (const S of [up, low]) {
      within(ctx, S.outline, () => {
        // すきとおった なかみ（ふくろ ぜんたいに かかる たての うすい すじ。1本ずつの つつに 見せない）と、先の うすい ちゃいろの てん
        for (const [v, al] of [[-5.2, 0.08], [-1.8, 0.06], [4.4, 0.08]]) stroke(ctx, [0.05, 0.3, 0.55, 0.8].map((t) => P(t, v)), `rgba(196,160,118,${al})`, 1.4);
        const rs = seeded(S === up ? 6811 : 6812);
        ctx.beginPath();
        for (let k = 0; k < 9; k++) {
          const t = 0.84 + rs() * 0.16;
          const [x, y] = P(t, (S === up ? -3.4 - 1.9 * split(t) : 3.6 + 2.1 * split(t)) + (rs() - 0.5) * 5);
          const r = 0.2 + rs() * 0.25;
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, PI * 2);
        }
        ctx.fillStyle = 'rgba(150,100,60,0.4)';
        ctx.fill();
      });
    }
    // まるみ（上の ふちに 光、下の ふちに かげ。2本 あわせて ひとつの ふくろ）と、まんなかの うすい みぞ（先の 分かれめまで）
    within(ctx, low.outline, () => stroke(ctx, low.down.slice(2, 37), 'rgba(150,112,72,0.3)', 2.6));
    within(ctx, up.outline, () => stroke(ctx, up.up.slice(3, 33).map(([x, y]) => [x + nrm[0] * 1.4, y + nrm[1] * 1.4]), 'rgba(255,255,250,0.7)', 1.2));
    const groove = [0.06, 0.3, 0.55, 0.78, 0.9].map((t) => P(t, 0.15 + split(t) * 0.1));
    stroke(ctx, groove, 'rgba(160,124,86,0.2)', 0.5);
    stroke(ctx, groove.map(([x, y]) => [x - nrm[0] * 0.7, y - nrm[1] * 0.7]), 'rgba(255,252,240,0.3)', 0.5);
    // 先の あな（だ円）と、入水管の まわりの 小さな 触手
    const ang = Math.atan2(dir[1], dir[0]);
    const mouth = (S, ry, tent) => {
      const c = S.c[39];
      const [mx, my] = [c[0] - dir[0] * 0.4, c[1] - dir[1] * 0.4];
      if (tent) {
        ctx.beginPath();
        const tipsT = [];
        for (let k = 0; k < 22; k++) {
          const t = (k / 22) * PI * 2;
          const ex = mx + dir[0] * Math.cos(t) * 1.1 + nrm[0] * Math.sin(t) * ry;
          const ey = my + dir[1] * Math.cos(t) * 1.1 + nrm[1] * Math.sin(t) * ry;
          const a = ang + Math.sin(t) * 1.1;
          const l = 1 + ((k * 7) % 5) * 0.22;
          ctx.moveTo(ex, ey);
          ctx.lineTo(ex + Math.cos(a) * l, ey + Math.sin(a) * l);
          tipsT.push([ex + Math.cos(a) * l, ey + Math.sin(a) * l]);
        }
        ctx.strokeStyle = 'rgba(236,220,188,0.95)';
        ctx.lineWidth = 0.6;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.beginPath();
        for (const [x, y] of tipsT) { ctx.moveTo(x + 0.3, y); ctx.arc(x, y, 0.3, 0, PI * 2); }
        ctx.fillStyle = 'rgba(160,110,64,0.55)';
        ctx.fill();
      }
      oval(ctx, mx, my, 1.2, ry, 'rgba(118,84,56,0.75)', 'rgba(206,170,128,0.9)', 0.45, ang);
    };
    mouth(up, 2.3, false);
    mouth(low, 3, true);

    // ---- から（左の から）。殻頂の うしろに 靱帯（こい ちゃいろの 帯）----
    shape(ctx, [[-20, -43], [-8, -41.6], [6, -38.4], [14, -35.6], [7, -36.8], [-6, -39.6]], '#3e2a1a', edge, 0.4);
    shape(ctx, valve, rgrad(ctx, -30, -22, 90, ['#e2d8c2', '#cbbfa4', '#ac9f86', '#8a7e68']), edge, 0.7);
    // 殻頂から ふちへ むかう 点（u = 0 殻頂 → 1 ふち）
    const R = resample([...valve.slice(1), valve[1]], 72);
    const at = (k, u) => {
      const kk = ((k % 71) + 71) % 71;
      const i = Math.floor(kk);
      const f = kk - i;
      const a = R[i];
      const b = R[(i + 1) % 71];
      const x = a[0] + (b[0] - a[0]) * f;
      const y = a[1] + (b[1] - a[1]) * f;
      return [U[0] + (x - U[0]) * u, U[1] + (y - U[1]) * u];
    };
    within(ctx, valve, () => {
      // こげちゃの もよう（1つだけ）: 殻頂から ひろがる こい おび 3本（はばも こさも ちがう）
      for (const [k0, k1, al] of [[22, 26.6, 0.42], [33, 35.4, 0.36], [49, 51.6, 0.3]]) {
        const band = [U];
        for (let u = 0.15; u <= 1.02; u += 0.1) band.push(at(k0 + Math.sin(u * 9) * 0.6, u));
        for (let u = 1.02; u >= 0.15; u -= 0.1) band.push(at(k1 + Math.sin(u * 7) * 0.5, u));
        shape(ctx, band, `rgba(70,44,26,${al})`, null);
      }
      // 山形の ジグザグ（ほそい 線。成長線に そって、とちゅうで とぎれる。山の 高さも 間かくも ふぞろい）と、小さな まだら
      const rnd = seeded(6801);
      for (const [u0, k0, k1, amp, w0] of [[0.36, 12, 34, 0.04, 0.05], [0.5, 6, 30, 0.035, 0.04], [0.52, 36, 58, 0.04, 0.045], [0.66, 10, 26, 0.03, 0.035], [0.68, 40, 66, 0.035, 0.05], [0.82, 22, 48, 0.03, 0.04]]) {
        const top = [];
        const bot = [];
        let flip = 1;
        for (let k = k0; k <= k1; k += 1.1 + rnd() * 1.1) {
          const u = u0 + flip * amp * (0.6 + rnd() * 0.7);
          flip = -flip;
          const w = w0 * (0.6 + rnd() * 0.7);
          top.push(at(k, u));
          bot.push(at(k, u + w));
        }
        shape(ctx, [...top.map((p) => [...p, 1]), ...bot.reverse().map((p) => [...p, 1])], `rgba(96,60,32,${0.38 + rnd() * 0.2})`, null);
      }
      for (let i = 0; i < 14; i++) {
        const [x, y] = at(4 + rnd() * 62, 0.3 + rnd() * 0.65);
        oval(ctx, x, y, 1 + rnd() * 2, 0.6 + rnd() * 1.2, 'rgba(70,44,26,0.4)', null, 0, rnd() * PI);
      }
      // 成長の おび（あかるさの ちがう よこの おび。成長が とまった あと）
      for (const [u, al] of [[0.5, 0.1], [0.66, 0.08], [0.84, 0.12], [0.93, 0.09]]) {
        const ring = [];
        for (let k = 0; k < 71; k += 2) ring.push(at(k, u));
        shape(ctx, ring, null, `rgba(90,70,50,${al})`, 2.4);
      }
      // 布目（もようの 上で あかるさを すこし かえる だけの うすい すじ）:
      // たての すじ（放射肋）は 殻頂の 近くほど ほそく うすい（2つに 分けて 描く）
      const radial = (u0, u1, al, w) => {
        ctx.beginPath();
        for (let k = 0; k < 71; k += 0.9) {
          const [x0, y0] = at(k, u0);
          const [x1, y1] = at(k, u1);
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
        }
        ctx.strokeStyle = `rgba(70,56,40,${al})`;
        ctx.lineWidth = w;
        ctx.stroke();
      };
      radial(0.12, 0.55, 0.06, 0.26);
      radial(0.55, 1.02, 0.1, 0.36);
      // よこの すじ（成長線）: 間かくも こさも ふぞろい。ふちに ちかい ほど こく、間かくが つまる（こさごとに 3つの パス）
      const lines = [[], [], []];
      let u = 0.2;
      while (u < 1.02) {
        lines[u < 0.62 ? 0 : u < 0.86 ? 1 : 2].push(u);
        u += (u > 0.8 ? 0.016 : 0.024) + rnd() * 0.02;
      }
      [0.06, 0.1, 0.15].forEach((al, j) => {
        ctx.beginPath();
        for (const uu of lines[j]) {
          for (let k = 0; k <= 71; k += 1) {
            const [x, y] = at(k, uu);
            if (k === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = `rgba(70,56,40,${al})`;
        ctx.lineWidth = 0.4;
        ctx.stroke();
      });
      // すじの もりあがりの 光（左上から。ごく うすく）
      ctx.beginPath();
      for (let k = 0.45; k < 71; k += 1.8) {
        const [x0, y0] = at(k, 0.5);
        const [x1, y1] = at(k, 1);
        ctx.moveTo(x0 - 0.3, y0 - 0.3);
        ctx.lineTo(x1 - 0.3, y1 - 0.3);
      }
      ctx.strokeStyle = 'rgba(255,250,236,0.08)';
      ctx.lineWidth = 0.4;
      ctx.stroke();
      // 殻頂の あたりは すりへって あかるい（すこし むらさきがかる）
      ctx.fillStyle = rgrad(ctx, U[0] + 1, U[1] + 6, 14, ['rgba(236,224,230,0.6)', 'rgba(220,210,220,0)']);
      ctx.fillRect(U[0] - 16, U[1] - 4, 32, 24);
      // まえの くぼみ（小月面）の かげ
      stroke(ctx, [[-27, -40], [-34, -35.4], [-40, -29.6]], 'rgba(70,50,30,0.3)', 2);
    });
    volume(ctx, valve, { dark: 0.16, wide: 5, light: 0.04 });
    shape(ctx, valve, null, edge, 0.7);
    // うしろの すきま（水管の 出る ところ）の かげ
    stroke(ctx, [[47.6, -10], [50.6, -2], [50.4, 6], [47.6, 12]], 'rgba(60,40,24,0.5)', 1.2);
    // 腹がわの ふちの あつみ（まるい ふちに そった うすい 光）
    stroke(ctx, [[-56, 15], [-46, 26.4], [-30, 33.4], [-10, 35.8]], 'rgba(255,248,232,0.28)', 0.8);

    // ---- すな（うすく ひくい 帯。からの いちばん 下だけ すこし うめ、ふちの 前後に すこし もりあがる）----
    const top = [[-72, 37.6], [-64, 36.4], [-50, 35.6], [-36, 34.6], [-26, 33.8], [-10, 34.2], [8, 34.6], [20, 33.6], [30, 34.4], [46, 35.4], [60, 36.2], [70, 37.6]];
    const sand = [...top, [70, 39.4], [40, 39.8], [0, 40], [-40, 39.8], [-72, 39.4]];
    shape(ctx, sand, vgrad(ctx, 33, 40, ['#eadcbc', '#d8c49c', '#c4ac84']), null);
    within(ctx, sand, () => {
      // からの 右下に おちる かげ（光は 左上）
      ctx.fillStyle = rgrad(ctx, 16, 35, 30, ['rgba(110,86,52,0.35)', 'rgba(110,86,52,0)']);
      ctx.fillRect(-20, 32, 70, 9);
      sprinkle(ctx, sand, 140, 0.35, 'rgba(120,96,60,0.5)', 6802);
      sprinkle(ctx, sand, 90, 0.3, 'rgba(255,250,236,0.7)', 6803);
      stroke(ctx, top, 'rgba(255,248,230,0.6)', 0.9);
    });
    stroke(ctx, top, 'rgba(150,120,80,0.55)', 0.5);
  },
};

// アオウミウシ（ななめ上から 見た すがた・あたまが 左。はって いる ところ）: せなかの もようと、立って いる 触角・えらが ぜんぶ 見える 角度。
// 比率: 長さ 160・はば 44（実物は 長さが はばの 3〜4ばい。上から 45° で 見るので せなかの はばは 0.7ばいに ちぢんで 見える）。
// - あざやかな あお（るり色）の からだ。せなか（外とう膜）の ふちに ほそい きいろの ふち（ところどころ ゆらぐ）、
//   せなかの まんなかに きいろい すじ 1本（触角の あいだから えらの 前まで）、その 左右に きいろの みじかい すじ・てんが ならぶ（ふぞろい）
// - 触角 2本: あたまの 上に 立つ こん棒の 形の オレンジ（ひだが ある）。じくは すきとおった あお
// - えら: せなかの うしろに 花の ように まるく ならぶ 羽の ような えら（8本ほど）。しろくて ふちが オレンジ
// - からだの 下の あし（腹足）の うしろの とがった 先が せなかの うしろから すこし 出る。ぬれた つや
// アメフラシ（大きくて ちゃいろ・ウサギの 耳の ような 触角）や クリオネ（すきとおって およぐ）と ちがう
const nudibranch = {
  group: 'seaslug', level: 2, similar: ['seahare', 'clione', 'seacucumber'],
  box: [-80, -40, 86, 22],
  draw(ctx) {
    const edge = '#0e2466';
    const yellow = '#f4cc24';
    const orange = '#ee8418';
    const rnd = seeded(6901);
    // あし（からだの 下。うしろは とがって せなかの うしろから 出る）と からだの よこ（せなかの ふちの 下の かげ）
    const side = [[-70, 0], [-72, 6], [-67, 11.6], [-52, 15], [-20, 16.6], [10, 17], [40, 16.2], [62, 14.6], [76, 12.4], [86, 10.6, 1], [72, 6.6], [60, 4]];
    shape(ctx, side, lgrad(ctx, 0, 2, 0, 17, ['#1a40a8', '#2a58c8', '#4a7ad8']), edge, 0.6);
    within(ctx, side, () => {
      // あしの ふち（すこし 明るく、うすい きいろ）と、ぬれた 光
      stroke(ctx, [[-64, 12.6], [-46, 15], [-20, 16.2], [10, 16.6], [40, 15.8], [62, 14.2], [80, 11.4]], 'rgba(244,204,36,0.55)', 1);
      stroke(ctx, [[-58, 11.6], [-30, 13.4], [10, 13.8], [46, 13], [72, 10.6]], 'rgba(200,225,255,0.3)', 1);
    });
    // 口の 触手（あたまの 下の 前に 小さく）
    shape(ctx, [[-70, 4], [-77, 7.6], [-79, 10.4, 1], [-74, 10], [-68, 8]], '#2a5cd8', edge, 0.4);
    // せなか（外とう膜）: 上から ななめに 見た 長い だ円。ふちは ゆるく なみうつ。うしろへ すこし ほそい
    const mantle = [];
    const N = 72;
    for (let k = 0; k < N; k++) {
      const a = (k / N) * PI * 2;
      const taper = 1 - Math.max(0, Math.cos(a)) * 0.2;
      const wave = 1 + Math.sin(a * 13 + 0.6) * 0.02 + Math.sin(a * 19) * 0.012;
      mantle.push([-3 + Math.cos(a) * 72 * wave, -9 + Math.sin(a) * 16 * taper * wave]);
    }
    shape(ctx, mantle, lgrad(ctx, -40, -22, 20, 8, ['#5a98f6', '#3068e0', '#2050c4', '#183c9c']), edge, 0.7);
    within(ctx, mantle, () => {
      // まるみ: まんなかの すじの ところが 高く あかるい、手前の ふちは かげ
      ctx.fillStyle = vgrad(ctx, -25, 7, ['rgba(0,10,60,0.3)', 'rgba(160,205,255,0.3)', 'rgba(140,190,255,0.12)', 'rgba(4,14,60,0.2)', 'rgba(4,14,60,0.5)']);
      ctx.fillRect(-80, -26, 160, 34);
      ctx.fillStyle = vgrad(ctx, -25, 7, ['rgba(0,0,0,0)', 'rgba(0,0,0,0)']);
      // 前と うしろの はしも まるく くらく（だ円の どこでも ドームに 見える ように）
      shape(ctx, mantle, null, 'rgba(6,20,80,0.18)', 9);
      // ふちの きいろ（ほそく、ところどころ 太さが ゆらぐ）
      shape(ctx, mantle, null, yellow, 2.2);
      for (let k = 0; k < N; k += 2 + Math.floor(rnd() * 4)) {
        const [x, y] = mantle[k];
        const [x2, y2] = mantle[(k + 1) % N];
        oval(ctx, x, y, 1.2 + rnd() * 1.8, 0.8 + rnd() * 0.5, yellow, null, 0, Math.atan2(y2 - y, x2 - x));
      }
      shape(ctx, mantle.map(([x, y]) => [-3 + (x + 3) * 0.975, -9 + (y + 9) * 0.86]), null, 'rgba(10,30,110,0.32)', 1.1);
      // まんなかの きいろい すじ（触角の あいだ → えらの 前。すこし ゆれて、ところどころ 太さが かわる）
      const mid = [[-60, -9.6], [-46, -9], [-30, -9.8], [-14, -9.2], [2, -9.8], [18, -9.2], [32, -9.6], [40, -9.4]];
      stroke(ctx, mid, 'rgba(10,30,110,0.35)', 3);
      stroke(ctx, mid, yellow, 1.8);
      for (const x of [-38, -6, 22]) oval(ctx, x, -9.5, 3.2, 1.3, yellow);
      // 左右の きいろの すじと てん（手前がわ と むこうがわ。長さも 間かくも ふぞろい）
      for (const [y0, sc, seed] of [[-0.6, 1, 6902], [-17.6, 0.75, 6903]]) {
        const r2 = seeded(seed);
        let x = -54 + r2() * 6;
        while (x < 36) {
          const kind = r2();
          const y = y0 + (r2() - 0.5) * 2.6 * sc;
          if (kind < 0.3) {
            disc(ctx, x, y, (0.8 + r2() * 0.7) * sc, yellow);
            x += 4 + r2() * 7;
          } else {
            const len = (3 + r2() * 9) * sc;
            const pts = [[x, y], [x + len * 0.5, y + (r2() - 0.5) * 1.6 * sc], [x + len, y + (r2() - 0.5) * 1.4 * sc]];
            stroke(ctx, pts, 'rgba(10,30,110,0.28)', 2.6 * sc);
            stroke(ctx, pts, yellow, (1.3 + r2() * 0.6) * sc);
            x += len + 3 + r2() * 9;
          }
        }
      }
      // ぬれた つや（左上から）
      stroke(ctx, [[-66, -13], [-46, -14.6], [-20, -15.2], [6, -14.8], [28, -13.4]], 'rgba(255,255,255,0.22)', 2.6);
      stroke(ctx, [[-58, -13.6], [-42, -14.6], [-24, -15]], 'rgba(255,255,255,0.5)', 0.8);
      for (const [x, y] of [[-48, -4], [-12, -3], [16, -4], [-28, -14]]) oval(ctx, x, y, 2.6, 0.7, 'rgba(255,255,255,0.3)');
    });
    // 触角（むこうの 1本 → 手前の 1本）: みじかい すきとおった あおい じく と、ひだの ある オレンジの こん棒（すこし うしろへ たおれる）
    const rhino = (bx, by, h, s) => {
      const lean = 0.28;
      const P = (t, v) => [bx + h * lean * t + v, by - h * t];
      shape(ctx, [P(0, -2.4 * s), P(0.36, -1.7 * s), P(0.36, 1.7 * s), P(0, 2.4 * s)], 'rgba(120,170,245,0.95)', edge, 0.4);
      const L = [];
      const R = [];
      for (let k = 0; k <= 10; k++) {
        const t = 0.3 + (k / 10) * 0.7;
        const w = (1.8 + 2 * Math.sin(((k / 10) * 0.85 + 0.1) * PI)) * s;
        L.push(P(t, -w));
        R.push(P(t, w));
      }
      const club = [...L, P(1.04, 0), ...R.reverse()];
      shape(ctx, club, lgrad(ctx, bx - 4 * s, 0, bx + 4 * s + h * lean, 0, ['#ffb24a', orange, '#c25a08']), '#7a3404', 0.45);
      within(ctx, club, () => {
        // ひだ（ななめの こまかい すじ）
        for (let k = 1; k < 11; k++) {
          const t = 0.34 + (k / 11) * 0.64;
          stroke(ctx, [P(t + 0.02, -5 * s), P(t - 0.03, 0), P(t + 0.02, 5 * s)], 'rgba(120,50,0,0.5)', 0.45);
        }
        stroke(ctx, [P(0.4, -1.6 * s), P(0.9, -1.4 * s)], 'rgba(255,236,190,0.6)', 0.9);
      });
    };
    rhino(-44, -18.4, 19, 0.84);
    rhino(-56, -5, 22, 1);
    // えら（せなかの うしろに まるく 立つ 羽の ような えら 9本）: うしろの 羽 → 前の 羽
    const gx = 42;
    const gy = -9;
    // 羽 1本: しろい じく に こまかい えだが 左右に ならび、えだの 先と ふちが オレンジ（葉っぱの 形に しない）
    const feather = (base, tip, w) => {
      const dx = tip[0] - base[0];
      const dy = tip[1] - base[1];
      const l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l;
      const ny = dx / l;
      const br = [];
      for (let i = 1; i <= 9; i++) {
        const t = i / 10;
        const x = base[0] + dx * t;
        const y = base[1] + dy * t;
        const ww = w * Math.sin(Math.min(1, t * 1.1) * PI * 0.95);
        for (const sd of [1, -1]) br.push([x, y, x + nx * sd * ww + dx * 0.07, y + ny * sd * ww + dy * 0.07]);
      }
      const path = (fn) => { ctx.beginPath(); for (const b of br) fn(b); };
      path(([x, y, x2, y2]) => { ctx.moveTo(x, y); ctx.lineTo(x2, y2); });
      ctx.lineCap = 'round';
      ctx.strokeStyle = orange;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.strokeStyle = '#fbfcff';
      ctx.lineWidth = 0.85;
      ctx.stroke();
      stroke(ctx, [base, tip], orange, 1.9, false);
      stroke(ctx, [base, tip], '#ffffff', 1.1, false);
    };
    const plumes = [];
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * PI * 2 + 0.3;
      const bx = gx + Math.cos(a) * 5.6;
      const by = gy + Math.sin(a) * 2;
      // 外へ ひらいて 上へ のびる（花の ように）。手前の 羽は みじかく 見える
      const front = Math.sin(a) > 0;
      const tip = [gx + Math.cos(a) * 15, gy - (front ? 12 : 17) + Math.sin(a) * 4];
      plumes.push({ base: [bx, by], tip, z: Math.sin(a) });
    }
    plumes.sort((p, q) => p.z - q.z);
    oval(ctx, gx, gy, 7, 2.6, 'rgba(14,40,140,0.95)', 'rgba(244,204,36,0.8)', 0.8);
    for (const p of plumes) feather(p.base, p.tip, 3.4);
  },
};

// ---------- イソギンチャク・サンゴ ----------

// ハタゴイソギンチャク（上から すこし ななめに 見た すがた）: ひらたく 大きく ひろがった 口の 面（口盤）が、
// 波うつ ひだの ある じゅうたんの ように 見える 角度（上下を 0.8ばいに ちぢめた。手前の ふちの 下に みじかい からだ＝体柱が すこし 見える）。
// 比率: 口盤の はば 168。触手は とても みじかく（口盤の はばの 1/40 ほど）、面 ぜんぶに びっしり（ビロードの 毛の ような 見た目。長い ゆびの 形に しない）。
// - ふちは ふかく 波うって ひだに なる（スカートの フリルの ように。ひだの おくは くらく、もりあがりは あかるい）
// - まんなかに 口が 1つ（細長い だ円。まわりに 触手の ない 小さな ところ）
// - 色は ちゃいろ〜みどりがかった ちゃいろ（体の 中の 藻の 色）。触手の 先が ところどころ むらさき。クマノミは 描かない
// - 重く ならない ように、触手は 1本ずつ 描かず、同じ 色の ものを 1つの パスに まとめて 3回で 描く
const seaanemone = {
  group: 'anthozoa', level: 2, similar: ['coral', 'jellyfish', 'urchin'],
  box: [-96, -61, 96, 57],
  draw(ctx) {
    const edge = '#4a3e1a';
    const cx = 0;
    const cy = -2;
    const RX = 84;
    const RY = 50;
    // 口盤の ふち: ふかい ひだ（大小 2つの 波を かさね、ひだごとに すこし ずらす）
    const N = 140;
    const rim = [];
    const fold = [];
    for (let k = 0; k < N; k++) {
      const a = (k / N) * PI * 2;
      const f = Math.sin(a * 9 + 0.4) * 0.07 + Math.sin(a * 16 + 1.1) * 0.035 + Math.sin(a * 5) * 0.03;
      fold.push(f);
      // ひだが 上へ もりあがる ところは 画面で 上へ、下へ さがる ところは 下へ ずれる（ななめから 見た ひだの 高さ）
      rim.push([cx + Math.cos(a) * RX * (1 + f), cy + Math.sin(a) * RY * (1 + f * 0.6) - f * 26]);
    }
    // 体柱（手前の ふちの 下に すこし。きいろっぽい ちゃいろ〜ピンク、たての すじ と いぼ）
    const col = [[-28, 38], [-27, 50], [-20, 55], [0, 56.6], [20, 55], [27, 50], [28, 38]];
    shape(ctx, col, lgrad(ctx, -28, 0, 28, 0, ['#c8a678', '#b48c66', '#8a6648']), edge, 0.6);
    within(ctx, col, () => {
      for (let x = -25; x <= 25; x += 4.2) stroke(ctx, [[x, 42], [x * 1.02, 56]], 'rgba(120,80,50,0.25)', 0.6, false);
      sprinkle(ctx, col, 50, 0.7, 'rgba(250,220,190,0.6)', 7001);
      ctx.fillStyle = vgrad(ctx, 38, 57, ['rgba(50,34,16,0.8)', 'rgba(50,34,16,0.2)']);
      ctx.fillRect(-30, 36, 60, 22);
    });
    // 口盤の 地（ちゃいろ〜みどりがかった ちゃいろ）
    shape(ctx, rim, rgrad(ctx, -24, -24, 110, ['#a6995a', '#8a7c44', '#6a5c30', '#4a4020']), edge, 0.7);
    const rnd = seeded(7002);
    within(ctx, rim, () => {
      // ひだの かげと 光: ふちから 内へ のびる くさび（ひだの おくは くらく、もりあがりは あかるい）
      // （こさを 4だんに まとめて、だんごとに 1つの パスで 描く。1本ずつ 描くと おそい）
      for (const [lo2, hi2, color] of [[-1, -0.07, 'rgba(36,26,8,0.42)'], [-0.07, -0.02, 'rgba(36,26,8,0.22)'], [0.03, 0.07, 'rgba(240,228,170,0.14)'], [0.07, 1, 'rgba(240,228,170,0.26)']]) {
        ctx.beginPath();
        for (let k = 0; k < N; k++) {
          const f = fold[k];
          if (f < lo2 || f >= hi2) continue;
          const a = (k / N) * PI * 2;
          const [x, y] = rim[k];
          ctx.moveTo(x, y);
          ctx.lineTo((x + cx + Math.cos(a) * RX * 0.6) / 2, (y + cy + Math.sin(a) * RY * 0.6) / 2 + 1.4);
          ctx.lineTo(cx + Math.cos(a) * RX * 0.6, cy + Math.sin(a) * RY * 0.6);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 4.4;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      // ひだの おりめ（谷の ところから 内へ）
      for (let k = 1; k < N - 1; k++) {
        if (fold[k] < fold[k - 1] && fold[k] < fold[k + 1] && fold[k] < -0.03) {
          const a = (k / N) * PI * 2;
          const [x, y] = rim[k];
          stroke(ctx, [[x, y], [cx + Math.cos(a) * RX * 0.86, cy + Math.sin(a) * RY * 0.86 + 1.4], [cx + Math.cos(a + 0.04) * RX * 0.72, cy + Math.sin(a + 0.04) * RY * 0.72]], 'rgba(30,20,6,0.5)', 1.6);
        }
      }
      // 口の まわりの 触手の ない ところ（すこし あかるく なめらか）と みぞ
      oval(ctx, cx, cy, 15, 9.6, 'rgba(176,160,100,0.9)');
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * PI * 2;
        stroke(ctx, [[cx + Math.cos(a) * 8, cy + Math.sin(a) * 3.6], [cx + Math.cos(a) * 14, cy + Math.sin(a) * 9]], 'rgba(80,64,30,0.35)', 0.6, false);
      }
      // みじかい 触手（びっしり）: 面に 立つ ので 画面では 上むきの みじかい 線。かげ → 地の 色 → あかるい 先 の 3回
      const tent = [];
      for (let i = 0; i < 2400; i++) {
        const a = rnd() * PI * 2;
        const d = Math.sqrt(rnd()) * 1.1;
        const x = cx + Math.cos(a) * RX * d;
        const y = cy + Math.sin(a) * RY * d - (d > 0.7 ? fold[Math.floor((a / (PI * 2)) * N) % N] * 26 * (d - 0.7) / 0.3 : 0);
        if (((x - cx) / 15) ** 2 + ((y - cy) / 9.6) ** 2 < 1) continue;
        const l = 1.5 + rnd() * 1;
        const lean = (rnd() - 0.5) * 0.8 + ((x - cx) / RX) * 0.5;
        tent.push([x, y, x + lean * l * 0.5, y - l, rnd()]);
      }
      const pass = (color, w, f, dx = 0, dy = 0) => {
        ctx.beginPath();
        for (const [x, y, x2, y2] of tent) {
          ctx.moveTo(x + dx, y + dy);
          ctx.lineTo(x + (x2 - x) * f + dx, y + (y2 - y) * f + dy);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.lineCap = 'butt';
        ctx.stroke();
      };
      pass('rgba(46,36,12,0.45)', 2, 1, 0.5, 0.6);
      pass('#958a4e', 1.5, 1);
      // 先は まるく あかるい（ビロードの 毛の 先の 光）
      ctx.beginPath();
      for (const [, , x2, y2] of tent) {
        ctx.moveTo(x2 + 0.55, y2);
        ctx.arc(x2, y2, 0.55, 0, PI * 2);
      }
      ctx.fillStyle = 'rgba(222,212,150,0.9)';
      ctx.fill();
      // 先が むらさきの 触手（まとまって ところどころ）
      ctx.beginPath();
      for (const [x, y, x2, y2, r] of tent) {
        const patch = Math.sin(x * 0.07 + 1) * Math.cos(y * 0.11) + Math.sin(x * 0.19 + y * 0.13) * 0.3 > 0.5;
        if (patch && r < 0.7) {
          ctx.moveTo(x2 + 0.55, y2);
          ctx.arc(x2, y2, 0.55, 0, PI * 2);
        }
      }
      ctx.fillStyle = 'rgba(146,92,196,0.8)';
      ctx.fill();
      // 光（左上）と、手前の ふちの かげ
      ctx.fillStyle = rgrad(ctx, -30, -30, 60, ['rgba(255,250,220,0.18)', 'rgba(255,250,220,0)']);
      ctx.fillRect(-90, -60, 120, 80);
      shape(ctx, rim, null, 'rgba(40,30,10,0.25)', 5);
    });
    // 口（ほそながい だ円。くちびるが すこし もりあがる）
    oval(ctx, cx, cy, 8.4, 3, '#3a2a14', 'rgba(220,200,150,0.9)', 1.2);
    oval(ctx, cx, cy + 0.4, 6.6, 1.6, '#1a1208');
    stroke(ctx, [[cx - 6, cy - 2.4], [cx, cy - 3.2], [cx + 6, cy - 2.4]], 'rgba(255,246,210,0.6)', 0.6);
  },
};

// サンゴ（スギノキミドリイシ。よこから 見た 1つの むれ＝群体）: 小さな サンゴ礁の 岩の 上に 立つ 枝サンゴ。
// ふとい つつの 形の 枝が 根もとから 何本も 立ち、上へ 外へ くりかえし 二また（ときどき 三また）に 分かれる（シカの つの・スギの 木の ような 形）。
// 比率: むれの はば 124・高さ 96（はば ≒ 高さ）。枝の ふとさ 9→7（先へ すこし ほそく、先は まるい）。
// - 枝の 先は しろっぽく（うすい むらさきがかる）、先の まんなかに ひとつ 大きな つつの あな（軸サンゴ個体。ここから 枝が のびる）
// - 枝の まわりに 小さな つつの ような あな（放射サンゴ個体）が うろこの ように びっしり。上と 外へ むく。ふちでは りんかくから つきでる
// - ひとつの 枝に だけ、ひらいた 小さな ポリプ（12本の みじかい 触手の 花）を いくつか（「どうぶつ」だと わかる ように）
// - 色は ちゃいろ〜クリーム色（体の 中の 藻の 色）。かたい 石の 見た目。魚や ほかの サンゴは 描かない
// - 重く ならない ように、つつの あなは 色ごとに 1つの パスに まとめて 描く
const coral = {
  group: 'anthozoa', level: 2, similar: ['seaanemone', 'crownofthorns'],
  box: [-84, -53, 84, 63],
  draw(ctx) {
    const edge = '#5a3c20';
    const rnd = seeded(7101);
    // 岩（小さな サンゴ礁の かけら）
    const rock = [[-46, 62], [-50, 55], [-42, 48.6], [-26, 45.6], [-8, 47], [8, 45], [26, 46.4], [42, 49], [50, 55.6], [46, 62]];
    fill3d(ctx, rock, ['#c4bcae', '#8e867a', '#5a5248'], '#4a443c', 0.5, [0.3, 0.2]);
    within(ctx, rock, () => {
      sprinkle(ctx, rock, 120, 0.6, 'rgba(60,54,46,0.35)', 7102);
      sprinkle(ctx, rock, 70, 0.5, 'rgba(240,236,226,0.5)', 7103);
      for (const [x, y, r] of [[-30, 53, 2.4], [-8, 56, 1.8], [18, 52, 2.2], [36, 56, 1.6]]) oval(ctx, x, y, r, r * 0.6, 'rgba(50,44,38,0.4)');
    });
    // 枝の 木を 作る（根もと → 先。分かれる 角度・長さは すこしずつ ふぞろい）
    const segs = [];
    const tips = [];
    const grow = (x, y, ang, len, w, depth, tree) => {
      const a = (ang * PI) / 180;
      const x2 = x + Math.sin(a) * len;
      const y2 = y - Math.cos(a) * len;
      segs.push({ a: [x, y], b: [x2, y2], w, w2: w * 0.9, tree, depth });
      if (depth === 0) {
        tips.push({ p: [x2, y2], ang: a, w: w * 0.9, tree });
        return;
      }
      const spread = 13 + rnd() * 11;
      const lean = (ang > 0 ? 2.4 : -2.4) * (0.5 + rnd()) - ang * 0.12;
      grow(x2, y2, ang - spread + lean, len * (0.78 + rnd() * 0.14), w * 0.9, depth - 1, tree);
      grow(x2, y2, ang + spread + lean, len * (0.78 + rnd() * 0.14), w * 0.9, depth - 1, tree);
      if (depth >= 2 && rnd() < 0.3) grow(x2, y2, ang + lean * 0.5, len * 0.6, w * 0.86, depth - 2, tree);
    };
    // 根もとの かたまり（岩の 上に ひろがって はりつく 土台）。3本の 幹は この 中から 立ち上がる（1つの むれ）。
    // 幹の 下の はしを 岩の 前に おくと、ソーセージを 岩に たてかけた ように 見えた（見なおし）ので、
    // ① 土台の りんかくだけ 先に 引き → ② 幹を 描き → ③ 土台を ぬって 幹の 根もとを かくす（幹の ふちは 土台の ふちで おわり、つなぎめの 線が 出ない）。
    // 土台の 上の ふちは 幹の よこで すこし 上がり（すそが ひろがる）、幹の あいだで さがる
    const skirt = [[-37, 50.4], [-33, 46.4], [-27.6, 43.2], [-23.4, 40.4], [-18, 43.4], [-12.6, 40.8], [-8.6, 44.2], [-4.6, 41.4], [0.6, 43.6], [5.8, 41.2], [10, 44.4], [14.4, 41], [19.6, 43.4], [24.8, 39.8], [29, 42.8], [34, 46], [37.6, 50.4], [30, 52.4], [16, 52.6], [0, 53], [-16, 52.6], [-30, 52.4]];
    shape(ctx, skirt, null, edge, 1.1);
    // うしろの 木 → 前の 木（幹の 下の はしは 土台の 中。まるい はしも 土台に かくれる）
    grow(-14, 46.4, -26, 28, 9.6, 3, 0);
    grow(16, 46.4, 24, 29, 9.6, 3, 1);
    grow(1, 46.4, -3, 31, 10.2, 3, 2);
    const light = (pts) => pts.map(([x, y]) => [x - 0.28, y - 0.3]);
    for (let tree = 0; tree < 3; tree++) {
      const S = segs.filter((s) => s.tree === tree);
      const T = tips.filter((t) => t.tree === tree);
      // 枝の つつ: かげ（ふち）→ 地の 色 → 光（左上）。同じ 色を まとめて ぬるので、分かれめに つなぎめが 出ない
      const pass = (color, f, dx, dy) => {
        for (const s of S) {
          ctx.beginPath();
          ctx.moveTo(s.a[0] + dx, s.a[1] + dy);
          ctx.lineTo(s.b[0] + dx, s.b[1] + dy);
          ctx.strokeStyle = color;
          ctx.lineWidth = (s.w + s.w2) * 0.5 * f;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      };
      pass(edge, 1.12, 0, 0);
      pass('#9c7448', 1, 0, 0);
      pass('#b88e5e', 0.72, -0.8, -0.4);
      pass('#d2b080', 0.34, -1.8, -1);
      // 先の しろい ところ（先へ むかって しろく、うすい むらさき）
      for (const t of T) {
        const ux = Math.sin(t.ang);
        const uy = -Math.cos(t.ang);
        const [x, y] = t.p;
        ctx.beginPath();
        ctx.moveTo(x - ux * 10, y - uy * 10);
        ctx.lineTo(x, y);
        ctx.strokeStyle = lgrad(ctx, x - ux * 11, y - uy * 11, x, y, ['rgba(236,222,200,0)', 'rgba(238,228,214,0.7)', 'rgba(244,236,232,0.95)']);
        ctx.lineWidth = t.w * 0.92;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      // 放射サンゴ個体（小さな つつ）: ふちでは りんかくから 上・外へ つきでる 小さな つつ、面の 上では あなの ある 小さな こぶ
      const tubes = [];
      const cups = [];
      for (const s of S) {
        const dx = s.b[0] - s.a[0];
        const dy = s.b[1] - s.a[1];
        const L = Math.hypot(dx, dy) || 1;
        const ux = dx / L;
        const uy = dy / L;
        const nx = -uy;
        const ny = ux;
        const isTip = s.depth === 0;
        for (let d = 2 + rnd() * 2; d < L - (isTip ? 5 : 1); d += 2.6 + rnd() * 1.4) {
          const x = s.a[0] + ux * d;
          const y = s.a[1] + uy * d;
          const w = s.w / 2;
          for (const sd of [-1, 1]) {
            if (rnd() < 0.7) {
              const bx = x + nx * sd * w * 0.8;
              const by = y + ny * sd * w * 0.8;
              const l = 1.3 + rnd() * 0.9;
              tubes.push([bx, by, bx + (nx * sd * 0.6 + ux * 0.8) * l, by + (ny * sd * 0.6 + uy * 0.8) * l]);
            }
          }
          for (let k = 0; k < 2; k++) {
            if (rnd() < 0.85) cups.push([x + nx * (rnd() - 0.5) * w * 1.2 + ux * (rnd() - 0.5) * 1.4, y + ny * (rnd() - 0.5) * w * 1.2 + uy * (rnd() - 0.5) * 1.4]);
          }
        }
      }
      // つつ（ふちから つきでる）
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const [x, y, x2, y2] of tubes) { ctx.moveTo(x, y); ctx.lineTo(x2, y2); }
      ctx.strokeStyle = 'rgba(90,60,32,0.9)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.strokeStyle = '#c8a476';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      for (const [, , x2, y2] of tubes) { ctx.moveTo(x2 + 0.45, y2); ctx.arc(x2, y2, 0.45, 0, PI * 2); }
      ctx.fillStyle = 'rgba(60,38,18,0.85)';
      ctx.fill();
      // 面の 上の こぶ（うろこの ように）: かげ → こぶ → あな
      ctx.beginPath();
      for (const [x, y] of cups) { ctx.moveTo(x + 1.5, y + 0.4); ctx.arc(x + 0.3, y + 0.4, 1.2, 0, PI * 2); }
      ctx.fillStyle = 'rgba(80,52,26,0.45)';
      ctx.fill();
      ctx.beginPath();
      for (const [x, y] of cups) { ctx.moveTo(x + 1.05, y); ctx.arc(x, y, 1.05, 0, PI * 2); }
      ctx.fillStyle = 'rgba(222,196,152,0.9)';
      ctx.fill();
      ctx.beginPath();
      for (const [x, y] of cups) { ctx.moveTo(x + 0.45, y - 0.25); ctx.arc(x, y - 0.25, 0.45, 0, PI * 2); }
      ctx.fillStyle = 'rgba(70,44,20,0.8)';
      ctx.fill();
      // 先の 大きな つつの あな（軸サンゴ個体）
      for (const t of T) {
        const ux = Math.sin(t.ang);
        const uy = -Math.cos(t.ang);
        const [x, y] = [t.p[0] + ux * t.w * 0.32, t.p[1] + uy * t.w * 0.32];
        oval(ctx, x, y, t.w * 0.34, t.w * 0.2, '#f6f2f0', 'rgba(140,110,100,0.8)', 0.5, t.ang);
        oval(ctx, x, y, t.w * 0.18, t.w * 0.1, 'rgba(90,60,50,0.85)', null, 0, t.ang);
      }
    }
    // ③ 土台を ぬる（幹の 根もとを かくす）。上は 幹と 同じ 色、岩に ふれる 下は くらい。小さな つつの こぶも ちらす（生きた サンゴの かたまり）
    shape(ctx, skirt, vgrad(ctx, 40, 53, ['#a47a4c', '#98703f', '#7e5a36']), null);
    within(ctx, skirt, () => {
      // 幹の 根もとの まるみ（幹の 光の すじが 土台へ うすく つづく）と 左上の 光
      for (const [x, y] of [[-18.6, 41], [-0.4, 42], [18.4, 41.6]]) {
        ctx.fillStyle = rgrad(ctx, x - 1.6, y, 6, ['rgba(214,180,130,0.5)', 'rgba(214,180,130,0)']);
        ctx.fillRect(x - 8, y - 6, 16, 12);
      }
      ctx.fillStyle = rgrad(ctx, -24, 42, 16, ['rgba(220,190,140,0.3)', 'rgba(220,190,140,0)']);
      ctx.fillRect(-40, 36, 40, 18);
      const cups = [];
      for (let k = 0; k < 50; k++) cups.push([-34 + rnd() * 70, 41.4 + rnd() * 10.4]);
      ctx.beginPath();
      for (const [x, y] of cups) { ctx.moveTo(x + 1.4, y + 0.35); ctx.arc(x + 0.3, y + 0.35, 1.1, 0, PI * 2); }
      ctx.fillStyle = 'rgba(70,46,22,0.4)';
      ctx.fill();
      ctx.beginPath();
      for (const [x, y] of cups) { ctx.moveTo(x + 0.95, y); ctx.arc(x, y, 0.95, 0, PI * 2); }
      ctx.fillStyle = 'rgba(200,170,124,0.85)';
      ctx.fill();
      ctx.beginPath();
      for (const [x, y] of cups) { ctx.moveTo(x + 0.4, y - 0.2); ctx.arc(x, y - 0.2, 0.4, 0, PI * 2); }
      ctx.fillStyle = 'rgba(64,40,18,0.8)';
      ctx.fill();
      // 岩に ふれる ところの かげ
      stroke(ctx, [[-36, 50.6], [-20, 52.2], [0, 52.8], [20, 52.2], [36, 50.6]], 'rgba(50,30,14,0.22)', 2);
    });
    // ひらいた ポリプ（ひとつの 枝に だけ。12本の みじかい 触手の 小さな 花）
    const host = segs.find((s) => s.tree === 2 && s.depth === 1) ?? segs[0];
    for (const t of [0.3, 0.55, 0.8]) {
      const x = host.a[0] + (host.b[0] - host.a[0]) * t + (t === 0.55 ? -host.w * 0.55 : host.w * 0.5);
      const y = host.a[1] + (host.b[1] - host.a[1]) * t;
      ctx.beginPath();
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * PI * 2;
        ctx.moveTo(x + Math.cos(a) * 1, y + Math.sin(a) * 0.8);
        ctx.lineTo(x + Math.cos(a) * 3.4, y + Math.sin(a) * 2.7);
      }
      ctx.strokeStyle = 'rgba(110,80,36,0.7)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.strokeStyle = '#f2e6bc';
      ctx.lineWidth = 0.7;
      ctx.stroke();
      disc(ctx, x, y, 1.1, '#c4a466', 'rgba(90,64,30,0.7)', 0.3);
      disc(ctx, x, y, 0.4, 'rgba(70,46,20,0.8)');
    }
  },
};

export const SPECIES = {
  walrus,
  loggerhead,
  horseshoecrab,
  hairycrab,
  americanlobster,
  blueringedoctopus,
  manilaclam,
  nudibranch,
  seaanemone,
  coral,
};

// 見分けポイントの 印の 場所（sea.js の MARK_POINTS と 同じ きまり。marks の じゅんに 1つずつ、描いた ところの 上）
export const MARK_POINTS = {
  walrus: [[-70, 8], [-77, -22], [-40, -8], [56, 42]],
  loggerhead: [[-44, 0], [10, 12], [-2, -19], [-52, -3]],
  horseshoecrab: [[-62, 12], [-19.5, -24.5], [50, 0], [-52, -25]],
  hairycrab: [[-14, 6], [0, 24], [47, 3], [14, -14]],
  americanlobster: [[-80, -26], [10, -44], [-62, 0], [-24, 2]],
  blueringedoctopus: [[-8, -36], [6, -32], [-46, -15]],
  manilaclam: [[-6, -4], [-40, 4], [-54, 14], [70, -6]],
  nudibranch: [[-24, 3], [-14, -9], [-52, -20], [42, -20]],
  seaanemone: [[-40, -20], [74, 16], [0, -2], [30, 12]],
  coral: [[-2, 14], [-10, -48], [-20, 34], [22, 34]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
