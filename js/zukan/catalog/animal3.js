// catalog/animal3.js — どうぶつの ずかん画 その2: ウシ・ウマ・ゾウ・ウサギ 10種（v0.21.0）
// なかま（GROUPS）と タブ（ORDERS）は animal.js。registry.js が animal.js〜animal4.js を 1つに まとめる。
// きまり: かわいさより「その種類だと 見分けられる」こと（見分けポイント = i18n/zukan/animal.js の marks を 先に 決めて その とおりに 描く）。
// 真横から（左むき）で 立った すがた。からだは ひとつづきの りんかくで 描き、むこうがわの あしは 先に こい 色で 描く。
// オスと メスで ちがう 種類は オス。毛なみは furFlow、まるみは volume、目は mEye（draw.js）
// 描き方の じゅん（どの 種類も 同じ）: あしもとの かげ → むこうがわの あし・みみ（こい 色）→ 手前の からだ（ひとつづきの りんかく）を
//   グラデーションで ぬる → もよう → 毛なみ・しわ → まるみ（volume）→ ふちの 線 → ひづめ・目・はな など こまかい ところ。
// みみ・つの・きば・しっぽなど からだに かさねる 形は、ふちの 線を つけねで とめて（openEdge）つなぎめに 線を 出さない

import {
  PI, sym, ell, trace, shape, stroke, disc, oval, within, both,
  vgrad, hgrad, lgrad, rgrad, gloss, limb, seeded, fill3d, bbox, resample,
  sprinkle, volume, fur, snake, furFlow, mEye, blob, chain,
} from '../draw.js';

// ---------- 部品 ----------

export const G = 44; // じめんの 高さ（立つ どうぶつの あしの うら）

// あしもとの うすい かげ（よこに ながい だえんは 点の 列で 描く。ctx.ellipse だと テストの はかりで たてにも 大きく 見られる）
export function groundShadow(ctx, x0, x1, y = G) {
  shape(ctx, ell((x0 + x1) / 2, y + 0.6, (x1 - x0) / 2, 2.6, 28), 'rgba(70,58,44,0.14)');
}

// 点の 列の 一部（i0〜i1）だけを ふちの 線に する。つけねの ところは 線を 出さない
export function openEdge(ctx, pts, i0, i1, color, w = 0.6) {
  stroke(ctx, pts.slice(i0, i1 + 1), color, w);
}

// 上が あかるく 下が くらい ぬり（stops は 上→下）
export function baseFill(ctx, pts, stops) {
  const [, y0, , y1] = bbox(pts);
  shape(ctx, pts, vgrad(ctx, y0, y1, stops), null);
}

// ひづめ: そこ y、つま先 tx（左）・かかと hx（右）、高さ h（つま先がわ。かかとがわは ひくい）。
// split = 2つに わかれる ひづめ（前よりに わかれめの 線）。clip = あしの りんかく（はみださない ように）
export function hoof(ctx, clip, tx, hx, h, color, { y = G, split = true, edge = 'rgba(20,14,10,0.8)' } = {}) {
  within(ctx, clip, () => {
    const poly = [[tx - 3, y + 2], [tx - 3, y - h], [tx + (hx - tx) * 0.45, y - h * 1.02], [hx + 3, y - h * 0.5], [hx + 3, y + 2]];
    shape(ctx, poly, lgrad(ctx, tx, y - h, hx, y, [color[0], color[1]]), null);
    stroke(ctx, [[tx - 1, y - h], [tx + (hx - tx) * 0.45, y - h * 1.02], [hx + 1, y - h * 0.5]], edge, 0.45);
    stroke(ctx, [[tx + (hx - tx) * 0.12, y - h * 0.9], [tx + (hx - tx) * 0.3, y - h * 0.5]], 'rgba(255,255,255,0.22)', 0.6);
    if (split) stroke(ctx, [[tx + (hx - tx) * 0.42, y - h * 0.96], [tx + (hx - tx) * 0.36, y]], edge, 0.5);
  });
}

// 毛なみの むき: どうは うしろ（右）へ すこし 下がり、おなかより 下（あし）は 下へ
export const flowBody = (belly, a = 0.16) => (x, y) => (y > belly ? PI / 2 + (x < 0 ? 0.08 : -0.08) : a);


// ---------- blob の からだを ぬる 共通の 部品（cow と 同じ やり方） ----------

// むこうがわの あし（blob(far, { all: true }) の 形）を こい 色で ぬり、うらがわ（右）に かげ
export function farLegs(ctx, far, stops, edge, y0 = -10) {
  for (const lg of far) {
    shape(ctx, lg, vgrad(ctx, y0, 44, stops), edge, 0.5);
    within(ctx, lg, () => stroke(ctx, lg.map(([x, y]) => [x + 2.2, y]), 'rgba(30,26,22,0.2)', 3));
  }
}

// 手前の あしの うらがわの かげと 前がわの 光（関節の 列を ずらした 太い 線。ひじ・ひざより 下 だけ わたす）
export function legShade(ctx, legs, dark = 'rgba(50,44,38,0.18)', light = 'rgba(255,255,255,0.28)') {
  for (const J of legs) {
    stroke(ctx, J.map(([x, y, r]) => [x + r * 0.75, y]), dark, 5);
    stroke(ctx, J.map(([x, y, r]) => [x + r * 0.95, y]), dark, 2);
    stroke(ctx, J.map(([x, y, r]) => [x - r * 0.45, y]), light, 1.6);
  }
}

// おなかの 下の かげ（はばは 絵 ぜんたい。はしを 作ると 四角い さかいめが 見える）。rgb = '60,54,48' など
export function bellyShade(ctx, y0, y1, rgb, a = 0.2) {
  ctx.fillStyle = vgrad(ctx, y0, y1, [`rgba(${rgb},0)`, `rgba(${rgb},${a})`, `rgba(${rgb},0)`]);
  ctx.fillRect(-120, y0, 240, y1 - y0);
}

