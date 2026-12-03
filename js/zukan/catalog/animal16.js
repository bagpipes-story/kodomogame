// catalog/animal16.js — どうぶつの ずかん画: サル・ネズミ・ウサギ・ツチブタ ほか 8種と クオッカ・キノボリカンガルー（v0.21.15。30種を 足して 150種に）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal16.js を 1つに まとめる。
// （書きかけ）

export const SPECIES = {};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
