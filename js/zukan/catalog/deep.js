// catalog/deep.js — しんかいの ずかん画（v0.24.0。別冊05 §3）。30種＝バランスゲームと 同じ ID（ずかんの 記録を 消さない ため）。
// むずかしい・おとなの なまえあてと その ずかんで 使う。かんたん・ふつうは いままでの つみきの 絵。
// この ファイルは なかま（GROUPS）と タブ（ORDERS）だけ。絵は deep2.js〜deep4.js。
// v0.29.0 で 足した 20種（ずかん画 だけ。つみきには ない）は deep5.js（サメ・さかな 10）と deep6.js（イカ・タコ・エビ・カニ・ほか 10）。
// v0.41.0 で 足した 20種（ずかん画 だけ）は deep7.js（サメ・ギンザメと さかな 10）と deep8.js（さかな・イカ・かい・エビ・カニ・クラゲ・サンゴ 9。オオグソクムシは v0.42.0 で 外した）。
// v0.42.0 で 足した 11種（ずかん画 だけ）は deep9.js（オロシザメと さかな 5）と deep10.js（イカ・エビ・カニの なかま・クラゲ 6）。
// v0.58.0 で 足した 10種（ずかん画 だけ。これで 90種＝完成）は deep11.js（さかな 3）・deep12.js（ナヌカザメ・アカボウクジラ）・deep13.js（エビ・カニの なかま 3）・deep14.js（ソデイカ・クマサカガイ）。写真と くらべて 描いた。
//   クジラが 入ったので、タブ「ナマコ・クラゲ ほか」を「クラゲ・クジラ ほか」に した。
// きまり（ほかの なかまと 同じ）:
// - かわいさより「その種類だと 見分けられる」こと。見分けポイントを 先に 決めて その とおりに 描く。こわい すがたの 魚も 実物どおりに（ただし おどかす 絵には しない）
// - さかなは 真横から（左むき）。描き方は うみの さかな（sea.js の fish）と 同じ 部品を 使い、りんかくは 種類ごとに 点を 決める
// - ひかる ところ（発光器）は 小さな あかるい 点と うすい ぼかしで 示す。背景は 白の まま（くらい 海は 描かない）

// GROUPS = タブの 中の 見出し、ORDERS = タブ（大きな なかま）。分類の「目」は 種類ごとに 文字の ファイルで 持つ
export const GROUPS = [
  'shark', 'chimaera',
  'angler', 'coelacanth', 'oarfish', 'slickhead', 'barreleye', 'gulper', 'dragonfish', 'fangtooth', 'lancetfish', 'lanternfish', 'hatchetfish', 'snailfish',
  'squid', 'octopus', 'nautilus', 'snail',
  'isopod', 'crab',
  'seaCucumber', 'seaLily', 'sponge', 'jelly', 'tunicate',
  // v0.29.0 で 足した 見出し
  'tripodfish', 'alfonsino', 'blobfish', 'hagfish', 'telescopefish', 'lumpsucker', 'seaSpider', 'tubeWorm', 'basketStar', 'ventCrab',
  // v0.41.0 で 足した 見出し
  'greeneye', 'seabass', 'rockfish', 'eel', 'cod', 'coral',
  // v0.42.0 で 足した 見出し
  'snipefish', 'opah', 'swallower', 'amphipod',
  // v0.58.0 で 足した 見出し
  'dory', 'wolffish', 'whale',
];
export const ORDERS = [
  { key: 'shark', groups: ['shark', 'chimaera'] },
  { key: 'fish', groups: ['angler', 'coelacanth', 'oarfish', 'opah', 'slickhead', 'barreleye', 'gulper', 'dragonfish', 'fangtooth', 'lancetfish', 'lanternfish', 'hatchetfish', 'snailfish', 'tripodfish', 'alfonsino', 'blobfish', 'hagfish', 'telescopefish', 'lumpsucker', 'greeneye', 'seabass', 'rockfish', 'eel', 'cod', 'snipefish', 'swallower', 'dory', 'wolffish'] },
  { key: 'mollusc', groups: ['squid', 'octopus', 'nautilus', 'snail'] },
  { key: 'crab', groups: ['isopod', 'crab', 'ventCrab', 'amphipod'] },
  { key: 'other', groups: ['seaCucumber', 'seaLily', 'sponge', 'jelly', 'tunicate', 'seaSpider', 'tubeWorm', 'basketStar', 'coral', 'whale'] },
];

export const SPECIES = {};
