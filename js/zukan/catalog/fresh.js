// catalog/fresh.js — たんすい（川・池）の ずかん画（v0.23.0。別冊05 §3）。30種＝バランスゲームと 同じ ID（ずかんの 記録を 消さない ため）。
// むずかしい・おとなの なまえあてと その ずかんで 使う。かんたん・ふつうは いままでの つみきの 絵。
// この ファイルは なかま（GROUPS）と タブ（ORDERS）だけ。絵は fresh2.js〜fresh4.js。
// v0.28.0 で 足した 20種（ずかん画 だけ。つみきには ない）は fresh5.js（にほんの かわ・いけの さかな 9）と fresh6.js（せかいの さかな 7・エビ・むし 4）。
// v0.40.0 で 足した 30種（にほんの いきものを 先に）は fresh7.js・fresh8.js（さかな・エビ・カニ・タニシ）と fresh9.js（かい・たんぼの いきもの・みずの むし）。
// v0.50.0 で 足した 20種（水族館・ペットで 人気の もの）は fresh11.js（きんぎょ・熱帯魚）・fresh12.js（ナマズ・ポリプテルス・アカメ）・fresh13.js（かわった 魚）・fresh14.js（オヤニラミ・カワイルカ・アザラシ・グラスキャット）。
// v0.54.0 で 足した 20種（有名で 特徴的な もの）は fresh15.js（ねったいぎょ）・fresh16.js（ブラックゴースト・ムベンガ・キノボリウオ など）・fresh17.js（ベニザケ・きんぎょ・アカテガニ）・fresh18.js（エビ）。v0.54.1 で けんびきょうの いきもの 4種と ヌートリアを 外し、日本の カニ・エビ・カエル 3種（fresh19.js）に 入れかえた。クロベンケイガニ（fresh20.js）と オニヌマエビ（fresh21.js）は v0.54.2 で 写真と くらべて 描きなおした。
// きまり（ほかの なかまと 同じ）:
// - かわいさより「その種類だと 見分けられる」こと。見分けポイントを 先に 決めて その とおりに 描く
// - さかなは 真横から（左むき）で ひれを 広げる。描き方は うみの さかな（sea.js の fish）と 同じ 部品を 使う
// - カメ・カニ・ゲンゴロウ・タガメ・オオサンショウウオは 上から、カエル・イモリ・ザリガニは その 種類が よく わかる 向き
// - オスと メスで ちがう 種類は オス（オイカワ・ウグイは はるの オスの 色）

// GROUPS = タブの 中の 見出し（科 くらいの なかま）、ORDERS = タブ（大きな なかま）。分類の「目」は 種類ごとに 文字の ファイルで 持つ
export const GROUPS = [
  'salmon', 'ayu',
  'carp', 'loach', 'catfish', 'medaka',
  'goby', 'sculpin', 'eel', 'lamprey', 'arowana',
  'salamander', 'newt', 'frog', 'turtle',
  'crab', 'clam', 'waterInsect',
  // v0.28.0 で 足した 見出し
  'smelt', 'sunfish', 'snakehead', 'characin', 'electricEel', 'livebearer', 'cichlid', 'gar', 'waterFlea',
  // v0.40.0 で 足した 見出し
  'stickleback', 'snail', 'tadpoleShrimp',
  // v0.40.1 で 足した 見出し（プラナリアの 見出しは 種類を 外したので なくした）
  'sturgeon', 'archerfish',
  // v0.50.0 で 足した 見出し
  'worldCatfish', 'labyrinth', 'freshPuffer', 'polypterus', 'lungfish', 'freshwaterRay', 'elephantnose', 'akame', 'auchaPerch', 'riverDolphin', 'freshSeal',
  // v0.54.0 で 足した 見出し
  'worldCarp', 'freshButterfly',
];
export const ORDERS = [
  { key: 'trout', groups: ['salmon', 'ayu', 'smelt'] },
  { key: 'carp', groups: ['carp', 'loach', 'catfish', 'medaka'] },
  { key: 'otherFish', groups: ['goby', 'sculpin', 'stickleback', 'eel', 'lamprey', 'sunfish', 'snakehead', 'akame', 'auchaPerch'] },
  // v0.54.0: せかいの さかな（v0.28.0 から）が 35種に なるので 2つに 分けた
  { key: 'tropical', groups: ['characin', 'worldCarp', 'livebearer', 'cichlid', 'labyrinth', 'worldCatfish', 'freshPuffer'] },
  { key: 'world', groups: ['arowana', 'freshButterfly', 'electricEel', 'elephantnose', 'gar', 'polypterus', 'lungfish', 'sturgeon', 'archerfish', 'freshwaterRay'] },
  { key: 'amphibian', groups: ['salamander', 'newt', 'frog', 'turtle', 'riverDolphin', 'freshSeal'] },
  { key: 'small', groups: ['crab', 'snail', 'clam', 'waterInsect', 'waterFlea', 'tadpoleShrimp'] },
];

export const SPECIES = {};
