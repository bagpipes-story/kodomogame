// registry.js — ずかん画の なかま一覧と 読み込み（v0.19.0。別冊05 §4.2）
// なかまの 絵と 文字は、そのなかまを 使う ときに はじめて 読み込む（import()）。
// 1,000種を こえても はじめの 画面が 重く ならない ように するため。読むのは アプリの 中の ファイルだけ（外部通信では ない）。
// まだ ずかん画に なって いない なかまは null（なまえあては いままでの つみきの 絵を 使う）。

// v0.59.0 で 20種を 描きなおした（insect7・sea31・sea32・animal20・animal21・bird25・fresh22・deep15・dino12・dino13・herp19・plant26）。
// v0.61.0 で どうぶつ 20種も 描きなおした（animal22〜animal31）。
//   前から ある ファイル（insect.js など）が 新しい 絵を 読みこんで いちらんの もとの 場所に 出すので、じゅんばんは 変わらない。
//   ここにも 書くのは、はじめから いっしょに 読みはじめて 待ち時間を へらす ため
// むしは 絵の ファイルを 6つに 分けて ある（insect.js = はじめの 30種と 描く 型、insect2.js = v0.19.10 の 30種、insect3.js = v0.19.12 の 30種、
//   insect4〜insect6.js = v0.38.0 の 30種（こうちゅう・チョウ ガ／ハチ アリ・カメムシ・トンボ ほか／バッタ・カマキリ・ほかの むし）
const LOADERS = {
  insect: () => Promise.all([import('./catalog/insect.js'), import('./catalog/insect2.js'), import('./catalog/insect3.js'),
    import('./catalog/insect4.js'), import('./catalog/insect5.js'), import('./catalog/insect6.js'), import('./catalog/insect7.js'), import('../i18n/zukan/insect.js')])
    .then((m) => [mergeCatalogs(...m.slice(0, -1)), m[m.length - 1]]),
  // うみ: sea.js = はじめの 30種と 描く 部品（v0.20.0）、sea2〜sea4.js = v0.20.6 の 30種（さかな／ほにゅうるい・とり・カメ／エビ カニ・かい ほか）、
  //   sea5・sea6.js = v0.32.0 の 20種（さかな・イッカク／セイウチ・カメ・エビ カニ・かい・イソギンチャク サンゴ）、
  //   sea7・sea8.js = v0.33.0 の 20種（さかな・スナメリ・マナティー／ゾウアザラシ・カメ・エビ カニ・かい・ホヤ・クラゲ）、
  //   sea9・sea10.js = v0.39.0 の 20種（日本の 有名で 特徴的な いきもの。さかな・ほにゅうるい／エビ・かい・ウニ・クラゲ）、
  //   sea11〜sea14.js = v0.49.0 の 20種（サメ・エイ・イルカ／さかな／アザラシ・エビ カニ・クラゲ／かい・クシクラゲ）
  //   sea15〜sea18.js = v0.53.0 の 20種（さかな／エイ・ダンゴウオ・カニ／ほにゅうるい・エビ・ウニ／かい・クラゲ・ゴカイ）
  //   sea19〜sea24.js = v0.56.0 の 20種（サメ・ヨウジウオ／小さい さかな／ほにゅうるい・ペンギン／カニ／イカ・かい／ウニ・ヒトデ・イソギンチャク）
  //   sea25〜sea30.js = v0.57.0 の 21種（ハモ・ダツ・サワラ・カンパチ／さかなや さんの さかな／いわばの さかな／サメ・キイロハギ／イカ・タコ・クラゲ／かい）
  sea: () => Promise.all([import('./catalog/sea.js'), import('./catalog/sea2.js'), import('./catalog/sea3.js'), import('./catalog/sea4.js'), import('./catalog/sea5.js'), import('./catalog/sea6.js'), import('./catalog/sea7.js'), import('./catalog/sea8.js'), import('./catalog/sea9.js'), import('./catalog/sea10.js'), import('./catalog/sea11.js'), import('./catalog/sea12.js'), import('./catalog/sea13.js'), import('./catalog/sea14.js'), import('./catalog/sea15.js'), import('./catalog/sea16.js'), import('./catalog/sea17.js'), import('./catalog/sea18.js'), import('./catalog/sea19.js'), import('./catalog/sea20.js'), import('./catalog/sea21.js'), import('./catalog/sea22.js'), import('./catalog/sea23.js'), import('./catalog/sea24.js'), import('./catalog/sea25.js'), import('./catalog/sea26.js'), import('./catalog/sea27.js'), import('./catalog/sea28.js'), import('./catalog/sea29.js'), import('./catalog/sea30.js'), import('./catalog/sea31.js'), import('./catalog/sea32.js'), import('../i18n/zukan/sea.js')])
    .then((m) => [mergeCatalogs(...m.slice(0, -1)), m[m.length - 1]]),
  // どうぶつ（v0.21.0）: animal.js = なかまと タブ、animal2〜animal4.js = 絵（10種ずつ）、animal5〜animal7.js = v0.21.3 で 足した 30種、animal8〜animal10.js = v0.21.8 で 足した 30種、animal11〜animal13.js = v0.21.12 で 足した 30種、animal14〜animal16.js = v0.21.15 で 足した 30種
  animal: () => Promise.all([import('./catalog/animal.js'), import('./catalog/animal2.js'), import('./catalog/animal3.js'), import('./catalog/animal4.js'),
    import('./catalog/animal5.js'), import('./catalog/animal6.js'), import('./catalog/animal7.js'),
    import('./catalog/animal8.js'), import('./catalog/animal9.js'), import('./catalog/animal10.js'),
    import('./catalog/animal11.js'), import('./catalog/animal12.js'), import('./catalog/animal13.js'),
    import('./catalog/animal14.js'), import('./catalog/animal15.js'), import('./catalog/animal16.js'),
    import('./catalog/animal17.js'), import('./catalog/animal18.js'), import('./catalog/animal19.js'), import('./catalog/animal20.js'), import('./catalog/animal21.js'),
    import('./catalog/animal22.js'), import('./catalog/animal23.js'), import('./catalog/animal24.js'), import('./catalog/animal25.js'), import('./catalog/animal26.js'),
    import('./catalog/animal27.js'), import('./catalog/animal28.js'), import('./catalog/animal29.js'), import('./catalog/animal30.js'), import('./catalog/animal31.js'), import('../i18n/zukan/animal.js')])
    .then((m) => [mergeCatalogs(...m.slice(0, -1)), m[m.length - 1]]),
  // とり（v0.22.0）: bird.js = なかま・タブと とりを 描く 部品、bird2〜bird6.js = 絵（48種）、bird7〜bird10.js = v0.22.2 で 足した 32種、bird11・bird12.js = v0.35.0 で 足した 20種、bird13・bird14.js = v0.36.0 で 足した 20種、bird15・bird16.js = v0.37.0 で 足した 20種、bird17〜bird20.js = v0.48.0 で 足した 20種、bird21〜bird24.js = v0.52.0 で 足した 20種
  bird: () => Promise.all([import('./catalog/bird.js'), import('./catalog/bird2.js'), import('./catalog/bird3.js'), import('./catalog/bird4.js'),
    import('./catalog/bird5.js'), import('./catalog/bird6.js'),
    import('./catalog/bird7.js'), import('./catalog/bird8.js'), import('./catalog/bird9.js'), import('./catalog/bird10.js'),
    import('./catalog/bird11.js'), import('./catalog/bird12.js'), import('./catalog/bird13.js'), import('./catalog/bird14.js'),
    import('./catalog/bird15.js'), import('./catalog/bird16.js'),
    import('./catalog/bird17.js'), import('./catalog/bird18.js'), import('./catalog/bird19.js'), import('./catalog/bird20.js'),
    import('./catalog/bird21.js'), import('./catalog/bird22.js'), import('./catalog/bird23.js'), import('./catalog/bird24.js'),
    import('./catalog/bird25.js'), import('../i18n/zukan/bird.js')])
    .then((m) => [mergeCatalogs(...m.slice(0, -1)), m[m.length - 1]]),
  // たんすい（v0.23.0）: fresh.js = なかまと タブ、fresh2〜fresh4.js = 絵（30種）、fresh5・fresh6.js = v0.28.0 で 足した 20種、fresh7〜fresh9.js = v0.40.0 で 足した 27種、fresh10.js = v0.40.1 で 入れかえた 3種（にほんの いきものを 先に）、fresh11〜fresh14.js = v0.50.0 の 20種（水族館・ペットで 人気の もの）、fresh15〜fresh18.js = v0.54.0 の ねったいぎょ・キンギョ など、fresh19.js = v0.54.1 の 日本の カエル 3種、fresh20.js・fresh21.js = v0.54.2 で 描きなおした クロベンケイガニ・オニヌマエビ
  fresh: () => Promise.all([import('./catalog/fresh.js'), import('./catalog/fresh2.js'), import('./catalog/fresh3.js'), import('./catalog/fresh4.js'), import('./catalog/fresh5.js'), import('./catalog/fresh6.js'), import('./catalog/fresh7.js'), import('./catalog/fresh8.js'), import('./catalog/fresh9.js'), import('./catalog/fresh10.js'), import('./catalog/fresh11.js'), import('./catalog/fresh12.js'), import('./catalog/fresh13.js'), import('./catalog/fresh14.js'), import('./catalog/fresh15.js'), import('./catalog/fresh16.js'), import('./catalog/fresh17.js'), import('./catalog/fresh18.js'), import('./catalog/fresh19.js'), import('./catalog/fresh20.js'), import('./catalog/fresh21.js'), import('./catalog/fresh22.js'), import('../i18n/zukan/fresh.js')])
    .then((m) => [mergeCatalogs(...m.slice(0, -1)), m[m.length - 1]]),
  // しんかい（v0.24.0）: deep.js = なかまと タブ、deep2〜deep4.js = 絵（30種）、deep5・deep6.js = v0.29.0 で 足した 20種、deep7・deep8.js = v0.41.0 で 足した 種類、deep9・deep10.js = v0.42.0 で 足した 11種、deep11〜deep14.js = v0.58.0 で 足した 10種（90種で 完成）
  deep: () => Promise.all([import('./catalog/deep.js'), import('./catalog/deep2.js'), import('./catalog/deep3.js'), import('./catalog/deep4.js'), import('./catalog/deep5.js'), import('./catalog/deep6.js'), import('./catalog/deep7.js'), import('./catalog/deep8.js'), import('./catalog/deep9.js'), import('./catalog/deep10.js'), import('./catalog/deep11.js'), import('./catalog/deep12.js'), import('./catalog/deep13.js'), import('./catalog/deep14.js'), import('./catalog/deep15.js'), import('../i18n/zukan/deep.js')])
    .then((m) => [mergeCatalogs(...m.slice(0, -1)), m[m.length - 1]]),
  // きょうりゅう（v0.25.0）: dino.js = なかま・タブと きょうりゅうを 描く 部品、dino2〜dino5.js = 絵（30種。大きな にくしょく／はねの ある 小さな なかま／つのりゅう・ちょうきゃくるい／りゅうきゃくるい・けんりゅう・よろいりゅう）。v0.30.0 で dino6・dino7（20種。よく 知られた きょうりゅう と きょうりゅう では ない なかま）、v0.44.0 で dino8〜dino11（20種）。dino12〜dino23 = 描きなおした 絵（v0.59.0・v0.60.0。光の あたる はだの 部品は ../relief.js）
  dino: () => Promise.all([import('./catalog/dino.js'), import('./catalog/dino2.js'), import('./catalog/dino3.js'), import('./catalog/dino4.js'), import('./catalog/dino5.js'), import('./catalog/dino6.js'), import('./catalog/dino7.js'), import('./catalog/dino8.js'), import('./catalog/dino9.js'), import('./catalog/dino10.js'), import('./catalog/dino11.js'), import('./catalog/dino12.js'), import('./catalog/dino13.js'), import('./catalog/dino14.js'), import('./catalog/dino15.js'), import('./catalog/dino16.js'), import('./catalog/dino17.js'), import('./catalog/dino18.js'), import('./catalog/dino19.js'), import('./catalog/dino20.js'), import('./catalog/dino21.js'), import('./catalog/dino22.js'), import('./catalog/dino23.js'), import('../i18n/zukan/dino.js')])
    .then((m) => [mergeCatalogs(...m.slice(0, -1)), m[m.length - 1]]),
  // はちゅうるい・りょうせいるい（v0.26.0。ずかんだけの なかま）: herp.js = なかまと タブ、herp2〜herp18.js = 絵（110種。herp2〜5 は v0.26.0 の 30種、herp6・herp7 は v0.31.0、herp8・herp9 は v0.34.0、herp10〜herp13 は v0.51.0、herp14〜herp18 は v0.55.0 で 足した 20種ずつ）
  herp: () => Promise.all([import('./catalog/herp.js'), import('./catalog/herp2.js'), import('./catalog/herp3.js'), import('./catalog/herp4.js'), import('./catalog/herp5.js'), import('./catalog/herp6.js'), import('./catalog/herp7.js'), import('./catalog/herp8.js'), import('./catalog/herp9.js'), import('./catalog/herp10.js'), import('./catalog/herp11.js'), import('./catalog/herp12.js'), import('./catalog/herp13.js'), import('./catalog/herp14.js'), import('./catalog/herp15.js'), import('./catalog/herp16.js'), import('./catalog/herp17.js'), import('./catalog/herp18.js'), import('./catalog/herp19.js'), import('../i18n/zukan/herp.js')])
    .then((m) => [mergeCatalogs(...m.slice(0, -1)), m[m.length - 1]]),
  // しょくぶつ（v0.27.0。ずかんだけの なかま）: plant.js = なかま・タブと しょくぶつを 描く 部品、plant2〜plant9.js = 絵（60種。のはらの くさばな／かだん・にわの はな／き／はたけ・たんぼ。plant6〜9 は v0.27.1 で 足した 30種）、
  //   plant10〜plant13.js = v0.43.0 の 20種（ふしぎな しょくぶつ／のはら・かだん／くだもの／はたけ）、plant14〜plant17.js = v0.45.0 の 20種、plant18〜plant21.js = v0.46.0 の 20種、plant22〜plant25.js = v0.47.0 の 20種
  plant: () => Promise.all([import('./catalog/plant.js'), import('./catalog/plant2.js'), import('./catalog/plant3.js'), import('./catalog/plant4.js'), import('./catalog/plant5.js'), import('./catalog/plant6.js'), import('./catalog/plant7.js'), import('./catalog/plant8.js'), import('./catalog/plant9.js'),
    import('./catalog/plant10.js'), import('./catalog/plant11.js'), import('./catalog/plant12.js'), import('./catalog/plant13.js'),
    import('./catalog/plant14.js'), import('./catalog/plant15.js'), import('./catalog/plant16.js'), import('./catalog/plant17.js'),
    import('./catalog/plant18.js'), import('./catalog/plant19.js'), import('./catalog/plant20.js'), import('./catalog/plant21.js'),
    import('./catalog/plant22.js'), import('./catalog/plant23.js'), import('./catalog/plant24.js'), import('./catalog/plant25.js'), import('./catalog/plant26.js'), import('../i18n/zukan/plant.js')])
    .then((m) => [mergeCatalogs(...m.slice(0, -1)), m[m.length - 1]]),
};

