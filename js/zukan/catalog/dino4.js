// catalog/dino4.js — きょうりゅうの ずかん画 その3（v0.25.0）: ちょうばんるい（つのりゅう・けんとうりゅう・けんりゅう・よろいりゅう・ちょうきゃくるい）。
// なかま（GROUPS）と タブ（ORDERS）・描く 部品は dino.js。registry.js が dino.js〜dino4.js を 1つに まとめる。
// 絵は すべて 描きなおして 新しい ファイルに うつした（v0.59.0・v0.60.0）。ここには いちらんの じゅんばんだけが のこる

// v0.59.0 で 描きなおした 絵。まえの 絵は 消し、いちらんの じゅんばんを 変えない ために ここへ 読みこむ
import { triceratops } from './dino12.js';
// v0.60.0 で 描きなおした 絵。まえの 絵は 消し、いちらんの じゅんばんを 変えない ために ここへ 読みこむ
import { psittacosaurus } from './dino17.js';
import { styracosaurus, protoceratops } from './dino18.js';
import { pachycephalosaurus, iguanodon } from './dino19.js';
import { parasaurolophus } from './dino20.js';
import { kamuysaurus } from './dino21.js';

export const SPECIES = {
  triceratops,
  styracosaurus,
  protoceratops,
  psittacosaurus,
  pachycephalosaurus,
  parasaurolophus,
  kamuysaurus,
  iguanodon,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
