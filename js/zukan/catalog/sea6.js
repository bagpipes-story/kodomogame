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
// - ひげ: はなづらの ピンクの クッションに みじかく かたい ひげが 7れつ きちんと ならぶ（下へ、すこし 前へ）。いちばん 下の れつだけ すこし はみだす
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
      shape(ctx, pad, 'rgba(232,176,162,0.72)', null);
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
    // かたい ひげ: クッションの 上に 7れつ、毛あな（こい 点）から みじかく かたい ひげ（長さ 2.4〜3.1。下へ、すこし 前へ）が きちんと ならぶ。
    // れつの 間に ピンクの はだと 毛あなが 見える。いちばん 下の れつだけ すこし 長く くちびるの 下へ はみだすが、きばの つけね（x −79〜−67）には かからない。
    // （前の 絵は 長い ひげを 9れつ かさね、むきも ばらばらで、ほうきや めんの 山に 見えた＝見なおし 2）
    const rw = seeded(6104);
    const tips = [];
    const rows = [[-30.8, -84.2, -72.8], [-28.2, -85.2, -70.4], [-25.6, -85.8, -69], [-23, -85.9, -68.4], [-20.4, -85.8, -68.2], [-17.8, -85, -68.8], [-15.2, -83.4, -70.6]];
    rows.forEach(([y, x0, x1], row) => {
      const last = row === rows.length - 1;
      for (let x = x0 + (row % 2) * 0.85 + rw() * 0.3; x < x1; x += 1.7 + rw() * 0.3) {
        const yy = y + (rw() - 0.5) * 0.5;
        const a = PI / 2 + 0.26 + (rw() - 0.5) * 0.18;
        let len = last ? 3.4 + rw() * 1.2 : 2.4 + rw() * 0.7;
        // きばの つけねの 前では くちびるより 下に のばさない
        if (last && x > -79 && x < -66.6) len = Math.min(len, (-12.8 - yy) / Math.sin(a));
        tips.push([x, yy, x + Math.cos(a) * len, yy + Math.sin(a) * len]);
      }
    });
    ctx.fillStyle = 'rgba(80,34,22,0.62)';
    ctx.beginPath();
    for (const [x, y] of tips) { ctx.moveTo(x + 0.48, y); ctx.arc(x, y, 0.48, 0, PI * 2); }
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [x, y, x2, y2] of tips) { ctx.moveTo(x, y + 0.2); ctx.lineTo(x2, y2); }
    ctx.strokeStyle = 'rgba(120,84,60,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = '#f4e9d0';
    ctx.lineWidth = 0.64;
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
  // 毛は ほそいので 線の はしは まるく しない（まるい はしは 数百本 だと 重い）
  ctx.lineCap = 'butt';
  ctx.stroke();
}