// まるい ふくらみの 光（かた・こし など）
export function bulge(ctx, x, y, r, rgba = 'rgba(255,255,255,0.2)') {
  ctx.fillStyle = rgrad(ctx, x, y, r, [rgba, rgba.replace(/[\d.]+\)$/, '0)')]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// ひづめを、そこの まんなか (tx + hx) / 2 を ふくむ 形に 描く（blob の all の 形は ならびが 大きさ じゅんで、どれが どの あしか きまらない ため）
export function hoofAt(ctx, shapes, tx, hx, h, color, opt) {
  const cx = (tx + hx) / 2;
  const s = shapes.find((p) => {
    const [x0, , x1, y1] = bbox(p);
    return cx >= x0 && cx <= x1 && y1 > 40;
  });
  if (s) hoof(ctx, s, tx, hx, h, color, opt);
}

// ---------- あるく すがたの 部品（v0.21.1。あしは bones で ほねの 長さと 角度から 組む） ----------

// 足先（ひづめ・つめの ある 足）: さいごの 関節から 前（左）下へ のびる みじかい つつ。blob の 部品
export const toe = (J, len, r, k = 2) => {
  const [x, y, rr] = J[J.length - 1];
  return { c: [x, y, rr, x - len, G - r, r], k };
};
// ひづめを 描く はんい [つま先の x, かかとの x]
export const hoofSpan = (J, len, r) => {
  const [x, , rr] = J[J.length - 1];
  return [x - len - r, x + rr];
};
// 点の 列を ずらす
export const mv = (pts, dx, dy) => pts.map((p) => (p.length > 2 ? [p[0] + dx, p[1] + dy, p[2]] : [p[0] + dx, p[1] + dy]));

// あしを「足を おく 場所」から 組む（ほねの 長さは bones と 同じく きまった まま）。
// root = つけね [x, y, 半径]、lens = [上の ほね, まんなかの ほね, 下の ほね（すね）] の 長さ、radii = それぞれの 先の 関節の 半径、
// footX = 足を じめんに おく x、shin = すねの かたむき（度。0 = まっすぐ 下、＋は 足が しっぽがわ）、
// bend = まんなかの 関節が 出る むき（+1 = しっぽがわ: まえあしの ひじ、-1 = あたまがわ: うしろあしの ひざ）。
// bones（角度を 書く）だと、足が じめんに とどく ように さいごの 角度が かわって 歩はばを 決めにくかった ので、
// 足の 場所と すねの 角度を 先に 決めて、のこり 2本の ほねの まがりを 計算する（長さが たりない ときは とどく ところまで）
export function ikLeg(root, lens, radii, footX, shin, bend) {
  const [l1, l2, l3] = lens;
  const a3 = (shin * PI) / 180;
  const fy = G - radii[2];
  const kx = footX - Math.sin(a3) * l3;
  const ky = fy - Math.cos(a3) * l3;
  let dx = kx - root[0];
  let dy = ky - root[1];
  let d = Math.hypot(dx, dy) || 1;
  const reach = l1 + l2 - 0.05;
  if (d > reach) { dx *= reach / d; dy *= reach / d; d = reach; }
  const th = Math.atan2(dy, dx);
  const A = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const m = [root[0] + Math.cos(th - bend * A) * l1, root[1] + Math.sin(th - bend * A) * l1];
  const k = [root[0] + dx, root[1] + dy];
  return [root, [m[0], m[1], radii[0]], [k[0], k[1], radii[1]], [k[0] + Math.sin(a3) * l3, k[1] + Math.cos(a3) * l3, radii[2]]];
}
// 点の 列を (cx, cy) を 中心に まわす（度。＋で 左がわ（あたまの 先）が 上がる）
export const rot = (pts, cx, cy, deg) => {
  const c = Math.cos((deg * PI) / 180);
  const s = Math.sin((deg * PI) / 180);
  return pts.map((p) => {
    const x = p[0] - cx;
    const y = p[1] - cy;
    const q = [cx + x * c - y * s, cy + x * s + y * c];
    if (p.length > 2) q.push(p[2]);
    return q;
  });
};

// ブタ（しろい ブタ・真横・左むき・あるく）: はなの 先が まるく ひらたい 円ばん（あなが 2つ）。まきまきの しっぽ。ピンクの ひふに うすい 白い 毛。
// みじかい あしと 2つに わかれた ひづめ（うしろに 小さな ふくずめ）。たった 大きな みみ。
// v0.21.1 作りなおし: 4本の あしを そろえて つっ立つ すがたを やめ、あたまを 下げて はなを 前へ 出し、においを かぎながら あるく すがたに。
// せなかは ゆるい 弓なり、みじかい あしも 前後に ひらく（あしは ほねの 長さを 決めて 足を おく 場所から 組む）
// 比率: 体長（はなの 先〜おしり）164、せの たかさ 70、どうの あつみ 48、あし（おなか〜じめん）20、あたま 40
const PIG = (() => {
  const nearF = ikLeg([-27, 8, 10.5], [10, 13.5, 11], [6.6, 4.8, 3.8], -37, -10, 1);
  const farF = ikLeg([-14, 9, 8.6], [10, 13.5, 11], [5.8, 4.4, 3.5], -8, 14, 1);
  const nearH = ikLeg([52, 5, 13.5], [12, 13.5, 12.5], [7.8, 4.8, 3.8], 63, 16, -1);
  const farH = ikLeg([39, 7, 9.6], [12, 13.5, 12.5], [6.6, 4.4, 3.5], 32, -10, -1);
  return {
    nearF, farF, nearH, farH,
    H: [0, 9], // あたまを 下げる（もとの 形から ずらす 量）
    body: [
      { e: [8, -2, 50, 23] }, // たるの どう
      { e: [-26, -2, 21, 22], k: 10 }, // かた
      { e: [50, -4, 23, 23], k: 10 }, // もも（ハム）
      { e: [10, -23, 34, 9], k: 10 }, // ゆるい 弓なりの せなか
      { e: [-43, 5, 15.6, 15], k: 9 }, // くびと ほお（たるむ）
      // あたま（下げて はなを 前へ。はなすじは まっすぐ 下がり、はなの 円ばんで おわる）
      { p: mv([[-48, -16], [-60, -12], [-74, -6.6], [-84, -3.4], [-87.4, 0], [-87.6, 7], [-85, 11], [-76, 12.6], [-64, 13], [-52, 12], [-44, 8]], 0, 9), k: 6 },
      ...chain(nearF, 4), toe(nearF, 3.2, 3.6),
      ...chain(nearH, 4), toe(nearH, 3.2, 3.6),
    ],
    far: [...chain(farF, 3), toe(farF, 3, 3.3), ...chain(farH, 3), toe(farH, 3, 3.3)],
  };
})();
const pig = {
  group: 'pig', level: 1, similar: ['boar', 'hippo', 'tapir'],
  box: [-92, -32, 86, 47],
  draw(ctx) {
    const edge = '#7a3e36';
    const body = blob(PIG.body);
    const far = blob(PIG.far, { all: true });
    const [hx, hy] = PIG.H;
    groundShadow(ctx, -46, 70);
    farLegs(ctx, far, ['#c87a6c', '#d8968a', '#d29488'], edge);
    for (const J of [PIG.farF, PIG.farH]) hoofAt(ctx, far, ...hoofSpan(J, 3, 3.3), 4.2, ['#a8988e', '#7c6c64']);
    // むこうがわの みみ
    shape(ctx, mv([[-36, -18], [-38, -27], [-43, -35], [-48, -38.6, 1], [-47, -30.6], [-44, -21]], hx, hy), '#d8968a', edge, 0.5);
    // からだ: ピンクの グラデーション
    shape(ctx, body, vgrad(ctx, -30, 44, ['#fbe0d4', '#f1bcae', '#e3a090', '#d08878']), null);
    within(ctx, body, () => {
      bulge(ctx, -26, -8, 22, 'rgba(255,242,234,0.32)');
      bulge(ctx, 52, -8, 22, 'rgba(255,242,234,0.3)');
      bulge(ctx, 10, -16, 30, 'rgba(255,242,234,0.18)');
      bellyShade(ctx, 12, 28, '150,70,60', 0.22);
      legShade(ctx, [PIG.nearF.slice(2), PIG.nearH.slice(2)], 'rgba(150,70,60,0.2)', 'rgba(255,240,232,0.3)');
      // ほお・あごの たるみ（しわ）、はなすじの しわ
      stroke(ctx, [[-44, 4], [-41, 12], [-37, 18]], 'rgba(150,70,60,0.3)', 0.6);
      stroke(ctx, [[-52, 17], [-45, 20], [-39, 21]], 'rgba(150,70,60,0.22)', 0.5);
      for (const x of [-80, -77, -74]) stroke(ctx, [[x, 4.2 + (x + 80) * 0.2], [x + 1.2, 7 + (x + 80) * 0.2]], 'rgba(150,70,60,0.35)', 0.45);
    });
    sprinkle(ctx, body, 220, 0.35, 'rgba(200,110,96,0.22)', 311);
    furFlow(ctx, body, 420, 1.8, flowBody(22), 'rgba(255,250,244,0.36)', 312, 0.25);
    furFlow(ctx, body, 120, 1.6, flowBody(22), 'rgba(170,96,84,0.2)', 313, 0.22);
    volume(ctx, body, { dark: 0.14, wide: 4.6, light: 0.12 });
    shape(ctx, body, null, edge, 0.6);
    for (const J of [PIG.nearF, PIG.nearH]) {
      hoof(ctx, body, ...hoofSpan(J, 3.2, 3.6), 4.6, ['#b4a49a', '#86766c']);
      const [x, y, r] = J[3];
      disc(ctx, x + r * 0.9, y - 2.4, 1.2, '#9a8a80', edge, 0.35); // ふくずめ
    }
    // あたまの こまかい ところ（あたまと いっしょに ずらす）
    ctx.save();
    ctx.translate(hx, hy);
    // はなの 円ばん（正面の 面が すこし 見える）と あな
    const disc0 = ell(-86.8, 4, 2.4, 7, 18);
    shape(ctx, disc0, lgrad(ctx, -89, 0, -84, 10, ['#f7c4b6', '#e29a8a']), edge, 0.5);
    oval(ctx, -87, 5.4, 0.9, 2, '#7a3a34', null, 0, 0.1);
    stroke(ctx, [[-84.6, -2.6], [-84, 4], [-84.4, 10.4]], 'rgba(150,70,60,0.35)', 0.5);
    // 口（はなの 下から うしろへ）
    stroke(ctx, [[-84.4, 10.6], [-76, 11], [-68, 10.4], [-63, 8.8]], 'rgba(120,50,44,0.8)', 0.6);
    // 目（小さい。白い まつげ）
    mEye(ctx, -59, -6.6, 1.7, { iris: '#5a3a26', pr: 0.55, lid: 'rgba(150,80,70,0.8)' });
    for (let k = 0; k < 5; k++) stroke(ctx, [[-61 + k * 0.9, -8.4], [-61.6 + k * 1.1, -10]], 'rgba(255,248,240,0.9)', 0.3, false);
    // 手前の みみ（たって 前へ かたむく。点の 0 と さいごは あたまの 中。1〜7 だけ ふちの 線）
    const ear = [[-44, -12], [-49, -17], [-53.6, -25], [-57, -32], [-58.4, -37.4, 1], [-52, -34], [-44.6, -28], [-39.4, -21], [-37, -15]];
    shape(ctx, ear, lgrad(ctx, -58, -37, -40, -14, ['#efb0a2', '#f7d2c6']), null);
    within(ctx, ear, () => {
      stroke(ctx, [[-56, -34], [-50, -26], [-44, -18]], 'rgba(170,90,80,0.28)', 2.4);
      stroke(ctx, [[-52, -33], [-45, -27], [-40, -20]], 'rgba(255,240,232,0.45)', 1.2);
    });
    furFlow(ctx, ear, 50, 1.8, -2, 'rgba(255,250,244,0.5)', 314, 0.25);
    openEdge(ctx, ear, 1, 7, edge, 0.55);
    ctx.restore();
    // まきまきの しっぽ（おしりの 上から）
    const tail = [[70, -16], [75, -18], [78, -14.6], [76, -11], [72.6, -12.6], [74, -16], [78.4, -17.4], [81, -14]];
    stroke(ctx, tail, edge, 2.6);
    stroke(ctx, tail, '#ebb0a2', 1.6);
    disc(ctx, 70.4, -16, 1.5, '#efbfb2');
  },
};

// ウシ（ホルスタインの オス・真横・左むき・ゆっくり あるく）: 白と黒の 大きな ふぞろいの まだら（1とうずつ ちがう）。みじかい つの。
// のどの 下に たれた かわ。2つに わかれた ひづめ。しっぽの 先の 白い ふさ。ピンクの はな。よこに ながい ひとみ。ちちぶさは 描かない（オス）。
// v0.21.6 作りなおし（開発者の 指摘「あたまが 細長すぎ、あしが 妙に 太く、からだが ふくらみすぎて 気持ち悪い」。ホルスタインの 写真の つくりを 参考に。形は 写さない）:
// - からだは 「よこに ながい 箱」: せなかは かたから こしまで ほぼ まっすぐ（だえんを かさねると ふくらんで 見えるので、角を まるめた 多角形 1つ）
// - おなかは 平らで ふかい（むねの ふかさ ≒ あしの 長さ）。こしの うしろ（しり）は 角ばって まっすぐ 下へ
// - あしは 細く まっすぐな 柱（前うで はば 10、管 6）。ひじ・ひざの でっぱりは 足さない
// - あたまは みじかい くさび形（ひたいが ひろく、はなづらも はばが ある）。くびは うすく 前へ
// 比率: かたの 高さ 80、からだの 長さ（むね〜しり）116、むねの ふかさ 42、あし（ひじ〜じめん）40、あたま 30
// 角を まるめる（チャイキン法。点を けずって なめらかに。とじた 多角形）
const roundPoly = (pts, n = 2) => {
  let P = pts;
  for (let k = 0; k < n; k++) {
    const Q = [];
    for (let i = 0; i < P.length; i++) {
      const [ax, ay] = P[i];
      const [bx, by] = P[(i + 1) % P.length];
      Q.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    P = Q;
  }
  return P;
};
const COW = (() => {
  // ゆっくり あるく: 手前の まえあしを すこし 前へ、手前の うしろあしは うしろに のこる。むこうの 2本は からだの 下
  const nearF = ikLeg([-40, -4, 10], [9, 19.4, 18], [5, 3.5, 3], -43, -2, 1);
  const farF = ikLeg([-28, -4, 9], [9, 19.4, 18], [4.6, 3.2, 2.8], -26, 4, 1);
  const nearH = ikLeg([54, -8, 12], [16, 20, 20], [8, 3.4, 3], 60, 8, -1);
  const farH = ikLeg([44, -8, 11], [16, 20, 20], [6.4, 3.2, 2.8], 40, -3, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      // どう（角を まるめた 箱。せなかは まっすぐ、おなかは 平ら）
      { p: roundPoly([[-30, -38], [-8, -36.6], [20, -36.4], [44, -38], [56, -37.6], [63, -32], [65, -20], [64, -6], [60, 2], [46, 4], [26, 8.6], [4, 10], [-20, 9.4], [-36, 6.4], [-46, -1], [-51, -13], [-50, -24], [-42, -33]]) },
      ...chain([[-36, -24, 12], [-48, -28, 10.4], [-58, -30, 9]], 6), // くび（うすく 前へ）
      { p: [[-62, -18], [-58, -8], [-53, 0], [-47, 4.6], [-41, 3], [-40, -4], [-48, -16]], k: 4 }, // のどの 下の たれた かわ（ひかえめ）
      // あたま（みじかい くさび形。ひたいは ひろく まるく、はなすじは まっすぐ、はなづらは はばが ある）
      { p: [[-60, -40], [-66, -41.6], [-71, -39], [-77, -30], [-83, -20], [-87.6, -14], [-90, -10], [-90, -5], [-87, -1.6], [-82, -1.4], [-76, -5], [-69, -12], [-63, -18], [-58, -24]], k: 4 },
      { e: [-66, -22, 7.5, 8.5], k: 3 }, // ほお（あごの ほね）
      ...chain(nearF, 3), toe(nearF, 3.6, 3.2),
      ...chain(nearH, 3), toe(nearH, 3.6, 3.2),
    ],
    far: [...chain(farF, 3), toe(farF, 3.4, 3), ...chain(farH, 3), toe(farH, 3.4, 3)],
    // 黒い もよう（だえんを とけあわせた ふぞろいの まだら。あしと おなかは 白）
    patches: [
      // あたま〜くび〜かた（はなづらと ひたいの 白は あとで ぬる）
      [{ e: [-74, -22, 14, 21, 0.62] }, { e: [-56, -28, 12, 11], k: 8 }, { e: [-42, -24, 11, 13, 0.3], k: 8 }, { e: [-36, -36, 8, 4], k: 5 }, { e: [-46, -8, 5, 6], k: 4 }],
      // どうの まんなか
      [{ e: [4, -24, 17, 11, -0.12] }, { e: [17, -12, 11, 9], k: 6 }, { e: [-7, -13, 7, 7], k: 5 }, { e: [10, -35, 11, 4], k: 5 }, { e: [26, -26, 6, 6], k: 4 }],
      // こし〜しり
      [{ e: [47, -26, 11, 10] }, { e: [57, -16, 7, 9], k: 6 }, { e: [42, -36, 8, 4], k: 5 }, { e: [38, -14, 5, 6], k: 4 }],
    ],
  };
})();
const cow = {
  group: 'bovid', level: 1, similar: ['bison', 'horse', 'sheep'],
  box: [-96, -52, 74, 47],
  draw(ctx) {
    const edge = '#26221f';
    const body = blob(COW.body);
    const far = blob(COW.far, { all: true });
    groundShadow(ctx, -54, 66);
    // むこうがわの あし（すこし こい 白。上は からだに かくれる）
    farLegs(ctx, far, ['#8c8780', '#bdb7ad', '#cbc5bb'], edge);
    for (const J of [COW.farF, COW.farH]) hoofAt(ctx, far, ...hoofSpan(J, 3.4, 3), 4.6, ['#3a3430', '#1c1816']);
    // しっぽ（こしの うしろの 上から、しりに そって まっすぐ たれる。先は 白い ふさ）
    const tail = snake([[57, -36], [63, -33], [65.6, -22], [66.4, -4], [67, 14], [67.6, 26]], [3.2, 2.7, 2.3, 2, 1.8, 1.6], 30);
    shape(ctx, tail.outline, lgrad(ctx, 57, -36, 68, 26, ['#1d1d20', '#f0ece4', '#e8e4dc']), edge, 0.45);
    const tuft = [[66, 22], [69.6, 22], [71.4, 28], [71.6, 34], [69.6, 38.6], [67, 38], [65, 33], [65, 27]];
    shape(ctx, tuft, vgrad(ctx, 22, 38, ['#f4f2ec', '#d6d1c8']), null);
    furFlow(ctx, tuft, 50, 3, PI / 2, 'rgba(140,132,120,0.5)', 4103, 0.3, 0.3);
    stroke(ctx, tuft.slice(1, 7), edge, 0.45);
    // からだ: 白の グラデーション
    shape(ctx, body, vgrad(ctx, -42, 44, ['#ffffff', '#f6f4ee', '#e6e2da', '#d2cdc4']), null);
    within(ctx, body, () => {
      // 黒い まだら（まだらは ふちの 線が ないので、あらい 格子で 軽く 計算する）
      const black = vgrad(ctx, -44, 20, ['#38383c', '#1f1f22', '#161618']);
      for (const P of COW.patches) shape(ctx, blob(P, { step: 1.6, tol: 0.2 }), black, null);
      // ひたいの 白い ほし〜はなすじの 白（ホルスタインに 多い）
      shape(ctx, [[-68.6, -38.6], [-65.6, -36], [-70, -29], [-78, -19], [-84.6, -12.6], [-83.6, -17], [-77.6, -26]], '#f4f2ec', null);
      // かた・こしの まるみ（ひかえめに）
      for (const [x, y, r] of [[-38, -30, 13], [46, -30, 13], [8, -30, 14]]) bulge(ctx, x, y, r, 'rgba(255,255,255,0.16)');
      bellyShade(ctx, -2, 10, '60,54,48', 0.18);
      // あしの うらがわ（右）の かげと 前がわの 光
      legShade(ctx, [COW.nearF.slice(1), COW.nearH.slice(2)], 'rgba(60,54,48,0.12)', 'rgba(255,255,255,0.22)');
      // ももの うしろの さかい（しりから あしへ つながる すじ）
      stroke(ctx, [[60, -18], [57, -8], [54, 2], [53, 10]], 'rgba(60,54,48,0.14)', 2.4);
      // みじかい 毛なみ（白い ところは はいいろ、黒い ところは 光の 毛）
      furFlow(ctx, body, 380, 1.4, flowBody(6, 0.12), 'rgba(120,112,100,0.14)', 4101, 0.25);
      furFlow(ctx, body, 240, 1.4, flowBody(6, 0.12), 'rgba(255,255,255,0.14)', 4102, 0.25);
      // あたまの かたち（黒い ところでも 読めるように）: ほおの まるみの 光、あごの 下の ふちの 光、ほおの うしろの かげ
      bulge(ctx, -68, -22, 8, 'rgba(255,255,255,0.13)');
      stroke(ctx, [[-84, -3.4], [-77, -6.6], [-70, -11.6], [-64.6, -17.6]], 'rgba(255,255,255,0.16)', 1.2);
      stroke(ctx, [[-60, -32], [-58.6, -24], [-60.6, -16]], 'rgba(0,0,0,0.25)', 2.2);
      // のどの かわの ひだ
      for (const k of [0, 1]) stroke(ctx, [[-58 + k * 4, -12 + k * 3], [-53 + k * 4, -4 + k * 2], [-47 + k * 3, 0 + k]], 'rgba(220,216,208,0.25)', 0.5);
    });
    volume(ctx, body, { dark: 0.13, wide: 4.4, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    for (const J of [COW.nearF, COW.nearH]) hoof(ctx, body, ...hoofSpan(J, 3.6, 3.2), 5, ['#3c3632', '#1a1614']);
    // はなづら（ピンクの はなと はなの あな）、口
    const muzzle = [[-91, -12], [-86.6, -14], [-83, -11.6], [-82.4, -6.6], [-85, -2.6], [-90.4, -3], [-92, -7]];
    within(ctx, body, () => {
      shape(ctx, muzzle, rgrad(ctx, -88, -8, 7, ['#eebcb4', '#d49690', '#b87c76']), null);
      stroke(ctx, [[-90.6, -10], [-89, -11.6], [-87.4, -10.6]], '#6a3430', 0.9);
      stroke(ctx, [[-90.4, -4.6], [-86.6, -4], [-83, -5]], 'rgba(60,30,28,0.7)', 0.5);
    });
    // みみ（よこに つき出す。うちがわは ピンク）
    const ear = [[-62, -35], [-56, -39.6], [-49.6, -41], [-46.4, -39.4], [-49.6, -36], [-57, -32.6]];
    shape(ctx, ear, lgrad(ctx, -61, -35, -49, -38, ['#26262a', '#3e3e44']), null);
    shape(ctx, [[-58.6, -35.6], [-54, -38.4], [-49.6, -39.2], [-48.6, -38.4], [-52, -36], [-56, -34.4]], 'rgba(214,150,146,0.75)', null);
    stroke(ctx, [ear[1], ear[2], ear[3], ear[4]], edge, 0.5);
    // つの（みじかく、上へ 前へ まがる。先は こい）
    const horn = [[-63, -39.6], [-63.6, -44], [-66, -48.2], [-69.4, -50.6, 1], [-67.6, -46.6], [-66.2, -42.6], [-66.2, -39.6]];
    shape(ctx, horn, lgrad(ctx, -63, -40, -69, -50, ['#efe6cc', '#d6c8a2', '#5a4a34']), null);
    stroke(ctx, horn.slice(0, 5), edge, 0.5);
    stroke(ctx, [[-63.8, -41.4], [-64.6, -45.2]], 'rgba(255,255,255,0.5)', 0.5);
    // 目（よこに ながい ひとみ）
    mEye(ctx, -70.4, -29.6, 2.1, { iris: '#4a2e1c', pupil: 'bar', lid: 'rgba(10,10,12,0.8)' });
  },
};

// ヒツジ（サフォーク・真横・左むき）: からだを おおう クリーム色の ふわふわの ようもう。かお・みみ・あしは くろく つやの ある みじかい 毛
// （ようもうの ない ところ）。たれた みみ。よこに ながい ひとみ（こはく色）。つのは ない（サフォークは オスも メスも つのが ない）。
// ひづめは 2つに わかれる。
// v0.21.1 作りなおし: 4本の あしを まっすぐ そろえて つっ立つ すがたを やめ、あたまを 上げて こちらを 気に する すがたに。
// まえあしを 1本 すこし 前へ 出し、ようもうの 下から 出る あしは ひざ・かかとの 角度を つける（ほねの 長さを 決めて 足を おく 場所から 組む）
// 比率: 体長 130、せの たかさ 78、どう（ようもう）の あつみ 50、あし 30、あたま 34（ローマばな）
const SHEEP = (() => {
  const nearF = ikLeg([-25, 6, 6.4], [11, 13.6, 12.4], [4.3, 3.1, 2.7], -31, -8, 1);
  const farF = ikLeg([-13, 7, 5.6], [11, 13.6, 12.4], [4, 2.9, 2.5], -10, 6, 1);
  const nearH = ikLeg([50, 2, 9], [13, 13.6, 15], [5.4, 3.3, 2.7], 58, 14, -1);
  const farH = ikLeg([39, 3, 7.6], [13, 13.6, 15], [5, 3.1, 2.5], 37, 2, -1);
  return {
    nearF, farF, nearH, farH,
    near: [[...chain(nearF, 3), toe(nearF, 2.4, 2.9)], [...chain(nearH, 3), toe(nearH, 2.4, 2.9)]],
    far: [...chain(farF, 2), toe(farF, 2.2, 2.7), ...chain(farH, 2), toe(farH, 2.2, 2.7)],
  };
})();
const sheep = {
  group: 'bovid', level: 1, similar: ['goat', 'cow', 'serow'],
  box: [-84, -52, 82, 47],
  draw(ctx) {
    const edge = '#4a3e2c';
    groundShadow(ctx, -40, 68);
    // むこうがわの あし（くろ。上は ようもうに かくれる）
    const far = blob(SHEEP.far, { all: true });
    farLegs(ctx, far, ['#0e0c0b', '#1a1716', '#141211'], '#0a0908', 0);
    for (const J of [SHEEP.farF, SHEEP.farH]) hoofAt(ctx, far, ...hoofSpan(J, 2.2, 2.7), 3.4, ['#2c2622', '#121010']);
    // 手前の あし（くろ。ひざ・かかとで まがる。上は ようもうに かくれる）
    SHEEP.near.forEach((parts, n) => {
      const lg = blob(parts);
      const J = n ? SHEEP.nearH : SHEEP.nearF;
      shape(ctx, lg, vgrad(ctx, 6, 44, ['#2a2624', '#24201e', '#161413']), null);
      within(ctx, lg, () => legShade(ctx, [J.slice(1)], 'rgba(0,0,0,0.35)', 'rgba(255,255,255,0.16)'));
      shape(ctx, lg, null, '#0a0908', 0.5);
      hoof(ctx, lg, ...hoofSpan(J, 2.4, 2.9), 3.6, ['#3a332e', '#141110']);
    });
    // くび〜あたま（くろ。ようもうの 中から 上へ 出る。ローマばな）。もとの 形を くびの つけねで まわして あたまを 上げる
    const up = (pts) => mv(rot(pts, -40, -10, 22), 2, -6);
    const head = up([[-34, -22], [-42, -28], [-52, -31], [-60, -30], [-67, -26], [-73, -18], [-78, -10], [-80.6, -4], [-80, 0.6], [-76, 2.6], [-70, 2], [-63, -0.6], [-56, -2], [-48, 0], [-40, 4]]);
    shape(ctx, head, lgrad(ctx, -76, -38, -44, -6, ['#3a3532', '#211e1c', '#141211']), null);
    within(ctx, head, () => {
      const [[gx, gy]] = up([[-64, -22]]);
      bulge(ctx, gx, gy, 10, 'rgba(255,255,255,0.16)');
      stroke(ctx, up([[-62, -28], [-70, -21], [-76, -12]]), 'rgba(255,255,255,0.16)', 1.4); // はなすじの つや
      stroke(ctx, up([[-60, -4], [-54, -8], [-50, -14]]), 'rgba(0,0,0,0.3)', 1.6); // ほおの かげ
    });
    furFlow(ctx, head, 120, 1.2, (x) => (x < -60 ? 2.4 : 3.1), 'rgba(255,255,255,0.12)', 344, 0.22);
    openEdge(ctx, head, 1, head.length - 2, '#0c0a09', 0.55);
    // 口と はなの あな
    stroke(ctx, up([[-79.6, -0.6], [-75, -0.2], [-71, -1.4]]), 'rgba(0,0,0,0.9)', 0.5);
    const [[nx, ny]] = up([[-78.4, -6.4]]);
    oval(ctx, nx, ny, 0.7, 1.4, '#060505', 'rgba(255,255,255,0.15)', 0.25, 0.9);
    // 目（こはく色。よこに ながい ひとみ）
    const [[ex, ey]] = up([[-63.6, -20.4]]);
    mEye(ctx, ex, ey, 1.8, { iris: '#c8902c', pupil: 'bar', pr: 0.62, lid: 'rgba(0,0,0,0.7)' });
    // ようもうの からだ: りんかくを こぶこぶに（小さな まるい かたまりが ならぶ）。くびの つけねも おおう
    const core = [[-45, -12], [-44, -23], [-37, -31], [-22, -35], [0, -35.6], [22, -34.4], [44, -32], [60, -25], [68, -12], [68, 4], [62, 16], [46, 20], [26, 21], [6, 21], [-14, 20], [-30, 17], [-40, 8], [-45, -1]];
    const fleece = [];
    const rnd = seeded(341);
    const C = resample([...core, core[0]], 64);
    const cx = 12;
    const cy = -6;
    for (let i = 0; i < C.length - 1; i++) {
      const [x, y] = C[i];
      const d = Math.hypot(x - cx, y - cy) || 1;
      const bump = 1.6 + Math.abs(Math.sin(i * 1.9)) * 1.4 + rnd() * 0.6;
      fleece.push([x + ((x - cx) / d) * bump, y + ((y - cy) / d) * bump]);
    }
    shape(ctx, fleece, vgrad(ctx, -38, 24, ['#fbf6ea', '#efe6d2', '#dccfb4', '#c4b496']), null);
    within(ctx, fleece, () => {
      // もこもこ: 小さな かたまりの 光と かげ
      const r2 = seeded(342);
      for (let k = 0; k < 230; k++) {
        const x = -46 + r2() * 116;
        const y = -38 + r2() * 60;
        const s = 2.2 + r2() * 1.8;
        disc(ctx, x + 0.5, y + 0.6, s, 'rgba(150,128,90,0.14)');
        disc(ctx, x - 0.3, y - 0.4, s * 0.72, 'rgba(255,252,240,0.24)');
      }
      ctx.fillStyle = vgrad(ctx, -10, 24, ['rgba(120,100,70,0)', 'rgba(120,100,70,0.26)']);
      ctx.fillRect(-50, -10, 124, 36);
      ctx.fillStyle = rgrad(ctx, -10, -20, 34, ['rgba(255,255,248,0.3)', 'rgba(255,255,248,0)']);
      ctx.fillRect(-50, -40, 90, 50);
    });
    furFlow(ctx, fleece, 420, 1.8, (x, y) => Math.atan2(y - cy, x - cx) + PI / 2, 'rgba(150,128,90,0.3)', 343, 0.3, 1.6);
    volume(ctx, fleece, { dark: 0.14, wide: 4, light: 0.08 });
    shape(ctx, fleece, null, edge, 0.55);
    // みみ（くろ。よこへ ねて ようもうの 上に かかる。ようもうの あとに 描く）
    const ear = up(rot([[-55, -27], [-50.6, -22], [-49.4, -14], [-51, -9.6], [-54, -10.6], [-56.4, -17], [-58.6, -24]], -55, -25, -62));
    shape(ctx, ear, '#211e1c', null);
    within(ctx, ear, () => stroke(ctx, [ear[1], ear[2], ear[3]], 'rgba(255,255,255,0.2)', 1.2));
    openEdge(ctx, ear, 1, 6, '#0c0a09', 0.5);
  },
};

// カバ（真横・左むき・のしのし あるく）: め・はな・みみが あたまの 上の 1本の 線に ならぶ（みずから だせる）。とても 大きな くち（すこし あけて きばが 見える）。
// たるの ような からだと みじかく ふとい あし（ゆび 4本）。むらさきがかった はいいろの ひふに うすい ももいろ（口・目の まわり・おなか・ひだ）。毛は ほとんど ない。
// v0.21.1 作りなおし: 4本の あしを そろえて つっ立つ すがたを やめ、大きな あたまを 低く さげて のしのし あるく すがたに。
// おなかは じめん 近く、みじかい あしを 前後に ひらく（あしは ほねの 長さを 決めて 足を おく 場所から 組む）。せなかは かたから こしへ ゆるく うねる
// 比率: 体長 160、せの たかさ 76、どう 58、あし（おなか〜じめん）18、あたま 46×40
const HIPPO = (() => {
  const nearF = ikLeg([-28, 10, 14.5], [9, 11.5, 9.5], [10, 7.8, 7], -38, -10, 1);
  const farF = ikLeg([-11, 11, 11.5], [9, 11.5, 9.5], [8.4, 6.8, 6.2], -4, 14, 1);
  const nearH = ikLeg([52, 8, 16.5], [10, 11.5, 10.5], [10.8, 8, 7.2], 62, 16, -1);
  const farH = ikLeg([35, 9, 13], [10, 11.5, 10.5], [9.2, 7, 6.4], 28, -10, -1);
  const H = [0, 8]; // あたまを 低く（もとの 形から ずらす 量）
  return {
    nearF, farF, nearH, farH, H,
    body: [
      { e: [10, -4, 54, 29] }, // たるの どう（おなかは じめん 近く）
      { e: [-26, -5, 24, 28], k: 10 }, // かた
      { e: [52, -7, 22, 26], k: 10 }, // こし
      { e: [-18, -30, 18, 6], k: 8 }, // かたの もりあがり
      { e: [42, -30, 18, 6], k: 8 }, // こしの もりあがり
      { e: [-50, 0, 17, 20], k: 10 }, // ふとい くび
      // あたま（大きく 四角い。はなづらは はばひろく 上に はなの もりあがり）
      { p: mv([[-56, -24], [-66, -24], [-76, -21.4], [-86, -22], [-93, -17], [-96.4, -8], [-96.4, 4], [-93, 12], [-84, 16.6], [-70, 16.6], [-58, 14], [-50, 8]], ...H), k: 6 },
      { e: [-64, -25.6 + H[1], 5.6, 4.4], k: 3 }, // 目の もりあがり
      { e: [-88, -21.4 + H[1], 6, 3.6], k: 3 }, // はなの もりあがり
      { e: [-86, 4 + H[1], 10, 12], k: 6 }, // ほお〜あご の ふくらみ
      { p: mv([[-98, -1.6], [-80, -0.6], [-98, 3.6]], ...H), cut: true, k: 1.4 }, // 口の すきま
      ...chain(nearF, 4), toe(nearF, 2.6, 7),
      ...chain(nearH, 4), toe(nearH, 2.6, 7.2),
    ],
    far: [...chain(farF, 3), toe(farF, 2.4, 6.2), ...chain(farH, 3), toe(farH, 2.4, 6.4)],
  };
})();
const hippo = {
  group: 'hippo', level: 1, similar: ['rhino', 'tapir', 'capybara'],
  box: [-98, -40, 82, 47],
  draw(ctx) {
    const edge = '#3a2e34';
    const body = blob(HIPPO.body);
    const far = blob(HIPPO.far, { all: true });
    const [hx, hy] = HIPPO.H;
    groundShadow(ctx, -48, 72);
    farLegs(ctx, far, ['#5e5258', '#544a50', '#4a4046'], edge);
    // むこうがわの みみ
    shape(ctx, mv([[-52, -27], [-51.4, -33], [-48.6, -34.6], [-47, -29.6]], hx, hy), '#5a4e56', edge, 0.45);
    // からだ
    shape(ctx, body, vgrad(ctx, -36, 44, ['#aaa2a8', '#8c8189', '#766a71', '#5e5258']), null);
    within(ctx, body, () => {
      // 口の なか（すきまの おく）
      shape(ctx, mv([[-99, -3], [-78, -1], [-99, 5]], hx, hy), '#b0606e', null);
      // うすい ももいろ: はなづら・目の まわり・おなか・あしの つけね
      bulge(ctx, -84, 2 + hy, 18, 'rgba(232,160,170,0.5)');
      bulge(ctx, -64, -24 + hy, 6, 'rgba(220,150,160,0.45)');
      bellyShade(ctx, 14, 32, '220,150,160', 0.32);
      bulge(ctx, -26, -14, 24, 'rgba(255,250,252,0.2)');
      bulge(ctx, 52, -14, 22, 'rgba(255,250,252,0.18)');
      bulge(ctx, -76, -12 + hy, 14, 'rgba(255,250,252,0.16)');
      bulge(ctx, 12, -24, 30, 'rgba(255,255,255,0.12)');
      legShade(ctx, [HIPPO.nearF.slice(2), HIPPO.nearH.slice(2)], 'rgba(50,36,44,0.2)', 'rgba(255,240,244,0.16)');
      // しわ（くび・かた・あしの つけね・ひざ）
      for (const [pts, a] of [
        [[[-38, -22], [-40, -10], [-38, 2], [-34, 12]], 0.35], [[[-32, -22], [-33.4, -10], [-31.6, 4]], 0.25],
        [[[-46, 12], [-40, 16], [-34, 18]], 0.3], [[[40, 18], [48, 20], [56, 20]], 0.3],
        [[[-62, 20], [-52, 18], [-44, 19]], 0.3],
      ]) stroke(ctx, pts, `rgba(60,44,52,${a})`, 0.55);
      // ひざの しわ（関節の ところに みじかい すじ）
      for (const J of [HIPPO.nearF, HIPPO.nearH]) {
        const [x, y, r] = J[2];
        stroke(ctx, [[x - r * 0.7, y - 0.6], [x, y + 0.8], [x + r * 0.7, y - 0.4]], 'rgba(60,44,52,0.3)', 0.5);
      }
    });
    sprinkle(ctx, body, 380, 0.36, 'rgba(70,56,64,0.3)', 351);
    sprinkle(ctx, body, 160, 0.4, 'rgba(255,240,244,0.25)', 352);
    volume(ctx, body, { dark: 0.18, wide: 5, light: 0.1 });
    shape(ctx, body, null, edge, 0.6);
    // あしの ゆびの つめ（ゆび 4本。手前は 2本 見える）
    for (const [J, r] of [[HIPPO.nearF, 7], [HIPPO.nearH, 7.2]]) {
      const [x0, x1] = hoofSpan(J, 2.6, r);
      const w = (x1 - x0) / 2.6;
      for (let k = 0; k < 2; k++) {
        const x = x0 + 1 + k * w;
        shape(ctx, [[x, 44], [x + 0.3, 41.4], [x + w * 0.5, 40.6], [x + w * 0.85, 41.4], [x + w * 0.9, 44]], '#9a8c84', 'rgba(50,40,40,0.6)', 0.35);
      }
    }
    // あたまの こまかい ところ（あたまと いっしょに ずらす）
    ctx.save();
    ctx.translate(hx, hy);
    // きば（下あごの 先から 上へ）と 口の 線（目の 下 ちかくまで 大きく まがる）
    shape(ctx, [[-93.6, 2.6], [-94.2, -1.6], [-92.4, -4, 1], [-91, -0.6], [-91.4, 2.6]], '#f4ecdc', 'rgba(90,70,60,0.7)', 0.35);
    stroke(ctx, [[-80, 0.6], [-72, 1.6], [-64, 3.4], [-59, 6.6], [-57, 10]], 'rgba(50,36,44,0.75)', 0.6);
    // はなの あな（はなづらの 上の もりあがりに）
    oval(ctx, -88.6, -22.2, 1.9, 0.8, '#2a2026', null, 0, -0.2);
    stroke(ctx, [[-93, -18], [-88, -24], [-83, -24]], 'rgba(255,255,255,0.2)', 0.7);
    // ほおの ひげ（みじかい）
    for (let k = 0; k < 8; k++) stroke(ctx, [[-94 + k * 1.6, 6 + k * 0.2], [-94.6 + k * 1.6, 8 + k * 0.2]], 'rgba(60,44,52,0.5)', 0.3, false);
    // 目（あたまの 上に もりあがる）
    mEye(ctx, -64.4, -26, 1.7, { iris: '#4a2a1c', pr: 0.6, lid: 'rgba(40,28,34,0.7)' });
    // 手前の みみ（小さく、あたまの 上の うしろ）
    const ear = [[-55, -27], [-55.6, -32.6], [-53.6, -35.4], [-51, -34.4], [-50.6, -29], [-51, -26.6]];
    shape(ctx, ear, '#7a6e76', null);
    within(ctx, ear, () => stroke(ctx, [[-53.6, -32.4], [-52.6, -28.4]], 'rgba(220,150,160,0.6)', 1));
    openEdge(ctx, ear, 1, 4, edge, 0.5);
    ctx.restore();
    // みじかい しっぽ（ひらたい。先に みじかい 毛）
    const tail = [[70, -18], [76, -14], [79, -8], [80, -2], [77.4, -1.6], [74.4, -7], [70.6, -10]];
    shape(ctx, tail, '#776b72', null);
    for (let k = 0; k < 5; k++) stroke(ctx, [[77.6 + k * 0.5, -3], [77.6 + k * 0.6, 0.4]], '#3a2e34', 0.35, false);
    openEdge(ctx, tail, 1, 5, edge, 0.5);
  },
};

// アミメキリン（オス・真横・左むき）: とても ながい くびと あし（りくで いちばん せが たかい）。まえあしが ながく せなかが うしろへ さがる。
// こい くり色の 多角形の もようを 白い ほそい あみめが かこむ（あみめは ほそく、もようは 大きく ほぼ くっつく。あしの 下は もようが 小さく、ひざから 下は 白っぽい）。
// あたまに かわで おおわれた つの 2本（オスは 先の 毛が すりきれて はげる）と ひたいの こぶ。くびの うしろの みじかい たてがみ。しっぽの 先の くろい ふさ。大きな 目と まつげ。
// 比率: せの たかさ（あたまの 上）144、かたの たかさ 94、くび 60（つけねは 太く 先は ほそい）、まえあし 50、どう 64、あたま 30
// v0.21.0 作りなおし: からだは blob で「どう・むね・こしの だえん」「かたの もりあがり」「つけねが 太い くびの chain」「関節で まがる あし」を とけあわせる。
// まえあしの 手くびは こぶの ように ふくらみ、うしろあしの かかとは うしろへ とがる
const GIRAFFE = {
  body: [
    { e: [16, -24, 34, 15, 0.14] }, // どう（うしろへ さがる）
    { e: [-9, -31, 15, 19, -0.1], k: 9 }, // むね・かた
    { e: [44, -23, 11, 13], k: 8 }, // こし
    { e: [16, -43, 34, 5, 0.25], k: 7 }, // うしろへ さがる せなか
    { e: [-9, -48, 10, 7], k: 6 }, // くびの つけねの もりあがり
    ...chain([[-13, -40, 13], [-24, -58, 9.4], [-34, -74, 7.2], [-42, -86, 6], [-47, -92, 5.4]], 8), // くび
    // あたま
    { p: [[-77.6, -85], [-74, -89.4], [-68, -92], [-62, -94.6], [-56, -95.6], [-50, -95.6], [-45, -93.6], [-43, -88], [-48, -82], [-55, -80.4], [-61, -81], [-67, -80.6], [-72.6, -80.6], [-76.6, -81.6]], k: 5 },
    ...chain([[-10, -12, 8.6], [-8.6, 2, 5.4], [-9.2, 19, 3.6], [-9.4, 22.6, 4.3], [-9.6, 36, 2.6], [-9.8, 40.2, 3.2]], 3), // 手前の まえあし（手くびの こぶ）
    ...chain([[44, -14, 10], [45, 2, 7], [50, 16, 3.8], [49.6, 19.6, 4.3], [47.4, 36, 2.6], [47.2, 40.2, 3.2]], 3), // 手前の うしろあし（かかと）
  ],
  far: [
    ...chain([[-2, -10, 7], [-0.6, 2, 4.8], [-1.2, 19, 3.2], [-1.4, 22.6, 3.9], [-1.6, 36, 2.4], [-1.8, 40.2, 2.9]], 3),
    ...chain([[36, -12, 8.6], [37, 2, 6.2], [42, 16, 3.4], [41.6, 19.6, 3.9], [39.4, 36, 2.4], [39.2, 40.2, 2.9]], 3),
  ],
  nearLegs: [
    [[-8.8, 4, 5], [-9.2, 19, 3.6], [-9.4, 22.6, 4.3], [-9.6, 36, 2.6]],
    [[45.6, 4, 6.6], [50, 16, 3.8], [49.6, 19.6, 4.3], [47.4, 36, 2.6]],
  ],
};
const giraffe = {
  group: 'giraffe', level: 1, similar: ['okapi', 'camel', 'zebra'],
  box: [-80, -106, 62, 47],
  draw(ctx) {
    const edge = '#4a2a16';
    groundShadow(ctx, -24, 54);
    // あみめ: 六角形の ならびを すこし ゆがめ、もようを ぬってから 白い ほそい 線で かこむ。rot = ならびの むき、d = 1つの 大きさ
    const net = (clip, cx, cy, d, rot, seed, cols, rows, lineW, fills = true) => {
      const r = seeded(seed);
      const R = d / Math.sqrt(3);
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      const J = (x, y) => {
        // 同じ 頂点は 同じ ずれ（となりの もようと すきまが あかない）
        const h = Math.sin(Math.round(x * 7) * 12.9898 + Math.round(y * 7) * 78.233) * 43758.5453;
        const h2 = Math.sin(Math.round(x * 7) * 39.346 + Math.round(y * 7) * 11.135) * 24634.6345;
        return [x + (h - Math.floor(h) - 0.5) * d * 0.34, y + (h2 - Math.floor(h2) - 0.5) * d * 0.34];
      };
      const W = ([x, y]) => [cx + x * cr - y * sr, cy + x * sr + y * cr];
      // clip の はこに 中心が ある 六角形 だけ（はこの 外に 点を 出さない）
      const [bx0, by0, bx1, by1] = bbox(clip);
      within(ctx, clip, () => {
        const hexes = [];
        for (let j = -rows; j <= rows; j++) for (let i = -cols; i <= cols; i++) {
          const hx = i * d + (j & 1 ? d / 2 : 0);
          const hy = j * d * 0.866;
          const [wx, wy] = W([hx, hy]);
          if (wx < bx0 || wx > bx1 || wy < by0 || wy > by1) continue;
          const v = [];
          for (let k = 0; k < 6; k++) v.push(W(J(hx + R * Math.cos(PI / 6 + (k * PI) / 3), hy + R * Math.sin(PI / 6 + (k * PI) / 3))));
          hexes.push(v);
        }
        if (fills) for (const v of hexes) shape(ctx, v.map((p) => [p[0], p[1], 1]), `rgb(${142 + r() * 26},${70 + r() * 18},${30 + r() * 10})`, null);
        ctx.strokeStyle = '#f4e6c8';
        ctx.lineWidth = lineW;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (const v of hexes) {
          ctx.moveTo(v[0][0], v[0][1]);
          for (let k = 1; k <= 6; k++) ctx.lineTo(v[k % 6][0], v[k % 6][1]);
        }
        ctx.stroke();
      });
    };
    // むこうがわの あし（こい 色。ひざから 下は 白っぽい）
    const far = blob(GIRAFFE.far, { all: true });
    for (const l of far) {
      shape(ctx, l, '#7a4a28', null);
      net(l, 0, 0, 5, 0, 371, 12, 12, 0.7);
      within(ctx, l, () => {
        ctx.fillStyle = vgrad(ctx, 10, 34, ['rgba(214,196,164,0)', 'rgba(214,196,164,1)']);
        ctx.fillRect(-20, 10, 80, 36);
        ctx.fillStyle = 'rgba(40,24,12,0.32)';
        ctx.fillRect(-20, -20, 80, 66);
      });
      shape(ctx, l, null, edge, 0.5);
    }
    hoofAt(ctx, far, -4.7, 1.1, 3.4, ['#4a3a2c', '#24180e']);
    hoofAt(ctx, far, 36.3, 42.1, 3.4, ['#4a3a2c', '#24180e']);
    // むこうがわの つの
    shape(ctx, [[-50, -96], [-49.4, -102], [-48, -104.6], [-46, -104.6], [-45.2, -102], [-46, -96]], '#7a5a3c', edge, 0.45);
    within(ctx, [[-50, -96], [-49.4, -102], [-48, -104.6], [-46, -104.6], [-45.2, -102], [-46, -96]], () => disc(ctx, -47.2, -104, 1.9, '#24160c'));
    // しっぽ（おしりから たれ、先に くろい ふさ）
    const tail = [[50, -36], [53, -28], [55, -12], [55.6, -2], [57.6, 6], [58, 14], [55.6, 16], [53, 12], [53, 4], [53.6, -4], [53, -14], [50, -28]];
    shape(ctx, tail, '#b88a5a', null);
    within(ctx, tail, () => {
      shape(ctx, [[48, -4], [62, -4], [62, 18], [48, 18]], '#1e1610', null);
      furFlow(ctx, tail, 40, 3, PI / 2, 'rgba(90,70,50,0.6)', 361, 0.3, 0.3);
    });
    openEdge(ctx, tail, 1, 11, edge, 0.5);
    // 手前の からだ（あたま・くび・どう・あし ひとつづき）
    const body = blob(GIRAFFE.body);
    shape(ctx, body, '#86501e', null);
    // もようの ない ところ（あたま・あしの 下）を 先に きめて おく
    const legZone = (x0, x1) => [[x0 - 2, -6], [x1 + 2, -6], [x1 + 2, 40], [x0 - 2, 40]];
    // どう（大きな もよう）・くび（くびの むきに ならぶ）・あしの 上（小さく）
    const torso = [[-24, -56], [-6, -56], [56, -40], [56, -2], [-20, -2], [-28, -24]];
    within(ctx, body, () => net(torso, 18, -24, 10.4, 0.08, 372, 6, 5, 1.1));
    const neckClip = [[-44, -96], [-34, -80], [-16, -60], [-4, -50], [-12, -30], [-22, -18], [-34, -36], [-46, -62], [-54, -80]];
    within(ctx, body, () => net(neckClip, -30, -50, 8.2, -1.12, 373, 3, 6, 1));
    for (const [x0, x1] of [[-14, -4], [40, 55]]) within(ctx, body, () => net(legZone(x0, x1), (x0 + x1) / 2, 18, 4.4, 0, 374 + x0, 3, 6, 0.75));
    within(ctx, body, () => {
      // あたまは もようが 小さく うすい。ひざから 下は 白っぽい
      // あたま: うすい 色の 地に 小さく うすい もよう（くびへ なめらかに かわる）
      ctx.fillStyle = rgrad(ctx, -64, -88, 22, ['rgba(222,190,140,1)', 'rgba(222,190,140,1)', 'rgba(222,190,140,0)'], -64, -88, 10);
      ctx.fillRect(-90, -112, 54, 44);
      const hr = seeded(375);
      for (let k = 0; k < 16; k++) {
        const x = -66 + hr() * 22;
        const y = -94 + hr() * 12;
        if (x < -62 && y > -84) continue;
        oval(ctx, x, y, 1 + hr() * 0.8, 0.8 + hr() * 0.6, 'rgba(150,84,40,0.45)', null, 0, hr() * PI);
      }
      ctx.fillStyle = rgrad(ctx, -76, -84, 9, ['rgba(240,222,190,0.85)', 'rgba(240,222,190,0)']);
      ctx.fillRect(-90, -96, 26, 24); // はなさきは うすい 色
      ctx.fillStyle = vgrad(ctx, 12, 34, ['rgba(238,224,196,0)', 'rgba(238,224,196,1)']);
      ctx.fillRect(-16, 12, 70, 34);
      // まるみ: かたの 光、おなかの かげ、くびの まえの かげ
      ctx.fillStyle = rgrad(ctx, -8, -36, 20, ['rgba(255,244,220,0.22)', 'rgba(255,244,220,0)']);
      ctx.fillRect(-30, -58, 44, 44);
      bellyShade(ctx, -14, 2, '40,20,8', 0.28);
      legShade(ctx, GIRAFFE.nearLegs, 'rgba(40,20,8,0.2)', 'rgba(255,240,214,0.3)');
      stroke(ctx, [[-22, -20], [-30, -36], [-38, -52], [-46, -68]], 'rgba(40,20,8,0.16)', 4);
    });
    furFlow(ctx, body, 300, 1.6, (x, y) => (y > -6 ? PI / 2 : x < -14 ? -1.1 : 0.2), 'rgba(255,244,224,0.18)', 363, 0.22);
    volume(ctx, body, { dark: 0.16, wide: 3.6, light: 0.08 });
    shape(ctx, body, null, edge, 0.55);
    hoof(ctx, body, -13.2, -6.4, 3.8, ['#5a4636', '#24180e']);
    hoof(ctx, body, 44, 50.4, 3.8, ['#5a4636', '#24180e']);
    // くびの うしろの みじかい たてがみ（くびの ふちに そって こい ちゃいろの 帯と みじかい 毛）
    const maneLine = [[-43, -93], [-37.6, -88.4], [-28.6, -77.4], [-17, -62.6], [-7, -52]];
    stroke(ctx, maneLine, '#6a3c1a', 3.2);
    stroke(ctx, maneLine.map(([x, y]) => [x + 0.8, y - 0.6]), '#8a5228', 1.4);
    const mr = seeded(376);
    const M = resample(maneLine, 26);
    ctx.save();
    ctx.strokeStyle = '#4a2810';
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    for (let i = 0; i < M.length - 1; i++) {
      const [x, y] = M[i];
      const a = Math.atan2(M[i + 1][1] - y, M[i + 1][0] - x) - PI / 2;
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * (1.4 + mr()), y + Math.sin(a) * (1.4 + mr()));
    }
    ctx.stroke();
    ctx.restore();
    // つの（かわで おおわれる。オスは 先の 毛が すりきれて はげ、黒く まるい）と ひたいの こぶ
    const horn = [[-55, -94], [-55.6, -100], [-54.6, -103.4], [-52.4, -104], [-50.8, -101], [-51, -94.6]];
    shape(ctx, horn, lgrad(ctx, -55, -104, -51, -94, ['#a07850', '#caa274']), null);
    within(ctx, horn, () => disc(ctx, -53.2, -103.4, 2.1, '#24160c'));
    openEdge(ctx, horn, 1, 4, edge, 0.45);
    // みみ（よこ・うしろへ ひらく）
    const ear = [[-48, -92], [-43, -96], [-37, -97.4], [-39, -94], [-45, -90.6]];
    shape(ctx, ear, '#dcc49a', null);
    within(ctx, ear, () => stroke(ctx, [[-46, -93], [-40, -95.6]], 'rgba(150,100,60,0.55)', 0.9));
    openEdge(ctx, ear, 1, 3, edge, 0.45);
    // 目（大きく、ながい まつげ）
    mEye(ctx, -60.4, -88.6, 2.1, { iris: '#2a1a10', pupil: 'bar', pr: 0.7, lid: 'rgba(60,36,20,0.85)' });
    for (let k = 0; k < 6; k++) stroke(ctx, [[-62.4 + k * 0.9, -90.6], [-63.6 + k * 1.05, -93]], '#2a1a10', 0.35, false);
    // はなの あなと 口
    stroke(ctx, [[-75.2, -88], [-73.2, -86.4]], 'rgba(40,24,14,0.85)', 0.6);
    stroke(ctx, [[-77.4, -83], [-72, -82.6], [-67.6, -83.4]], 'rgba(40,24,14,0.7)', 0.45);
  },
};

// フタコブラクダ（真横・左むき）: せなかに こぶが 2つ（あぶらを ためる。先に ながい 毛）。ながい まつげと とじられる はなの あな（すなを ふせぐ）。
// くび・のど・まえあしの 上に ながい 毛（ふゆげ）。ひろい あしの うら（ゆび 2本の 大きな パッド。ひづめでは ない。すなに しずまない）。たれた くちびる。ちゃいろ。
// v0.21.0 作りなおし: blob で「どう・むね・こしの だえん」「こぶ 2つ」「下へ さがって 上へ あがる くびの chain」「ほそい もも・ごつごつした ひざ・大きな パッドの あし」を とけあわせる。
// 比率: 体長（むね〜おしり）96、こぶの 上まで 112、かた 84、あし（おなか〜じめん）46、くび 44、あたま 30
// りんかくの 高さ y での いちばん 左（前）の x（りんかくの 辺と よこ線の まじわり）
function leftEdgeX(poly, y) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    if ((ay - y) * (by - y) > 0 || ay === by) continue;
    best = Math.min(best, ax + ((bx - ax) * (y - ay)) / (by - ay));
  }
  return best;
}
// りんかくと たて線 x の まじわりの うち、y0 に いちばん 近い y
function nearEdgeY(poly, x, y0) {
  let best = y0;
  let bd = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    if ((ax - x) * (bx - x) > 0 || ax === bx) continue;
    const y = ay + ((by - ay) * (x - ax)) / (bx - ax);
    if (Math.abs(y - y0) < bd) { bd = Math.abs(y - y0); best = y; }
  }
  return best;
}
const CAMEL = {
  body: [
    { e: [22, -24, 34, 17] }, // どう
    { e: [-5, -24, 15, 19], k: 8 }, // むね・かた
    { e: [50, -25, 12, 15], k: 8 }, // こし
    { e: [2, -50, 11, 15], k: 10 }, // まえの こぶ
    { e: [38, -52, 12, 16], k: 10 }, // うしろの こぶ
    ...chain([[-12, -32, 11], [-26, -27, 8.6], [-38, -34, 7.2], [-48, -46, 6.4], [-54, -51, 6.2]], 7), // くび（下へ さがって 上へ）
    { p: [[-34, -26], [-25, -20.6], [-18.6, -14.6], [-15.6, -9], [-11, -16], [-22, -28]], k: 5 }, // くびの つけねの 下（むねへ なだらかに つなぐ。くぼみが あると 毛の ふさとの あいだに すきまが できる）
    // あたま（はなすじは まるく、くちびるは たれる）
    { p: [[-56, -56], [-64, -57], [-72, -54.6], [-79, -50.4], [-84, -45], [-85.6, -39.6], [-83, -36], [-76, -36.4], [-68, -38.6], [-60, -42.6], [-54, -46]], k: 5 },
    { e: [-82, -37.4, 4, 2.6], k: 2 }, // たれた くちびる
    ...chain([[-8, -10, 9], [-7, 6, 4.8], [-8, 18, 3.5], [-8.4, 21, 4.5], [-9, 34, 3], [-9.6, 39.4, 3.6]], 3), // 手前の まえあし（ひざの たこ）
    { p: [[-17.6, 44], [-16.6, 39.6], [-8, 38.6], [-3, 41], [-2.4, 44]], k: 3 }, // まえあしの パッド
    ...chain([[48, -10, 11], [49, 6, 6.6], [52, 18, 3.8], [51.6, 21, 4.5], [50, 34, 3], [49.4, 39.4, 3.6]], 3), // 手前の うしろあし
    { p: [[41.6, 44], [42.6, 39.6], [51, 38.6], [56, 41], [56.6, 44]], k: 3 }, // うしろあしの パッド
  ],
  far: [
    ...chain([[2, -10, 7.6], [3, 6, 4.4], [2, 18, 3.2], [1.6, 21, 4.1], [1, 34, 2.8], [0.4, 39.4, 3.3]], 3),
    { p: [[-7, 44], [-6, 39.8], [1.6, 39], [6, 41.2], [6.6, 44]], k: 3 },
    ...chain([[38, -10, 9.6], [39, 6, 6], [42, 18, 3.4], [41.6, 21, 4.1], [40, 34, 2.8], [39.4, 39.4, 3.3]], 3),
    { p: [[32, 44], [33, 39.8], [40.6, 39], [45, 41.2], [45.6, 44]], k: 3 },
  ],
  nearLegs: [
    [[-7.4, 6, 4.8], [-8, 18, 3.5], [-8.4, 21, 4.5], [-9, 34, 3]],
    [[49.4, 6, 6.6], [52, 18, 3.8], [51.6, 21, 4.5], [50, 34, 3]],
  ],
};
const camel = {
  group: 'camel', level: 2, similar: ['dromedary', 'giraffe', 'horse'],
  box: [-88, -74, 70, 47],
  draw(ctx) {
    const edge = '#4a3018';
    const body = blob(CAMEL.body);
    const far = blob(CAMEL.far, { all: true });
    groundShadow(ctx, -36, 62);
    farLegs(ctx, far, ['#7a5430', '#8a6036', '#7a5430'], edge);
    // しっぽ（みじかい。先に 毛）
    const tail = [[58, -30], [62, -22], [63.4, -8], [64.6, 2], [62.6, 4], [60.4, -6], [58.6, -20]];
    shape(ctx, tail, '#9a6c3e', null);
    within(ctx, tail, () => furFlow(ctx, tail, 40, 3, PI / 2, 'rgba(60,40,20,0.5)', 381, 0.3));
    openEdge(ctx, tail, 1, 6, edge, 0.5);
    shape(ctx, body, vgrad(ctx, -70, 44, ['#e0bc86', '#c69662', '#aa7c4a', '#8c6238']), null);
    within(ctx, body, () => {
      // まるみ: こぶの 光、むねと こしの ふくらみ
      for (const [x, y, r] of [[0, -56, 11], [36, -58, 12], [-8, -28, 15], [50, -28, 12]]) bulge(ctx, x - 2, y - 2, r, 'rgba(255,240,214,0.3)');
      bellyShade(ctx, -14, 2, '70,40,16', 0.26);
      legShade(ctx, CAMEL.nearLegs, 'rgba(70,40,16,0.22)', 'rgba(255,236,206,0.3)');
      // ひざの たこ（すわる ときに つく ところ。かたく こい）
      for (const [x, y] of [[-8.6, 21], [51.8, 21]]) {
        disc(ctx, x - 1, y, 3, 'rgba(90,60,30,0.35)');
        disc(ctx, x - 1.6, y - 0.8, 1.2, 'rgba(255,236,206,0.25)');
      }
      // あたまの まるみ
      bulge(ctx, -68, -48, 9, 'rgba(255,240,214,0.24)');
    });
    // 毛なみ: ふつうの 毛と、くび・こぶの ながい 毛
    furFlow(ctx, body, 700, 2.2, (x, y) => (y > -6 ? PI / 2 : x < -20 && y > -46 ? 1.2 : 0.3), 'rgba(250,230,196,0.32)', 382, 0.25);
    furFlow(ctx, body, 420, 2.4, (x, y) => (y > -6 ? PI / 2 : 0.4), 'rgba(110,70,34,0.3)', 383, 0.25);
    volume(ctx, body, { dark: 0.15, wide: 4.4, light: 0.1 });
    shape(ctx, body, null, edge, 0.55);
    // ながい 毛の ふさ（のど・まえあしの 上・こぶの 先）: ふちが ぎざぎざの かたまりを ぬり、中に 毛の すじ。ふちの 線は ぎざぎざの ところだけ
    const fringe = (line, len, ang, n, seed, cols) => {
      const r = seeded(seed);
      const P = resample(line, n);
      const tips = [];
      for (let i = P.length - 1; i >= 0; i--) {
        const t = i / (P.length - 1);
        const l = len * Math.sin(PI * (0.15 + t * 0.7)) * (0.7 + r() * 0.5);
        const a = ang + (r() - 0.5) * 0.3;
        tips.push([P[i][0] + Math.cos(a) * l, P[i][1] + Math.sin(a) * l, i % 2 ? 0 : 1]);
        if (i > 0) tips.push([(P[i][0] + P[i - 1][0]) / 2 + Math.cos(ang) * l * 0.55, (P[i][1] + P[i - 1][1]) / 2 + Math.sin(ang) * l * 0.55]);
      }
      const poly = [...P, ...tips];
      shape(ctx, poly, lgrad(ctx, P[0][0], P[0][1], P[0][0] + Math.cos(ang) * len, P[0][1] + Math.sin(ang) * len, cols), null);
      furFlow(ctx, poly, n * 9, len * 0.5, ang, 'rgba(60,36,14,0.45)', seed + 1, 0.3, 0.25);
      furFlow(ctx, poly, n * 5, len * 0.4, ang, 'rgba(240,210,170,0.3)', seed + 2, 0.25, 0.25);
      stroke(ctx, tips, edge, 0.45);
    };
    // のどの ふさも 根もとを くびの 下の ふちの すこし 内がわに（はじまりが ふちから 浮かない ように）
    // （根もとの 点は こまかく とり、くびの つけねの まがりにも そわせる）
    fringe(resample([[-57, -42], [-48, -37.6], [-38, -28.4], [-28, -20], [-18, -13]], 14).map(([x, y]) => [x, nearEdgeY(body, x, y) - 1.6]), 7, 1.75, 12, 384, ['#9a6a3a', '#6e4620']);
    // まえあしの 上の ふさは、根もとを あしの 前の ふちの すこし 内がわに おく（v0.21.6。前は ふちから はなれて 宙に 浮いて 見えた）
    fringe([-6, -1, 4, 9, 13].map((y) => [leftEdgeX(body, y) + 1.6, y]), 5, 2.5, 6, 385, ['#9a6a3a', '#6e4620']);
    fringe([[-7, -60], [-1, -64.6], [5, -64.6], [11, -60]], 4, -1.62, 7, 386, ['#a87a48', '#c49a66']);
    fringe([[28, -62], [35, -67.6], [41, -67.6], [48, -62]], 4, -1.62, 7, 387, ['#a87a48', '#c49a66']);
    // あしの パッド（ひろく、ゆび 2本。先に 小さな つめ）
    for (const [x0, x1] of [[-17.6, -2.4], [41.6, 56.6]]) {
      within(ctx, body, () => {
        shape(ctx, [[x0 - 1, 46], [x0 - 1, 41.4], [x1 + 1, 41.4], [x1 + 1, 46]], 'rgba(70,46,24,0.4)', null);
        stroke(ctx, [[(x0 + x1) / 2 - 1, 40.6], [(x0 + x1) / 2 - 1.4, 44]], 'rgba(40,24,10,0.7)', 0.5);
      });
      for (const x of [x0 + 1.6, (x0 + x1) / 2 + 0.6]) oval(ctx, x, 43.2, 1.3, 0.8, '#3a2614', null);
    }
    // くちびる（うえが 2つに わかれ、したは たれる）と 口
    stroke(ctx, [[-85, -39.4], [-80, -38.8], [-74, -39.8]], 'rgba(60,36,16,0.75)', 0.5);
    // とじかけの はなの あな（ほそい すじ）
    stroke(ctx, [[-83.2, -46], [-81.2, -44.4], [-79.8, -45]], 'rgba(40,24,10,0.9)', 0.6);
    // 目（ながい まつげ。よこに ながい ひとみ）
    mEye(ctx, -67, -49.4, 1.8, { iris: '#3a2410', pupil: 'bar', pr: 0.66, lid: 'rgba(60,36,16,0.85)' });
    for (let k = 0; k < 6; k++) stroke(ctx, [[-69 + k * 0.85, -51.2], [-70 + k * 1, -53.4]], '#2a1808', 0.35, false);
    // みみ（小さく まるい）
    const ear = [[-59, -55], [-58.4, -59.6], [-56, -61], [-54.4, -58.6], [-55, -54]];
    shape(ctx, ear, '#b48654', null);
    within(ctx, ear, () => stroke(ctx, [[-57.4, -58.6], [-56, -56]], 'rgba(90,56,26,0.6)', 0.8));
    openEdge(ctx, ear, 1, 3, edge, 0.45);
  },
};

