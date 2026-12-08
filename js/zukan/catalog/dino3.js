// catalog/dino3.js — きょうりゅうの ずかん画（v0.25.0）。なかま（GROUPS）と タブ（ORDERS）・描く 部品は dino.js。

export const SPECIES = {};
export const MARK_POINTS = {};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
