// catalog/herp.js — はちゅうるい・りょうせいるいの ずかん画（v0.26.0。別冊05 §3）。ずかんだけの なかま（つみきが ない。§5.1）。
// なまえあての かんたん〜おとなと その ずかんで 使う（かんたん＝level 1、ふつう・むずかしい＝level 2 まで、おとな＝ぜんぶ）。
// この ファイルは なかま（GROUPS）と タブ（ORDERS）だけ。絵は herp2.js（トカゲ・ヤモリ）、herp3.js（ヘビ）、herp4.js（カメ・ワニ・イモリ・サンショウウオ）、herp5.js（カエル）、v0.31.0 で 足した 20種は herp6.js（トカゲ・ヘビ）・herp7.js（カメ・ワニ・カエル・イモリ・サンショウウオ）、v0.34.0 で 足した 20種は herp8.js（トカゲ・ヘビ）・herp9.js（カメ・カエル・イモリ・サンショウウオ）。
// v0.51.0 で 足した 20種（図鑑・ペットで 人気の もの）は herp10.js（トカゲ）・herp11.js（アルマジロトカゲ・ヘビ）・herp12.js（カメ・トマトガエル・クシイモリ）・herp13.js（カエル）。
// v0.55.0 で 足した 20種（写真で 体の 比を はかって 描いた）は herp14.js（トカゲ）・herp15.js（アシナシトカゲ・ヘビ）・herp16.js（カメ・サンショウウオ）・herp17.js・herp18.js（カエル）。
// きまり（ほかの なかまと 同じ）:
// - かわいさより「その種類だと 見分けられる」こと。見分けポイント（i18n/zukan/herp.js の marks）を 先に 決めて その とおりに 描く
// - 真横から（左むき）。からだは ひとつづきの りんかく（blob）で、つなぎめに すきまや 線を 出さない。もようは ふぞろいに（バーコードに しない）
// - 近い 種類の 合格ずみの 絵（どうぶつの ワニ・ヘビ・カエル、たんすいの オオサンショウウオ・イモリ・アマガエル・カメ）から 組み、
//   その 種類の 体の 比（あたま・どう・しっぽ・あしの 長さ）と すがたを 種類ごとに 決める。色を かえた だけの 絵に しない
// - 口は とじて おだやかに（おどかす 絵に しない）。わらい顔に しない

// GROUPS = タブの 中の 見出し（科）、ORDERS = タブ（大きな なかま）。分類の「目」は 種類ごとに 文字の ファイルで 持つ
export const GROUPS = [
  'gecko', 'eyelidGecko', 'skink', 'lacertid', 'iguana', 'chameleon', 'agama', 'monitor',
  'viper', 'colubrid', 'elapid', 'python',
  'pondSlider', 'pondTurtle', 'tortoise', 'snapping',
  'alligator', 'gavial',
  'treeFrog', 'toad', 'trueFrog', 'poisonFrog', 'hornedFrog', 'goliath',
  'moleSalamander', 'newt',
  // v0.31.0 で 足した 見出し
  'basilisk', 'helo', 'boa', 'chelid', 'crocodylid', 'rhacophorid', 'hynobiid', 'proteid',
  // v0.34.0 で 足した 見出し
  'pignose',
  // v0.51.0 で 足した 見出し
  'stoneGecko', 'girdledLizard', 'tuatara', 'narrowMouth', 'centrolenid', 'brevicipitid', 'megophryid',
  // v0.55.0 で 足した 見出し
  'teiid', 'anguid', 'pipid', 'bombinatorid', 'alytid', 'rhinodermatid',
];
export const ORDERS = [
  { key: 'lizard', groups: ['gecko', 'stoneGecko', 'eyelidGecko', 'skink', 'lacertid', 'girdledLizard', 'iguana', 'basilisk', 'chameleon', 'agama', 'helo', 'monitor', 'teiid', 'anguid', 'tuatara'] },
  { key: 'snake', groups: ['viper', 'colubrid', 'elapid', 'python', 'boa'] },
  { key: 'turtle', groups: ['pondSlider', 'pondTurtle', 'tortoise', 'snapping', 'pignose', 'chelid'] },
  { key: 'crocodile', groups: ['alligator', 'crocodylid', 'gavial'] },
  { key: 'frog', groups: ['treeFrog', 'centrolenid', 'rhacophorid', 'toad', 'trueFrog', 'narrowMouth', 'brevicipitid', 'poisonFrog', 'hornedFrog', 'megophryid', 'goliath', 'rhinodermatid', 'alytid', 'bombinatorid', 'pipid'] },
  { key: 'salamander', groups: ['hynobiid', 'moleSalamander', 'newt', 'proteid'] },
];

export const SPECIES = {};