// みじかい 毛（draw.js の fur と 同じ 毛を、クリップを 作らずに 描く。よぶ がわの within の 中で 使う。クリップを 何十回も 作ると おそい ため）
function hairs(ctx, pts, count, len, angle, color, seed, spread = 1.2, width = 0.3) {
  const rnd = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'butt';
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
// つなぎめに 玉や わっかを 描かず、ふしの はしを すこし かさねるだけ（タカアシガニの 見なおし）。先の ふし（つめ）は とがって 毛が ない。
// 重く ならない ように（見なおしで 30ms 近く かかった）、ふしごとの クリップを やめ、毛と いぼは ふしの 中の 点（芯に そった u・v）から 作って
// 1本の あしぶんを 色ごとに 1つの パスに まとめて 描く（ふちの 毛 2回・いぼ 1回・面の 毛 2回）
// v0.32.1: ふしの まんなかを ふくらませて（swell）関節で くびれさせる。くびれが ないと 先へ むかって ほそく なる 1本の つの（とげ）に 見えた。
// 面の 毛は へらし（ちらした 棒が トッピングに 見えた）、かわりに ふちの 毛を 長く 多く（ケガニの あしの ふちの 毛の ふさ）
function hairyLeg(ctx, J, W, C, seed, { chela = false, swell = 0.2 } = {}) {
  const n = J.length;
  const rnd = seeded(seed);
  const segs = [];
  for (let i = n - 3; i >= 0; i--) segs.push({ i, sg: segPts(J[i], J[i + 1], W[i], W[i + 1], swell) });
  // つめ（または はさみの ゆび）
  const a = J[n - 2];
  const b = J[n - 1];
  let tip = null;
  if (!chela) {
    const s = segPts(a, b, W[n - 2], 0.4, 0.05);
    tip = [...s.pts.slice(0, 6), [b[0], b[1], 1], ...s.pts.slice(9, 15)];
  }
  // ふちの 毛（ふしの 両がわ。先に 描いて、ぬりで ねもとを かくす）: あし 1本ぶんを まとめて 2色
  const edgeHairs = (color, width, len, per, sd) => {
    ctx.beginPath();
    for (const { i, sg } of segs) {
      const R = resample([...sg.pts, sg.pts[0]], Math.max(6, Math.round(sg.l * per)));
      const r2 = seeded(seed + i * 3 + sd);
      const mx = (J[i][0] + J[i + 1][0]) / 2;
      const my = (J[i][1] + J[i + 1][1]) / 2;
      for (let k = 0; k < R.length - 1; k++) {
        const [ax, ay] = R[k];
        const [bx, by] = R[k + 1];
        let nx = -(by - ay);
        let ny = bx - ax;
        const l = Math.hypot(nx, ny) || 1;
        nx /= l;
        ny /= l;
        if (nx * (ax - mx) + ny * (ay - my) < 0) { nx = -nx; ny = -ny; }
        const ang = Math.atan2(ny, nx) + (r2() - 0.5) * 0.7;
        const ll = len * (0.5 + r2() * 0.8);
        ctx.moveTo(ax - nx * 0.4, ay - ny * 0.4);
        ctx.lineTo(ax - nx * 0.4 + Math.cos(ang) * ll, ay - ny * 0.4 + Math.sin(ang) * ll);
      }
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'butt';
    ctx.stroke();
  };
  edgeHairs(C.hairDark, 0.42, 2.6, 1.6, 0);
  edgeHairs(C.hair, 0.34, 2.8, 1.8, 1);
  if (tip) {
    shape(ctx, tip, lgrad(ctx, a[0], a[1], b[0], b[1], [C.base, C.dark, '#2a1206']), C.edge, 0.4);
    fringe(ctx, tip.slice(0, 5), 8, 1.4, C.hair, 0.35, seed + 1, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  }
  const dots = [];
  const hl = [];
  const hd = [];
  for (const { i, sg } of segs) {
    const p = J[i];
    const q = J[i + 1];
    shape(ctx, sg.pts, C.base, null);
    // まるみ: 光（左上）の がわを あかるく、反対を くらく（ふちから 内がわに ずらした 線。はしは ふしの 中に おさめる）
    for (const sd of [1, -1]) {
      const lit = -(sg.nx * sd * 0.55 + sg.ny * sd * 0.83);
      if (Math.abs(lit) < 0.1) continue;
      const wl = lit > 0 ? W[i] * 0.3 : W[i] * 0.36;
      const off = (w) => w * 0.5 - wl * 0.5 - 0.2;
      const e0 = [p[0] + sg.ux * wl * 0.5 + sg.nx * sd * off(W[i]), p[1] + sg.uy * wl * 0.5 + sg.ny * sd * off(W[i])];
      const e1 = [q[0] - sg.ux * wl * 0.5 + sg.nx * sd * off(W[i + 1]), q[1] - sg.uy * wl * 0.5 + sg.ny * sd * off(W[i + 1])];
      stroke(ctx, [e0, e1], lit > 0 ? C.hi : C.lo, wl, false);
    }
    // つけねがわは 前の ふしの かげ
    disc(ctx, p[0] + sg.ux * 0.6, p[1] + sg.uy * 0.6, W[i] * 0.42, 'rgba(40,14,4,0.2)');
    // いぼと みじかい 毛: ふしの 中の 点（u = 芯に そって、v = はばの 中）から 作り、あとで まとめて 描く
    const inside = () => {
      const t = rnd();
      const w = (W[i] + (W[i + 1] - W[i]) * t) * 0.42;
      const o = (rnd() * 2 - 1) * w;
      return [p[0] + sg.ux * sg.l * t + sg.nx * o, p[1] + sg.uy * sg.l * t + sg.ny * o];
    };
    for (let k = 0; k < sg.l * 0.5; k++) dots.push([...inside(), 0.35 + rnd() * 0.3]);
    const ang = Math.atan2(sg.uy, sg.ux);
    for (const [list, cnt, len] of [[hl, sg.l * W[i] * 0.2, 1.2], [hd, sg.l * W[i] * 0.12, 1.1]]) {
      for (let k = 0; k < cnt; k++) {
        const [x, y] = inside();
        const aa = ang + (rnd() - 0.5) * 1.2;
        const ll = len * (0.6 + rnd() * 0.8);
        list.push([x, y, x + Math.cos(aa) * ll, y + Math.sin(aa) * ll]);
      }
    }
    shape(ctx, sg.pts, null, C.edgeSoft, 0.35);
  }
  ctx.beginPath();
  for (const [x, y, r] of dots) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, PI * 2); }
  ctx.fillStyle = 'rgba(255,214,170,0.35)';
  ctx.fill();
  ctx.lineCap = 'butt';
  for (const [list, color, w] of [[hl, C.hair, 0.24], [hd, C.hairDark, 0.24]]) {
    ctx.beginPath();
    for (const [x, y, x2, y2] of list) { ctx.moveTo(x, y); ctx.lineTo(x2, y2); }
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke();
  }
}

// ケガニ（オス・上から・前が 上）: こうらも あしも みじかい かたい 毛で びっしり。毛の 下に 小さな とげの いぼが ならぶ。
// v0.32.1 作りなおし（開発者「マダニ みたい」）: 前の 絵は
//   (1) こうらが こい あかちゃいろの つやの ある たてながの たまご（ふくれた ダニの からだ）、
//   (2) はさみが 小さく 前で くっついて、ダニの 口の ように 見えた、
//   (3) あしが みじかく 太く、ぜんぶ うしろ（下）へ まがって からだを かこんだ、
//   の 3つで マダニの かたちに なって いた。カニの しるしを はっきり させた:
//   - あるく あしは よこへ ひろげ、ひざ（長節と 腕節の あいだ）で まげる。前の 2ついは 先が 前へ、うしろの 2ついは 先が うしろへ むく（おうぎの ように ひらく）
//   - はさみの あしは 前の かどから ななめ 前へ 出し、左右を はなす。てのひらは 太く、2本の ゆびと その すきまを 見せる
//   - 目は こうらの 前の ふちの くぼみから つきでる。目の あいだに 小さな 歯 2つ、よこの ふちに 毛の 生えた とげの 列
//   - こうらは ほぼ まるい（長さ ÷ はば ≒ 1.05）。H の みぞで 分かれた ふくらみに いぼの あつまり。
//     色は あかるめの あかちゃいろに きんいろの 毛（くらい 1色の つやの ある まるい からだを やめた）
// 比率: こうらの はば 65・長さ 66（歯を のぞく）。あるく あしは 長さ 48〜51（こうらの はばの 0.75 ほど）。
// 長節（太く ひらたい 8 前後）→ 腕節（みじかい）→ 前節 → 指節（ほそく とがる）。はさみの あし 1つい（左右 ほぼ 同じ）と あるく あし 4つい ＝ 10ぽん。
// ズワイガニ（あしが ほそく 長い・毛が ない）・タラバガニ（とげだらけ・見える あし 8本）・ガザミ（よこに とがった ひしがた）と ちがう
const hairycrab = {
  group: 'crab', level: 2, similar: ['crab', 'kingcrab', 'swimmingcrab', 'floralEggCrab'],
  box: [-74, -65, 74, 55],
  draw(ctx) {
    const C = {
      edge: '#4a1c0a',
      edgeSoft: 'rgba(74,28,10,0.55)',
      base: '#ad613c',
      dark: '#783a1e',
      hi: 'rgba(255,216,178,0.34)',
      lo: 'rgba(70,22,6,0.32)',
      hair: 'rgba(240,196,134,0.62)',
      hairDark: 'rgba(84,32,12,0.48)',
    };
    // あるく あし 4つい（右がわ。左は うつして 角度を すこし かえる）。
    // [長さ, 角度（度。0 ＝ 右、− ＝ 前（上）、＋ ＝ うしろ（下））] × 4（長節・腕節・前節・指節）。つけねは こうらの ふちの 下に かくれる
    const R = [
      { base: [21, -13], segs: [[19, -18], [7, -52], [11.5, -62], [10, -78]], W: [8, 7.8, 6.4, 5] },
      { base: [24.5, -3], segs: [[20, -4], [7, -30], [12, -38], [10.5, -52]], W: [8.4, 8.2, 6.6, 5.2] },
      { base: [24, 7.5], segs: [[19.5, 12], [7, 40], [11.5, 48], [10, 62]], W: [8.2, 8, 6.4, 5] },
      { base: [19.5, 17], segs: [[17.5, 30], [6.5, 62], [10.5, 72], [9.5, 88]], W: [7.6, 7.4, 6, 4.8] },
    ];
    // 左は すこし ちがう 角度（左右 まったく 同じだと 型紙の ように 見える）
    const tweak = [[3, -3, 2, 4], [-2, 3, -3, -2], [2, -3, 3, 2], [-3, 2, -2, -4]];
    const L = R.map((l, i) => ({ base: [-l.base[0], l.base[1]], segs: l.segs.map(([len, ang], k) => [len, 180 - ang + tweak[i][k]]), W: l.W }));
    for (let i = 3; i >= 0; i--) {
      hairyLeg(ctx, joints(L[i].base, L[i].segs), L[i].W, C, 6400 + i * 11);
      hairyLeg(ctx, joints(R[i].base, R[i].segs), R[i].W, C, 6450 + i * 11);
    }
    // 目の え（こうらの 前の くぼみの 下から 出る。目玉は こうらの あとで 上に 描く）
    for (const sd of [1, -1]) stroke(ctx, [[sd * 7.6, -27.6], [sd * 9.4, -32.4]], C.dark, 2.6, false);
    // はさみの あし: 前の かどから ななめ 前へ。長節 → 腕節 → てのひら（太い）→ 2本の ゆび（すこし ひらく）。左右を はなして、ゆびの 先の あいだに すきま
    for (const sd of [1, -1]) {
      const a = (deg) => (sd > 0 ? deg : 180 - deg);
      const J = joints([sd * 13, -24], [[11, a(-60)], [7.5, a(-92)], [12.5, a(-120)]]);
      hairyLeg(ctx, [...J, J[3]], [7.6, 8.2, 9.4, 9.4], C, 6500 + sd * 7, { chela: true });
      const [px, py] = J[3];
      const ux = (J[3][0] - J[2][0]) / 12.5;
      const uy = (J[3][1] - J[2][1]) / 12.5;
      const nx = -uy;
      const ny = ux;
      const P = (u, v) => [px + ux * u + nx * v, py + uy * u + ny * v];
      // ゆび 2本（外がわが うごく ゆび。先は こい ちゃいろ〜くろ。内がわに 小さな 白い 歯）。すこし ひらいて すきまを 見せる
      // u ＝ てのひらの むき、v ＝ 外がわ（+）。ゆびの 内がわの ふちは まんなかで はなれ（だ円の すきま）、先は ほぼ くっつく
      const finger = (s) => {
        const o = s * sd; // 外がわ ＝ +1
        return [P(-1, o * 0.4), P(-1, o * 4.8), P(3, o * 5.2), P(7, o * 4.6), P(10.6, o * 3), [...P(13, o * 0.7), 1], P(10.4, o * 1.5), P(7, o * 2.1), P(4, o * 1.7), P(1, o * 0.6)];
      };
      for (const fs of [1, -1]) {
        const f = finger(fs);
        shape(ctx, f, lgrad(ctx, px, py, ...P(12, 0), [C.base, C.dark, '#2a1006']), C.edge, 0.4);
        // ゆびの 光（左上）と 内がわの 白い 歯
        stroke(ctx, [P(1, fs * sd * 3.6), P(5, fs * sd * 3.8), P(9, fs * sd * 2.6)], 'rgba(255,222,190,0.3)', 0.9);
        for (const u of [3.4, 5.6, 7.8, 9.8]) disc(ctx, ...P(u, fs * sd * (u < 9 ? 2 : 1.6)), 0.4, 'rgba(255,236,214,0.85)');
      }
      // てのひら（ふくらんだ だ円。ふちに 毛）
      const palm = segPts(J[2], P(0.8, 0), 10.6, 9.6, 0.22);
      fringe(ctx, palm.pts, 44, 2.4, C.hairDark, 0.45, 6520 + sd);
      fringe(ctx, palm.pts, 40, 2.3, C.hair, 0.38, 6521 + sd);
      shape(ctx, palm.pts, rgrad(ctx, J[2][0] - 3 * sd, J[2][1] - 4, 15, ['#cd8458', C.base, C.dark]), null);
      within(ctx, palm.pts, () => hairs(ctx, palm.pts, 80, 1.3, Math.atan2(uy, ux), C.hair, 6522 + sd));
      sprinkle(ctx, palm.pts, 22, 0.5, 'rgba(255,220,180,0.5)', 6524 + sd);
      shape(ctx, palm.pts, null, C.edgeSoft, 0.35);
    }
    // こうら（ほぼ まるい。前の ふちに 歯 2つ と 目の くぼみ、外の かどに とげ。よこの ふちに 毛の 生えた とげの 列）
    // とげは りんかくの 一部と して 外へ おしだす（べつの 三角を はりつけると やりの 先に 見えた）。先は すこし とがらせる（カニの こうらの ふち）
    const curve = resample([[15.6, -30.4], [20.6, -27.2], [25.4, -22.4], [29.2, -15.6], [31.6, -7.8], [32.6, 0.8], [32.2, 8.8], [30.2, 16.2], [26.6, 23], [21.4, 28.4], [14.8, 32], [7.4, 33.8], [0, 34.2]], 110);
    const spines = [[18.4, -28.8, 2.2], [23.2, -24.8, 2.4], [27.6, -19, 2.4], [30.6, -12, 2.2], [32.2, -4, 2], [32.6, 4.4, 1.6], [31.6, 12, 1.3], [28.6, 19.6, 1.1]];
    const half = [[0, -30.4], [1.6, -31.2], [3, -35.2, 1], [4.6, -31.4], [6, -31.2], [8, -30.2], [10.6, -30], [12.6, -31], [14.6, -33.8, 1]];
    curve.forEach(([x, y], k) => {
      if (k === 0 || k === curve.length - 1) { half.push([x, y]); return; }
      const [px, py] = curve[k - 1];
      const [qx, qy] = curve[k + 1];
      const l = Math.hypot(qx - px, qy - py) || 1;
      const nx = (qy - py) / l;
      const ny = -(qx - px) / l;
      let h = 0;
      // とがった やま（三角の 形の もりあがり）。はばは 2.4
      for (const [tx, ty, th] of spines) h += th * Math.max(0, 1 - Math.hypot(x - tx, y - ty) / 2.4);
      half.push([x + nx * h, y + ny * h]);
    });
    const cara = sym(half);
    // ふちの 毛（きんいろ と こい ちゃいろ）
    fringe(ctx, cara, 140, 2.8, C.hairDark, 0.48, 6530, 0, 0);
    fringe(ctx, cara, 130, 2.6, C.hair, 0.42, 6531, 0, 0);
    // ぬり: ひらたい こうら（まんなかを つよく 光らせない。つやの ある まるい からだに 見えない ように）
    shape(ctx, cara, rgrad(ctx, -8, -12, 48, ['#c47a50', '#ad613c', '#9a5232', '#84432a']), null);
    within(ctx, cara, () => {
      // ふくらみ（胃・心ぞう・左右の えら）の 光
      for (const [x, y, r, al] of [[0, -16, 10, 0.2], [-17, 4, 12, 0.18], [17, 4, 12, 0.1], [0, 10, 7.5, 0.16], [-17, -16, 7, 0.14], [17, -16, 7, 0.08]]) {
        ctx.fillStyle = rgrad(ctx, x - 2, y - 2, r, [`rgba(255,220,186,${al})`, 'rgba(255,220,186,0)']);
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      // H の みぞ（胃の まわり・首の みぞ・心ぞうの まわり）: こい かげと、すぐ 左上の あかるい ふち
      both(ctx, () => {
        for (const [pts, w] of [
          [[[5.4, -26], [8.4, -18], [8, -10], [5.4, -4.6]], 1.7], // 胃の よこ
          [[[5.4, -4.6], [11.6, -7.6], [18, -11], [25, -14.6]], 1.5], // 首の みぞ（えらとの さかい）
          [[[5.4, -4.6], [7.4, 2], [7.6, 10], [4, 17.6]], 1.4], // 心ぞうの よこ
          [[[7.6, 10], [14, 16], [20, 22]], 1], // えらの うしろの みぞ
        ]) {
          stroke(ctx, pts.map(([x, y]) => [x - 0.6, y - 0.7]), 'rgba(255,224,196,0.16)', w * 0.8);
          stroke(ctx, pts, 'rgba(66,22,6,0.3)', w);
        }
      });
      // 毛の むき: こうらの 前（0, -40）から 外・うしろへ ながれる（くしで うしろへ とかした ように）
      const flow = (x, y) => {
        const dx = x;
        const dy = y + 40;
        const l = Math.hypot(dx, dy) || 1;
        return Math.atan2((dy / l) * 0.7 + 0.3, (dx / l) * 0.85);
      };
      const rf = seeded(6533);
      const fx = (color, count, len, width, jit) => {
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const x = -33 + rf() * 66;
          const y = -36 + rf() * 71;
          const ang = flow(x, y) + (rf() - 0.5) * jit;
          const l = len * (0.7 + rf() * 0.6);
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'butt';
        ctx.stroke();
      };
      // こい 毛（すくなめ）と きんいろの 毛（多め）: ビロードの ような けば立ちだが、こうらの 色と いぼが すけて 見える
      fx('rgba(66,24,8,0.3)', 480, 1.5, 0.32, 0.6);
      fx('rgba(232,178,118,0.34)', 400, 1.4, 0.3, 0.5);
      // いぼの あつまり（H の みぞで 分かれた ふくらみに、左右 対称に）: あかるい いぼ・その かげ・いぼから 生える こい 毛の たば
      const rb = seeded(6532);
      const clusters = [[0, -24, 4.6], [0, -13, 5.6], [0, 8, 4.4], [0, 17, 3.6], [12, -23, 4], [18, -15, 4.4], [24, -6, 4.6], [17, 3, 5.6], [24, 10, 4.4], [18, 19, 4.4], [10, 26, 3.6], [27, -14, 3]];
      const tub = [];
      for (const [cx, cy, r] of clusters) {
        for (let k = 0; k < r * 2.3; k++) {
          const ang = rb() * PI * 2;
          const d = Math.sqrt(rb()) * r;
          const x = cx + Math.cos(ang) * d;
          const y = cy + Math.sin(ang) * d;
          const rr = 0.36 + rb() * 0.3;
          if (cx === 0 && x < 0) continue;
          tub.push([x, y, rr]);
          if (x > 0.6) tub.push([-x, y, rr]);
        }
      }
      ctx.beginPath();
      for (const [x, y, r] of tub) { ctx.moveTo(x + 0.3 + r, y + 0.36); ctx.arc(x + 0.3, y + 0.36, r, 0, PI * 2); }
      ctx.fillStyle = 'rgba(56,18,4,0.45)';
      ctx.fill();
      ctx.beginPath();
      for (const [x, y, r] of tub) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, PI * 2); }
      ctx.fillStyle = '#d0905e';
      ctx.fill();
      const rt = seeded(6535);
      ctx.beginPath();
      for (const [x, y] of tub) {
        const b0 = flow(x, y);
        const n = 3 + Math.floor(rt() * 2);
        for (let k = 0; k < n; k++) {
          const ang = b0 + (k - (n - 1) / 2) * 0.42 + (rt() - 0.5) * 0.25;
          const l = 1.3 + rt() * 0.8;
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l);
        }
      }
      ctx.strokeStyle = 'rgba(60,20,6,0.46)';
      ctx.lineWidth = 0.34;
      ctx.lineCap = 'butt';
      ctx.stroke();
    });
    volume(ctx, cara, { dark: 0.13, wide: 3.6, light: 0.05 });
    shape(ctx, cara, null, C.edgeSoft, 0.42);
    // 目（くろい 目玉に 光）と、目の あいだの 小さな 触角
    for (const sd of [1, -1]) {
      disc(ctx, sd * 9.8, -33.2, 2.1, '#1c0a04', 'rgba(255,206,170,0.45)', 0.35);
      disc(ctx, sd * 9.2, -34, 0.6, 'rgba(255,255,255,0.75)');
      stroke(ctx, [[sd * 4.6, -32.4], [sd * 5.6, -38], [sd * 4.8, -41.6]], 'rgba(122,52,24,0.9)', 0.55);
    }
  },
};