// 分けた 絵の ファイルを 1つの なかまに まとめる（なかま・目の ならびは 1つめの ファイルの もの）
export function mergeCatalogs(first, ...rest) {
  return { GROUPS: first.GROUPS, ORDERS: first.ORDERS, SPECIES: Object.assign({}, first.SPECIES, ...rest.map((m) => m.SPECIES)) };
}

export function hasZukanArt(set) {
  return Object.prototype.hasOwnProperty.call(LOADERS, set);
}

const cache = new Map();

// { ids, groups, species, art(id) → { minX, minY, w, h, pad, draw(ctx) }, altArt(id), name(id), info(id), groupName(group) }
// species[id].marks = 見分けポイントの 印の 場所（v0.19.3。詳細ページ）。null の 印は 2まいめの 絵 だけに ある
// species[id].alt = 2まいめの 絵（v0.33.2。{ box, draw, marks: [[見分けポイントの 番号, x, y], …] }）。1まいの 絵では つたわりにくい 種類の 詳細ページに 出す
export function loadZukanSet(set) {
  if (!hasZukanArt(set)) return Promise.resolve(null);
  if (!cache.has(set)) {
    const loading = LOADERS[set]().then(([catalog, words]) => makeSet(catalog, words.ZUKAN_TEXT));
    // 読みこめなかった ときは おぼえない（v0.26.0。おぼえると、つぎに ひらいた ときも 同じ しっぱいが すぐ 返り、
    // 通信が もどっても アプリを ひらきなおす まで 読みこめない）
    loading.catch(() => {
      if (cache.get(set) === loading) cache.delete(set);
    });
    cache.set(set, loading);
  }
  return cache.get(set);
}