// サバンナシマウマ（真横・左むき・あるく）: しろと くろの しま（1とうずつ ちがう）。しまは あたまと くび・どうでは たて、おしりでは よこ〜ななめに まがり、
// あしは よこじま、おなかの まんなかに くろい 線。しまの あいだに うすい はいいろの すじ（かげじま。サバンナシマウマの とくちょう）。
// たって いる みじかい たてがみ（しま）。くろい はなさき。ひづめは 1つ。しっぽの 先の くろい ふさ。
// v0.21.1 作りなおし: 前の 絵は くびが 前へ たおれ、あしが 短く 4本を そろえて つっ立って、かたく 見えた。
// - ウマの 歩き（常歩）: 手前の まえあしを 前へ、手前の うしろあしを うしろへ、むこうの 2本は からだの 下。しっぽは ゆれる
// - くびは ななめ 上へ（45度）、あたまは くびの 先から 下へ おれる。あしは 長く（むねの ふかさ 36 より 長い 46）、どうは ほぼ 正方形（体長 ≒ 体高）
// - しまは 作りなおした からだに 合わせる（くびの しまは くびの むきに 直角）
const ZEBRA = (() => {
  const nearF = ikLeg([-15, -12, 9.6], [14, 24, 21], [6, 3.9, 2.9], -27, -10, 1);
  const farF = ikLeg([-8, -11, 8.4], [14, 24, 21], [5.4, 3.6, 2.7], -3, 10, 1);
  const nearH = ikLeg([44, -17, 13], [20, 22, 23], [8, 4, 2.9], 60, 18, -1);
  const farH = ikLeg([35, -15, 11], [20, 22, 23], [7, 3.7, 2.7], 31, -4, -1);
  const H = [5, -9]; // あたまを くびの 先へ（もとの 形から ずらす 量）
  return {
    nearF, farF, nearH, farH, H,
    body: [
      { e: [12, -22, 35, 16] }, // どう
      { e: [-15, -22, 16, 19.6], k: 9 }, // ふかい むね
      { e: [43, -24, 16.6, 17.6], k: 9 }, // まるい しり
      { e: [-12, -39, 11, 6], k: 7 }, // き甲（かたの もりあがり）
      { e: [40, -38, 14, 5], k: 7 }, // こし
      ...chain([[-17, -31, 13.5], [-29, -43, 10.6], [-39, -53, 8.6], [-45, -58, 7.2]], 8), // ななめ 上へ のびる くび
      // あたま（くびの 先から 下へ おれる。ながい かお）
      { p: mv([[-80.4, -22], [-76, -30], [-69, -38.6], [-61, -45.6], [-53, -50.6], [-46, -50.4], [-44, -44], [-50, -32], [-56, -25], [-62, -23.6], [-66.4, -20], [-71, -16.4], [-76, -14.2], [-79.6, -15], [-81.6, -18]], ...H), k: 5 },
      { e: [-53, -38, 7, 6], k: 3 }, // ほお（あごの まるみ）
      ...chain(nearF, 3), toe(nearF, 3.2, 3.1),
      ...chain(nearH, 3), toe(nearH, 3.2, 3.1),
    ],
    far: [...chain(farF, 3), toe(farF, 3, 2.9), ...chain(farH, 3), toe(farH, 3, 2.9)],
  };
})();
const zebra = {
  group: 'horse', level: 1, similar: ['horse', 'okapi', 'giraffe'],
  box: [-82, -74, 78, 47],
  draw(ctx) {
    const edge = '#1e1c1c';
    const B = '#1a1818';
    const body = blob(ZEBRA.body);
    const far = blob(ZEBRA.far, { all: true });
    const [hx, hy] = ZEBRA.H;
    groundShadow(ctx, -38, 70);
    // むこうがわの あし（しまを こい 色で）
    for (const l of far) {
      shape(ctx, l, '#bdb9b2', null);
      within(ctx, l, () => {
        for (let y = -6; y < 40; y += 3.6) stroke(ctx, [[-40, y], [80, y + 1]], '#2a2828', 1.5, false);
        ctx.fillStyle = '#141212';
        ctx.fillRect(-120, 39.6, 240, 8);
        stroke(ctx, l.map(([x, y]) => [x + 2, y]), 'rgba(0,0,0,0.25)', 2.6);
      });
      shape(ctx, l, null, edge, 0.5);
    }
    // しっぽ（ゆれて うしろへ ながれる。つけねは しま、先は くろい ながい 毛）
    const tail = snake([[57, -37], [64, -31], [68.6, -18], [71, -4]], [3.4, 3, 2.6, 2.4], 20);
    shape(ctx, tail.outline, '#ece8e0', null);
    within(ctx, tail.outline, () => {
      for (let k = 0; k < 7; k++) stroke(ctx, [[56 + k * 2.2, -36 + k * 5], [68 + k * 1.6, -40 + k * 5.6]], B, 1.5, false);
    });
    stroke(ctx, tail.outline.slice(1), edge, 0.45);
    const tuft = [[69, -6], [73.6, -5], [76, 4], [76.6, 14], [74, 21], [71, 16], [69.4, 6]];
    shape(ctx, tuft, '#141212', null);
    furFlow(ctx, tuft, 50, 4, 1.4, 'rgba(120,116,110,0.5)', 391, 0.3, 0.3);
    // からだ
    shape(ctx, body, vgrad(ctx, -70, 44, ['#ffffff', '#f6f4ef', '#e8e5de', '#d4d0c8']), null);
    within(ctx, body, () => {
      const r = seeded(394);
      const black = []; // [点の 列, 太さ]
      const shadowBars = [];
      // どう: たての しま（せなかから おなかへ。下は すこし まえへ まがる）。太さと ゆれを 1本ずつ かえる
      for (let x = -3; x < 18; x += 5.2 + r() * 0.8) {
        const w = 2 + r() * 1.2;
        const wob = (r() - 0.5) * 1.6;
        black.push([[[x + 2, -47], [x + 1.4 + wob, -30], [x - 0.4 - wob, -14], [x - 3, 0]], w]);
        shadowBars.push([[x + 4.6, -45], [x + 4 + wob, -30], [x + 2.2 - wob, -14], [x - 0.2, -2]]);
      }
      // おしり: しっぽの つけねを かこむ 弧（せなかでは たて、ももでは よこに なる。かさならない）
      for (let k = 0; k < 7; k++) {
        const rx = 9 + k * 5.6;
        const ry = rx * 1.16;
        const arc = [];
        const sh = [];
        for (let a = PI; a >= PI / 2 - 0.05; a -= 0.1) {
          arc.push([59 + Math.cos(a) * rx, -42 + Math.sin(a) * ry]);
          sh.push([59 + Math.cos(a) * (rx + 2.8), -42 + Math.sin(a) * (ry + 3.2)]);
        }
        black.push([arc, 2.3 + r() * 0.9]);
        shadowBars.push(sh);
      }
      // くび: くびの むきに 直角（たてがみから のどへ）。かたの しまは むねへ ななめに おりて、どうの たての しまへ つながる
      for (let k = 0; k < 6; k++) {
        const t = k / 5;
        const cx = -43 + t * 24;
        const cy = -56 + t * 23;
        const up = 8 + t * 5;
        const dn = 9 + t * 9;
        black.push([[[cx + 0.69 * up, cy - 0.72 * up], [cx, cy], [cx - 0.62 * dn, cy + 0.78 * dn]], 2.3 + r() * 0.5]);
        shadowBars.push([[cx + 2.6 + 0.69 * up, cy + 2.2 - 0.72 * up], [cx + 2.6, cy + 2.2], [cx + 2.6 - 0.62 * dn, cy + 2.2 + 0.78 * dn]]);
      }
      for (let k = 0; k < 3; k++) {
        const x = -15 + k * 5.4;
        black.push([[[x + 7, -46 + k], [x + 2, -32], [x - 4, -18], [x - 9, -4], [x - 11, 4]], 2.4 + r() * 0.5]);
        shadowBars.push([[x + 9.6, -44 + k], [x + 4.6, -31], [x - 1.4, -17], [x - 6.4, -4]]);
      }
      // あし: よこじま（下ほど ほそい）
      for (const [x0, x1, y0] of [[-36, -8, 2], [38, 68, 4]]) {
        for (let y = y0; y < 40; y += 3.8) black.push([[[x0, y], [x1, y + (x0 < 0 ? 0.6 : -0.6)]], 2.2 - (y - y0) * 0.03]);
      }
      for (const ln of shadowBars) stroke(ctx, ln, 'rgba(120,112,104,0.42)', 1.1);
      for (const [ln, w] of black) stroke(ctx, ln, B, w);
      // おなかの まんなかの くろい 線
      stroke(ctx, [[-10, -4.6], [10, -5.4], [30, -6.4]], B, 2.4);
      // まるみ: かたと ももの 光、おなかの かげ
      bulge(ctx, -14, -28, 20, 'rgba(255,255,255,0.22)');
      bulge(ctx, 46, -26, 18, 'rgba(255,255,255,0.18)');
      bulge(ctx, -30, -46, 12, 'rgba(255,255,255,0.14)');
      bellyShade(ctx, -14, 2, '60,56,52', 0.22);
      legShade(ctx, [ZEBRA.nearF.slice(2), ZEBRA.nearH.slice(2)], 'rgba(40,36,34,0.2)', 'rgba(255,255,255,0.3)');
      // ひづめ（1つ。くろく 小さい）
      ctx.fillStyle = '#141212';
      ctx.fillRect(-120, 39.8, 240, 8);
    });
    // あたまの しまと はなさき（あたまと いっしょに ずらす）
    const headClip = mv(body, -hx, -hy);
    ctx.save();
    ctx.translate(hx, hy);
    within(ctx, headClip, () => {
      // かお: ほそい しまが はなすじへ あつまる
      for (let k = 0; k < 6; k++) stroke(ctx, [[-57 + k * 2.8, -50], [-61.6 + k * 1.8, -38], [-69 + k * 1.3, -28]], B, 1.1);
      for (let k = 0; k < 4; k++) stroke(ctx, [[-60 + k * 2.6, -31], [-63 + k * 1.8, -24]], B, 1);
      // はなさき（くろ）
      shape(ctx, [[-86, -29], [-77, -30], [-73.6, -23], [-74.6, -13], [-86, -12]], '#262222', null);
    });
    ctx.restore();
    // 毛なみ（白い ところは はいいろの 毛、くろい しまの 上は 光の 毛）
    const flow = (x, y) => (y > -2 ? PI / 2 : x < -18 && y < -30 ? 0.8 : 0.2);
    furFlow(ctx, body, 520, 1.8, flow, 'rgba(110,104,96,0.18)', 392, 0.24);
    furFlow(ctx, body, 420, 1.6, flow, 'rgba(255,255,255,0.22)', 395, 0.22);
    volume(ctx, body, { dark: 0.15, wide: 4, light: 0.08 });
    shape(ctx, body, null, edge, 0.55);
    // たって いる みじかい たてがみ（しま。くびの 上の ふちに そう）
    const maneBase = [[-42.6, -64.6], [-33.6, -59.6], [-22, -50.8], [-12, -43.6], [-5, -41]];
    const maneTop = [[-38.6, -70], [-29.4, -65], [-17.6, -56], [-8, -48.4], [-3, -43.4]];
    const mane = [...maneBase, ...maneTop.slice().reverse()];
    shape(ctx, mane, '#f0ece4', null);
    within(ctx, mane, () => {
      for (let k = 0; k < 11; k++) {
        const x = -42 + k * 3.7;
        const y = -64.4 + k * 2.4;
        stroke(ctx, [[x - 2, y + 3], [x + 5.6, y - 6]], B, 2, false);
      }
      furFlow(ctx, mane, 90, 2.4, -0.82, 'rgba(90,86,80,0.55)', 393, 0.3, 0.3);
    });
    stroke(ctx, maneTop, edge, 0.5);
    stroke(ctx, [maneBase[0], maneTop[0]], edge, 0.5);
    // あたまの こまかい ところ
    ctx.save();
    ctx.translate(hx, hy);
    // みみ（たてに 長く、先が くろい）
    const ear = [[-50, -49], [-51.4, -55], [-50.6, -60], [-48, -62.4], [-46, -59], [-45.4, -53], [-46, -48.6]];
    shape(ctx, ear, '#f4f2ec', null);
    within(ctx, ear, () => {
      shape(ctx, [[-54, -64], [-44, -64], [-44, -59], [-54, -58]], B, null);
      stroke(ctx, [[-50, -51], [-48.4, -58]], 'rgba(120,112,104,0.5)', 1);
    });
    openEdge(ctx, ear, 1, 5, edge, 0.45);
    // はなの あなと 口
    oval(ctx, -78.6, -24.6, 0.9, 1.6, '#000', 'rgba(255,255,255,0.15)', 0.25, 0.4);
    stroke(ctx, [[-81.4, -18], [-77, -17.2], [-73, -17.8]], 'rgba(255,255,255,0.25)', 0.45);
    // 目（こげちゃ。よこに ながい ひとみ）
    mEye(ctx, -59.6, -36.6, 1.9, { iris: '#2a1a12', pupil: 'bar', pr: 0.7, lid: 'rgba(0,0,0,0.8)' });
    ctx.restore();
  },
};

