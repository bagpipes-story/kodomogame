// catalog/animal.js — どうぶつの ずかん画（v0.21.0。別冊05 §3）。はじめの 30種＝バランスゲームと 同じ ID（ずかんの 記録を 消さない ため）。
// むずかしい・おとなの なまえあてと その ずかんで 使う。かんたん・ふつうは いままでの つみきの 絵。
// この ファイルは なかま（GROUPS）と タブ（ORDERS）だけ。絵は animal2〜animal4.js（はじめの 30種）と animal5〜animal7.js（v0.21.3 で 足した 30種）、animal8〜animal10.js（v0.21.8 で 足した 30種）、animal11〜animal13.js（v0.21.12 で 足した 30種）、animal14〜animal16.js（v0.21.15 で 足した 30種）、animal17〜animal19.js（v0.21.20 で 足した 30種）。registry.js が ぜんぶを 1つに まとめる。
// （3つの 絵の ファイルを 同時に 描き進めた ため、どれかが 書きかけでも ほかが 読める ように 分けた）
// きまり（むし・うみと 同じ）:
// - かわいさより「その種類だと 見分けられる」こと。見分けポイントを 先に 決めて その とおりに 描く
// - ほにゅうるい・とりは 真横から（左むき）で 立った すがた（図鑑と 同じ）。つかまる・すわる くらしの ものは その すがた
// - からだは ひとつづきの りんかく（あたま・あし・しっぽを べつの 形で かさねて つなぎめに 線を 出さない）
// - オスと メスで ちがう 種類は オス（ライオンの たてがみ、ニワトリの とさか など）
// どうぶつの なかまには、いままでの つみきに あわせて とり（ニワトリ・フクロウ・フラミンゴ・ダチョウ）と ワニ・ヘビ・カエルも 入って いる

// GROUPS = タブの 中の 見出し（科 くらいの なかま）、ORDERS = タブ（大きな なかま）。分類の「目」は 種類ごとに 文字の ファイルで 持つ
export const GROUPS = [
  'cat', 'dog', 'hyena',
  'bear', 'redpanda', 'raccoon', 'mongoose', 'weasel', 'skunk', 'civet', 'fossa',
  'bovid', 'deer', 'chevrotain', 'giraffe', 'pronghorn',
  'horse', 'tapir', 'rhino', 'elephant', 'hyrax', 'pig', 'peccary', 'hippo', 'camel',
  'ape', 'gibbon', 'monkey', 'lemur', 'ayeaye', 'loris', 'rabbit', 'rodent', 'hedgehog', 'mole', 'bat', 'sloth', 'armadillo', 'pangolin', 'aardvark',
  'kangaroo', 'koala', 'wombat', 'glider', 'devil', 'numbat', 'bandicoot', 'opossum', 'monotreme',
  'fowl', 'owl', 'flamingo', 'ratite',
  'croc', 'snake', 'frog',
];
// v0.21.20: 180種に なり、ネコ・イヌ・クマと ウシ・ウマ・ゾウの タブが 50種を こえる ので、2つずつに 分けた（1タブ 50種まで。別冊05 §5.2）
export const ORDERS = [
  { key: 'feline', groups: ['cat', 'dog', 'hyena'] },
  { key: 'carnivore', groups: ['bear', 'redpanda', 'raccoon', 'mongoose', 'weasel', 'skunk', 'civet', 'fossa'] },
  { key: 'hoofed', groups: ['bovid', 'deer', 'chevrotain', 'giraffe', 'pronghorn'] },
  { key: 'hoofed2', groups: ['horse', 'tapir', 'rhino', 'elephant', 'hyrax', 'pig', 'peccary', 'hippo', 'camel'] },
  { key: 'small', groups: ['ape', 'gibbon', 'monkey', 'lemur', 'ayeaye', 'loris', 'rabbit', 'rodent', 'hedgehog', 'mole', 'bat', 'sloth', 'armadillo', 'pangolin', 'aardvark'] },
  { key: 'marsupial', groups: ['kangaroo', 'koala', 'wombat', 'glider', 'devil', 'numbat', 'bandicoot', 'opossum', 'monotreme'] },
  { key: 'bird', groups: ['fowl', 'owl', 'flamingo', 'ratite'] },
  { key: 'reptile', groups: ['croc', 'snake', 'frog'] },
];

export const SPECIES = {};