export function makeSet(catalog, words) {
  const species = catalog.SPECIES;
  const arts = new Map();
  const alts = new Map();
  const toArt = (v) => {
    const [x0, y0, x1, y1] = v.box;
    return { minX: x0, minY: y0, w: x1 - x0, h: y1 - y0, pad: v.pad ?? 4, draw: (ctx) => v.draw(ctx) };
  };
  return {
    ids: Object.keys(species),
    groups: catalog.GROUPS,
    species,
    art(id) {
      if (!arts.has(id)) {
        const sp = species[id];
        if (!sp) return null;
        arts.set(id, toArt(sp));
      }
      return arts.get(id);
    },
    // 2まいめの 絵（v0.33.2。ない 種類は null）。なまえあての 出題・一覧の 小さい 絵は 1まいめ だけ
    altArt(id) {
      const sp = species[id];
      if (!sp?.alt) return null;
      if (!alts.has(id)) alts.set(id, toArt(sp.alt));
      return alts.get(id);
    },
    name(id) {
      return words.species[id]?.name ?? '';
    },
    info(id) {
      return words.species[id] ?? null;
    },
    groupName(group) {
      return words.groups[group] ?? '';
    },
    // 目（もく）。なかま（科）が どの 目か（v0.19.4）
    orders: catalog.ORDERS ?? [],
    orderName(order) {
      return words.orders?.[order] ?? '';
    },
    // 分類の 目の 名前（「コウチュウ」→ 画面で「コウチュウもく」。v0.19.5）
    taxOrderName(order) {
      return words.taxOrders?.[order] ?? '';
    },
    // その 種類の 目（v0.20.0）。うみの ように 1つの タブに いろいろな 目が まざる なかまは、種類ごとの order を 使う。
    // むしの ように タブ＝目の なかまは タブの 目の 名前
    taxOrderOf(id) {
      const sp = species[id];
      return words.species[id]?.order ?? (sp ? words.taxOrders?.[this.orderOf(sp.group)] : '') ?? '';
    },
    orderOf(group) {
      return (catalog.ORDERS ?? []).find((o) => o.groups.includes(group))?.key ?? null;
    },
  };
}

// 絵を わくに あわせて 描く（ずかんの 小さい 絵・確認ページ で 使う）
export function drawFit(ctx, art, W, H, fit = 0.92) {
  const fullW = art.w + art.pad * 2;
  const fullH = art.h + art.pad * 2;
  const scale = Math.min(W / fullW, H / fullH) * fit;
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, W / 2 - (art.minX + art.w / 2) * scale, H / 2 - (art.minY + art.h / 2) * scale);
  art.draw(ctx);
  ctx.restore();
}