// シロサイ（真横・左むき。あたまを ひくく さげて 草を はむ）: はなの 上に つのが 2本（前が ながい）。はばの ひろい たいらな くちびる（草を はむ）。
// くびの うしろの こぶ。あつい ひふの しわ（かた・あしの つけね・くび）。ゆび 3本の あし。とがった みみ（ふちに 毛）。はいいろ（どろの いろ）。
// 比率: 体長 150、かたの たかさ（こぶ）76、どうの あつみ 52、あし（おなか〜じめん）24、あたま 52（ながく 下へ さがる）
// v0.21.0 作りなおし: いちばん おもく 見える ように、blob で「ふかい どう・もりあがる かた・こし」「くびの こぶ」「ひくく さげる くびと あたま」
// 「ふとく みじかい あし（3本ゆび）」を とけあわせる
// v0.21.1: 4本の あしを そろえて つっ立つ すがたを やめ、草を はみながら 1歩 ふみ出す すがたに（あしは ほねの 長さを 決めて 足を おく 場所から 組む）
const RHINO = (() => {
  const nearF = ikLeg([-24, 8, 13.4], [10, 13, 11], [9.6, 7.6, 6.8], -32, -10, 1);
  const farF = ikLeg([-8, 9, 11], [10, 13, 11], [8.4, 6.8, 6.2], 0, 14, 1);
  const nearH = ikLeg([50, 6, 15], [11, 13, 12.5], [10.4, 7.8, 6.8], 61, 16, -1);
  const farH = ikLeg([34, 7, 12.6], [11, 13, 12.5], [9, 7, 6.2], 26, -10, -1);
  return {
    nearF, farF, nearH, farH,
    body: [
      { e: [12, -4, 52, 27] }, // ふかい どう
      { e: [-21, -6, 22, 28], k: 10 }, // かた
      { e: [48, -7, 22, 25], k: 10 }, // こし
      { e: [-10, -30, 20, 8], k: 9 }, // かたの もりあがり
      { e: [42, -28, 19, 7], k: 9 }, // こしの もりあがり（あいだの せなかは ゆるく へこむ）
      { e: [-28, -32, 13, 9], k: 8 }, // くびの うしろの こぶ
      ...chain([[-32, -14, 18], [-45, -1, 14.4], [-56, 10, 12]], 8), // ひくく さげる くび
      // あたま（ながく 下へ さがり、はばの ひろい くちびるで おわる）
      { p: [[-58, 2], [-66, 9], [-74, 15], [-82, 21], [-88.2, 27.4], [-89, 34], [-86.4, 38.6], [-80, 39.8], [-72, 37.4], [-64, 33], [-56, 26], [-48, 18]], k: 6 },
      ...chain(nearF, 4), toe(nearF, 2.6, 6.8),
      ...chain(nearH, 4), toe(nearH, 2.6, 6.8),
    ],
    far: [...chain(farF, 3), toe(farF, 2.4, 6.2), ...chain(farH, 3), toe(farH, 2.4, 6.2)],
  };
})();
const rhino = {
  group: 'rhino', level: 2, similar: ['hippo', 'elephant', 'bison'],
  box: [-94, -40, 82, 47],
  draw(ctx) {
    const edge = '#3a3632';
    const skin = ['#b8b2a8', '#9c958a', '#847c72', '#6c655c'];
    groundShadow(ctx, -60, 70);
    // むこうがわの あし（こい 色）
    const far = blob(RHINO.far, { all: true });
    farLegs(ctx, far, ['#6c655c', '#5e5850', '#544e46'], edge);
    // むこうがわの みみ
    shape(ctx, [[-45, -22], [-45.4, -31], [-43, -36.6], [-40.4, -31], [-41, -23]], '#7a736a', edge, 0.45);
    // 手前の からだ（あたま・くび・どう・あし ひとつづき）
    const body = blob(RHINO.body);
    baseFill(ctx, body, skin);
    within(ctx, body, () => {
      // まるみ: かたと ももの ふくらみ、せなかの 光、おなかの かげ
      bulge(ctx, -20, -16, 26, 'rgba(255,252,244,0.22)');
      bulge(ctx, 48, -16, 24, 'rgba(255,252,244,0.2)');
      bulge(ctx, -30, -34, 10, 'rgba(255,252,244,0.2)');
      bellyShade(ctx, 12, 30, '40,36,30', 0.26);
      legShade(ctx, [RHINO.nearF.slice(2), RHINO.nearH.slice(2)], 'rgba(40,36,30,0.2)', 'rgba(255,252,244,0.16)');
      // あつい ひふの しわ（かたの うしろ・まえあしの つけね・くび・もも）
      const fold = (pts, a = 0.5) => {
        stroke(ctx, pts, `rgba(50,44,38,${a})`, 0.7);
        stroke(ctx, pts.map(([x, y]) => [x + 0.9, y + 0.5]), 'rgba(255,250,240,0.22)', 0.6);
      };
      fold([[-5, -14], [-7, -2], [-5, 8]]);
      fold([[-30, 12], [-24, 16], [-18, 22]]);
      // くびの しわ（みじかく まがる）
      fold([[-40, -6], [-41.6, 2], [-40, 8]], 0.32);
      fold([[-47, 2], [-48.4, 9], [-47, 14]], 0.28);
      fold([[36, -12], [34, -2], [36, 8]], 0.3);
      fold([[46, 22], [54, 24], [62, 23]], 0.4);
      for (const J of [RHINO.nearF, RHINO.nearH]) for (const [x, y, r] of [J[2], J[3]]) fold([[x - r * 0.7, y - 2.6], [x, y - 1.6], [x + r * 0.7, y - 2.8]], 0.3);
      // あごの まるみ（ほお）
      ctx.fillStyle = rgrad(ctx, -62, 18, 11, ['rgba(255,252,244,0.2)', 'rgba(255,252,244,0)']);
      ctx.fillRect(-76, 4, 28, 28);
      // どろの よごれ（下の ほうが くらい）
      ctx.fillStyle = vgrad(ctx, 22, 44, ['rgba(110,90,70,0)', 'rgba(110,90,70,0.3)']);
      ctx.fillRect(-120, 22, 240, 24);
    });
    sprinkle(ctx, body, 420, 0.36, 'rgba(50,44,38,0.3)', 401);
    sprinkle(ctx, body, 200, 0.42, 'rgba(255,250,240,0.2)', 402);
    volume(ctx, body, { dark: 0.17, wide: 5, light: 0.1 });
    shape(ctx, body, null, edge, 0.6);
    // ゆび 3本の あし（手前は 2本 見える。まるい つめ）
    for (const [x0, x1] of [hoofSpan(RHINO.nearF, 2.6, 6.8), hoofSpan(RHINO.nearH, 2.6, 6.8)]) {
      const w = (x1 - x0) / 2.3;
      for (let k = 0; k < 2; k++) {
        const x = x0 + 1.4 + k * w * 1.06;
        shape(ctx, [[x, 44], [x + 0.2, 41.4], [x + w * 0.5, 40.4], [x + w * 0.9, 41.4], [x + w, 44]], '#6a6258', 'rgba(40,34,30,0.7)', 0.4);
      }
    }
    // つの 2本（前が ながく、うしろへ すこし そる）。つけねは はなの 上に しずめる
    const horn1 = [[-85.4, 25], [-88.6, 16], [-90.4, 4], [-90, -8], [-88.4, -17.6, 1], [-85, -8], [-81, 2], [-76.6, 10], [-73.4, 15.4]];
    shape(ctx, horn1, lgrad(ctx, -90, -18, -74, 24, ['#5a5248', '#a49c90', '#bdb4a6']), null);
    within(ctx, horn1, () => {
      for (let k = 0; k < 7; k++) stroke(ctx, [[-94, 18 - k * 4.6], [-72, 22 - k * 4.6]], 'rgba(60,52,44,0.25)', 0.4, false);
      stroke(ctx, [[-87.4, 14], [-88, 0], [-88, -10]], 'rgba(255,250,240,0.3)', 0.9);
    });
    openEdge(ctx, horn1, 0, 8, edge, 0.5);
    const horn2 = [[-70.4, 11.4], [-71.4, 5], [-70.2, -1.6, 1], [-66.6, 4], [-64, 6.6]];
    shape(ctx, horn2, lgrad(ctx, -71, -2, -64, 11, ['#6a6258', '#aaa294']), null);
    openEdge(ctx, horn2, 0, 4, edge, 0.5);
    // はなの あな と くちびるの ふち（はばの ひろい たいらな くちびる）
    oval(ctx, -85.4, 29.6, 1.2, 2.1, '#2a2622', null, 0, 0.5);
    stroke(ctx, [[-88.4, 35.4], [-83, 35.6], [-76, 34.4], [-71, 32]], 'rgba(40,34,30,0.8)', 0.55);
    stroke(ctx, [[-88.6, 38.2], [-83, 39]], 'rgba(255,250,240,0.2)', 0.8);
    // 目（小さい。うしろの つのより うしろ）
    mEye(ctx, -58.4, 6.4, 1.3, { iris: '#2a1c14', pr: 0.6, lid: 'rgba(40,34,30,0.8)' });
    stroke(ctx, [[-62, 9.4], [-58, 10.4], [-54, 9]], 'rgba(50,44,38,0.4)', 0.5); // 目の 下の しわ
    // 手前の みみ（つつの ような 形で 先が とがる。ふちに 毛）
    const ear = [[-52, -18], [-53, -26], [-50.6, -33], [-48, -28], [-47, -21], [-48, -17]];
    shape(ctx, ear, lgrad(ctx, -52, -33, -47, -18, ['#9a9388', '#aaa398']), null);
    within(ctx, ear, () => stroke(ctx, [[-50.8, -28.4], [-50, -22]], 'rgba(60,52,44,0.5)', 1));
    openEdge(ctx, ear, 1, 4, edge, 0.45);
    for (let k = 0; k < 6; k++) stroke(ctx, [[-52.6 + k * 0.4, -27.4 - k * 0.9], [-53.6 + k * 0.4, -28.6 - k * 0.9]], '#3a342e', 0.3, false);
    // しっぽ（ほそく、先に 毛）
    const tail = [[70, -16], [74.4, -10], [76, 0], [76.4, 8], [74.6, 9], [73, 0], [71, -8]];
    shape(ctx, tail, '#8a8278', null);
    for (let k = 0; k < 5; k++) stroke(ctx, [[74.4 + k * 0.4, 7], [74.2 + k * 0.5, 11]], '#2a2622', 0.35, false);
    openEdge(ctx, tail, 1, 5, edge, 0.5);
  },
};

