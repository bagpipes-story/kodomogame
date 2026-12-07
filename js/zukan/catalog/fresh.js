// catalog/fresh.js — たんすい（川・池）の ずかん画（v0.23.0。別冊05 §3）。30種＝バランスゲームと 同じ ID（ずかんの 記録を 消さない ため）。
// むずかしい・おとなの なまえあてと その ずかんで 使う。かんたん・ふつうは いままでの つみきの 絵。
// この ファイルは なかま（GROUPS）と タブ（ORDERS）だけ。絵は fresh2.js〜fresh4.js。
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
];
export const ORDERS = [
  { key: 'trout', groups: ['salmon', 'ayu'] },
  { key: 'carp', groups: ['carp', 'loach', 'catfish', 'medaka'] },
  { key: 'otherFish', groups: ['goby', 'sculpin', 'eel', 'lamprey', 'arowana'] },
  { key: 'amphibian', groups: ['salamander', 'newt', 'frog', 'turtle'] },
  { key: 'small', groups: ['crab', 'clam', 'waterInsect'] },
];

export const SPECIES = {};
