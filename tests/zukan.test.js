// zukan.test.js — ずかん画（js/zukan/）の データと 絵の 検査（v0.19.0。別冊05 §7）
// 実行方法: node tests/zukan.test.js
// ①いままでの なかまの ID が ぜんぶ ある（ずかんの 記録が 消えない） ②文字は ひらがな・カタカナ・すうじ だけ
// ③見分けポイントが 2つ いじょう ④なかま・にている 相手が 正しい ⑤描いても エラーが 出ない・はこの 中に おさまる

import assert from 'node:assert';
import { BLOCK_SETS } from '../js/games/balance/game.js';
import { loadZukanSet, makeSet, hasZukanArt, mergeCatalogs } from '../js/zukan/registry.js';
import * as insectCatalog1 from '../js/zukan/catalog/insect.js';
import * as insectCatalog2 from '../js/zukan/catalog/insect2.js';
import * as insectCatalog3 from '../js/zukan/catalog/insect3.js';
import * as insectCatalog4 from '../js/zukan/catalog/insect4.js';
import * as insectCatalog5 from '../js/zukan/catalog/insect5.js';
import * as insectCatalog6 from '../js/zukan/catalog/insect6.js';
import { ZUKAN_TEXT as insectText } from '../js/i18n/zukan/insect.js';
import * as seaCatalog1 from '../js/zukan/catalog/sea.js';
import * as seaCatalog2 from '../js/zukan/catalog/sea2.js';
import * as seaCatalog3 from '../js/zukan/catalog/sea3.js';
import * as seaCatalog4 from '../js/zukan/catalog/sea4.js';
import * as seaCatalog5 from '../js/zukan/catalog/sea5.js';
import * as seaCatalog6 from '../js/zukan/catalog/sea6.js';
import * as seaCatalog7 from '../js/zukan/catalog/sea7.js';
import * as seaCatalog8 from '../js/zukan/catalog/sea8.js';
import * as seaCatalog9 from '../js/zukan/catalog/sea9.js';
import * as seaCatalog10 from '../js/zukan/catalog/sea10.js';
import * as seaCatalog11 from '../js/zukan/catalog/sea11.js';
import * as seaCatalog12 from '../js/zukan/catalog/sea12.js';
import * as seaCatalog13 from '../js/zukan/catalog/sea13.js';
import * as seaCatalog14 from '../js/zukan/catalog/sea14.js';
import * as seaCatalog15 from '../js/zukan/catalog/sea15.js';
import * as seaCatalog16 from '../js/zukan/catalog/sea16.js';
import * as seaCatalog17 from '../js/zukan/catalog/sea17.js';
import * as seaCatalog18 from '../js/zukan/catalog/sea18.js';
import * as seaCatalog19 from '../js/zukan/catalog/sea19.js';
import * as seaCatalog20 from '../js/zukan/catalog/sea20.js';
import * as seaCatalog21 from '../js/zukan/catalog/sea21.js';
import * as seaCatalog22 from '../js/zukan/catalog/sea22.js';
import * as seaCatalog23 from '../js/zukan/catalog/sea23.js';
import * as seaCatalog24 from '../js/zukan/catalog/sea24.js';
import * as seaCatalog25 from '../js/zukan/catalog/sea25.js';
import * as seaCatalog26 from '../js/zukan/catalog/sea26.js';
import * as seaCatalog27 from '../js/zukan/catalog/sea27.js';
import * as seaCatalog28 from '../js/zukan/catalog/sea28.js';
import * as seaCatalog29 from '../js/zukan/catalog/sea29.js';
import * as seaCatalog30 from '../js/zukan/catalog/sea30.js';
import { ZUKAN_TEXT as seaText } from '../js/i18n/zukan/sea.js';
import * as animalCatalog1 from '../js/zukan/catalog/animal.js';
import * as animalCatalog2 from '../js/zukan/catalog/animal2.js';
import * as animalCatalog3 from '../js/zukan/catalog/animal3.js';
import * as animalCatalog4 from '../js/zukan/catalog/animal4.js';
import * as animalCatalog5 from '../js/zukan/catalog/animal5.js';
import * as animalCatalog6 from '../js/zukan/catalog/animal6.js';
import * as animalCatalog7 from '../js/zukan/catalog/animal7.js';
import * as animalCatalog8 from '../js/zukan/catalog/animal8.js';
import * as animalCatalog9 from '../js/zukan/catalog/animal9.js';
import * as animalCatalog10 from '../js/zukan/catalog/animal10.js';
import * as animalCatalog11 from '../js/zukan/catalog/animal11.js';
import * as animalCatalog12 from '../js/zukan/catalog/animal12.js';
import * as animalCatalog13 from '../js/zukan/catalog/animal13.js';
import * as animalCatalog14 from '../js/zukan/catalog/animal14.js';
import * as animalCatalog15 from '../js/zukan/catalog/animal15.js';
import * as animalCatalog16 from '../js/zukan/catalog/animal16.js';
import * as animalCatalog17 from '../js/zukan/catalog/animal17.js';
import * as animalCatalog18 from '../js/zukan/catalog/animal18.js';
import * as animalCatalog19 from '../js/zukan/catalog/animal19.js';
import { ZUKAN_TEXT as animalText } from '../js/i18n/zukan/animal.js';
import * as birdCatalog1 from '../js/zukan/catalog/bird.js';
import * as birdCatalog2 from '../js/zukan/catalog/bird2.js';
import * as birdCatalog3 from '../js/zukan/catalog/bird3.js';
import * as birdCatalog4 from '../js/zukan/catalog/bird4.js';
import * as birdCatalog5 from '../js/zukan/catalog/bird5.js';
import * as birdCatalog6 from '../js/zukan/catalog/bird6.js';
import * as birdCatalog7 from '../js/zukan/catalog/bird7.js';
import * as birdCatalog8 from '../js/zukan/catalog/bird8.js';
import * as birdCatalog9 from '../js/zukan/catalog/bird9.js';
import * as birdCatalog10 from '../js/zukan/catalog/bird10.js';
import * as birdCatalog11 from '../js/zukan/catalog/bird11.js';
import * as birdCatalog12 from '../js/zukan/catalog/bird12.js';
import * as birdCatalog13 from '../js/zukan/catalog/bird13.js';
import * as birdCatalog14 from '../js/zukan/catalog/bird14.js';
import * as birdCatalog15 from '../js/zukan/catalog/bird15.js';
import * as birdCatalog16 from '../js/zukan/catalog/bird16.js';
import * as birdCatalog17 from '../js/zukan/catalog/bird17.js';
import * as birdCatalog18 from '../js/zukan/catalog/bird18.js';
import * as birdCatalog19 from '../js/zukan/catalog/bird19.js';
import * as birdCatalog20 from '../js/zukan/catalog/bird20.js';
import * as birdCatalog21 from '../js/zukan/catalog/bird21.js';
import * as birdCatalog22 from '../js/zukan/catalog/bird22.js';
import * as birdCatalog23 from '../js/zukan/catalog/bird23.js';
import * as birdCatalog24 from '../js/zukan/catalog/bird24.js';
import { ZUKAN_TEXT as birdText } from '../js/i18n/zukan/bird.js';
import * as freshCatalog1 from '../js/zukan/catalog/fresh.js';
import * as freshCatalog2 from '../js/zukan/catalog/fresh2.js';
import * as freshCatalog3 from '../js/zukan/catalog/fresh3.js';
import * as freshCatalog4 from '../js/zukan/catalog/fresh4.js';
import * as freshCatalog5 from '../js/zukan/catalog/fresh5.js';
import * as freshCatalog6 from '../js/zukan/catalog/fresh6.js';
import * as freshCatalog7 from '../js/zukan/catalog/fresh7.js';
import * as freshCatalog8 from '../js/zukan/catalog/fresh8.js';
import * as freshCatalog9 from '../js/zukan/catalog/fresh9.js';
import * as freshCatalog10 from '../js/zukan/catalog/fresh10.js';
import * as freshCatalog11 from '../js/zukan/catalog/fresh11.js';
import * as freshCatalog12 from '../js/zukan/catalog/fresh12.js';
import * as freshCatalog13 from '../js/zukan/catalog/fresh13.js';
import * as freshCatalog14 from '../js/zukan/catalog/fresh14.js';
import * as freshCatalog15 from '../js/zukan/catalog/fresh15.js';
import * as freshCatalog16 from '../js/zukan/catalog/fresh16.js';
import * as freshCatalog17 from '../js/zukan/catalog/fresh17.js';
import * as freshCatalog18 from '../js/zukan/catalog/fresh18.js';
import * as freshCatalog19 from '../js/zukan/catalog/fresh19.js';
import * as freshCatalog20 from '../js/zukan/catalog/fresh20.js';
import * as freshCatalog21 from '../js/zukan/catalog/fresh21.js';
import { ZUKAN_TEXT as freshText } from '../js/i18n/zukan/fresh.js';
import * as deepCatalog1 from '../js/zukan/catalog/deep.js';
import * as deepCatalog2 from '../js/zukan/catalog/deep2.js';
import * as deepCatalog3 from '../js/zukan/catalog/deep3.js';
import * as deepCatalog4 from '../js/zukan/catalog/deep4.js';
import * as deepCatalog5 from '../js/zukan/catalog/deep5.js';
import * as deepCatalog6 from '../js/zukan/catalog/deep6.js';
import * as deepCatalog7 from '../js/zukan/catalog/deep7.js';
import * as deepCatalog8 from '../js/zukan/catalog/deep8.js';
import * as deepCatalog9 from '../js/zukan/catalog/deep9.js';
import * as deepCatalog10 from '../js/zukan/catalog/deep10.js';
import * as deepCatalog11 from '../js/zukan/catalog/deep11.js';
import * as deepCatalog12 from '../js/zukan/catalog/deep12.js';
import * as deepCatalog13 from '../js/zukan/catalog/deep13.js';
import * as deepCatalog14 from '../js/zukan/catalog/deep14.js';
import { ZUKAN_TEXT as deepText } from '../js/i18n/zukan/deep.js';
import * as dinoCatalog1 from '../js/zukan/catalog/dino.js';
import * as dinoCatalog2 from '../js/zukan/catalog/dino2.js';
import * as dinoCatalog3 from '../js/zukan/catalog/dino3.js';
import * as dinoCatalog4 from '../js/zukan/catalog/dino4.js';
import * as dinoCatalog5 from '../js/zukan/catalog/dino5.js';
import * as dinoCatalog6 from '../js/zukan/catalog/dino6.js';
import * as dinoCatalog7 from '../js/zukan/catalog/dino7.js';
import * as dinoCatalog8 from '../js/zukan/catalog/dino8.js';
import * as dinoCatalog9 from '../js/zukan/catalog/dino9.js';
import * as dinoCatalog10 from '../js/zukan/catalog/dino10.js';
import * as dinoCatalog11 from '../js/zukan/catalog/dino11.js';
import { ZUKAN_TEXT as dinoText } from '../js/i18n/zukan/dino.js';
import * as herpCatalog1 from '../js/zukan/catalog/herp.js';
import * as herpCatalog2 from '../js/zukan/catalog/herp2.js';
import * as herpCatalog3 from '../js/zukan/catalog/herp3.js';
import * as herpCatalog4 from '../js/zukan/catalog/herp4.js';
import * as herpCatalog5 from '../js/zukan/catalog/herp5.js';
import * as herpCatalog6 from '../js/zukan/catalog/herp6.js';
import * as herpCatalog7 from '../js/zukan/catalog/herp7.js';
import * as herpCatalog8 from '../js/zukan/catalog/herp8.js';
import * as herpCatalog9 from '../js/zukan/catalog/herp9.js';
import * as herpCatalog10 from '../js/zukan/catalog/herp10.js';
import * as herpCatalog11 from '../js/zukan/catalog/herp11.js';
import * as herpCatalog12 from '../js/zukan/catalog/herp12.js';
import * as herpCatalog13 from '../js/zukan/catalog/herp13.js';
import * as herpCatalog14 from '../js/zukan/catalog/herp14.js';
import * as herpCatalog15 from '../js/zukan/catalog/herp15.js';
import * as herpCatalog16 from '../js/zukan/catalog/herp16.js';
import * as herpCatalog17 from '../js/zukan/catalog/herp17.js';
import * as herpCatalog18 from '../js/zukan/catalog/herp18.js';
import { ZUKAN_TEXT as herpText } from '../js/i18n/zukan/herp.js';
import * as plantCatalog1 from '../js/zukan/catalog/plant.js';
import * as plantCatalog2 from '../js/zukan/catalog/plant2.js';
import * as plantCatalog3 from '../js/zukan/catalog/plant3.js';
import * as plantCatalog4 from '../js/zukan/catalog/plant4.js';
import * as plantCatalog5 from '../js/zukan/catalog/plant5.js';
import * as plantCatalog6 from '../js/zukan/catalog/plant6.js';
import * as plantCatalog7 from '../js/zukan/catalog/plant7.js';
import * as plantCatalog8 from '../js/zukan/catalog/plant8.js';
import * as plantCatalog9 from '../js/zukan/catalog/plant9.js';
import * as plantCatalog10 from '../js/zukan/catalog/plant10.js';
import * as plantCatalog11 from '../js/zukan/catalog/plant11.js';
import * as plantCatalog12 from '../js/zukan/catalog/plant12.js';
import * as plantCatalog13 from '../js/zukan/catalog/plant13.js';
import * as plantCatalog14 from '../js/zukan/catalog/plant14.js';
import * as plantCatalog15 from '../js/zukan/catalog/plant15.js';
import * as plantCatalog16 from '../js/zukan/catalog/plant16.js';
import * as plantCatalog17 from '../js/zukan/catalog/plant17.js';
import * as plantCatalog18 from '../js/zukan/catalog/plant18.js';
import * as plantCatalog19 from '../js/zukan/catalog/plant19.js';
import * as plantCatalog20 from '../js/zukan/catalog/plant20.js';
import * as plantCatalog21 from '../js/zukan/catalog/plant21.js';
import * as plantCatalog22 from '../js/zukan/catalog/plant22.js';
import * as plantCatalog23 from '../js/zukan/catalog/plant23.js';
import * as plantCatalog24 from '../js/zukan/catalog/plant24.js';
import * as plantCatalog25 from '../js/zukan/catalog/plant25.js';
import { ZUKAN_TEXT as plantText } from '../js/i18n/zukan/plant.js';
import { ZUKAN_ONLY_SETS } from '../js/games/guess/game.js';

