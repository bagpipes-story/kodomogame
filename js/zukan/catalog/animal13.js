// catalog/animal13.js — どうぶつの ずかん画: サル・ネズミ・ウサギ・コウモリ ほか 8種と フクロモモンガ・ウォンバット（v0.21.12。30種を 足して 120種に）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal13.js を 1つに まとめる。
// （書きかけ）

export const SPECIES = {};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
