// catalog/animal7.js — どうぶつの ずかん画 その6: サル・ネズミ・コウモリ・モグラ・ウォンバット 10種（v0.21.3。30種を 足して 60種に）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal7.js を 1つに まとめる。
// きまり（v0.21.0〜v0.21.2 で 決まった こと）:
// - 見分けポイント（i18n/zukan/animal.js の marks）を 先に 決めて その とおりに 描く。オスと メスで ちがう 種類は オス
// - からだは blob（部品を なめらかに とけあわせた 1本の りんかく）。あしは ほねの 長さと 角度（bones）で 組み、実物の 比率に する
// - 四つあしは 4本を そろえて つっ立たせない（歩く すがたか、体重を かけて 休む すがた）。せなかを 水平な 板に しない
// - 強い けものは 強そうに（太い まえあし・大きな 足・あつい むね・するどい 目）。かおは その 種類の 口先の 形を 正しく
// 部品は draw.js と、animal2.js（coat・fuzz・lock・legShade・farLegs・edgeOf など）・animal3.js（hoof・ikLeg など）から 使える

import {
  PI, sym, ell, trace, shape, stroke, disc, oval, within, both,
  vgrad, hgrad, lgrad, rgrad, gloss, limb, seeded, fill3d, bbox, resample,
  sprinkle, volume, fur, snake, furFlow, mEye, blob, chain, bones,
} from '../draw.js';

export const SPECIES = {
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