// アメリカンロブスター（上から・前が 左。からだは まっすぐ、尾は ひろげる）: 上から 見せると 左右で ちがう 大きな はさみが よく 見え、
// よこから 描いた イセエビとも はっきり 分かれる。前を 左に した のは、はさみと 尾で よこに 長く、よこ長の カードに 大きく 入る ため。
// 比率: からだ（つのの 先〜尾の 先）128。こうら 52（40%）・はら 76（60%）。はさみの あし（うで〜ゆびの 先）は こうらより 長い 60。
// - はさみ: 右（上がわ）は ふとい「くだく はさみ」（てのひらが はばひろく、ゆびは ふとく 先が にぶい。かみあわせに まるい こぶ）、
//   ゆびは はさみの 長さの 45%。うごく 指は てのひらの 上に かさねて つけねの 関節まで 見せる（2本の 指が べつべつに 見える）。
//   左（下がわ）は ほそい「きる はさみ」（ゆびが 長く ほそく、こまかい のこぎりの 歯。ほぼ とじる）
// - こうらは なめらかで とげが 少ない。目の あいだに とがった つの（よこに 小さな 歯）。目は えの 先に つく くろい 目
// - 触角は ほそく 長く（からだと 同じ くらい）、うしろへ ながれる。みじかい 2本に 分かれた 小さな 触角が 2本
// - あるく あしは 4つい（ほそい）。はらは 6つの ふし、尾は 5まいの うちわ
// - 生きて いる 色: せなかは こい みどりちゃいろ〜あおみの ある くろ。ふしの つなぎめ・はさみの こぶ・とげの 先は オレンジ、触角は あかい オレンジ（赤いのは ゆでた とき）
const americanlobster = {
  group: 'shrimp', level: 2, similar: ['lobster', 'prawn', 'mantisshrimp', 'bandedCoralShrimp'],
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
    // あるく あし 4つい: こうらの ふちの 下から 出る（つけねは こうらに かくれる）。
    // 長節（いちばん 長く 太い 8.5〜9.5）→ 腕節（みじかい 4〜4.2）→ 前節（5〜5.4）→ 指節（みじかい 2.3〜2.4）。先へ むかって ほそく なる（太さ 3 → 0.5）。
    // ほぼ 真よこへ 出して、前の 2ついは すこし 前（あし ぜんたいの むき −130°・−111°）、うしろの 2ついは すこし うしろ（−75°・−55°）。
    // 先は こうらの ふちから こうらの はばの 半分 ほど 出る だけ（前の 絵は 前後へ 大きく ひろげて 長く、ムカデや ゴキブリに 見えた＝見なおし 2）。
    // つなぎめは 色を すこし かえるだけ（玉・オレンジの わ・やりの 先は 描かない。タカアシガニの 見なおし）。前の 2ついの 先は 小さな はさみ
    bothY(ctx, () => {
      const L = [
        // つけね と [長さ, 角度（度。0 ＝ 右、−90 ＝ 上）] × 4（長節・腕節・前節・指節）。ひざで ゆるく まがる
        [[-37, -8.4], [9.5, -118], [4.2, -134], [5.4, -142], [2.4, -146]],
        [[-30.5, -8.8], [8.8, -100], [4, -114], [5, -122], [2.3, -126]],
        [[-24, -9], [8.8, -84], [4, -72], [5, -64], [2.3, -60]],
        [[-17.5, -8.8], [9.2, -66], [4.2, -52], [5.2, -44], [2.4, -40]],
      ];
      const W = [3, 2.5, 2, 1.4, 0.5]; // 関節ごとの 太さ（つけね → 先）
      L.forEach(([base, ...segs], i) => {
        const J = joints(base, segs);
        // 前の 2つい: 前節の 先が のびた 小さな 固定指（指節と ならんで 小さな はさみに なる）
        if (i < 2) {
          const [p, q] = [J[3], J[4]];
          const a = Math.atan2(q[1] - p[1], q[0] - p[0]) + 0.32;
          const f = segPts([p[0] + Math.sin(a) * 0.5, p[1] - Math.cos(a) * 0.5], [p[0] + Math.cos(a) * 3, p[1] + Math.sin(a) * 3], 1, 0.35, 0);
          shape(ctx, f.pts, '#2c2a18', edge, 0.3);
        }
        // 先の ふしから 描いて、つけねがわの ふしが 上に かさなる
        for (let k = 3; k >= 0; k--) {
          const sg = segPts(J[k], J[k + 1], W[k], W[k + 1], k === 0 ? 0.12 : 0.06);
          const cols = k === 3 ? ['#3a3a22', '#24200f'] : k === 0 ? ['#2a3420', '#46523a'] : ['#344030', '#4c5a3c'];
          shape(ctx, sg.pts, lgrad(ctx, J[k][0], J[k][1], J[k + 1][0], J[k + 1][1], cols), edge, 0.35);
          if (k < 3) {
            within(ctx, sg.pts, () => {
              // ふしの 先の ほうが すこし 赤ちゃいろ（つなぎめの 色。わっかに しない）と、ふくらみの 光（左上）
              ctx.fillStyle = rgrad(ctx, J[k + 1][0], J[k + 1][1], W[k] * 1.8, ['rgba(150,84,44,0.4)', 'rgba(150,84,44,0)']);
              ctx.fillRect(J[k + 1][0] - 6, J[k + 1][1] - 6, 12, 12);
              const o = W[k] * 0.22;
              stroke(ctx, [[J[k][0] + sg.ux * 1 - Math.abs(sg.nx) * o, J[k][1] + sg.uy * 1 - Math.abs(sg.ny) * o], [J[k + 1][0] - sg.ux * 1 - Math.abs(sg.nx) * o, J[k + 1][1] - sg.uy * 1 - Math.abs(sg.ny) * o]], 'rgba(200,214,170,0.22)', W[k] * 0.3, false);
            });
          }
        }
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
      const gap = crusher ? 0.25 : 0.2;
      const k = crusher ? 2.3 : 1.3;
      // 指の そとの ふち（t = 0 → 1）と うちの ふち（かみあわせ）。くだく はさみは ふとく 先が まるい、きる はさみは ほそく とがる。
      // くだく はさみの 指の つけねは てのひらより ほそく（0.7ばい）して かたの 段を つける（段が ないと てのひらと 指が ひとつの かたまりに なり、
      // ミトンや ボクシングの グローブに 見えた＝見なおし 2）。きる はさみは ほぼ とじる（すきまは 1 より せまい。ひらいて 歯が ならぶと ワニの 口に 見えた）
      const outerV = (t) => gap + ((crusher ? W * 0.72 : W * 0.84) - gap) * (1 - t ** k) + (crusher ? Math.sin(t * PI) * W * 0.06 : 0);
      const innerV = (t) => gap + (crusher ? 0 : t * (1 - t) * 0.9);
      const tipV = crusher ? gap + W * 0.03 : -0.5; // くだく はさみの 先は まるく にぶい（外へ はねない）
      const ts = crusher ? [0, 0.2, 0.4, 0.6, 0.8, 0.9, 0.97] : [0, 0.2, 0.4, 0.6, 0.8, 0.92];
      // うごく 指（指節）。くだく はさみでは てのひらの 上に かさねて、つけねの まるい 関節まで 見せる（2本の 指が べつべつに 見える）
      const dact = crusher
        ? [P(L - 2.6, -W * 0.7), ...ts.map((t) => P(L + F * t, -outerV(t))), P(L + F + 0.5, -tipV), ...ts.slice().reverse().map((t) => P(L + F * t, -innerV(t))), P(L - 1.8, -gap - 0.3), P(L - 3.4, -W * 0.36)]
        : [P(L - 4, -W * 0.8), ...ts.map((t) => P(L + F * t, -outerV(t))), [...P(L + F + 0.4, -tipV), 1], ...ts.slice().reverse().map((t) => P(L + F * t, -innerV(t))), P(L - 4, -gap)];
      const body = [
        P(-1.4, -W * 0.5), P(L * 0.16, -W * 0.92), P(L * 0.5, -W * 1.02), P(L * 0.84, -W * 0.98), P(L + 0.4, -W * 0.84), P(L + 1.2, -W * 0.42), [...P(L + 0.8, -gap * 0.4), 1],
        ...ts.slice(1).map((t) => P(L + F * t, innerV(t))), crusher ? P(L + F + 0.5, tipV) : [...P(L + F + 0.4, tipV), 1], ...ts.slice().reverse().map((t) => P(L + F * t, outerV(t))),
        ...(crusher ? [P(L - 1.2, W * 0.86), P(L - 3.6, W * 0.97)] : []),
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
      const drawDact = () => {
        shell(dact, [0.3, 0.3]);
        fingerShade(dact, -1);
      };
      if (!crusher) drawDact();
      shape(ctx, body, rgrad(ctx, ...P(L * 0.35, -W * 0.4), L + F, [tone[0], tone[1], tone[2]]), edge, 0.5);
      fingerShade(body, 1);
      within(ctx, body, () => {
        // てのひらの こぶ: ひくく 目立たない いぼ（まわりより すこし あかるい ふくらみと 右下の かげ）。ふちと 指の つけねに あつまる。
        // 先が オレンジの ものは 数こ だけ（ぜんぶ オレンジの 水玉に すると もようの ついた ピクルスや あめに 見えた）
        const rnd = seeded(seed);
        const bumps = [];
        for (let i = 0; i < (crusher ? 46 : 22); i++) {
          const nearBase = rnd() < 0.3;
          const t = nearBase ? 0.78 + rnd() * 0.22 : 0.08 + rnd() * 0.86;
          const v = nearBase ? (rnd() - 0.5) * 1.6 * W : (rnd() < 0.5 ? -1 : 1) * W * (0.5 + rnd() * 0.42);
          bumps.push([...P(L * t, v), (crusher ? 0.55 : 0.4) + rnd() * 0.45]);
        }
        ctx.beginPath();
        for (const [x, y, r] of bumps) { ctx.moveTo(x + 0.35 + r, y + 0.4); ctx.arc(x + 0.35, y + 0.4, r, 0, PI * 2); }
        ctx.fillStyle = 'rgba(10,14,6,0.28)';
        ctx.fill();
        ctx.beginPath();
        for (const [x, y, r] of bumps) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, PI * 2); }
        ctx.fillStyle = 'rgba(130,146,96,0.5)';
        ctx.fill();
        ctx.beginPath();
        for (const [x, y, r] of bumps.filter((_, i) => i % 9 === 4)) { ctx.moveTo(x - 0.15 + r * 0.55, y - 0.15); ctx.arc(x - 0.15, y - 0.15, r * 0.55, 0, PI * 2); }
        ctx.fillStyle = 'rgba(214,120,62,0.75)';
        ctx.fill();
        stroke(ctx, [P(L * 0.08, -W * 0.4), P(L * 0.5, -W * 0.5), P(L * 0.92, -W * 0.36)], 'rgba(210,224,180,0.2)', W * 0.5);
        stroke(ctx, [P(L * 0.1, W * 0.6), P(L * 0.5, W * 0.72), P(L * 0.9, W * 0.6)], 'rgba(0,0,0,0.25)', W * 0.4);
      });
      shape(ctx, body, null, edge, 0.5);
      if (crusher) {
        drawDact();
        // 指の つけねの 関節の まく（オレンジがかった やわらかい ところ）
        stroke(ctx, [P(L - 2.2, -W * 0.64), P(L - 3, -W * 0.36), P(L - 1.9, -gap - 0.4)], 'rgba(214,124,64,0.6)', 0.8);
      }
      // きる はさみ: かみあわせに ならぶ こまかい のこぎりの 歯（小さく ひくい。1つの パスに まとめる）
      if (!crusher) {
        ctx.beginPath();
        for (const sgn of [1, -1]) {
          for (let i = 0; i < 18; i++) {
            const t = 0.06 + i * 0.048;
            const v = innerV(t);
            const [ax, ay] = P(L + F * t - 0.3, sgn * (v + 0.15));
            const [bx, by] = P(L + F * t + 0.15, sgn * (v - 0.22));
            const [cx, cy] = P(L + F * t + 0.3, sgn * (v + 0.15));
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.lineTo(cx, cy);
          }
        }
        ctx.fillStyle = '#c89a6c';
        ctx.fill();
      }
    };
    // くだく はさみ: てのひら 21・はば 24・指 19（指は はさみの 長さの 47%）
    claw({ J: [[-46, -9], [-56, -17], [-64.4, -21.4], [-84.6, -26.9]], palmW: 24, fingerL: 19, crusher: true, seed: 6601 });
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

// うでの さき: だんだん きつく まく うずまき（s = まく むき）。sea.js の octopus の curl と 同じ（ファイルの 中だけの 部品なので うつした）。
// turn = 1歩ごとに まがる 角度（ここで 足した。小さく すると ゆるく まがる だけ、n を へらすと ほぼ まっすぐ）
function curl(pts, r, s, n = 7, turn = 0.7) {
  const a = pts[pts.length - 2];
  const b = pts[pts.length - 1];
  let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  let [x, y] = b;
  const out = pts.slice();
  let step = r;
  for (let k = 0; k < n; k++) {
    ang += s * turn;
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
  group: 'cephalopod', level: 2, similar: ['octopus', 'cuttlefish', 'squid', 'oceanOctopus'],
  box: [-78, -50, 78, 60],
  draw(ctx) {
    const edge = '#4a3208';
    const K = [0, -3]; // うでの つけねの まんなか
    const skin = rgrad(ctx, -14, -34, 96, ['#f2d88a', '#dcb45c', '#c09a44', '#9c7a30']);
    // K から はなれるほど こく なる 色（つけねでは 線や かげを 出さない）
    const fade = (rgb, a, r0 = 8, r1 = 17) => rgrad(ctx, K[0], K[1], r1, [`rgba(${rgb},0)`, `rgba(${rgb},${a})`], K[0], K[1], r0);
    // うでの 太さ（つけね → 先）。先の 3わりも すこし 太めに のこす（細い 先に こい ふち線が かさなると、先が 小さな かぎや あしに 見えた）
    const W = [10.4, 9.8, 8.8, 7.6, 6.4, 5.3, 4.3, 3.4, 2.6, 1.8, 0.9];
    const M = 56;
    // うでの 芯（ゆるい 星形。左右で すこし ちがう まがり方）。先は うでごとに かえる: ゆるく まく 3本・ゆるく まがる 3本・ほぼ まっすぐ 2本
    // （8本 ぜんぶ 同じ きつい かぎに すると スタンプを おした 絵に 見えた＝見なおし 2）
    const defs = [
      curl([[-5, -6], [-18, -10], [-32, -15], [-46, -16], [-58, -12], [-66, -6]], 4.6, -1, 6, 0.62),
      curl([[5, -6], [18, -11], [32, -14], [46, -13.4], [57, -9.6], [65, -4]], 4.6, 1, 2, 0.3),
      curl([[-6, -2], [-20, 2], [-35, 5], [-49, 10], [-60, 16.4], [-68, 23]], 4.6, -1, 2, 0.05),
      curl([[6, -2], [20, 1], [36, 4], [52, 10], [63, 18], [67, 28]], 4.6, 1, 6, 0.62),
      curl([[-5, 1], [-14, 12], [-24, 24], [-35, 34], [-42, 43], [-45, 50]], 4.4, -1, 2, 0.32),
      curl([[5, 1], [15, 12], [26, 22], [38, 31], [48, 40], [50, 49]], 4.4, 1, 6, 0.6),
      curl([[-2, 2], [-6, 16], [-9, 29], [-11, 40], [-12, 49]], 4.2, 1, 2, 0.05),
      curl([[2, 2], [7, 15], [12, 28], [14, 39], [17, 47]], 4.2, -1, 3, 0.3),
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
    const BLUE = '#2e8ef4'; // 胴の すじと 同じ あざやかな 青
    // 青い わ（ひらたい 色の わ。光の 点や かげは つけない＝シールや ボタンに 見えた ため）。
    // r = わの 芯の はんけい（そとの 直径で うでの はばの 7わり）、ov = たての つぶれ、rot = むき。
    // わの ふちは こい 色で ほそく くぎり、まんなかは うでの 色の まま。
    // （前の 絵は 小さな わを 2れつに びっしり ならべ、まわりに ちゃいろの かげを つけたので、カードでは にごった てんてんに 見えた＝見なおし 2。
    //   大きく 数を へらし、青を 胴の すじと 同じ あざやかさに した）
    const blueRing = (x, y, r, ov = 1, rot = 0) => {
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * ov, rot, 0, PI * 2);
      ctx.strokeStyle = 'rgba(20,34,78,0.78)';
      ctx.lineWidth = r * 0.62;
      ctx.stroke();
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = r * 0.44;
      ctx.stroke();
    };
    // まくの 上の わ: まくの 形の 中で、ふちから はんけい より 内に ある ものだけ（うでの あいだの すきまに うかせない）
    for (const [x, y, r] of [[-16, 5, 2.8], [16, 6, 2.8], [-9, 15, 2.4], [10, 15, 2.4], [0, 22, 2.2]]) {
      if (inPoly(web, x, y) && edgeDist(web, x, y) > r * 1.5) blueRing(x, y, r, 0.85 + rnd() * 0.2, rnd() * PI);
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
      // うでの 青い わ（つけね → 先。だんだん 小さく）: 1本に 5〜7こ、1れつ。大きさ・間かく・まるさ・よこの ずれを ふぞろいに し、
      // ときどき となりの わと ふれる（スタンプの れつに しない）。わの 中心は うでの ふちから はんけい より 内がわ（うでから はみださない）
      const ds = Math.hypot(A.c[1][0] - A.c[0][0], A.c[1][1] - A.c[0][1]) || 1;
      let i = 9.5 + rnd() * 2;
      let count = 0;
      const most = 5 + Math.floor(rnd() * 3);
      within(ctx, A.outline, () => {
        while (i < M * 0.76 && count < most) {
          const w = A.wAt(i / (M - 1));
          const r = w * 0.33 * (0.88 + rnd() * 0.22);
          const p = A.c[Math.round(i)];
          const q = A.c[Math.min(M - 1, Math.round(i) + 1)];
          const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
          const nx = -(q[1] - p[1]) / len;
          const ny = (q[0] - p[0]) / len;
          const room = Math.max(0, w / 2 - r * 1.3);
          const off = Math.max(-room, Math.min(room, (rnd() - 0.5) * w * 0.22));
          blueRing(p[0] + nx * off, p[1] + ny * off, r, 0.8 + rnd() * 0.25, Math.atan2(q[1] - p[1], q[0] - p[0]) + (rnd() - 0.5) * 0.5);
          count++;
          i += (r * (2.3 + rnd() * 0.9)) / ds;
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
      // すじは はば 1〜1.3 で、1本の 中でも 太さが かわり 両はしは ほそく なる（同じ 太さの すじは ネオンの くだに 見えた＝見なおし 2）。
      // ふちは こい 色で うすく くぎる。光の すじは つけない（ぷっくりした ひもに 見えた ため）
      for (const l of all) {
        const f = 0.85 + rnd() * 0.3;
        const S = snake(l, [0.45, 1.15 * f, 0.9 * f, 1.25 * f, 0.5], 18);
        shape(ctx, S.outline, BLUE, 'rgba(20,38,90,0.7)', 0.32);
      }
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
// 比率: からの 長さ 113・高さ 80（1.41：1 の よこながの まるい ひしがた＝図鑑の「長卵形」）。殻頂は 上の 前寄り（前から 3わり）。
//   殻頂は からの いちばん 高い ところで、小さな くちばしが 前へ すこし まがる（くちばしの 下の 前がわは 小さく くぼむ＝小月面）。
//   前は みじかく 小さく まるい（前の せなかの ふちは くちばしから 前へ はやめに 下がり、前の はしは 高さの まんなか あたり。
//   前の はしは うしろの はしより せまい＝資料「前縁は 丸く、後縁より 幅が せまい」）。
//   うしろの せなかの ふち（殻頂 → うしろ）は 長く ほぼ まっすぐ ゆるく（13° ほど）下がり、うしろの はしは ひろく、
//   たてに すこし 切った ような 四角っぽい まるみ（資料「後縁は やや 截形」。うしろへ とがらせない）。
//   腹がわ（下の ふち）は ゆるい 弧。水管は からから 34（からの 長さの 3わり）出て、水平から 11° ほど 上へ
//   （前の 絵は ふちが ぐるりと まるく、たまごや じゃがいもに 見えた＝見なおし 2）
//   v0.32.0 見なおし 3: 見なおし 2 の 絵は 殻頂が 前から 1/4 で、前が 大きく まるい ドーム、うしろが ほそく すぼまり、
//   ムール貝・たまご・小石に 見えた。殻頂を 前から 3わりへ うしろに ずらし、前の はしを 小さく ひくく、
//   うしろの せなかの ふちを 高く たもって うしろの はしを ひろい 四角っぽい まるみに した（アサリの りんかく）。
//   靱帯・小月面の かげ・すきまの かげも あたらしい ふちに あわせて うごかした
// - ぬりは 上から 下へ ゆるく くらく なる だけ（ふち ぐるりを くらく すると ボールに 見えた）。殻頂の あたりは すりへって あかるい
// - 殻頂の うしろの せなかの ふちに こい ちゃいろの 靱帯（から 2まいを つなぐ ひも）
// - からの 表面は つやの ない こまかい 布目: 殻頂から ひろがる たての すじ（放射肋）と、ふちに そった よこの すじ（成長線）。
//   布目は うすく こまかく（こいと ぬのの ふくろや あみに 見えた）。いちばん 目に つく よこの すじは、腹がわの ふちに ならぶ
//   こい 成長の おび 4本（成長が とまった あと。二枚貝だと すぐ わかる 手がかり）
// - 色は クリームがかった ベージュの 地に、こげちゃ〜ほぼ 黒の もようを 1つだけ（山形の ジグザグの おび ＋ 殻頂から ひろがる こい おび 2本）。
//   はいいろの 地に はいいろの もようだと めだたなかったので、地は あかるく もようは こく（面で 見える 太さ）。
//   1こずつ ちがう もようなので、きちんと そろった もように しない（行ごとに はじまり・おわり・山の 高さを ずらす）
// - 水管: うすい クリームはいいろで すきとおる 2本が よこに くっついた ひとつの やわらかい つつ（まんなかに うすい みぞ）。
//   先の 2わり だけ 分かれ、先は すこし ひらく。あなの ふちは ちゃいろっぽく、ふちに 小さな 触手の ふさ（下の 入水管に おおく）。
//   上の 出水管が すこし ほそい。つけねは からの うしろの すきまから 出る。
//   （前の 絵は 2本の かたい つつが 分かれて、先が まるい こぶと くろい あな ＋ ちゃいろの てん で、ほねや パイプに 見えた＝見なおし 2）
// - からの 下の ふち（腹がわ）は まるく 見せ、いちばん 下だけ すなに すこし しずめる（平らに 切ると おにぎりや 山に 見えた）。
//   （前の 下から のぞく しろい あしも ためしたが、からの 下に はさまった 棒に 見えたので 描かない）
// - ハマグリ（つやつや・殻頂が まんなか・三角っぽい）や ホタテ（おうぎ形で 耳と 太い すじ）と ちがう ところを はっきり
const manilaclam = {
  group: 'bivalve', level: 2, similar: ['shell', 'turban', 'razorClam', 'cherryShell', 'arkShell', 'surfClam'],
  box: [-60, -47, 92, 40],
  draw(ctx) {
    const edge = '#4a3524';
    const U = [-21.8, -43.8]; // 殻頂（もようと すじが ひろがる 中心。くちばしの すこし うしろ）
    // から の りんかく（くちばしの 先 → うしろの せなかの ふち → うしろの はし → 腹がわ → 前の はし → くちばしの 下の くぼみ）。
    // うしろの せなかの ふちは 長く ゆるい 下り、うしろの はしは ひろい 四角っぽい まるみ、前の はしは 小さく まるい（見なおし 3）
    const valve = [
      [-24.8, -45.4, 1], [-21.6, -46.2], [-13, -44.8], [0, -42.6], [12, -40.4], [24, -37.8], [35, -34.8], [43.4, -31.4], [49.2, -28],
      [53.2, -23.2], [55.4, -16.6], [56.4, -9], [56.6, -1.6], [56.2, 6], [55, 13], [52.6, 18.8], [48.6, 23.4], [42.6, 27.4],
      [34, 30.8], [22, 33.2], [9, 34.2], [-4, 34], [-16, 32.8], [-27, 30.4], [-36.4, 26.6], [-44, 21.4], [-50, 15],
      [-54.2, 8], [-56.6, 0.6], [-57.2, -6.6], [-56, -13.6], [-53, -20.4], [-48.4, -26.6], [-42.8, -32], [-37, -36.6],
      [-32, -40], [-28.6, -42.2], [-26.4, -43.4],
    ];

    // ---- 水管（からより 先に 描いて、つけねは からの うしろに かくす）----
    // P(t, v): t = つけね 0 → 先 1（長さ 44）、v = まんなかの みぞからの よこの ずれ（＋ が 下）。ほんの すこし 上へ そる
    const B = [46, -1];
    const ang = -0.2;
    const dir = [Math.cos(ang), Math.sin(ang)];
    const nrm = [-dir[1], dir[0]];
    const LEN = 44;
    const P = (t, v) => {
      const vv = v - Math.sin(t * PI) * 1.6;
      return [B[0] + dir[0] * LEN * t + nrm[0] * vv, B[1] + dir[1] * LEN * t + nrm[1] * vv];
    };
    const T0 = 0.78; // ここから 先だけ 2本に 分かれる
    const split = (t) => Math.max(0, (t - T0) / (1 - T0)) ** 1.6;
    const flare = (t) => 1 + Math.max(0, (t - 0.9) / 0.1) ** 2 * 0.2; // 先が すこし ひらく
    const wu = (t) => (6.6 - 1.4 * t) * flare(t); // 出水管（上・ほそめ）
    const wl = (t) => (8 - 1.6 * t) * flare(t); // 入水管（下・太め）
    const vu = (t) => -wu(t) / 2 - split(t) * 1.2;
    const vl = (t) => wl(t) / 2 + split(t) * 1.6;
    const ts = [];
    for (let i = 0; i <= 25; i++) ts.push(i / 25);
    const tsS = ts.filter((t) => t > T0);
    // 2本 あわせて ひとつの りんかく（くっついた ところに 線が 出ない）
    const sip = [
      ...ts.map((t) => P(t, vu(t) - wu(t) / 2)),
      P(1.012, vu(1)),
      ...tsS.slice().reverse().map((t) => P(t, vu(t) + wu(t) / 2)),
      P(T0, 0),
      ...tsS.map((t) => P(t, vl(t) - wl(t) / 2)),
      P(1.012, vl(1)),
      ...ts.slice().reverse().map((t) => P(t, vl(t) + wl(t) / 2)),
    ];
    // すきとおった うすい クリームはいいろ（白い 紙が すこし すける）
    shape(ctx, sip, 'rgba(236,228,212,0.74)', 'rgba(170,146,114,0.75)', 0.55);
    within(ctx, sip, () => {
      // 中の くだ（すけて 見える 水の 通り道）: 2本の 芯に そった うすい かげ
      stroke(ctx, ts.slice(1).map((t) => P(t, vu(t))), 'rgba(170,146,112,0.16)', 2.4);
      stroke(ctx, ts.slice(1).map((t) => P(t, vl(t))), 'rgba(170,146,112,0.16)', 3);
      // 上の ふちに 光、下の ふちに かげ（2本 あわせて ひとつの まるい つつ）
      stroke(ctx, ts.slice(1, 24).map((t) => P(t, vu(t) - wu(t) / 2 + 1.1)), 'rgba(255,255,252,0.8)', 0.9);
      stroke(ctx, ts.slice(1, 24).map((t) => P(t, vl(t) + wl(t) / 2 - 1.2)), 'rgba(150,122,88,0.26)', 1.8);
      // 先は ほんのり ちゃいろ
      ctx.fillStyle = lgrad(ctx, ...P(0.72, 0), ...P(1, 0), ['rgba(176,132,86,0)', 'rgba(176,132,86,0.22)']);
      ctx.fillRect(B[0] + 20, -24, 30, 30);
      // からの すきまから 出る ところの かげ（すきまの おく）
      ctx.fillStyle = rgrad(ctx, 55.4, -2, 9, ['rgba(80,56,34,0.42)', 'rgba(80,56,34,0)']);
      ctx.fillRect(45, -14, 20, 22);
    });
    // まんなかの うすい みぞ（分かれめまで）
    const groove = [0.08, 0.3, 0.52, 0.7, T0].map((t) => P(t, 0));
    stroke(ctx, groove, 'rgba(150,124,92,0.34)', 0.5);
    stroke(ctx, groove.map(([x, y]) => [x - nrm[0] * 0.6, y - nrm[1] * 0.6]), 'rgba(255,252,244,0.4)', 0.45);
    // 先の あな（ふちは ちゃいろっぽく）と、ふちに ならぶ 小さな 触手（下の 入水管に おおく）
    const mouth = (v, w, nT, lT) => {
      const [mx, my] = P(1.004, v);
      const ry = w * 0.42;
      const tipsT = [];
      ctx.beginPath();
      for (let k = 0; k < nT; k++) {
        const a = ((k + 0.5) / nT) * PI * 2;
        const ex = mx + dir[0] * Math.cos(a) * 0.9 + nrm[0] * Math.sin(a) * ry;
        const ey = my + dir[1] * Math.cos(a) * 0.9 + nrm[1] * Math.sin(a) * ry;
        const aa = ang + Math.sin(a) * 1.05 + Math.cos(a * 3) * 0.12;
        const l = lT * (0.7 + ((k * 7) % 5) * 0.12);
        // 2つの みじかい 線で すこし まげる（テストの にせものの ctx に quadraticCurveTo が ない）
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex + Math.cos(aa) * l * 0.55, ey + Math.sin(aa) * l * 0.55);
        ctx.lineTo(ex + Math.cos(aa + 0.25) * l, ey + Math.sin(aa + 0.25) * l);
        tipsT.push([ex + Math.cos(aa + 0.25) * l, ey + Math.sin(aa + 0.25) * l]);
      }
      ctx.strokeStyle = 'rgba(232,218,190,0.95)';
      ctx.lineWidth = 0.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = 'rgba(150,112,74,0.35)';
      ctx.lineWidth = 0.18;
      ctx.stroke();
      ctx.beginPath();
      for (const [x, y] of tipsT) { ctx.moveTo(x + 0.24, y); ctx.arc(x, y, 0.24, 0, PI * 2); }
      ctx.fillStyle = 'rgba(160,116,74,0.55)';
      ctx.fill();
      oval(ctx, mx, my, 1, ry, 'rgba(150,116,86,0.42)', 'rgba(156,110,66,0.8)', 0.7, ang);
    };
    mouth(vu(1), wu(1), 8, 1.1);
    mouth(vl(1), wl(1), 20, 1.9);

    // ---- から（左の から）----
    // 靱帯（殻頂の うしろ から うしろの はしへ 半分ほど。から 2まいの あいだから せなかの ふちに すこし 出る こい ちゃいろの 帯）
    shape(ctx, [[-19.6, -46.8], [-6, -44.8], [6, -42.6], [17, -40.6], [9, -41.4], [-6, -43.2], [-19.2, -45.4]], '#3a2616', null);
    // ぬり: 上から 下へ ゆるく くらく（左上から 光）
    shape(ctx, valve, lgrad(ctx, -40, -46, 20, 36, ['#f2e8d2', '#e6d8ba', '#d8c6a2', '#c4ae88']), edge, 0.7);
    // ふちの 点（f = りんかくを 1周 0〜1、くちばしから 時計まわり）と、殻頂から ふちへ むかう 点（u = 0 殻頂 → 1 ふち）
    const NR = 100;
    const R = resample([...valve, valve[0]], NR);
    const at = (f, u) => {
      const kk = ((((f % 1) + 1) % 1) * (NR - 1));
      const i = Math.floor(kk);
      const g = kk - i;
      const a = R[i];
      const b = R[Math.min(NR - 1, i + 1)];
      const x = a[0] + (b[0] - a[0]) * g;
      const y = a[1] + (b[1] - a[1]) * g;
      return [U[0] + (x - U[0]) * u, U[1] + (y - U[1]) * u];
    };
    const ring = (u, f0 = 0.02, f1 = 0.98, df = 0.01) => {
      const out = [];
      for (let f = f0; f <= f1 + 1e-6; f += df) out.push(at(f, u));
      return out;
    };
    within(ctx, valve, () => {
      const rnd = seeded(6801);
      // こげちゃの もよう（1つだけ）① 殻頂から ひろがる こい おび 2本（ふちの ジグザグも ふぞろい）と うすい 1本
      for (const [fa, fb, col] of [[0.405, 0.445, 'rgba(62,38,20,0.62)'], [0.54, 0.585, 'rgba(62,38,20,0.5)'], [0.665, 0.69, 'rgba(62,38,20,0.22)']]) {
        const band = [U];
        for (let u = 0.12; u <= 1.04; u += 0.06) band.push(at(fa + (rnd() - 0.5) * 0.008 - u * 0.004, u));
        for (let u = 1.04; u >= 0.12; u -= 0.06) band.push(at(fb + (rnd() - 0.5) * 0.008 + u * 0.004, u));
        shape(ctx, band, col, null);
      }
      // ② 山形の ジグザグの おび（山の 先は 殻頂の ほうへ とがる テント形）。
      //    こい 帯に して 面で 見せる。行ごとに はじまり・おわり・山の 高さ・はばを ずらす
      //    （9行 ならべたら セーターの あみもように 見えたので、6行に へらし、とちゅうで とぎれる 行を まぜる）
      for (const [u0, f0, f1, gap] of [[0.38, 0.14, 0.5, 0], [0.5, 0.22, 0.86, 0.52], [0.6, 0.1, 0.44, 0], [0.71, 0.3, 0.82, 0.6], [0.83, 0.12, 0.62, 0.34], [0.94, 0.42, 0.78, 0]]) {
        const segs = gap ? [[f0, gap - 0.03], [gap + 0.03, f1]] : [[f0, f1]];
        // 1行は ぬった 帯（上の ふちは とがった 山形、下の ふちは その 帯の あつみ ぶん 下。あつみは 行の まんなかで 太く、はしで ほそい）。
        // 同じ 太さの 線だと ペンで かいた ジグザグに 見えたので、山ごとに あつみを かえた 面に した
        for (const [a, b] of segs) {
          const top = [];
          const bot = [];
          let up = rnd() < 0.5;
          for (let f = a; f <= b; f += 0.01 + rnd() * 0.013) {
            const uu = u0 + (up ? -1 : 1) * (0.012 + rnd() * 0.02);
            const m = Math.sin(((f - a) / (b - a || 1)) * PI);
            top.push(at(f, uu));
            bot.push(at(f, uu + 0.008 + m * (0.014 + rnd() * 0.012)));
            up = !up;
          }
          if (top.length < 3) continue;
          ctx.beginPath();
          ctx.moveTo(top[0][0], top[0][1]);
          for (const [x, y] of [...top.slice(1), ...bot.reverse()]) ctx.lineTo(x, y);
          ctx.closePath();
          ctx.fillStyle = `rgba(48,28,14,${0.66 + rnd() * 0.18})`;
          ctx.fill();
        }
      }
      // 殻頂の 近くの 小さな こい しみ（小さく ばらばら）
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const [x, y] = at(0.05 + rnd() * 0.8, 0.18 + rnd() * 0.22);
        const r = 0.5 + rnd() * 0.8;
        const rot = rnd() * PI;
        ctx.moveTo(x + r * Math.cos(rot), y + r * Math.sin(rot));
        ctx.ellipse(x, y, r, r * (0.5 + rnd() * 0.4), rot, 0, PI * 2);
      }
      ctx.fillStyle = 'rgba(62,38,20,0.45)';
      ctx.fill();
      // 布目（うすく こまかく）: たての すじ（放射肋）。殻頂の 近くほど ほそく うすい
      const radial = (u0, u1, al, w) => {
        ctx.beginPath();
        for (let f = 0; f < 1; f += 0.0042) {
          const [x0, y0] = at(f, u0);
          const [x1, y1] = at(f, u1);
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
        }
        ctx.strokeStyle = `rgba(80,60,40,${al})`;
        ctx.lineWidth = w;
        ctx.stroke();
      };
      radial(0.16, 0.6, 0.035, 0.16);
      radial(0.6, 1.03, 0.06, 0.2);
      // よこの すじ（成長線）: 間かくも こさも ふぞろい。ふちに ちかい ほど 間かくが つまる
      const fine = [];
      let u = 0.16;
      while (u < 1.02) {
        fine.push(u);
        u += (u > 0.8 ? 0.011 : 0.017) + rnd() * 0.014;
      }
      ctx.beginPath();
      for (const uu of fine) {
        const L = ring(uu, 0, 1, 0.012);
        ctx.moveTo(L[0][0], L[0][1]);
        for (let k = 1; k < L.length; k++) ctx.lineTo(L[k][0], L[k][1]);
      }
      ctx.strokeStyle = 'rgba(80,60,40,0.07)';
      ctx.lineWidth = 0.22;
      ctx.stroke();
      // 成長の おび 4本（腹がわの ふちに 平行。こい 帯 ＋ その 内がわの あかるい ふち）
      for (const [uu, al, w] of [[0.5, 0.16, 2.2], [0.66, 0.2, 2.6], [0.8, 0.24, 2.4], [0.91, 0.26, 2.2]]) {
        const L = ring(uu, 0.12, 0.92, 0.012);
        stroke(ctx, L, `rgba(92,62,36,${al})`, w);
        stroke(ctx, L.map(([x, y]) => [U[0] + (x - U[0]) * 0.985, U[1] + (y - U[1]) * 0.985]), 'rgba(255,250,236,0.3)', 0.5);
        stroke(ctx, L.map(([x, y]) => [U[0] + (x - U[0]) * 1.012, U[1] + (y - U[1]) * 1.012]), `rgba(70,46,26,${al + 0.1})`, 0.4);
      }
      // ぬりの 仕上げ: 上を すこし あかるく、腹がわへ すこし くらく（ふち ぐるりは くらく しない）
      ctx.fillStyle = vgrad(ctx, -46, 36, ['rgba(255,252,240,0.2)', 'rgba(255,252,240,0)', 'rgba(70,46,24,0)', 'rgba(70,46,24,0.16)']);
      ctx.fillRect(-64, -48, 122, 86);
      // 殻頂の あたりは すりへって あかるい（すこし むらさきがかる）
      ctx.fillStyle = rgrad(ctx, U[0] + 1, U[1] + 5, 13, ['rgba(240,232,236,0.7)', 'rgba(230,220,228,0)']);
      ctx.fillRect(U[0] - 16, U[1] - 4, 32, 24);
      // くちばしの 下の 前の くぼみ（小月面）の かげ
      stroke(ctx, [[-26.6, -42], [-31.4, -39], [-36.4, -35.4]], 'rgba(70,46,26,0.32)', 1.8);
    });
    shape(ctx, valve, null, edge, 0.7);
    // くちばし（殻頂の 先）の ふくらみの 光と、靱帯の ふちの 線
    stroke(ctx, [[-24.4, -44.4], [-21.8, -45.3], [-18.8, -45]], 'rgba(255,250,240,0.7)', 0.8);
    stroke(ctx, [[-18.8, -45.5], [-6, -43.5], [6, -41.4], [16, -39.4]], 'rgba(46,28,14,0.8)', 0.9);
    // うしろの すきま（水管の 出る ところ）の かげ。こく 太いと からの われめや つなぎめの 線に 見えるので うすく ほそく（見なおし 3）
    stroke(ctx, [[53.4, -16.4], [55.2, -9.4], [55.7, -1.6], [55.3, 5.4]], 'rgba(56,36,20,0.3)', 0.9);

    // ---- すな（うすく ひくい 帯。からの いちばん 下だけ すこし うめ、ふちの 前後に すこし もりあがる）----
    const top = [[-60, 35.8], [-54, 34.2], [-42, 33], [-28, 32.2], [-12, 31.8], [4, 32], [18, 31.8], [32, 32.6], [48, 33.8], [66, 35], [92, 36.4]];
    const sand = [...top, [92, 39.2], [40, 39.6], [0, 39.8], [-40, 39.6], [-60, 39.2]];
    shape(ctx, sand, vgrad(ctx, 32, 40, ['#eadcbc', '#d8c49c', '#c4ac84']), null);
    within(ctx, sand, () => {
      // からの 右下に おちる かげ（光は 左上）
      ctx.fillStyle = rgrad(ctx, 8, 33.4, 34, ['rgba(110,86,52,0.38)', 'rgba(110,86,52,0)']);
      ctx.fillRect(-30, 31, 80, 10);
      sprinkle(ctx, sand, 140, 0.35, 'rgba(120,96,60,0.5)', 6802);
      sprinkle(ctx, sand, 90, 0.3, 'rgba(255,250,236,0.7)', 6803);
      stroke(ctx, top, 'rgba(255,248,230,0.6)', 0.9);
    });
    stroke(ctx, top, 'rgba(150,120,80,0.55)', 0.5);
  },
};

// アオウミウシ（ななめ上から 見た すがた・あたまが 左。はって いる ところ）: せなかの もようと、立って いる 触角・えらが ぜんぶ 見える 角度。
// 比率: せなか（外とう膜）の 長さ 136・見えて いる 高さ 34（＝ 長さの 1/4。ふっくら もりあがった せなか）。
//   前（あたま）も うしろも まるく 先が とがらない（ドーリスの なかまの 外とう膜）。まんなかの すじ（いちばん 高い ところ）は 上から 1/3 の 高さ
//   （ななめ上から 見るので むこうがわの わきばらは ちぢんで 見え、手前の わきばらが ひろく 見える）。
// - からだは 1つの やわらかい かたまり。あし（腹足）は せなかの ふちの すぐ 下に ほそい すそ（すこし あかるい あお）と して 見えるだけ。
//   うしろの とがった 先（しっぽ）が えらの うしろから すこし 出る（からだの 長さの 1/8 ＝ 18）。
//   （まえは せなかの ふたと あしの 板を べつべつに 重ねて、2まいの 板や くつの そこに 見えた（見なおし）ので 作りなおした）
// - あざやかな あお（るり色）。せなかの ふちに ほそい きいろの ふち（ところどころ ゆらぐ）、まんなかに きいろい すじ 1本（触角の あいだ → えらの 前）、
//   その 左右の わきばらに きいろの てん・みじかい すじ（大きさも 間かくも ふぞろい。道路の 線の ように ならべない）
// - 触角 2本: せなかの 前の はしの 上に 立つ。つけねは せなかの 小さな くぼみ（さや）から 出る（ふたに ピンで さした ように 見せない）。
//   じくは すきとおった あお、先は ひだの ある オレンジの こん棒
// - えら: せなかの うしろに 花の ように まるく ならぶ 羽の ような えら 9本。しろくて ふちが オレンジ。ぬれた つや
// アメフラシ（大きくて ちゃいろ・ウサギの 耳の ような 触角）や クリオネ（すきとおって およぐ）と ちがう
const nudibranch = {
  group: 'seaslug', level: 2, similar: ['seahare', 'clione', 'seacucumber'],
  box: [-75, -35, 87, 17],
  draw(ctx) {
    const edge = '#0e2466';
    const yellow = '#f6cf2a';
    const orange = '#ee8418';
    const rnd = seeded(6901);
    // からだの 形（s = 前 0 → うしろ 1）。
    //   yG = 手前の あしの ふち（地面。はしで すこし 上がる）、yM = 手前の せなかの ふち（あしの 上 side ぶん）、yT = 上の りんかく（むこうの せなかの ふち）。
    //   せなかの 高さ D は 前から 4わりの ところが いちばん 高い（あたまは まるく ひくく、うしろへ ゆるく さがる）
    const XH = -72;
    const XR = 64;
    const X = (s) => XH + (XR - XH) * s;
    const pw = (t, e) => Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(t)), e)), 1 / e);
    // 前の はしは みじかく にぶく まるい（上も 下も 前で たてに まわりこむ。前の 絵は 上だけ まるく 下が まっすぐで、船の へさきや スリッパに 見えた＝見なおし 2）
    const yG = (s) => 15.6 - 8 * (1 - pw(2 * s - 1, 1.8));
    const side = (s) => 2.6 + 3.4 * Math.sin(Math.min(1, s / 0.3) * PI / 2) - 0.8 * s;
    const yM = (s) => yG(s) - side(s);
    // せなかの 高さは 前より 2わり 高く（ななめ上から 見て せなかが ひろく 見える）。いちばん 高いのは 前から 4わり
    const D = (s) => 39 * (s < 0.42 ? pw((s - 0.42) / 0.42, 2.1) : pw((s - 0.42) / 0.58, 2.3));
    const yT = (s) => yM(s) - D(s);
    // せなかの 上の 点: v = -1（上の りんかく）→ -0.05（まんなかの すじ＝いちばん 高い）→ +1（手前の ふち）
    const Y = (s, v) => yT(s) + (yM(s) - yT(s)) * (v + 1) / 2;
    const ss = [];
    for (let k = 0; k <= 60; k++) ss.push(0.5 - 0.5 * Math.cos((k / 60) * PI)); // はしほど こまかく（まるい はしを なめらかに）
    const mantle = [...ss.map((s) => [X(s), yT(s)]), ...ss.slice(1, -1).reverse().map((s) => [X(s), yM(s)])];
    // からだ ぜんたいの りんかく（せなか ＋ 手前の わき・あし ＋ うしろの とがった しっぽ）。1つの 形なので つなぎめが ない
    const tail = [[X(1) + 2, yM(1) + 0.8], [70, yG(1) - 4.6], [78, yG(1) - 3], [86, yG(1) - 0.8, 1], [78, yG(1) + 0.6], [70, yG(1) + 0.9]];
    // 前は せなかの ふちが あたまの 上に はりだし、その 下に あしの 前の はしが すこし ひっこんで 見える（はしが まるく、とがらない）
    const body = [...ss.map((s) => [X(s), yT(s)]), ...tail, ...ss.filter((s) => s > 0.06 && s < 1).reverse().map((s) => [X(s), yG(s)]), [XH + 2.4, yG(0.06) - 1.6]];
    shape(ctx, body, null, edge, 1.2);
    // わき・あし（せなかの ふちの 下。ふちの すぐ 下は かげで こく、あしの ふちは すこし あかるい）
    within(ctx, body, () => {
      const sideCols = ['#142f8e', '#1c3ea4', '#2a54c0', '#4070d6'];
      sideCols.forEach((col, k) => {
        const v0 = k / 4;
        const v1 = (k + 1.3) / 4;
        const strip = [...ss.map((s) => [X(s), yM(s) + side(s) * v0 - 0.4]), ...ss.slice().reverse().map((s) => [X(s), yM(s) + side(s) * v1 + 0.6])];
        shape(ctx, strip, col, null);
      });
      // しっぽ（上の 面が 見える。せすじが すこし あかるい）
      shape(ctx, [[X(0.9), yM(0.9) - 2], ...tail.slice(1), [X(0.9), yG(0.9) + 1]], lgrad(ctx, 0, yG(1) - 5, 0, yG(1) + 1, ['#3c70dc', '#2c5ccc', '#2048b4']), null);
      stroke(ctx, [[64, yG(1) - 3.4], [72, yG(1) - 3], [80, yG(1) - 1.8], [85, yG(1) - 0.9]], 'rgba(170,205,255,0.5)', 1);
      stroke(ctx, ss.filter((s) => s > 0.08 && s < 0.97).map((s) => [X(s), yG(s) - 0.6]), 'rgba(170,200,255,0.4)', 0.7);
    });
    // せなか: すじに そった 色の 帯を 重ねて ふっくら した まるみを 出す（まんなかの すじの 少し 手前が いちばん あかるい）
    const ramp = [[-1, [40, 84, 204]], [-0.55, [58, 118, 232]], [-0.2, [86, 148, 248]], [0.12, [76, 136, 244]], [0.45, [52, 102, 222]], [0.75, [34, 74, 192]], [1, [22, 52, 156]]];
    const colAt = (v) => {
      let i = 0;
      while (i < ramp.length - 2 && v > ramp[i + 1][0]) i++;
      const [va, ca] = ramp[i];
      const [vb, cb] = ramp[i + 1];
      const f = Math.max(0, Math.min(1, (v - va) / (vb - va)));
      return `rgb(${ca.map((c, j) => Math.round(c + (cb[j] - c) * f)).join(',')})`;
    };
    within(ctx, mantle, () => {
      const NS = 18;
      for (let k = 0; k < NS; k++) {
        const v0 = -1.05 + (k / NS) * 2.1;
        const v1 = -1.05 + ((k + 1.4) / NS) * 2.1;
        const strip = [...ss.map((s) => [X(s), Y(s, v0)]), ...ss.slice().reverse().map((s) => [X(s), Y(s, v1)])];
        shape(ctx, strip, colAt((v0 + v1) / 2), null);
      }
      // 前と うしろの はしは まるく まわりこむ ので くらく（うしろは 光から とおく もっと くらい）
      ctx.fillStyle = rgrad(ctx, X(0.97), Y(0.97, 0), 30, ['rgba(8,20,90,0.42)', 'rgba(8,20,90,0)']);
      ctx.fillRect(30, -30, 40, 45);
      ctx.fillStyle = rgrad(ctx, XH, Y(0, 0), 14, ['rgba(8,20,90,0.3)', 'rgba(8,20,90,0)']);
      ctx.fillRect(XH - 2, -20, 18, 32);
      // ふちの きいろ（ほそく、ところどころ 太さが ゆらぐ）
      shape(ctx, mantle, null, yellow, 3.2);
      for (let k = 0; k < mantle.length; k += 2 + Math.floor(rnd() * 4)) {
        const [x, y] = mantle[k];
        const [x2, y2] = mantle[(k + 1) % mantle.length];
        oval(ctx, x, y, 1.2 + rnd() * 1.8, 0.9 + rnd() * 0.7, yellow, null, 0, Math.atan2(y2 - y, x2 - x));
      }
      // きいろい ふちの 内がわの うすい かげ（ふちが すこし もりあがって 見える）
      shape(ctx, ss.map((s) => [X(s), Y(s, -0.9)]).concat(ss.slice().reverse().map((s) => [X(s), Y(s, 0.88)])), null, 'rgba(10,30,110,0.22)', 1);
      // まんなかの きいろい すじ（触角の あいだ → えらの 前。見えて いる せなかの まんなかを とおり、ふちの きいろとは はなす。
      // 前の 絵は 上の ふちの すぐ 下を とおり、2本目の ふちどりに 見えた＝見なおし 2）。すこし ゆれて、太さが かわる
      const VM = -0.05;
      const mid = [];
      for (let s = 0.12; s <= 0.78; s += 0.03) mid.push([X(s), Y(s, VM) + Math.sin(s * 37) * 0.3]);
      stroke(ctx, mid, 'rgba(10,30,110,0.3)', 3.2);
      stroke(ctx, mid, yellow, 2);
      for (const [s, l, h] of [[0.24, 5, 1.25], [0.47, 7, 1.4], [0.63, 4, 1.15]]) oval(ctx, X(s), Y(s, VM), l, h, yellow, null, 0, Math.atan2(Y(s + 0.02, VM) - Y(s - 0.02, VM), X(s + 0.02) - X(s - 0.02)));
      // わきばらの きいろの てんと みじかい すじ: 手前（ひろい）と むこう（ちぢむ）。すじは からだの まるみに そって まがる。
      // 場所・大きさ・長さを ふぞろいに（道路の 線の ように 同じ 間かくで ならべない）
      const marks = [];
      for (const [vLo, vHi, n, sc0, seed] of [[0.22, 0.76, 22, 1, 6902], [-0.84, -0.36, 13, 0.75, 6903]]) {
        const r2 = seeded(seed);
        for (let i = 0; i < n; i++) {
          const s = 0.16 + r2() * 0.58;
          const v = vLo + r2() * (vHi - vLo);
          const sc = sc0 * (0.75 + 0.25 * pw(2 * s - 1, 2));
          if (r2() < 0.42) {
            marks.push({ pts: null, x: X(s), y: Y(s, v), r: (0.6 + r2() * 1.1) * sc });
          } else {
            const len = (0.02 + r2() * r2() * 0.08) * sc;
            const dv = (r2() - 0.5) * 0.12;
            marks.push({ pts: [0, 0.5, 1].map((t) => [X(s + len * t), Y(s + len * t, v + dv * t)]), w: (0.9 + r2() * 1) * sc });
          }
        }
      }
      for (const m of marks) {
        if (m.pts) stroke(ctx, m.pts, 'rgba(10,30,110,0.25)', m.w + 0.9);
        else disc(ctx, m.x, m.y + 0.3, m.r + 0.45, 'rgba(10,30,110,0.25)');
      }
      for (const m of marks) {
        if (m.pts) stroke(ctx, m.pts, yellow, m.w);
        else disc(ctx, m.x, m.y, m.r, yellow);
      }
      // ぬれた つや（左上から。まんなかの すじの すぐ 手前に ほそい 光と、ところどころ 小さな 光）
      stroke(ctx, ss.filter((s) => s > 0.1 && s < 0.58).map((s) => [X(s), Y(s, -0.2)]), 'rgba(255,255,255,0.3)', 1.1);
      stroke(ctx, ss.filter((s) => s > 0.07 && s < 0.36).map((s) => [X(s), Y(s, -0.72)]), 'rgba(255,255,255,0.2)', 1.2);
      for (const [s, v] of [[0.21, 0.42], [0.5, 0.36], [0.33, -0.55]]) oval(ctx, X(s), Y(s, v), 2.8, 0.7, 'rgba(255,255,255,0.3)');
    });
    // 触角（むこうの 1本 → 手前の 1本）: せなかの くぼみ（さや）から 立つ。すきとおった あおい じく と ひだの ある オレンジの こん棒（すこし うしろへ たおれる）
    const rhino = (bx, by, h, s) => {
      const lean = 0.26;
      const P = (t, v) => [bx + h * lean * t + v, by - h * t];
      // さや（せなかの 小さな もりあがりと くぼみ）
      oval(ctx, bx + 0.4, by + 0.2, 4.4 * s, 1.9 * s, 'rgba(30,70,190,0.95)', null);
      oval(ctx, bx + 0.4, by - 0.2, 3.2 * s, 1.2 * s, 'rgba(8,24,90,0.75)', null);
      stroke(ctx, [[bx - 3.8 * s, by + 0.6], [bx + 0.4, by + 2 * s], [bx + 4.6 * s, by + 0.6]], 'rgba(170,210,255,0.45)', 0.6);
      // じく（下は さやの 中から）
      shape(ctx, [P(-0.02, -1.9 * s), P(0.36, -1.6 * s), P(0.36, 1.6 * s), P(-0.02, 1.9 * s)], 'rgba(110,160,240,0.95)', 'rgba(14,40,120,0.7)', 0.4);
      stroke(ctx, [P(0.02, -0.6 * s), P(0.34, -0.5 * s)], 'rgba(220,236,255,0.6)', 0.6);
      const L = [];
      const R = [];
      for (let k = 0; k <= 10; k++) {
        const t = 0.3 + (k / 10) * 0.7;
        const w = (1.7 + 2 * Math.sin(((k / 10) * 0.85 + 0.1) * PI)) * s;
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
    // 2本は まんなかの すじを はさんで 立つ（むこうの 1本は すこし 小さく）
    rhino(X(0.15) + 2, Y(0.15, -0.5), 18, 0.82);
    rhino(X(0.13) - 1, Y(0.13, 0.38), 21, 1);
    // えら（せなかの うしろに まるく 立つ 羽の ような えら 9本）: うしろの 羽 → 前の 羽
    const sG = 0.82;
    const gx = X(sG);
    const gy = Y(sG, -0.08);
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
      ctx.beginPath();
      for (const [x, y, x2, y2] of br) { ctx.moveTo(x, y); ctx.lineTo(x2, y2); }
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
      const bx = gx + Math.cos(a) * 5;
      const by = gy + Math.sin(a) * 1.8;
      // 外へ ひらいて 上へ のびる（花の ように）。手前の 羽は みじかく 見える
      const front = Math.sin(a) > 0;
      const tip = [gx + Math.cos(a) * 13.5, gy - (front ? 12 : 16.5) + Math.sin(a) * 3.6];
      plumes.push({ base: [bx, by], tip, z: Math.sin(a) });
    }
    plumes.sort((p, q) => p.z - q.z);
    // えらの つけねの くぼみ（えらは ここから 立つ）
    oval(ctx, gx, gy + 0.4, 7.4, 2.8, 'rgba(30,70,190,0.95)', null);
    oval(ctx, gx, gy, 6, 2.1, 'rgba(8,24,90,0.8)', null);
    for (const p of plumes) feather(p.base, p.tip, 3.2);
  },
};

// ---------- イソギンチャク・サンゴ ----------

// ハタゴイソギンチャク（上から すこし ななめに 見た すがた）: ひらたく 大きく ひろがった 口の 面（口盤）が、
// 波うつ ひだの ある じゅうたんの ように 見える 角度（上下を 0.6ばいに ちぢめた）。からだ（体柱）は 岩の すきまに かくれ、手前の ふちの 下に ほんの すこし だけ。
// 比率: 口盤の はば 168。触手は みじかく（長さ 2.4〜3.8 ＝ 口盤の はばの 1/50〜1/45）、面 ぜんぶに びっしり。長い ゆびの 形に しない。
// - 触手は 先の まるい みじかい ゆびの 形で、口盤より あかるい 色（点や ごまに 見えない 太さ 2）。ひだの もりあがりに おおく、谷に すくない
// - ふちの 触手は りんかくから 外へ はみだす（かげの 絵でも ふちが けば立って 見える。なめらかな 雲の 形に しない）
// - ふちは ふかく 波うって ひだに なる（スカートの フリルの ように。ひだの おくは くらく、もりあがりは あかるい）
// - まんなかに 口が 1つ（細長い だ円。まわりに 触手の ない 小さな ところ）
// - 色は ちゃいろ〜みどりがかった ちゃいろ（体の 中の 藻の 色）。触手の 先が ところどころ むらさき（大きさ ふぞろいの むらで。点の 列に しない）。クマノミは 描かない
// - 体柱を 大きく 見せると カップケーキや マフィンに 見えた（見なおし）ので、手前の ふちの 下に うすい かげの すじ だけ
// - 重く ならない ように、触手は 1本ずつ 描かず、同じ 色の ものを 1つの パスに まとめる（かげ・2色の からだ・先の 光・むらさき の 5回）
const seaanemone = {
  group: 'anthozoa', level: 2, similar: ['coral', 'jellyfish', 'urchin', 'beadletAnemone'],
  box: [-92, -58, 95, 52],
  draw(ctx) {
    const edge = '#4a3e1a';
    const cx = 0;
    const cy = -2;
    const RX = 84;
    const RY = 50;
    // 口盤の ふち: ふかい ひだ（大小 2つの 波を かさね、ひだごとに すこし ずらす）
    const N = 140;
    const fold = [];
    for (let k = 0; k < N; k++) {
      const a = (k / N) * PI * 2;
      fold.push(Math.sin(a * 9 + 0.4) * 0.07 + Math.sin(a * 16 + 1.1) * 0.035 + Math.sin(a * 5) * 0.03);
    }
    const foldAt = (a) => {
      const t = ((((a / (PI * 2)) % 1) + 1) % 1) * N;
      const i = Math.floor(t);
      return fold[i % N] + (fold[(i + 1) % N] - fold[i % N]) * (t - i);
    };
    // 口盤の 上の 点（a = 角度、d = まんなか 0 → ふち 1）。ひだの 高さは ふちに ちかい ほど 大きい（ななめから 見た ひだの もりあがり）
    const ramp = (d) => Math.max(0, Math.min(1, (d - 0.5) / 0.5)) ** 1.5;
    const at = (a, d) => {
      const f = foldAt(a) * ramp(d);
      return [cx + Math.cos(a) * RX * d * (1 + f), cy + Math.sin(a) * RY * d * (1 + f * 0.6) - f * 26];
    };
    const rim = [];
    for (let k = 0; k < N; k++) rim.push(at((k / N) * PI * 2, 1));
    // からだ（体柱）: 手前の ふちの 下に ほんの すこし（岩の すきまに うまって いる）
    const col = [[-20, 38], [-19.4, 48], [-10, 49.8], [0, 50.4], [10, 49.8], [19.4, 48], [20, 38]];
    shape(ctx, col, lgrad(ctx, -20, 0, 20, 0, ['#8e7454', '#7a6044', '#58442e']), edge, 0.5);
    within(ctx, col, () => {
      ctx.fillStyle = vgrad(ctx, 40, 51, ['rgba(40,28,12,0.8)', 'rgba(40,28,12,0.45)']);
      ctx.fillRect(-30, 36, 60, 20);
    });
    // 口盤の 地（ちゃいろ〜みどりがかった ちゃいろ）
    shape(ctx, rim, rgrad(ctx, -24, -24, 110, ['#9a8c50', '#7e7040', '#605228', '#42381a']), edge, 0.7);
    const rnd = seeded(7002);
    within(ctx, rim, () => {
      // ひだの かげと 光: ふちから 内へ のびる くさび（ひだの おくは くらく、もりあがりは あかるい）
      // （こさを 4だんに まとめて、だんごとに 1つの パスで 描く。1本ずつ 描くと おそい）
      for (const [lo2, hi2, color] of [[-1, -0.07, 'rgba(30,22,6,0.5)'], [-0.07, -0.02, 'rgba(30,22,6,0.26)'], [0.03, 0.07, 'rgba(240,228,170,0.12)'], [0.07, 1, 'rgba(240,228,170,0.22)']]) {
        ctx.beginPath();
        for (let k = 0; k < N; k++) {
          const f = fold[k];
          if (f < lo2 || f >= hi2) continue;
          const a = (k / N) * PI * 2;
          const [x, y] = rim[k];
          const [x2, y2] = at(a, 0.78);
          const [x3, y3] = at(a, 0.58);
          ctx.moveTo(x, y);
          ctx.lineTo(x2, y2 + 1);
          ctx.lineTo(x3, y3);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      // ひだの おりめ（谷の ところから 内へ）
      ctx.beginPath();
      for (let k = 1; k < N - 1; k++) {
        if (fold[k] < fold[k - 1] && fold[k] < fold[k + 1] && fold[k] < -0.03) {
          const a = (k / N) * PI * 2;
          ctx.moveTo(...rim[k]);
          const [x2, y2] = at(a, 0.86);
          const [x3, y3] = at(a + 0.04, 0.7);
          ctx.lineTo(x2, y2 + 1.2);
          ctx.lineTo(x3, y3);
        }
      }
      ctx.strokeStyle = 'rgba(24,16,4,0.5)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // 口の まわりの 触手の ない ところ（すこし あかるく なめらか）と みぞ
      oval(ctx, cx, cy, 15, 9.6, 'rgba(176,160,100,0.9)');
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * PI * 2;
        ctx.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 3.6);
        ctx.lineTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 9);
      }
      ctx.strokeStyle = 'rgba(80,64,30,0.35)';
      ctx.lineWidth = 0.6;
      ctx.stroke();
    });
    // みじかい 触手（びっしり）: 面に 立つ ので 画面では 上むき（すこし 外へ かたむく）の みじかい ゆび。
    // ひだの もりあがりに おおく、谷（くらい ところ）では すこし へらす
    // （1350本 だと 描く 時間が 28ms 近く かかったので 1040本に へらした。びっしり 見える こさは かわらない）
    const tent = [];
    for (let i = 0; i < 1040; i++) {
      const a = rnd() * PI * 2;
      const d = Math.sqrt(rnd()) * 1.0;
      const f = foldAt(a);
      if (f < -0.02 && rnd() < Math.min(0.6, -f * 8) * ramp(d)) continue;
      const [x, y] = at(a, d);
      if (((x - cx) / 15.5) ** 2 + ((y - cy) / 10) ** 2 < 1) continue;
      const l = 2.1 + rnd() * 1.2;
      const lean = (rnd() - 0.5) * 0.9 + ((x - cx) / RX) * 0.6;
      tent.push([x, y, x + lean * l * 0.5, y - l * (0.75 + 0.25 * (1 - d)), rnd()]);
    }
    // ふちの 触手: りんかくから 外へ（上の ふちでは 上へ、手前の ふちでは ふちを こえて 下へ）。かげの 絵でも ふちが けば立つ
    for (let k = 0; k < N * 1.7; k++) {
      const kk = k / 1.7 + rnd() * 0.5;
      const i = Math.floor(kk) % N;
      const [x, y] = rim[i];
      const [px, py] = rim[(i + N - 1) % N];
      const [qx, qy] = rim[(i + 1) % N];
      const l0 = Math.hypot(qx - px, qy - py) || 1;
      const nx = (qy - py) / l0;
      const ny = -(qx - px) / l0;
      const l = 2 + rnd() * 1.6;
      const bx = x - nx * 1.2;
      const by = y - ny * 1.2;
      tent.push([bx, by, bx + (nx * 0.8 + (rnd() - 0.5) * 0.5) * l, by + (ny * 0.8 - 0.35) * l, rnd()]);
    }
    const path = (list, f0, f1, dx = 0, dy = 0) => {
      ctx.beginPath();
      for (const [x, y, x2, y2] of list) {
        ctx.moveTo(x + (x2 - x) * f0 + dx, y + (y2 - y) * f0 + dy);
        ctx.lineTo(x + (x2 - x) * f1 + dx, y + (y2 - y) * f1 + dy);
      }
    };
    // かげ（右下に ずらした こい 色。はしは まるく しない＝かるい）
    ctx.lineCap = 'butt';
    path(tent, 0.1, 1, 0.6, 0.75);
    ctx.strokeStyle = 'rgba(36,28,8,0.4)';
    ctx.lineWidth = 2.1;
    ctx.stroke();
    // からだ（先が まるい ゆび）と 先の 光（ゆびの 先が ふくらんで あかるい）
    ctx.lineCap = 'round';
    path(tent, 0, 1);
    ctx.strokeStyle = '#a29454';
    ctx.lineWidth = 1.9;
    ctx.stroke();
    path(tent, 0.6, 1, -0.15, -0.2);
    ctx.strokeStyle = 'rgba(222,212,150,0.8)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // 先が むらさきの 触手: 大きさ ふぞろいの むら 4つ（ふちに ちかい ひだの 上）の 中だけ。むらさきは 先の 3分の1 だけで、
    // 下の 3分の2 は ふつうの 触手の 色（前の 絵は 先の 4わりを 太く ぬり、ちらばって いたので、むらさきの つぶを まいた ように 見えた＝見なおし 2）
    const patches = [[-3.6, 0.82, 16, 8], [-1.0, 0.9, 13, 7], [0.5, 0.74, 15, 8], [2.3, 0.86, 11, 6]].map(([a, d, rx, ry]) => [...at(a, d), rx, ry]);
    const purple = tent.filter(([x, y, , , r]) => r < 0.88 && patches.some(([px, py, rx, ry]) => ((x - px) / rx) ** 2 + ((y - py) / ry) ** 2 < 1));
    path(purple, 0.67, 1, -0.1, -0.1);
    ctx.strokeStyle = 'rgba(146,92,196,0.9)';
    ctx.lineWidth = 1.35;
    ctx.stroke();
    // 光（左上）と、手前の ふちの かげ
    within(ctx, rim, () => {
      ctx.fillStyle = rgrad(ctx, -30, -30, 60, ['rgba(255,250,220,0.16)', 'rgba(255,250,220,0)']);
      ctx.fillRect(-90, -60, 120, 80);
      ctx.fillStyle = vgrad(ctx, 20, 50, ['rgba(30,22,6,0)', 'rgba(30,22,6,0.25)']);
      ctx.fillRect(-90, 20, 180, 32);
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
    shape(ctx, skirt, vgrad(ctx, 40, 53, ['#b48a5a', '#a07848', '#84603a']), null);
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
  hairycrab: [[-24, -4], [0, 30], [40, -6], [14, -2]],
  americanlobster: [[-80, -26], [10, -44], [-62, 0], [-24, 2]],
  blueringedoctopus: [[-8, -36], [6, -32], [-46, -15]],
  manilaclam: [[18, -3], [-34, -8], [-44, 14], [69, -7]],
  nudibranch: [[-20, 2], [-31, -11.5], [-52, -13.5], [40, -17]],
  seaanemone: [[-40, -20], [74, 16], [0, -2], [30, 12]],
  coral: [[-2, 14], [-10, -48], [-20, 34], [22, 34]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
