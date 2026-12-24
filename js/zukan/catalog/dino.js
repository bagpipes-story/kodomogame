// catalog/dino.js — きょうりゅうの ずかん画（v0.25.0。別冊05 §3）。30種＝バランスゲームと 同じ ID（ずかんの 記録を 消さない ため）。
// むずかしい・おとなの なまえあてと その ずかんで 使う。かんたん・ふつうは いままでの つみきの 絵。
// この ファイルは なかま（GROUPS）・タブ（ORDERS）と、きょうりゅうを 描く 共通の 部品。絵は dino2.js〜dino11.js（v0.44.0 で 70種。dino6 から あとの 40種は ずかん画 だけ）。
// きまり（ほかの なかまと 同じ ＋ きょうりゅう だけの こと）:
// - かわいさより「その種類だと 見分けられる」こと。見分けポイント（i18n/zukan/dino.js の marks）を 先に 決めて その とおりに 描く
// - 真横から（左むき）で あるく すがた。いまの けんきゅうの すがた: しっぽは 地面に ひきずらず、からだと ほぼ 一直線に もちあげる。
//   2本あしの きょうりゅうは せなかを ほぼ 水平に たおす（ゴジラの ように 立てない）。はねが あった ことが わかって いる 種類は はねを 描く
// - からだは blob の ひとつづきの りんかく（どうぶつと 同じ）。あしは ほねの 長さと 足を おく 場所から 組む（ikLeg）。
//   むこうがわの あしは 先に こい 色で 描く。つの・えりかざり・いた・とげは つけねを からだに しずめ、つなぎめに 線を 出さない
// - 色は 化石から ほとんど わからない ので、図鑑で よく 使われる おちついた 色（せなかが こく、おなかが うすい）。もようは ふぞろいに
// - 口は とじる（くちびるが あった という 説に そって、歯は 先だけ すこし 見える）。目は おだやかに（にらまない）

import { PI, ell, shape, stroke, disc, within, vgrad, rgrad, seeded, bbox, chain } from '../draw.js';

// GROUPS = タブの 中の 見出し（科 くらいの なかま）、ORDERS = タブ（大きな なかま）。分類の「目」は 種類ごとに 文字の ファイルで 持つ
// タブの じゅんは 図鑑と 同じ（りゅうばん目: じゅうきゃくるい → りゅうきゃくるい、ちょうばん目: けんりゅう・よろいりゅう → ちょうきゃくるい → つのりゅう・けんとうりゅう）
export const GROUPS = [
  'tyranno', 'carcharo', 'allo', 'abeli', 'dilopho', 'spino', 'megaraptor', 'dromaeo', 'compso', 'ovirapt', 'ornithomim', 'therizino',
  'brachio', 'diplo', 'mamenchi', 'dicraeo',
  'stego', 'ankylo',
  'hadro', 'iguano',
  'cerato', 'protocerat', 'psittaco', 'pachy',
  // v0.30.0 で 足した 見出し。pterano〜ichthyo は きょうりゅう では ない なかま（よくりゅう・くびながりゅう・モササウルス・ぎょりゅう）
  'titano', 'plateo', 'ceratosaur', 'troodont', 'archaeo',
  'pterano', 'azhdarcho', 'rhampho', 'plesio', 'mosa', 'ichthyo',
  // v0.44.0 で 足した 見出し。tapejar から あとは きょうりゅう では ない なかま
  'coelophys', 'camara', 'rebbachi', 'nodo', 'scelido', 'hypsi',
  'tapejar', 'dimorpho', 'plio', 'seaturtle', 'crocs', 'synapsid',
];
export const ORDERS = [
  { key: 'theropod', groups: ['tyranno', 'carcharo', 'allo', 'abeli', 'coelophys', 'dilopho', 'spino', 'megaraptor', 'dromaeo', 'compso', 'ovirapt', 'ornithomim', 'therizino', 'ceratosaur', 'troodont', 'archaeo'] },
  { key: 'sauropod', groups: ['brachio', 'camara', 'diplo', 'dicraeo', 'rebbachi', 'mamenchi', 'titano', 'plateo'] },
  { key: 'thyreo', groups: ['stego', 'ankylo', 'nodo', 'scelido'] },
  { key: 'ornithopod', groups: ['hadro', 'iguano', 'hypsi'] },
  { key: 'margino', groups: ['cerato', 'protocerat', 'psittaco', 'pachy'] },
  // きょうりゅう では ない なかま（v0.30.0）: 図鑑の 「きょうりゅうの じだいの いきもの」の ページと 同じ。詳細ページに「きょうりゅう では ない」と 出す（i18n の note）
  { key: 'kin', groups: ['pterano', 'azhdarcho', 'tapejar', 'rhampho', 'dimorpho', 'plesio', 'plio', 'mosa', 'ichthyo', 'seaturtle', 'crocs', 'synapsid'] },
];