// アフリカゾウ（オス・真横・左むき）: りくで いちばん 大きい。かた（まえあしの 上）が いちばん 高く、せなかは うしろへ 下がり、こしで すこし 上がって しりへ まるく 落ちる。
// アフリカの かたちに にた 大きな みみ（上が はばひろく、下へ ほそく とがる。かたから まえあしの 上半分まで おおう）。うすい まくで 血管が 見える。
// しわの わの ある ながい はな（つけねが 太く 先へ ほそい。先に ゆびの ような でっぱりが 2つ）。オスも メスも ながい きば（前へ のびて 先が 上へ まがる）。
// はしらの ような ふとい あし（手くびと ひざの ふくらみ、まるく ひろがる 足と つめ）。こまかい しわの あみめの ある ほこりっぽい はいいろの ひふ。しっぽの 先の 毛の ふさ。
// v0.21.0 仕上げ: あたまは かたより 低く 前へ 出し、ひたいは まるく もりあがって はなへ 下がる。どうは ふかく 大きい（あしの 長さ ＝ どうの ふかさ くらい）。
// みみは はりつけた 板に 見えない ように、つけねを こく・ふちへ あかるく、上の ふちは うしろへ めくれて 光り、ふち線は 細く あかるめに した
// v0.21.1: 4本の あしを そろえて つっ立つ すがたを やめ、ゆっくり あるく すがたに。ゾウの 歩きは 同じがわの あしが つづいて 出るので、
// 手前の うしろあしが 前へ 出て、手前の まえあしは うしろへ のこる（むこうがわは まえあしが 前、うしろあしが うしろ）。
// はなは ゆるく S字に たれて 先を すこし まきあげる。しっぽは ゆれる。あしは ほねの 長さを 決めて 足を おく 場所から 組む（柱の ように ほぼ まっすぐ）
const ELEPHANT = (() => {
  const nearF = ikLeg([-21, -10, 13.6], [16, 17, 15], [10.6, 9.6, 9], -9, 12, 1);
  const farF = ikLeg([-17, -8, 11.6], [16, 17, 15], [9.2, 8.6, 8.2], -35, -12, 1);
  const nearH = ikLeg([45, -12, 15.4], [18, 17, 14], [11.2, 9.6, 9.2], 33, -10, -1);
  const farH = ikLeg([35, -10, 12.6], [18, 17, 14], [9.8, 8.6, 8.2], 51, 14, -1);
  const foot = (J, rx, ry = 6) => ({ e: [J[3][0] - 1, 38.4, rx, ry], k: 3 });
  const flat = { p: [[-130, 44], [130, 44], [130, 70], [-130, 70]], cut: true, k: 0.6 }; // 足の うらを たいらに
  const trunk = [[-64.6, -26], [-69.6, -12], [-72, 3], [-70.6, 17], [-67.4, 27], [-66.6, 34.6], [-70.6, 39.8], [-76.4, 38.4], [-78.8, 33.4]];
  const trunkR = [8, 6.6, 5.3, 4.3, 3.7, 3.2, 2.8, 2.5, 2.2];
  return {
    nearF, farF, nearH, farH, trunk,
    body: [
      { e: [12, -28, 40, 26] }, // ふかい どう
      { e: [-17, -33, 24, 33, -0.05], k: 12 }, // むね・かた（いちばん 高い）
      { e: [-15, -58, 14, 8], k: 8 }, // かたの 上の もりあがり
      { e: [42, -34, 22, 24], k: 11 }, // こし（すこし 上がる）
      { e: [58, -24, 10, 16], k: 9 }, // まるく 落ちる しり
      { e: [-50, -38, 16, 17], k: 10 }, // あたま（かたより 低い）
      { e: [-57, -47, 10, 9.6], k: 7 }, // まるい ひたい
      { e: [-62, -27, 8.6, 8.4], k: 5 }, // はなの つけねの ふくらみ
      { e: [-54, -18, 6.4, 5], k: 4 }, // 下くちびる
      ...chain(trunk.slice(0, 6).map(([x, y], i) => [x, y, trunkR[i]]), 5), // はな（ゆるい S字）
      ...chain(trunk.slice(5).map(([x, y], i) => [x, y, trunkR[i + 5]]), 1.2), // はなの 先（すこし まきあげる）
      ...chain(nearF, 4), foot(nearF, 11),
      ...chain(nearH, 4), foot(nearH, 10.8),
      { e: [nearH[2][0] + 5, nearH[2][1] + 4, 4, 5.4], k: 3 }, // かかと
      flat,
    ],
    far: [...chain(farF, 3), foot(farF, 9.6, 5.6), ...chain(farH, 3), foot(farH, 9.4, 5.6), flat],
    // しわが あつまる 関節（[x, y, はば]）
    joints: [[nearF[2][0], nearF[2][1], 9], [nearF[3][0], nearF[3][1] + 2, 9], [nearH[2][0], nearH[2][1], 9], [nearH[3][0], nearH[3][1] + 1, 9]],
  };
})();
const elephant = {
  group: 'elephant', level: 1, similar: ['asianElephant', 'rhino', 'hippo'],
  box: [-94, -70, 82, 47],
  draw(ctx) {
    const edge = '#3a342e';
    const body = blob(ELEPHANT.body);
    const far = blob(ELEPHANT.far, { all: true });
    // こまかい しわの あみめ: 2つの むき（ななめ ±）の みじかい おれ線を まとめて 1つの パスで
    const wrinkleNet = (clip, n, seed, col, len = 2.4, w = 0.32) => {
      const r = seeded(seed);
      const [x0, y0, x1, y1] = bbox(clip);
      within(ctx, clip, () => {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const x = x0 + r() * (x1 - x0);
          const y = y0 + r() * (y1 - y0);
          const a = (r() < 0.5 ? 0.55 : -0.55) + (r() - 0.5) * 0.5;
          const l = len * (0.6 + r() * 0.8);
          const bend = (r() - 0.5) * 0.8;
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5);
          ctx.lineTo(x + Math.cos(a + bend) * l, y + Math.sin(a + bend) * l);
        }
        ctx.stroke();
      });
    };
    // 関節の しわ: よこの まがった 線を ふぞろいに（関節の まわりに あつまる）
    const jointFolds = (clip, joints, seed, col) => {
      const r = seeded(seed);
      within(ctx, clip, () => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 0.45;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const [jx, jy, jw] of joints) {
          for (let k = 0; k < 5; k++) {
            const y = jy + (r() - 0.5) * 6 * (0.4 + k / 5);
            const half = jw * (0.25 + r() * 0.45);
            const x = jx + (r() - 0.5) * jw * 0.8;
            const sag = 0.6 + r() * 1.4;
            ctx.moveTo(x - half, y - sag * 0.4);
            ctx.bezierCurveTo(x - half * 0.4, y + sag, x + half * 0.4, y + sag, x + half, y - sag * 0.2);
          }
        }
        ctx.stroke();
      });
    };
    groundShadow(ctx, -50, 66);
    // むこうがわの あし（こい 色）
    farLegs(ctx, far, ['#5a524a', '#524b44', '#48423c'], edge);
    for (const l of far) wrinkleNet(l, 70, 501 + Math.round(bbox(l)[0]), 'rgba(28,24,20,0.3)');
    // しっぽ（しりから たれ、先に くろい 毛の ふさ）
    const tail = snake([[60, -40], [66, -33], [70, -18], [72.6, -4], [75, 5]], [3, 2.6, 2.1, 1.8, 1.6], 24);
    shape(ctx, tail.outline, lgrad(ctx, 60, -40, 75, 5, ['#7e766c', '#6e665e']), edge, 0.45);
    const tuft = mv([[64.6, 3], [68, 3.4], [69.6, 9], [68.6, 15.6], [66.4, 17.6], [64, 15], [63.4, 9]], 9.4, -0.6);
    shape(ctx, tuft, vgrad(ctx, 3, 18, ['#2a2622', '#16130f']), null);
    furFlow(ctx, tuft, 40, 4, 1.3, 'rgba(110,100,90,0.5)', 506, 0.3, 0.25);
    stroke(ctx, tuft.slice(1), edge, 0.4);
    // からだ: ほこりっぽい はいいろ〜こげちゃ
    shape(ctx, body, vgrad(ctx, -68, 44, ['#aaa298', '#90887e', '#7a7168', '#655c54']), null);
    within(ctx, body, () => {
      // まるみ: かた・こし・ひたいの ふくらみ、どうの 下の かげ（おもさ）
      bulge(ctx, -18, -44, 28, 'rgba(255,250,240,0.2)');
      bulge(ctx, 42, -40, 22, 'rgba(255,250,240,0.16)');
      bulge(ctx, -58, -48, 11, 'rgba(255,250,240,0.24)');
      bellyShade(ctx, -12, 6, '40,34,28', 0.3);
      ctx.fillStyle = vgrad(ctx, 20, 44, ['rgba(110,90,66,0)', 'rgba(110,90,66,0.22)']); // あしの 下の ほこり
      ctx.fillRect(-130, 20, 260, 24);
      legShade(ctx, [ELEPHANT.nearF.slice(1), ELEPHANT.nearH.slice(1)], 'rgba(36,30,26,0.1)', 'rgba(255,250,240,0.1)');
      // こめかみの くぼみ（目の うしろ）
      bulge(ctx, -48, -34, 7, 'rgba(36,30,26,0.26)');
      // はなの わの しわ（はなの むきに 直角。ふぞろいな 間かく）
      const T = resample(ELEPHANT.trunk, 48);
      const rr = seeded(507);
      ctx.strokeStyle = 'rgba(56,48,42,0.5)';
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      for (let i = 1; i < T.length - 1; i += rr() < 0.35 ? 2 : 1) {
        const [x, y] = T[i];
        const dx = T[i + 1][0] - T[i - 1][0];
        const dy = T[i + 1][1] - T[i - 1][1];
        const l = Math.hypot(dx, dy) || 1;
        const nx = -dy / l;
        const ny = dx / l;
        const t = i / (T.length - 1);
        const w = (8 - t * 5.6) * (0.85 + rr() * 0.2);
        ctx.moveTo(x - nx * w, y - ny * w);
        ctx.bezierCurveTo(x - nx * w * 0.4 + dx * 0.04, y - ny * w * 0.4 + 0.9, x + nx * w * 0.4 + dx * 0.04, y + ny * w * 0.4 + 0.9, x + nx * w, y + ny * w);
      }
      ctx.stroke();
      stroke(ctx, T.map(([x, y]) => [x - 2.6, y]), 'rgba(255,250,240,0.18)', 1.4); // はなの まるみの 光
      stroke(ctx, T.map(([x, y]) => [x + 3.2, y]), 'rgba(36,30,26,0.18)', 2.4); // はなの うらの かげ
    });
    // （多く こく すると 毛の ように 見えるので、うすく ひかえめに）
    wrinkleNet(body, 900, 503, 'rgba(56,48,42,0.12)', 1.4, 0.24);
    wrinkleNet(body, 300, 504, 'rgba(255,250,240,0.08)', 1.3, 0.24);
    jointFolds(body, ELEPHANT.joints, 505, 'rgba(50,42,36,0.34)');
    volume(ctx, body, { dark: 0.18, wide: 5.4, light: 0.08 });
    shape(ctx, body, null, edge, 0.6);
    // まるい 足の つめ（4つずつ。手前に 3つ 見える）
    for (const [cx, w] of [[ELEPHANT.nearF[3][0] - 1, 21], [ELEPHANT.nearH[3][0] - 1, 21]]) {
      for (let k = 0; k < 3; k++) {
        const x = cx - w * 0.42 + k * w * 0.3;
        shape(ctx, [[x, 44], [x + 0.3, 41.4], [x + 2.6, 40.4], [x + 5, 41.4], [x + 5.4, 44]], '#d0c6b4', 'rgba(70,60,48,0.6)', 0.35);
      }
    }
    // はなの 先の ゆびの ような でっぱり（うえと した）と 口
    stroke(ctx, [[-80.4, 32], [-78.8, 30.6], [-77.2, 31.6]], edge, 0.5);
    stroke(ctx, [[-59.6, -14.6], [-54.6, -13], [-50, -13.6]], 'rgba(40,32,28,0.7)', 0.5);
    // 目（小さく、まつげ。まわりに しわ）
    mEye(ctx, -59.6, -37.6, 1.6, { iris: '#3a2416', pr: 0.6, lid: 'rgba(40,32,28,0.85)' });
    for (let k = 0; k < 5; k++) stroke(ctx, [[-61.2 + k * 0.8, -39.2], [-62 + k * 0.9, -41.2]], '#26201c', 0.3, false);
    for (const d of [2.6, 4]) stroke(ctx, [[-62.4, -37.6 + d * 0.3], [-59.6, -37.6 + d], [-56.6, -37.6 + d * 0.4]], 'rgba(50,42,36,0.35)', 0.35);
    // きば（くちびるの ところは こい 色。前へ のびて 先が 上へ まがる）
    const tusk = [[-60, -21], [-63, -15.6], [-69, -10.4], [-77, -8.4], [-84, -10], [-89.6, -14.6], [-92.4, -20.6, 1], [-88, -17], [-82.6, -13.6], [-76.4, -12.2], [-69.6, -14], [-64.6, -18.4], [-61.6, -22]];
    shape(ctx, tusk, lgrad(ctx, -60, -18, -92, -20, ['#6e6250', '#c8bca2', '#efe8d6', '#f6f0e2', '#e4d8c0']), null);
    within(ctx, tusk, () => {
      stroke(ctx, [[-66, -15.6], [-74, -11.2], [-83, -11.6], [-89, -16]], 'rgba(255,255,255,0.55)', 0.7);
      stroke(ctx, [[-66, -12], [-75, -9], [-85, -9.4]], 'rgba(120,100,70,0.3)', 1);
    });
    openEdge(ctx, tusk, 1, 11, 'rgba(90,76,56,0.75)', 0.45);
    // くちびるの さや（きばの つけねを おおう）
    shape(ctx, [[-56.6, -24.6], [-60.6, -24], [-63.2, -20.4], [-62, -15.6], [-58.6, -15.2]], '#857d73', null);
    stroke(ctx, [[-60.6, -24], [-63.2, -20.4], [-62, -15.6]], 'rgba(50,44,38,0.7)', 0.45);
    // みみ（アフリカの 形。つけねは あたまの うしろ）
    const ear = [[-44, -58], [-36, -64.4], [-25, -66.6], [-14, -63.4], [-6.4, -55], [-3, -44], [-3.6, -32], [-5.6, -25, 1], [-7.4, -20.6], [-10.6, -12], [-12.4, -8.6, 1], [-14.4, -4.6], [-17.6, 2.4], [-18.6, 4.6, 1], [-21, 9.4], [-22.6, 13.4, 1], [-25.6, 8.6], [-29.4, 1], [-34, -6.4], [-39.4, -13.6], [-44, -22], [-46, -36], [-46, -48]];
    // みみが からだに おとす かげ（うしろと 下）
    within(ctx, body, () => {
      // みみの 形を ずらして かさねる（ずらす 量を かえて 3まい。ふちが ぼけた かげに なる）
      for (const [dx, dy, a] of [[5, 4, 0.06], [3.4, 2.6, 0.08], [1.8, 1.4, 0.1]]) shape(ctx, ear.map(([x, y]) => [x + dx, y + dy]), `rgba(28,24,20,${a})`, null);
    });
    shape(ctx, ear, rgrad(ctx, -46, -38, 46, ['#645c52', '#7a7268', '#8c847a', '#9a9288'], -46, -38, 4), null);
    within(ctx, ear, () => {
      // つけねは あたまの 色に なじむ（あたまの 色から みみの こい 色へ）
      ctx.fillStyle = lgrad(ctx, -48, 0, -38, 0, ['rgba(140,132,122,0.85)', 'rgba(140,132,122,0)']);
      ctx.fillRect(-50, -72, 14, 92);
      // みみの まんなかの ゆるい ふくらみ（光）と、下の ほうの すける あかるさ
      bulge(ctx, -24, -42, 18, 'rgba(255,250,240,0.12)');
      bulge(ctx, -16, -10, 14, 'rgba(210,182,164,0.18)');
      // うすい まくの すける ふち（うしろ・下の ふち。ほそく）
      stroke(ctx, ear.slice(5, 16).map(([x, y]) => [x - 0.8, y - 0.4]), 'rgba(206,180,162,0.22)', 1.6);
      // 上の ふちは うしろへ めくれて 光る（ふちの 内がわに めくれの 線）
      const rim = ear.slice(0, 6);
      stroke(ctx, rim.map(([x, y]) => [x + 0.4, y + 2.2]), 'rgba(255,250,240,0.38)', 3.2);
      stroke(ctx, rim.map(([x, y]) => [x + 0.6, y + 3.8]), 'rgba(60,52,46,0.4)', 0.45);
      // 血管（つけねから ひろがり、えだわかれ する）
      ctx.strokeStyle = 'rgba(70,58,54,0.4)';
      ctx.lineWidth = 0.45;
      ctx.beginPath();
      for (const v of [
        [[-42, -46], [-34, -52], [-25, -57], [-16, -57.6]], [[-34, -52], [-26, -48.6], [-16, -48], [-9, -50]],
        [[-42, -34], [-32, -32], [-22, -29], [-11, -29.6]], [[-32, -32], [-27, -22], [-22, -12]],
        [[-42, -24], [-35, -14], [-28, -3]], [[-22, -29], [-15, -22], [-10, -16]],
      ]) {
        ctx.moveTo(v[0][0], v[0][1]);
        for (let i = 1; i < v.length; i++) ctx.lineTo(v[i][0], v[i][1]);
      }
      ctx.stroke();
    });
    wrinkleNet(ear, 300, 508, 'rgba(56,48,42,0.16)', 1.6, 0.26);
    // ふち線は 細く あかるめ（はりつけた 板に 見えない ように）。つけねの 線は ひかない
    stroke(ctx, ear.slice(1, 17), 'rgba(78,70,62,0.85)', 0.45);
  },
};

