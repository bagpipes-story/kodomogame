// catalog/animal28.js — どうぶつの ずかん画: シママングース・トノサマガエル（v0.61.0 で 写真と くらべて 描きなおし）

export const SPECIES = {};
export const MARK_POINTS = {};
for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
