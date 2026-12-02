// catalog/animal10.js — どうぶつの ずかん画: サル・ネズミ ほか 8種と カモノハシ・ハリモグラ（v0.21.8。30種を 足して 90種に）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal10.js を 1つに まとめる。
// （書きかけ）

export const SPECIES = {};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
