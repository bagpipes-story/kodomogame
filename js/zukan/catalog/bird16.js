// bird16.js — とりの ずかん画（v0.37.0 で 足した 日本で 見られる 鳥。描く まえの ひな形）。
// きまりは bird14.js と 同じ（js/zukan/draw.js の 道具だけ。ctx.rotate・rect・quadraticCurveTo・arcTo は 使わない）。

export const SPECIES = {};

export const MARK_POINTS = {};

for (const [id, pts] of Object.entries(MARK_POINTS)) if (SPECIES[id]) SPECIES[id].marks = pts;