// ニホンノウサギ（真横・左むき・すわる）: ながい みみ（先が くろい）。ながく たいらな うしろ足（じめんに つく）。ちゃいろの 毛（毛先が くろっぽい）。
// みじかい しっぽ（うらは 白）。大きな こはく色の 目（よこに ついて いて ひろく 見える）。おなかは 白っぽい。細く まっすぐな まえあし。
// v0.21.0 作りなおし: blob で「すわった まるい からだ（大きな もも）」「まるい あたまと はなづら」「ながく たいらな うしろ足」「細い まえあし」を とけあわせる。
// 毛なみは ながめの 毛を からだの まるみに そって ながし、ふちから すこし はみだす 毛を 足す
// 比率: からだ（はな〜おしり）96、すわった たかさ（みみの 先まで）116、みみ 46、うしろ足（かかと〜つま先）42
const RABBIT = {
  body: [
    { e: [24, 16, 22, 24] }, // 大きな もも（すわって たたむ）
    { e: [6, 2, 25, 19, -0.45], k: 10 }, // せなか〜どう（まえが 高い）
    { e: [-14, 0, 13, 17, 0.1], k: 9 }, // むね
    { e: [-31, -19, 15.4, 13.6, -0.15], k: 9 }, // まるい あたま
    { e: [-43, -14, 8.4, 7.4], k: 5 }, // はなづら
    { e: [-33, -10, 9.6, 8], k: 4 }, // ほお
    { p: [[46, 44], [45, 35], [34, 36], [18, 38], [4, 39.4], [-1, 41.4], [-1, 44]], k: 4 }, // ながく たいらな うしろ足
    ...chain([[-14, 12, 5.2], [-15.4, 24, 3.3], [-16.6, 35, 2.6], [-17.6, 40.6, 3]], 2.4), // 手前の まえあし（細く まっすぐ）
  ],
  far: [
    ...chain([[-4, 12, 4.6], [-5.4, 24, 3], [-6.6, 35, 2.4], [-7.6, 40.8, 2.8]], 2),
  ],
};
const rabbit = {
  group: 'rabbit', level: 2, similar: ['squirrel', 'kangaroo', 'hamster'],
  box: [-58, -74, 54, 47],
  draw(ctx) {
    const edge = '#4a3420';
    const body = blob(RABBIT.body);
    const far = blob(RABBIT.far, { all: true });
    groundShadow(ctx, -24, 50);
    // むこうがわの みみ と まえあし
    const farEar = [[-24, -26], [-22, -40], [-18, -54], [-13.6, -63], [-10.6, -61.4], [-11, -50], [-14, -38], [-18, -26]];
    shape(ctx, farEar, lgrad(ctx, -18, -63, -18, -28, ['#24180c', '#6e5032', '#8a6a44']), edge, 0.5);
    farLegs(ctx, far, ['#8a6a44', '#9a7c58', '#a88c6a'], edge, 0);
    // からだ: ちゃいろの グラデーション
    shape(ctx, body, vgrad(ctx, -40, 44, ['#c9a476', '#ad8452', '#93693c', '#7a5530']), null);
    within(ctx, body, () => {
      // せなかの 毛先の くろっぽさ
      ctx.fillStyle = vgrad(ctx, -32, 2, ['rgba(54,36,18,0.42)', 'rgba(54,36,18,0)']);
      ctx.fillRect(-60, -42, 120, 36);
      // あご・のど・むね・おなかの 白っぽい 毛（ふちを ぼかす）
      stroke(ctx, [[-46, -6], [-38, -2], [-28, 3], [-22, 11], [-18, 20]], 'rgba(244,234,214,0.6)', 5);
      stroke(ctx, [[-48, -7], [-40, -4], [-30, 1]], 'rgba(250,244,232,0.6)', 3);
      // もも（まるい ふくらみ）の 光と、ももの まえの すじ
      bulge(ctx, 22, 4, 18, 'rgba(255,240,214,0.24)');
      stroke(ctx, [[6, 32], [8, 22], [16, 12], [28, 4]], 'rgba(80,52,24,0.14)', 2.4);
      // 足の うら（あつい 毛）と 足の 上の すじ
      bellyShade(ctx, 36, 46, '90,62,32', 0.5);
      stroke(ctx, [[4, 39.4], [18, 38.6], [32, 37.2], [42, 37.6]], 'rgba(255,236,206,0.3)', 1);
      // まえあしの うらがわの かげ
      legShade(ctx, [[[-15.4, 24, 3.3], [-16.6, 35, 2.6], [-17.6, 40.6, 3]]], 'rgba(70,46,22,0.26)', 'rgba(255,236,206,0.3)');
      // ほおの まるみと 目の まわり
      bulge(ctx, -34, -16, 10, 'rgba(255,240,214,0.24)');
    });
    // 毛なみ: からだの まるみに そって ながれる ながめの 毛（こい 毛と 毛先の 光）
    const dir = (x, y) => {
      if (y > 36) return 0;
      if (x < -24) return y < -12 ? 0.3 : 1.2;
      if (x > 14 && y > -2) return 1.2 + (x - 14) * 0.02;
      return 0.35 + Math.max(0, (y + 2) / 40) * 0.8;
    };
    furFlow(ctx, body, 760, 3.4, dir, 'rgba(60,40,18,0.42)', 411, 0.3);
    furFlow(ctx, body, 520, 3, dir, 'rgba(250,232,200,0.36)', 412, 0.28);
    volume(ctx, body, { dark: 0.14, wide: 4.4, light: 0.1 });
    shape(ctx, body, null, edge, 0.55);
    // ふちから すこし はみだす 毛（せなか・もも）
    const fr = seeded(415);
    const rim = body.filter(([x, y]) => (y < 6 && x > -18) || (x > 30 && y < 30));
    ctx.save();
    ctx.strokeStyle = 'rgba(110,80,46,0.4)';
    ctx.lineWidth = 0.35;
    ctx.beginPath();
    for (let i = 0; i < rim.length; i += 2) {
      const [x, y] = rim[i];
      const a = Math.atan2(y - 6, x - 10) + (fr() - 0.5) * 0.6;
      ctx.moveTo(x - Math.cos(a) * 0.8, y - Math.sin(a) * 0.8);
      ctx.lineTo(x + Math.cos(a + 0.5) * 1.1, y + Math.sin(a + 0.5) * 1.1);
    }
    ctx.stroke();
    ctx.restore();
    // みじかい しっぽ（上は ちゃいろ、うらは 白）
    const tail = [[42, 0], [47, -3], [51.6, 0], [52.6, 6], [49.6, 9.4], [45, 8]];
    shape(ctx, tail, lgrad(ctx, 42, -3, 50, 10, ['#7a5a36', '#f4ecdc']), null);
    furFlow(ctx, tail, 40, 1.6, 0.2, 'rgba(255,250,240,0.6)', 413, 0.3);
    openEdge(ctx, tail, 1, 5, edge, 0.5);
    // 手前の みみ（ながく、先が くろい。つけねは あたまに しずめる）
    const ear = [[-32, -26], [-32, -38], [-29.6, -50], [-25.6, -60.4], [-21, -66.6], [-17.6, -62.6], [-18, -52], [-20.4, -40], [-22.6, -30], [-24, -25]];
    shape(ctx, ear, lgrad(ctx, -26, -67, -26, -26, ['#1e140a', '#3a2814', '#9a7a52', '#ad8c62']), null);
    within(ctx, ear, () => {
      stroke(ctx, [[-25.6, -58], [-25.6, -46], [-26.6, -34]], 'rgba(230,190,170,0.45)', 2.4); // うちがわ（すこし 見える）
      stroke(ctx, [[-30.4, -50], [-31, -38], [-30.4, -28]], 'rgba(255,240,214,0.3)', 1);
    });
    furFlow(ctx, ear, 80, 1.8, -1.45, 'rgba(250,232,200,0.35)', 414, 0.25);
    openEdge(ctx, ear, 1, 8, edge, 0.5);
    // 目（大きな こはく色。よこに ついて いる）と 目の まわりの 白っぽい 毛
    shape(ctx, ell(-35.4, -20, 4.8, 4, 20), 'rgba(240,226,200,0.55)', null);
    mEye(ctx, -35.6, -20, 3.2, { iris: '#b8782c', pr: 0.55, lid: 'rgba(40,24,10,0.8)' });
    // はなと 口、ひげ
    shape(ctx, [[-51.4, -16], [-50, -18.4], [-48.6, -17.4], [-48.8, -15]], '#5a3424', null);
    stroke(ctx, [[-50, -14.2], [-49, -11.4], [-45.6, -9.6]], 'rgba(60,36,20,0.8)', 0.45);
    for (const [a, l] of [[2.8, 12], [3, 13], [3.2, 11], [2.6, 10]]) stroke(ctx, [[-46.6, -13.6], [-46.6 + Math.cos(a) * l, -13.6 + Math.sin(a) * l * 0.4 - 1]], 'rgba(255,250,240,0.7)', 0.3, false);
    // まえあしの ゆび
    for (const x of [-20.2, -17.8, -15.6]) stroke(ctx, [[x, 41.6], [x + 0.3, 44]], 'rgba(90,60,30,0.5)', 0.4, false);
  },
};