export const SPECIES = {};

// ---------- きょうりゅうを 描く 部品 ----------

export const G = 40; // じめんの 高さ（足の うら）

// あしもとの うすい かげ（よこに ながい だえんは 点の 列で 描く。ctx.ellipse だと テストの はかりで たてにも 大きく 見られる）
export function groundShadow(ctx, x0, x1, y = G) {
  shape(ctx, ell((x0 + x1) / 2, y + 0.6, (x1 - x0) / 2, 2.4, 28), 'rgba(70,58,44,0.14)');
}

// 上が こく 下が うすい ぬり（せなか → おなか）。stops は 上→下
export function baseFill(ctx, pts, stops) {
  const [, y0, , y1] = bbox(pts);
  shape(ctx, pts, vgrad(ctx, y0, y1, stops), null);
}

// 点の 列の 一部（i0〜i1）だけを ふちの 線に する（つけねの ところは 線を 出さない）
export function openEdge(ctx, pts, i0, i1, color, w = 0.6) {
  stroke(ctx, pts.slice(i0, i1 + 1), color, w);
}

// まるい ふくらみの 光（かた・もも など）。rgba の さいごの 数を 0 に した 色へ ぼかす
export function bulge(ctx, x, y, r, rgba = 'rgba(255,255,255,0.2)') {
  ctx.fillStyle = rgrad(ctx, x, y, r, [rgba, rgba.replace(/[\d.]+\)$/, '0)')]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// 点の 列を ずらす
export const mv = (pts, dx, dy) => pts.map((p) => (p.length > 2 ? [p[0] + dx, p[1] + dy, p[2]] : [p[0] + dx, p[1] + dy]));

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

// あしを「足を おく 場所」から 組む（どうぶつ animal3.js の ikLeg と 同じ。じめんの 高さ ground を えらべる）。
// root = つけね [x, y, 半径]、lens = [上の ほね, まんなかの ほね, 下の ほね] の 長さ、radii = それぞれの 先の 関節の 半径、
// footX = 下の ほねの 先を おく x、shin = 下の ほねの かたむき（度。0 = まっすぐ 下、＋は 先が しっぽがわ、−は 先が あたまがわ）、
// bend = まんなかの 関節が 出る むき（+1 = しっぽがわ、-1 = あたまがわ）。
// 2本あしの きょうりゅうの うしろあしは「もも → すね → 中足（つま先立ちの 足の こう）」で、ひざは 前（bend = -1）、かかとは うしろ（shin は −）
export function ikLeg(root, lens, radii, footX, shin, bend, ground = G) {
  const [l1, l2, l3] = lens;
  const a3 = (shin * PI) / 180;
  const fy = ground - radii[2];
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

// かぎづめ（つけね base から ang の むきへ len）。w = つけねの はば。
// bend = まがる 強さと むき: ＋は すすむ むきから 見て 右へ（右むきの つめなら 下へ）、−は 左へ（左むきの つめを 下へ まげる ときは −）
export function claw(ctx, base, ang, len, w, fill, edge, bend = 0.28) {
  const [bx, by] = base;
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  // まがる むき: すすむ むきから みて 右（画面の 下がわへ）
  const nx = -uy;
  const ny = ux;
  const P = (u, v) => [bx + ux * u + nx * v, by + uy * u + ny * v];
  const pts = [P(-w * 0.3, -w / 2), P(len * 0.5, -w * 0.32 + len * bend * 0.35), [...P(len, len * bend), 1], P(len * 0.55, w * 0.2 + len * bend * 0.3), P(-w * 0.3, w / 2)];
  shape(ctx, pts, fill, edge, 0.35);
  stroke(ctx, [P(0, -w * 0.18), P(len * 0.5, -w * 0.12 + len * bend * 0.3)], 'rgba(255,250,236,0.35)', w * 0.22);
}

// うろこの つぶ（小石を しきつめた ような はだ）: からだの 中に、光る 上がわと かげの 下がわが ある 小さな つぶを ちらす。
// dens = 100 ×100 あたりの 数、r = つぶの 大きさ
export function pebbles(ctx, pts, seed, { dens = 90, r = 0.55, light = 'rgba(255,248,230,0.22)', dark = 'rgba(30,24,14,0.24)' } = {}) {
  const rnd = seeded(seed);
  const [x0, y0, x1, y1] = bbox(pts);
  const n = Math.round(((x1 - x0) * (y1 - y0) * dens) / 10000);
  within(ctx, pts, () => {
    for (let i = 0; i < n; i++) {
      const x = x0 + rnd() * (x1 - x0);
      const y = y0 + rnd() * (y1 - y0);
      const rr = r * (0.6 + rnd() * 0.8);
      disc(ctx, x + rr * 0.25, y + rr * 0.3, rr, dark);
      disc(ctx, x - rr * 0.15, y - rr * 0.2, rr * 0.62, light);
    }
  });
}

// 目（はちゅうるいの 目。まぶたの 上に ほねの でっぱりの かげ）。iris = ひとみの まわりの 色
export function dinoEye(ctx, x, y, r, { iris = '#b88a2c', pupil = '#120c06', lid = 'rgba(40,28,16,0.85)', brow = 'rgba(40,28,16,0.35)' } = {}) {
  // まぶたの ふちと、上の でっぱりの かげ
  stroke(ctx, [[x - r * 1.6, y - r * 0.9], [x, y - r * 1.45], [x + r * 1.5, y - r * 0.8]], brow, r * 0.9);
  disc(ctx, x, y, r * 1.18, lid);
  disc(ctx, x, y, r, iris);
  disc(ctx, x - r * 0.05, y + r * 0.04, r * 0.55, pupil);
  disc(ctx, x - r * 0.38, y - r * 0.36, r * 0.26, 'rgba(255,255,255,0.85)');
}

// 2本あしの きょうりゅうの 足の ゆび（真横）: blob の 部品。J = ikLeg の 関節（さいごが 中足の 先＝足の うらの つけね）、len = 前の ゆびの 長さ。
// 前の ゆび（第3指）と、すこし うしろで みじかい ゆび（第2・第4指）。ふしごとに 小さく とけあわせて、上の ふちに ふしの ふくらみを 出す
export function theroToes(J, len, ground = G) {
  const [x, y, r] = J[J.length - 1];
  const toe = (L, back, w) => chain([[x + back, y, r], [x + back - L * 0.36, ground - w * 1.15, w * 1.1], [x + back - L * 0.7, ground - w * 0.95, w * 0.85], [x + back - L, ground - w * 0.72, w * 0.62]], 0.9);
  return [
    { c: [x, y, r, x - r * 0.4, ground - r * 0.95, r * 0.95], k: 1.5 }, // 足の うらの つけね
    ...toe(len, 0, r * 0.62),
    ...toe(len * 0.74, r * 0.5, r * 0.56),
  ];
}

// theroToes の ゆびの つめと、ゆびの さかい（からだの りんかくを 描いた あとに 上へ）。nail = つめの 色。
// 左むきの 手前の 足では 外がわの ゆび（第4指。みじかい）が 手前に あり、その 上の ふちが 前の ゆび（第3指）との さかいに なる
export function theroClaws(ctx, J, len, { nail = '#3a2e20', ground = G, size = 1 } = {}) {
  const [x, , r] = J[J.length - 1];
  const w3 = r * 0.62;
  const w4 = r * 0.56;
  const x4 = x + r * 0.5;
  const L4 = len * 0.74;
  // 手前の ゆびの 上の ふち（さかいの しわ）と ふしの しわ
  stroke(ctx, [[x4 - L4 * 0.2, ground - w4 * 2.3], [x4 - L4 * 0.5, ground - w4 * 2.0], [x4 - L4 * 0.8, ground - w4 * 1.6], [x4 - L4 + w4 * 0.2, ground - w4 * 1.2]], 'rgba(30,22,12,0.45)', 0.45);
  for (const f of [0.38, 0.68]) stroke(ctx, [[x4 - L4 * f + 0.2, ground - w4 * 1.9], [x4 - L4 * f - 0.15, ground - w4 * 0.8]], 'rgba(30,22,12,0.28)', 0.35);
  // つめ（ゆびの 先から 前へ 出て 下へ まがり、先が じめんに とどく）
  const cl = 2.8 * size;
  claw(ctx, [x4 - L4 + w4 * 0.7, ground - w4 * 1.4], PI * 0.84, cl * 0.9, cl * 0.4, nail, 'rgba(20,14,8,0.75)', -0.38);
  claw(ctx, [x - len + w3 * 0.7, ground - w3 * 1.4], PI * 0.84, cl, cl * 0.42, nail, 'rgba(20,14,8,0.75)', -0.38);
}