const KANJI = /[一-鿿㐀-䶿]/;

// 描いた 点を あつめる にせの キャンバス（はこから はみだして いないか 見る）
function fakeCtx() {
  const pts = [];
  let m = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const push = (x, y) => pts.push([m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
  const grad = { addColorStop() {} };
  const ctx = {
    pts,
    save() { stack.push(m.slice()); },
    restore() { m = stack.pop() ?? [1, 0, 0, 1, 0, 0]; },
    scale(sx, sy) { m = [m[0] * sx, m[1] * sx, m[2] * sy, m[3] * sy, m[4], m[5]]; },
    translate(tx, ty) { m = [m[0], m[1], m[2], m[3], m[0] * tx + m[2] * ty + m[4], m[1] * tx + m[3] * ty + m[5]]; },
    setTransform(a, b, c, d, e, f) { m = [a, b, c, d, e, f]; },
    moveTo: push,
    lineTo: push,
    bezierCurveTo(a, b, c, d, x, y) { push(x, y); },
    arc(x, y, r) { push(x - r, y - r); push(x + r, y + r); },
    ellipse(x, y, rx, ry) { const r = Math.max(rx, ry); push(x - r, y - r); push(x + r, y + r); },
    fillRect() {},
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
  };
  for (const k of ['beginPath', 'closePath', 'fill', 'stroke', 'clip']) ctx[k] = () => {};
  return ctx;
}

function checkSet(set, catalog, words) {
  const z = makeSet(catalog, words);
  const ids = z.ids;
  // ずかんだけの なかま（v0.26.0。はちゅうるい・りょうせいるい）は つみきが ないので この 2つは なし
  const old = BLOCK_SETS[set]?.adult ?? [];
  for (const id of old) assert.ok(ids.includes(id), `${set}: いままでの ID ${id} が ずかん画に ない（記録が 消える）`);
  // かんたん〜おとなの 顔ぶれも ぜんぶ 描ける
  if (BLOCK_SETS[set]) for (const level of ['easy', 'normal', 'hard', 'adult']) for (const id of BLOCK_SETS[set][level]) assert.ok(z.art(id), `${set}/${level}: ${id}`);

  // 目（もく）: どの なかま（科）も ちょうど 1つの 目に 入る（v0.19.4）
  const inOrders = catalog.ORDERS.flatMap((o) => o.groups);
  assert.deepStrictEqual([...inOrders].sort(), [...catalog.GROUPS].sort(), `${set}: 目に 入って いない／2つの 目に 入って いる なかまが ある`);
  for (const o of catalog.ORDERS) {
    assert.ok(words.orders[o.key] && !KANJI.test(words.orders[o.key]), `${set}: 目の 名前 ${o.key}`);
    // 分類の 目: タブ＝目の なかま（むし）は taxOrders、いろいろな 目が まざる なかま（うみ）は 種類ごとの order（下で 検査）
    if (words.taxOrders) assert.ok(/^[ァ-ヶー]+$/.test(words.taxOrders[o.key] ?? ''), `${set}: 分類の 目の 名前 ${o.key}`);
    assert.ok(o.groups.some((g) => Object.values(catalog.SPECIES).some((sp) => sp.group === g)), `${set}: 目 ${o.key} に 種類が ない`);
  }
  for (const g of catalog.GROUPS) {
    assert.ok(words.groups[g], `${set}: なかまの 名前 ${g}`);
    assert.ok(!KANJI.test(words.groups[g]), `${set}: 漢字なし ${words.groups[g]}`);
  }
  const names = new Set();
  for (const id of ids) {
    const sp = catalog.SPECIES[id];
    const info = words.species[id];
    assert.ok(info, `${set}: ${id} の 文字が ない`);
    assert.ok(catalog.GROUPS.includes(sp.group), `${id}: なかま ${sp.group}`);
    assert.ok([1, 2, 3].includes(sp.level), `${id}: level`);
    assert.ok(Array.isArray(sp.similar) && sp.similar.length >= 1, `${id}: にている なかま`);
    for (const other of sp.similar) {
      assert.ok(catalog.SPECIES[other], `${id}: にている ${other} が いない`);
      assert.notStrictEqual(other, id, `${id}: 自分を にている に 入れない`);
    }
    // 名前は カタカナ（のばす ぼう・なかぐろ・かっこ つき）
    assert.ok(/^[ァ-ヶー・（）]+$/.test(info.name), `${id}: 名前は カタカナ ${info.name}`);
    assert.ok(!names.has(info.name), `${id}: 名前が かさなる ${info.name}`);
    names.add(info.name);
    assert.ok(info.marks.length >= 2, `${id}: 見分けポイントは 2つ いじょう`);
    // 見分けポイントの 印（v0.19.3）: 文字と 同じ 数で、絵の はこの 中
    assert.ok(Array.isArray(sp.marks) && sp.marks.length === info.marks.length, `${id}: 印の 数（${sp.marks?.length}）が 見分けポイントの 数（${info.marks.length}）と ちがう`);
    // 2まいめの 絵（v0.33.2）: 1まいの 絵では つたわりにくい 種類は、詳細ページに 2まいめ（sp.alt）を 出す。
    // 印は 見える ほうの 絵に つける（1まいめの 印が null なら「2まいめ だけ」）。どの 見分けポイントも どちらかの 絵に 印が ある
    const shown = new Set();
    const inBox = ([mx, my], [bx0, by0, bx1, by1], where) =>
      assert.ok(mx >= bx0 && mx <= bx1 && my >= by0 && my <= by1, `${id}: ${where}印 ${mx},${my} が 絵の はこの 外`);
    sp.marks.forEach((p, i) => {
      if (!p) return;
      inBox(p, sp.box, '');
      shown.add(i);
    });
    if (sp.alt) {
      assert.ok(Array.isArray(info.views) && info.views.length === 2 && info.views.every((v) => typeof v === 'string' && v.length > 0 && !KANJI.test(v)), `${id}: 2まいの 絵の 見出し（views）`);
      assert.ok(Array.isArray(sp.alt.marks), `${id}: 2まいめの 印`);
      for (const [i, mx, my] of sp.alt.marks) {
        assert.ok(Number.isInteger(i) && i >= 0 && i < info.marks.length, `${id}: 2まいめの 印の 番号 ${i}`);
        inBox([mx, my], sp.alt.box, '2まいめの ');
        shown.add(i);
      }
      checkArt(`${id}（2まいめ）`, z.altArt(id));
    } else {
      assert.strictEqual(info.views, undefined, `${id}: 2まいめの 絵が ないのに 見出し（views）が ある`);
    }
    for (let i = 0; i < info.marks.length; i++) assert.ok(shown.has(i), `${id}: 見分けポイント ${i + 1} の 印が どの 絵にも ない`);
    // ぶんるい（v0.19.5）: 科・属は カタカナ
    // 目は カタカナ。カタカナの 名前が 資料で たしかめられない 目（有毛目・被甲目。v0.21.8／板足目。v0.24.0／きょうりゅうの 竜盤目・鳥盤目。v0.25.0／翼竜目・首長竜目・魚竜目。v0.30.0）だけ ひらがなの 読み
    assert.ok(/^[ァ-ヶー]+$/.test(z.taxOrderOf(id)) || ['ゆうもう', 'ひこう', 'ばんそく', 'りゅうばん', 'ちょうばん', 'よくりゅう', 'くびながりゅう', 'ぎょりゅう', 'ばんりゅう'].includes(z.taxOrderOf(id)), `${id}: 目 ${z.taxOrderOf(id)}`);
    assert.ok(/^[ァ-ヶー]+$/.test(info.family ?? ''), `${id}: 科 ${info.family}`);
    assert.ok(/^[ァ-ヶー]+$/.test(info.genus ?? ''), `${id}: 属 ${info.genus}`);
    for (const str of [info.name, info.size, info.where, ...info.marks, ...(info.views ?? [])]) {
      assert.ok(typeof str === 'string' && str.length > 0, `${id}: 文字が からっぽ`);
      assert.ok(!KANJI.test(str), `${id}: 漢字を つかわない「${str}」`);
    }
    // 描く: エラーなし・点が はこ（＋すこしの ゆとり）に おさまる
    checkArt(id, z.art(id));
  }
  return ids.length;
}

// 絵 1まいを 描いて、はこに おさまるか・はこが 大きすぎないかを 見る（2まいめの 絵も 同じ。v0.33.2）
function checkArt(id, art) {
  assert.ok(art && art.w > 0 && art.h > 0, `${id}: はこ`);
  const ctx = fakeCtx();
  art.draw(ctx);
  assert.ok(ctx.pts.length > 50, `${id}: なにか 描いている`);
  const slack = 6;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of ctx.pts) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  assert.ok(x0 >= art.minX - slack && x1 <= art.minX + art.w + slack && y0 >= art.minY - slack && y1 <= art.minY + art.h + slack,
    `${id}: はこから はみだす（描いた はんい ${x0.toFixed(0)},${y0.toFixed(0)}〜${x1.toFixed(0)},${y1.toFixed(0)}）`);
  // はこが 大きすぎても 絵が 小さく なる
  assert.ok(x1 - x0 >= art.w * 0.85 && y1 - y0 >= art.h * 0.85, `${id}: はこが 大きすぎる（描いた はんい ${(x1 - x0).toFixed(0)}×${(y1 - y0).toFixed(0)}、はこ ${art.w}×${art.h}）`);
}

assert.ok(hasZukanArt('insect'));
assert.ok(!hasZukanArt('pref'), 'ちずは ずかん画に しない');
// むしは 絵の ファイルが 6つ（v0.19.10・v0.19.12・v0.38.0）。同じ ID が 2つの ファイルに ない こと
{
  const seen = new Set();
  for (const [file, cat] of [['insect', insectCatalog1], ['insect2', insectCatalog2], ['insect3', insectCatalog3], ['insect4', insectCatalog4], ['insect5', insectCatalog5], ['insect6', insectCatalog6]]) {
    for (const id of Object.keys(cat.SPECIES)) {
      assert.ok(!seen.has(id), `${file} の ${id} が ほかの ファイルと かさなる`);
      seen.add(id);
    }
  }
}
const insectCatalog = mergeCatalogs(insectCatalog1, insectCatalog2, insectCatalog3, insectCatalog4, insectCatalog5, insectCatalog6);
const n = checkSet('insect', insectCatalog, insectText);
assert.strictEqual(n, 120); // v0.38.0 で 120種（insect4〜insect6 に 30種）
// 目が まざる 2つの タブ（v0.38.0）は 種類ごとに 目を 書く
for (const [id, sp] of Object.entries(insectCatalog.SPECIES)) {
  if (['fly', 'earwig', 'antlion', 'pillBug', 'spider', 'snail'].includes(sp.group)) assert.ok(insectText.species[id].order, `${id}: 目が まざる タブの 種類は order を 書く`);
}
// 文字だけ あって 絵が ない 種類が ない こと
for (const id of Object.keys(insectText.species)) assert.ok(insectCatalog.SPECIES[id], `文字だけ ある: ${id}`);

// うみ（v0.20.0）: はじめの 30種。目は 種類ごと。v0.20.6 で 30種を 足して 60種、v0.32.0 で 20種を 足して 80種、v0.33.0 で 20種を 足して 100種（絵の ファイルは 8つ。同じ ID が 2つの ファイルに ない こと）
assert.ok(hasZukanArt('sea'));
{
  const seen = new Set();
  for (const [file, cat] of [['sea', seaCatalog1], ['sea2', seaCatalog2], ['sea3', seaCatalog3], ['sea4', seaCatalog4], ['sea5', seaCatalog5], ['sea6', seaCatalog6], ['sea7', seaCatalog7], ['sea8', seaCatalog8], ['sea9', seaCatalog9], ['sea10', seaCatalog10], ['sea11', seaCatalog11], ['sea12', seaCatalog12], ['sea13', seaCatalog13], ['sea14', seaCatalog14], ['sea15', seaCatalog15], ['sea16', seaCatalog16], ['sea17', seaCatalog17], ['sea18', seaCatalog18], ['sea19', seaCatalog19], ['sea20', seaCatalog20], ['sea21', seaCatalog21], ['sea22', seaCatalog22], ['sea23', seaCatalog23], ['sea24', seaCatalog24], ['sea25', seaCatalog25], ['sea26', seaCatalog26], ['sea27', seaCatalog27], ['sea28', seaCatalog28], ['sea29', seaCatalog29], ['sea30', seaCatalog30]]) {
    for (const id of Object.keys(cat.SPECIES)) {
      assert.ok(!seen.has(id), `${file} の ${id} が ほかの ファイルと かさなる`);
      seen.add(id);
    }
  }
}
const seaCatalog = mergeCatalogs(seaCatalog1, seaCatalog2, seaCatalog3, seaCatalog4, seaCatalog5, seaCatalog6, seaCatalog7, seaCatalog8, seaCatalog9, seaCatalog10, seaCatalog11, seaCatalog12, seaCatalog13, seaCatalog14, seaCatalog15, seaCatalog16, seaCatalog17, seaCatalog18, seaCatalog19, seaCatalog20, seaCatalog21, seaCatalog22, seaCatalog23, seaCatalog24, seaCatalog25, seaCatalog26, seaCatalog27, seaCatalog28, seaCatalog29, seaCatalog30);
const nSea = checkSet('sea', seaCatalog, seaText);
assert.strictEqual(nSea, 200); // v0.57.0 で 200種（sea25〜sea30 に 21種。バラクーダを 外した）。v0.56.0 で 180種（sea19〜sea24 に 20種）。v0.53.0 で 160種（sea15〜sea18 に 20種）
// まぎれやすい 組は、クイズで いっしょに 出にくい ように おたがいの similar に 入れない（v0.53.0。あとの 直しで もどさない ため）
for (const [x, y] of [['halfbeak', 'saury'], ['murexComb', 'tritonTrumpet'], ['bowmouthGuitarfish', 'whaleshark'], ['electricRay', 'ray'], ['atkaMackerel', 'pacificcod'], ['commersonsDolphin', 'orca'], ['upsideDownJelly', 'seaanemone'],
  ['amberjack', 'yellowtail'], ['pikeConger', 'congereel'], ['spearSquid', 'squid'], ['oceanOctopus', 'octopus'], ['surfClam', 'hardclam'], // v0.57.0
  ['baskingShark', 'whaleshark'], ['ribbonSeal', 'seal'], ['ribbonSeal', 'harpSeal'], ['sapphireDevil', 'bluetang'], ['bafunUrchin', 'urchin']]) { // 2行めは v0.56.0
  assert.ok(!seaCatalog.SPECIES[x].similar.includes(y) && !seaCatalog.SPECIES[y].similar.includes(x), `${x} と ${y} は similar に 入れない`);
}
for (const id of Object.keys(seaText.species)) assert.ok(seaCatalog.SPECIES[id], `文字だけ ある: ${id}`);
assert.strictEqual(makeSet(seaCatalog, seaText).taxOrderOf('tuna'), 'スズキ');
assert.strictEqual(makeSet(insectCatalog, insectText).taxOrderOf('ladybug'), 'コウチュウ');

// どうぶつ（v0.21.0）: はじめの 30種（バランスゲームと 同じ ID）。animal.js は なかまと タブ、絵は animal2〜animal4.js
assert.ok(hasZukanArt('animal'));
{
  const seen = new Set();
  for (const [file, cat] of [['animal', animalCatalog1], ['animal2', animalCatalog2], ['animal3', animalCatalog3], ['animal4', animalCatalog4], ['animal5', animalCatalog5], ['animal6', animalCatalog6], ['animal7', animalCatalog7], ['animal8', animalCatalog8], ['animal9', animalCatalog9], ['animal10', animalCatalog10], ['animal11', animalCatalog11], ['animal12', animalCatalog12], ['animal13', animalCatalog13], ['animal14', animalCatalog14], ['animal15', animalCatalog15], ['animal16', animalCatalog16], ['animal17', animalCatalog17], ['animal18', animalCatalog18], ['animal19', animalCatalog19]]) {
    for (const id of Object.keys(cat.SPECIES)) {
      assert.ok(!seen.has(id), `${file} の ${id} が ほかの ファイルと かさなる`);
      seen.add(id);
    }
  }
}
const animalCatalog = mergeCatalogs(animalCatalog1, animalCatalog2, animalCatalog3, animalCatalog4, animalCatalog5, animalCatalog6, animalCatalog7, animalCatalog8, animalCatalog9, animalCatalog10, animalCatalog11, animalCatalog12, animalCatalog13, animalCatalog14, animalCatalog15, animalCatalog16, animalCatalog17, animalCatalog18, animalCatalog19);
const nAnimal = checkSet('animal', animalCatalog, animalText);
assert.strictEqual(nAnimal, 180); // 30種ずつ 足して 180種（v0.21.20。設計書の 最終目標）
for (const id of Object.keys(animalText.species)) assert.ok(animalCatalog.SPECIES[id], `文字だけ ある: ${id}`);
assert.strictEqual(makeSet(animalCatalog, animalText).taxOrderOf('lion'), 'ネコ');

// とり（v0.22.0）: 48種（バランスゲームと 同じ ID）。bird.js は なかま・タブと 描く 部品、絵は bird2〜bird6.js
assert.ok(hasZukanArt('bird'));
{
  const seen = new Set();
  for (const [file, cat] of [['bird', birdCatalog1], ['bird2', birdCatalog2], ['bird3', birdCatalog3], ['bird4', birdCatalog4], ['bird5', birdCatalog5], ['bird6', birdCatalog6], ['bird7', birdCatalog7], ['bird8', birdCatalog8], ['bird9', birdCatalog9], ['bird10', birdCatalog10], ['bird11', birdCatalog11], ['bird12', birdCatalog12], ['bird13', birdCatalog13], ['bird14', birdCatalog14], ['bird15', birdCatalog15], ['bird16', birdCatalog16], ['bird17', birdCatalog17], ['bird18', birdCatalog18], ['bird19', birdCatalog19], ['bird20', birdCatalog20], ['bird21', birdCatalog21], ['bird22', birdCatalog22], ['bird23', birdCatalog23], ['bird24', birdCatalog24]]) {
    for (const id of Object.keys(cat.SPECIES)) {
      assert.ok(!seen.has(id), `${file} の ${id} が ほかの ファイルと かさなる`);
      seen.add(id);
    }
  }
}
const birdCatalog = mergeCatalogs(birdCatalog1, birdCatalog2, birdCatalog3, birdCatalog4, birdCatalog5, birdCatalog6, birdCatalog7, birdCatalog8, birdCatalog9, birdCatalog10, birdCatalog11, birdCatalog12, birdCatalog13, birdCatalog14, birdCatalog15, birdCatalog16, birdCatalog17, birdCatalog18, birdCatalog19, birdCatalog20, birdCatalog21, birdCatalog22, birdCatalog23, birdCatalog24);
const nBird = checkSet('bird', birdCatalog, birdText);
assert.strictEqual(nBird, 180); // 48種（つみきと 同じ ID）＋ v0.22.2 の 32種 ＋ v0.35.0 の 20種（ひがたの とり など）＋ v0.36.0 の 20種（ひがたと その まわりの とり）＋ v0.37.0 の 20種（にほんで みられる とり）＋ v0.48.0 の 20種（せかいの にんきの とり）＋ v0.52.0 の 20種
for (const id of Object.keys(birdText.species)) assert.ok(birdCatalog.SPECIES[id], `文字だけ ある: ${id}`);
assert.strictEqual(makeSet(birdCatalog, birdText).taxOrderOf('sparrow'), 'スズメ');
assert.strictEqual(makeSet(birdCatalog, birdText).taxOrderOf('greyHeron'), 'ペリカン');

// たんすい（v0.23.0）: 30種（バランスゲームと 同じ ID）。fresh.js は なかまと タブ、絵は fresh2〜fresh4.js
assert.ok(hasZukanArt('fresh'));
{
  const seen = new Set();
  for (const [file, cat] of [['fresh', freshCatalog1], ['fresh2', freshCatalog2], ['fresh3', freshCatalog3], ['fresh4', freshCatalog4], ['fresh5', freshCatalog5], ['fresh6', freshCatalog6], ['fresh7', freshCatalog7], ['fresh8', freshCatalog8], ['fresh9', freshCatalog9], ['fresh10', freshCatalog10], ['fresh11', freshCatalog11], ['fresh12', freshCatalog12], ['fresh13', freshCatalog13], ['fresh14', freshCatalog14], ['fresh15', freshCatalog15], ['fresh16', freshCatalog16], ['fresh17', freshCatalog17], ['fresh18', freshCatalog18], ['fresh19', freshCatalog19], ['fresh20', freshCatalog20], ['fresh21', freshCatalog21]]) {
    for (const id of Object.keys(cat.SPECIES)) {
      assert.ok(!seen.has(id), `${file} の ${id} が ほかの ファイルと かさなる`);
      seen.add(id);
    }
  }
}
const freshCatalog = mergeCatalogs(freshCatalog1, freshCatalog2, freshCatalog3, freshCatalog4, freshCatalog5, freshCatalog6, freshCatalog7, freshCatalog8, freshCatalog9, freshCatalog10, freshCatalog11, freshCatalog12, freshCatalog13, freshCatalog14, freshCatalog15, freshCatalog16, freshCatalog17, freshCatalog18, freshCatalog19, freshCatalog20, freshCatalog21);
const nFresh = checkSet('fresh', freshCatalog, freshText);
assert.strictEqual(nFresh, 120); // v0.54.1 で 5種を 入れかえ（けんびきょうの いきもの・ヌートリア → 日本の カニ・エビ・カエル）。v0.54.0 で 120種（fresh15〜fresh18 に 20種）。v0.50.0 で 100種（fresh11〜fresh14 に 20種）。v0.40.0 で 80種（fresh7〜fresh9 に 30種。v0.28.0 は 50種）。v0.40.1 で 3種を 入れかえ（fresh10 に 3種）
// まぎれやすい 組は おたがいの similar に 入れない（v0.54.0。キンギョの ひんしゅ、同じ しゅるいの ヒメマスと ベニザケ、形の にた もの）
for (const [x, y] of [['goldfish', 'pearlscale'], ['goldfish', 'bubbleEye'], ['pearlscale', 'bubbleEye'], ['kokanee', 'sockeyeSalmon'], ['greenPuffer', 'pearlscale'], ['bluegill', 'climbingPerch'], ['doctorFish', 'spinedLoach'], ['silverHatchet', 'freshButterflyfish'], ['kajikaFrog', 'sculpin']]) {
  assert.ok(!freshCatalog.SPECIES[x].similar.includes(y) && !freshCatalog.SPECIES[y].similar.includes(x), `${x} と ${y} は similar に 入れない`);
}
assert.ok(!freshCatalog.SPECIES.riverCrab.similar.includes('redClawCrab')); // サワガニの 絵（はさみが だいだいいろ）に「アカテガニ」は 名前だけ 読むと 正しく 見える
for (const id of Object.keys(freshText.species)) assert.ok(freshCatalog.SPECIES[id], `文字だけ ある: ${id}`);

// しんかい（v0.24.0）: 30種（バランスゲームと 同じ ID）。deep.js は なかまと タブ、絵は deep2〜deep4.js
assert.ok(hasZukanArt('deep'));
{
  const seen = new Set();
  for (const [file, cat] of [['deep', deepCatalog1], ['deep2', deepCatalog2], ['deep3', deepCatalog3], ['deep4', deepCatalog4], ['deep5', deepCatalog5], ['deep6', deepCatalog6], ['deep7', deepCatalog7], ['deep8', deepCatalog8], ['deep9', deepCatalog9], ['deep10', deepCatalog10], ['deep11', deepCatalog11], ['deep12', deepCatalog12], ['deep13', deepCatalog13], ['deep14', deepCatalog14]]) {
    for (const id of Object.keys(cat.SPECIES)) {
      assert.ok(!seen.has(id), `${file} の ${id} が ほかの ファイルと かさなる`);
      seen.add(id);
    }
  }
}
const deepCatalog = mergeCatalogs(deepCatalog1, deepCatalog2, deepCatalog3, deepCatalog4, deepCatalog5, deepCatalog6, deepCatalog7, deepCatalog8, deepCatalog9, deepCatalog10, deepCatalog11, deepCatalog12, deepCatalog13, deepCatalog14);
const nDeep = checkSet('deep', deepCatalog, deepText);
assert.strictEqual(nDeep, 90); // v0.58.0 で 90種（deep11〜deep14 に 10種。これで 完成）。v0.42.0 で 80種（deep9・deep10 に 11種。オオグソクムシは 外した）。v0.41.0 は 70種。v0.29.0 は 50種（足した 種類は ずかん画 だけ）
for (const id of Object.keys(deepText.species)) assert.ok(deepCatalog.SPECIES[id], `文字だけ ある: ${id}`);

// きょうりゅう（v0.25.0）: 30種（バランスゲームと 同じ ID）。dino.js は なかま・タブと 描く 部品、絵は dino2〜dino5.js
assert.ok(hasZukanArt('dino'));
{
  const seen = new Set();
  for (const [file, cat] of [['dino', dinoCatalog1], ['dino2', dinoCatalog2], ['dino3', dinoCatalog3], ['dino4', dinoCatalog4], ['dino5', dinoCatalog5], ['dino6', dinoCatalog6], ['dino7', dinoCatalog7], ['dino8', dinoCatalog8], ['dino9', dinoCatalog9], ['dino10', dinoCatalog10], ['dino11', dinoCatalog11]]) {
    for (const id of Object.keys(cat.SPECIES)) {
      assert.ok(!seen.has(id), `${file} の ${id} が ほかの ファイルと かさなる`);
      seen.add(id);
    }
  }
}
const dinoCatalog = mergeCatalogs(dinoCatalog1, dinoCatalog2, dinoCatalog3, dinoCatalog4, dinoCatalog5, dinoCatalog6, dinoCatalog7, dinoCatalog8, dinoCatalog9, dinoCatalog10, dinoCatalog11);
const nDino = checkSet('dino', dinoCatalog, dinoText);
assert.strictEqual(nDino, 70); // v0.44.0 で 70種（つみきと 同じ 30種 ほかは ずかん画 だけ）
// きょうりゅう では ない なかま（タブ kin）は、詳細ページに 出す note で「きょうりゅう では ない」と はっきり 書く（別冊05 §10 の 12）。
// きょうりゅうの note は 名前や すがたで まよいやすい ときの 一行（v0.44.0）なので、「きょうりゅう では ない」とは 書かない
{
  const kin = dinoCatalog.ORDERS.find((o) => o.key === 'kin').groups;
  for (const [id, sp] of Object.entries(dinoCatalog.SPECIES)) {
    const note = dinoText.species[id].note;
    if (kin.includes(sp.group)) assert.ok(typeof note === 'string' && note.includes('きょうりゅう では ない') && !KANJI.test(note), `${id}: きょうりゅう では ない ことを note に 書く`);
    else assert.ok(note === undefined || (typeof note === 'string' && note.length > 0 && !note.includes('きょうりゅう では ない') && !KANJI.test(note)), `${id}: きょうりゅうの note`);
  }
}
for (const id of Object.keys(dinoText.species)) assert.ok(dinoCatalog.SPECIES[id], `文字だけ ある: ${id}`);

// はちゅうるい・りょうせいるい（v0.26.0。v0.31.0 で 50種、v0.34.0 で 70種、v0.51.0 で 90種、v0.55.0 で 110種）: ずかんだけの なかま。herp.js は なかまと タブ、絵は herp2〜herp18.js
assert.ok(hasZukanArt('herp'));
assert.ok(!BLOCK_SETS.herp, 'はちゅうるい・りょうせいるいは つみきに しない（ずかんだけ）');
for (const s of ZUKAN_ONLY_SETS) assert.ok(hasZukanArt(s), `ずかんだけの なかま ${s} に ずかん画が ない`);
{
  const seen = new Set();
  for (const [file, cat] of [['herp', herpCatalog1], ['herp2', herpCatalog2], ['herp3', herpCatalog3], ['herp4', herpCatalog4], ['herp5', herpCatalog5], ['herp6', herpCatalog6], ['herp7', herpCatalog7], ['herp8', herpCatalog8], ['herp9', herpCatalog9], ['herp10', herpCatalog10], ['herp11', herpCatalog11], ['herp12', herpCatalog12], ['herp13', herpCatalog13], ['herp14', herpCatalog14], ['herp15', herpCatalog15], ['herp16', herpCatalog16], ['herp17', herpCatalog17], ['herp18', herpCatalog18]]) {
    for (const id of Object.keys(cat.SPECIES)) {
      assert.ok(!seen.has(id), `${file} の ${id} が ほかの ファイルと かさなる`);
      seen.add(id);
    }
  }
}
const herpCatalog = mergeCatalogs(herpCatalog1, herpCatalog2, herpCatalog3, herpCatalog4, herpCatalog5, herpCatalog6, herpCatalog7, herpCatalog8, herpCatalog9, herpCatalog10, herpCatalog11, herpCatalog12, herpCatalog13, herpCatalog14, herpCatalog15, herpCatalog16, herpCatalog17, herpCatalog18);
const nHerp = checkSet('herp', herpCatalog, herpText);
assert.strictEqual(nHerp, 110); // v0.55.0 で 110種（herp14〜herp18 に 20種）。v0.51.0 で 90種（herp10〜herp13 に 20種）。v0.31.0 で 50種（herp6・herp7 に 20種）、v0.34.0 で 70種（herp8・herp9 に 20種）
for (const id of Object.keys(herpText.species)) assert.ok(herpCatalog.SPECIES[id], `文字だけ ある: ${id}`);
// similar に 入れると むずかしい・おとなで いっしょに 出やすく なる。名前や 形が 近い 組は 入れない（v0.55.0）
for (const [x, y] of [['goldenPoisonFrog', 'strawberryPoisonFrog'], ['goldenPoisonFrog', 'blueDartFrog'], ['blackSalamander', 'tokyoSalamander'], ['tegu', 'komodoDragon']]) {
  assert.ok(!herpCatalog.SPECIES[x].similar.includes(y) && !herpCatalog.SPECIES[y].similar.includes(x), `${x} と ${y} は similar に 入れない`);
}
{
  // つみきが ないので かんたん（level 1）・ふつう（level 2 まで）の 顔ぶれも ずかん画から。10問に 足りる 数（同じ 子ばかりに しない）
  const levels = Object.values(herpCatalog.SPECIES).map((sp) => sp.level);
  assert.ok(levels.filter((l) => l === 1).length >= 8, 'herp: かんたん（level 1）が 8種 いじょう');
  assert.ok(levels.filter((l) => l <= 2).length >= 16, 'herp: ふつう（level 2 まで）が 16種 いじょう');
  // ほかの ずかんと 同じ 名前を 入れない（どうぶつの イリエワニ・たんすいの オオサンショウウオ など。同じ 種を 2つの ずかんに しない）
  const others = new Set([animalText, freshText, seaText, deepText, dinoText, birdText, insectText].flatMap((w) => Object.values(w.species).map((s) => s.name)));
  // カジカガエル・ウシガエルだけは たんすいの ずかんにも いる（v0.54.1。開発者の 指示で 日本の カエルを たんすいに 足した。絵の すがたは べつ）
  const shared = new Set(['kajikaFrog', 'bullfrog']);
  for (const [id, info] of Object.entries(herpText.species)) assert.ok(shared.has(id) || !others.has(info.name), `herp: ${id}（${info.name}）は ほかの ずかんに いる`);
}

// しょくぶつ（v0.27.0。v0.27.1 で 60種）: ずかんだけの なかま。plant.js は なかま・タブと 描く 部品、絵は plant2〜plant25.js
assert.ok(hasZukanArt('plant'));
assert.ok(!BLOCK_SETS.plant, 'しょくぶつは つみきに しない（ずかんだけ）');
{
  const seen = new Set();
  for (const [file, cat] of [['plant', plantCatalog1], ['plant2', plantCatalog2], ['plant3', plantCatalog3], ['plant4', plantCatalog4], ['plant5', plantCatalog5], ['plant6', plantCatalog6], ['plant7', plantCatalog7], ['plant8', plantCatalog8], ['plant9', plantCatalog9], ['plant10', plantCatalog10], ['plant11', plantCatalog11], ['plant12', plantCatalog12], ['plant13', plantCatalog13], ['plant14', plantCatalog14], ['plant15', plantCatalog15], ['plant16', plantCatalog16], ['plant17', plantCatalog17], ['plant18', plantCatalog18], ['plant19', plantCatalog19], ['plant20', plantCatalog20], ['plant21', plantCatalog21], ['plant22', plantCatalog22], ['plant23', plantCatalog23], ['plant24', plantCatalog24], ['plant25', plantCatalog25]]) {
    for (const id of Object.keys(cat.SPECIES)) {
      assert.ok(!seen.has(id), `${file} の ${id} が ほかの ファイルと かさなる`);
      seen.add(id);
    }
  }
}
const plantCatalog = mergeCatalogs(plantCatalog1, plantCatalog2, plantCatalog3, plantCatalog4, plantCatalog5, plantCatalog6, plantCatalog7, plantCatalog8, plantCatalog9, plantCatalog10, plantCatalog11, plantCatalog12, plantCatalog13, plantCatalog14, plantCatalog15, plantCatalog16, plantCatalog17, plantCatalog18, plantCatalog19, plantCatalog20, plantCatalog21, plantCatalog22, plantCatalog23, plantCatalog24, plantCatalog25);
const nPlant = checkSet('plant', plantCatalog, plantText);
assert.strictEqual(nPlant, 140); // v0.47.0 で 140種（plant22〜plant25 に 20種）。v0.46.0 は 120種
for (const id of Object.keys(plantText.species)) assert.ok(plantCatalog.SPECIES[id], `文字だけ ある: ${id}`);
{
  const levels = Object.values(plantCatalog.SPECIES).map((sp) => sp.level);
  assert.ok(levels.filter((l) => l === 1).length >= 8, 'plant: かんたん（level 1）が 8種 いじょう');
  assert.ok(levels.filter((l) => l <= 2).length >= 16, 'plant: ふつう（level 2 まで）が 16種 いじょう');
}

// 読みこみ（import()）で 同じ ものが とれる。2回目は 同じ もの（もう一度 読まない）
const a = await loadZukanSet('insect');
const b = await loadZukanSet('insect');
assert.strictEqual(a, b);
assert.strictEqual(a.name('ladybug'), 'ナナホシテントウ');
assert.strictEqual(await loadZukanSet('pref'), null);

assert.strictEqual((await loadZukanSet('sea')).name('whale'), 'シロナガスクジラ');
assert.strictEqual((await loadZukanSet('sea')).ids.length, 200);
assert.strictEqual((await loadZukanSet('animal')).name('bear'), 'ヒグマ');
assert.strictEqual((await loadZukanSet('bird')).name('crane'), 'タンチョウ');

// 描きなおした 絵（v0.59.0〜）: 新しい ファイルの 絵が、前から ある ファイルを とおして ほんとうに つかわれて いる こと（古い 絵に もどって いない こと）
for (const [catalog, files] of [
  [insectCatalog, ['insect7']], [seaCatalog, ['sea31', 'sea32']], [animalCatalog, ['animal20', 'animal21', 'animal22', 'animal23', 'animal24', 'animal25', 'animal26', 'animal27', 'animal28', 'animal29', 'animal30', 'animal31']], [birdCatalog, ['bird25']], [freshCatalog, ['fresh22']],
  [deepCatalog, ['deep15']], [dinoCatalog, ['dino12', 'dino13', 'dino14', 'dino15', 'dino16', 'dino17', 'dino18', 'dino19', 'dino20', 'dino21', 'dino22', 'dino23']], [herpCatalog, ['herp19']], [plantCatalog, ['plant26']],
]) {
  for (const file of files) {
    const cat = await import(`../js/zukan/catalog/${file}.js`);
    for (const [id, sp] of Object.entries(cat.SPECIES)) {
      assert.strictEqual(catalog.SPECIES[id], sp, `${file}: ${id} が 古い 絵の まま`);
      assert.ok(cat.MARK_POINTS[id], `${file}: ${id} の 見分けポイントの 場所が ない`);
    }
  }
}
// フクロウは とりと どうぶつの 両方に いる。同じ 鳥が べつの すがたに 見えない ように、絵は 1つを いっしょに つかう
assert.strictEqual(animalCatalog.SPECIES.owl.draw, birdCatalog.SPECIES.owl.draw);

console.log(`zukan.test.js: all passed (insect ${n}, sea ${nSea}, animal ${nAnimal}, bird ${nBird}, fresh ${nFresh}, deep ${nDeep}, dino ${nDino}, herp ${nHerp}, plant ${nPlant})`);