export const SPECIES = {
  pig,
  cow,
  sheep,
  hippo,
  giraffe,
  camel,
  zebra,
  rhino,
  elephant,
  rabbit,
};

// 見分けポイントの 印の 場所（文字の marks と 同じ 数・同じ じゅん。絵の はこの 中）
export const MARK_POINTS = {
  pig: [[-88, 13], [78, -19], [10, -8], [-40, 41]],
  cow: [[6, -24], [-67, -46], [-50, -2], [-46, 42]],
  sheep: [[18, -12], [-66, -30], [-58.6, -39.4], [53, 41]],
  hippo: [[-64, -20], [-80, 11], [12, -2], [30, -18]],
  giraffe: [[-28, -66], [20, -26], [-52, -100], [26, -42]],
  camel: [[2, -62], [-80, -50], [-46, -30], [-10, 42]],
  zebra: [[2, -22], [22, -16], [-22, -55], [-30, 41.6]],
  rhino: [[-80, 6], [-86, 34], [-30, -38], [6, -2]],
  elephant: [[-71, 16], [-22, -36], [-86, -12], [16, -55]],
  rabbit: [[-28, -56], [20, 41], [12, -2], [47, 4]],
};
for (const [id, pts] of Object.entries(MARK_POINTS)) SPECIES[id].marks = pts;
