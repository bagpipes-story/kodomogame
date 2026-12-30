// zukanView.js — なまえあての ずかん画面（v0.19.3。別冊05 §5.2）
// 一覧（なかまタブ＋小さい 絵）と 詳細ページ（大きな 絵に 見分けポイントの 番号・大きさ・すんでいる ところ・にている なかま）。
// ui.js から 切りはなしたのは、ずかんが ふえても ゲームの 進行の コードを 大きく しない ため。
// 性能（§9）:
// - 小さい 絵は えらんだ タブの ぶんだけ 描き、一度 描いた ものは ずかんを とじる まで 使いまわす（タブを もどしても 描きなおさない）
// - 詳細ページの 大きい 絵は ひらいた ときに 1回だけ 描く。アニメーションは なし（CSS の :active だけ）
// - リスナーは overlay に 1つ（クリックを data-action で 見わける）。とじる ときに AbortController で はずす

import { text } from '../../i18n.js';

const MARK_R = 11; // 番号の まるの 半径（CSS px）
const PAINT_MS = 10; // 一覧の 小さい 絵を 1コマ（16ミリ秒）に 描く 時間の めやす。1まいは かならず 描く

// opts = {
//   title, bookLabel, note, ids, found: Set, nameOf(id), thumb() → からの canvas, paint(canvas, id, found) → その 中に 描く,
//   tabs: null | [{ key, label, ids, sections: [{ label, ids }] }]（v0.19.4: 図鑑と 同じ 2だん。タブ＝目、見出し＝科）,
//   allSections: 「ぜんぶ」タブの 見出しごとの ならび（目ごと）,
//   detail: null | (id) → { name, groupLabel, note?, size, where, marks: [文字], points: [{ i, x, y, side? }], similar: [id], art,
//            second?: { art, points }（2まいめの 絵。v0.33.2）, views?: [1まいめの 見出し, 2まいめの 見出し] },
//   onTap(), onClose(), signal
// }
// 詳細ページの 大きな 名前: 11文字 いじょうの ことばは「レッドテールキャットフィッ／シュ」の ように おわりで きれて いた（v0.50.0）。
// よく ある おわりの ことばの まえに「おりかえして よい ところ」を 入れる（はばに 入る ときは 1行の まま）
const TAILS = /(キャットフィッシュ|ケーブカラシン|カワイルカ|ノーズフィッシュ|スティングレイ|フィッシュ|シードラゴン|チョウチンアンコウ|オオツノハナムグリ|クワガタ|オオカブト|キンチャクダイ|オランウータン|ヤマアラシ|プレーリードッグ|カンガルー|キツネザル|バンディクート|サンショウウオ|アオガエル|アオジタトカゲ|ノボリトカゲ|ガラガラヘビ|コンニャク|カメムシ|トカゲモドキ|アマガエル|ネコメガエル|マンジュウガニ|イソギンチャク)$/;
// ことばの くぎり（「・」の うしろ、よく ある おわりの ことばの まえ）で 分けて、どちらも 8文字までに おさまる なら そこだけで 折る。
// 「エレファントノー／ズフィッシュ」「ピラニア・ナッ／テリー」の ように ことばの とちゅうで きれて いた（v0.54.0）
function byWords(word) {
  const parts = word.replace(/・/, '・\u200b').replace(TAILS, '\u200b$1').split('\u200b');
  return parts.length > 1 && parts.every((s) => s && [...s].length <= 8) ? parts.join('\u200b') : null;
}

// 長い 名前（ミツクリエナガチョウチンアンコウ など）は 小さい 絵の はばに 入らず、となりの 名前と 重なって いた。
// 9文字 より 長い ことばに「おりかえして よい ところ」（見えない しるし U+200B）を 入れる。
// 小さい「ョ」「ン」「ー」や とじかっこの 前では 切らない。はじめと おわりの 3文字は はなさない（1文字だけ のこると 読みにくい）
function softBreaks(name) {
  return name.replace(/[^\s（]{9,}/g, (word) => byWords(word) || [...word].map((ch, i, all) => (
    i >= 3 && all.length - i >= 3 && !/[ァィゥェォッャュョヮンー）]/.test(ch) ? `\u200b${ch}` : ch)).join(''));
}

// かっこの 中の「・」では 折らない（U+2060 = ここで 切らない しるし）。「イエティクラブ（キワ・／ヒルスタ）」と きれて いた（v0.58.0）
function titleBreaks(name) {
  return name.replace(/（[^）]*）/g, (s) => s.replace(/・/g, '・\u2060'))
    .replace(/[^\s（）]{11,}/g, (word) => word.replace(TAILS, '\u200b$1'));
}

export function openZukanView(overlay, opts) {
  const ctrl = new AbortController();
  const signal = ctrl.signal;
  opts.signal?.addEventListener('abort', () => ctrl.abort(), { once: true });
  const thumbs = new Map(); // id → canvas（一覧の 小さい 絵。ずかんを とじる まで 使いまわす）
  let tab = 'all';
  let view = 'list';
  let listScroll = 0; // 一覧に もどった とき 同じ ところを 見せる

  function thumbOf(id) {
    if (!thumbs.has(id)) thumbs.set(id, newThumb(id));
    return thumbs.get(id);
  }

  // 小さい 絵は、画面の 中と すぐ 近くの ものだけを、1コマに PAINT_MS ずつ 描く（v0.60.0）。
  // ぜんぶ いちどに 描くと、絵が こまかく なるほど ひらいた ときに 画面が とまる ため
  const waiting = new Map(); // canvas → id（まだ 描いて いない もの）
  let frame = 0;

  function newThumb(id) {
    const c = opts.thumb();
    c.classList.add('is-wait');
    waiting.set(c, id);
    return c;
  }

  function paintSome() {
    frame = 0;
    if (signal.aborted) return;
    const H = overlay.clientHeight || globalThis.innerHeight;
    const near = [];
    for (const c of waiting.keys()) {
      if (!c.isConnected) continue; // ほかの タブの 絵は、その タブを ひらいた ときに 描く
      const r = c.getBoundingClientRect();
      const far = r.top > H ? r.top - H : Math.max(0, -r.bottom);
      if (far < H) near.push([far, c]);
    }
    near.sort((a, b) => a[0] - b[0]); // 見えて いる もの（far = 0）が 先。同じなら ならびの じゅん
    const until = performance.now() + PAINT_MS;
    let i = 0;
    while (i < near.length && (i === 0 || performance.now() < until)) {
      const c = near[i++][1];
      const id = waiting.get(c);
      waiting.delete(c);
      opts.paint(c, id, opts.found.has(id));
      c.classList.remove('is-wait');
    }
    if (i < near.length) wantPaint();
  }

  function wantPaint() {
    if (!frame && waiting.size) frame = requestAnimationFrame(paintSome);
  }
  overlay.addEventListener('scroll', wantPaint, { signal, passive: true });
  signal.addEventListener('abort', () => { cancelAnimationFrame(frame); waiting.clear(); }, { once: true });

  function el(tag, className, textContent) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (textContent !== undefined) e.textContent = textContent;
    return e;
  }

  function countOf(ids) {
    return ids.filter((id) => opts.found.has(id)).length;
  }

  // 1まい（見つけた 子は いろ＋名前、まだの 子は 黒い かげ＋「？？？」）。詳細ページが ある ときは 見つけた 子を おせる
  function cell(id, canvas) {
    const has = opts.found.has(id);
    const canOpen = has && !!opts.detail;
    const c = el(canOpen ? 'button' : 'div', `kgb-guess-zukan-cell${has ? ' is-found' : ''}`);
    if (canOpen) {
      c.type = 'button';
      c.dataset.action = 'detail';
      c.dataset.id = id;
    }
    c.append(canvas, el('span', 'kgb-guess-zukan-name', has ? softBreaks(opts.nameOf(id)) : text.guessZukanUnknown));
    return c;
  }

  function closeButton(label, action) {
    const b = el('button', 'kgb-guess-zukan-close', label);
    b.type = 'button';
    b.dataset.action = action;
    return b;
  }

  // ---------- 一覧 ----------

  function renderList() {
    view = 'list';
    const head = el('div', 'kgb-guess-zukan-head');
    const count = countOf(opts.ids);
    const total = opts.ids.length;
    head.append(
      el('p', 'kgb-guess-zukan-title', opts.title),
      el('p', 'kgb-guess-zukan-book', opts.bookLabel),
      el('p', 'kgb-guess-zukan-count', count === total ? `${count} / ${total}　${text.guessZukanComplete}` : `${count} / ${total}`),
      el('p', 'kgb-guess-zukan-note', opts.note),
    );
    const parts = [head];
    let sections = [{ label: '', ids: opts.ids }];
    if (opts.tabs) {
      const bar = el('div', 'kgb-guess-zukan-tabs');
      for (const t of [{ key: 'all', label: text.guessZukanAll, ids: opts.ids, sections: opts.allSections }, ...opts.tabs]) {
        const b = el('button', `kgb-guess-zukan-tab${t.key === tab ? ' is-on' : ''}`, `${t.label} ${countOf(t.ids)}/${t.ids.length}`);
        b.type = 'button';
        b.dataset.action = 'tab';
        b.dataset.tab = t.key;
        bar.append(b);
        if (t.key === tab) sections = t.sections?.length ? t.sections : [{ label: '', ids: t.ids }];
      }
      parts.push(bar);
    }
    if (opts.detail && count > 0) parts.push(el('p', 'kgb-guess-zukan-hint', text.guessZukanTapHint));
    // 見出しが 2つ いじょう ある ときだけ 見出しを 出す（1つなら タブの 名前と 同じ なので）
    for (const sec of sections) {
      if (sections.length > 1) parts.push(el('p', 'kgb-guess-zukan-section', `${sec.label}  ${countOf(sec.ids)}/${sec.ids.length}`));
      const grid = el('div', 'kgb-guess-zukan-grid');
      const fragment = document.createDocumentFragment();
      for (const id of sec.ids) fragment.append(cell(id, thumbOf(id)));
      grid.append(fragment);
      parts.push(grid);
    }
    parts.push(closeButton(text.guessZukanClose, 'close'));
    overlay.replaceChildren(...parts);
    wantPaint();
  }

  // ---------- 詳細ページ ----------

  // 大きな 絵＋見分けポイントの 番号。図鑑の ように 番号は 絵の 左右の よはくに たてに ならべ、点から 線で むすぶ
  // （絵の 上に 番号を おくと からだの もようが かくれる ため）
  // points: [{ i（見分けポイントの 番号）, x, y, side? }]。2まいめの 絵（v0.33.2）も 同じ 形で 描く
  function bigPicture(art, points) {
    const canvas = el('canvas', 'kgb-guess-zukan-big');
    const fullW = art.w + art.pad * 2;
    const fullH = art.h + art.pad * 2;
    const side = MARK_R * 2 + 16; // 左右の 番号の はば
    const cw = Math.max(240, Math.min(overlay.clientWidth - 32, 560));
    // たてながの 絵（クワガタなど）は キャンバスも たかく して 絵を 大きく
    const ch = Math.round(Math.min(cw * 1.15, Math.max(cw * 0.6, ((cw - side * 2) * fullH) / fullW + MARK_R * 2)));
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 3);
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;
    const g = canvas.getContext('2d');
    const s = Math.min((cw - side * 2) / fullW, (ch - MARK_R * 2) / fullH) * dpr;
    const cx = art.minX + art.w / 2;
    const cy = art.minY + art.h / 2;
    const tx = canvas.width / 2 - cx * s;
    const ty = canvas.height / 2 - cy * s;
    g.setTransform(s, 0, 0, s, tx, ty);
    art.draw(g);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const r = MARK_R * dpr;
    const gap = r * 2 + 4 * dpr;
    // 番号の 位置: 点が 絵の まんなかより 右なら 右の よはく、左なら 左（3つめの 数 1／-1 で 右／左に きめられる）。
    // 同じ がわは 上から じゅんに かさならない ように
    const marks = points.map(({ i, x, y, side }) => ({ i, px: x * s + tx, py: y * s + ty, right: side ? side > 0 : x >= cx }));
    for (const right of [true, false]) {
      const list = marks.filter((m) => m.right === right).sort((m1, m2) => m1.py - m2.py);
      let last = -Infinity;
      for (const m of list) {
        m.lx = right ? canvas.width - side * dpr * 0.5 : side * dpr * 0.5;
        m.ly = Math.max(m.py, last + gap, r + 2);
        last = m.ly;
      }
      // 下に はみ出したら 下から つめなおす
      let next = canvas.height - r - 2;
      for (const m of list.slice().reverse()) {
        m.ly = Math.min(m.ly, next);
        next = m.ly - gap;
      }
    }
    for (const m of marks) {
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      g.lineWidth = 3.5 * dpr;
      g.beginPath();
      g.moveTo(m.px, m.py);
      g.lineTo(m.lx, m.ly);
      g.stroke();
      g.strokeStyle = '#4a3f35';
      g.lineWidth = 1.4 * dpr;
      g.stroke();
      g.fillStyle = '#4a3f35';
      g.beginPath();
      g.arc(m.px, m.py, 2.6 * dpr, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#f28b3b';
      g.strokeStyle = '#fff';
      g.lineWidth = 2.5 * dpr;
      g.beginPath();
      g.arc(m.lx, m.ly, r, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#fff';
      g.font = `bold ${Math.round(14 * dpr)}px system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(m.i + 1), m.lx, m.ly + 0.5 * dpr);
    }
    return canvas;
  }

  function renderDetail(id) {
    const d = opts.detail(id);
    if (!d) return;
    if (view === 'list') listScroll = overlay.scrollTop; // にている なかまから とんだ ときは 一覧の 位置を のこす
    view = 'detail';
    const head = el('div', 'kgb-guess-zukan-head');
    // 「タブ ／ なかま」は ひとかたまりずつ おりかえす（「きょうりゅう では ない ／ なかま」の ように なかごろで きれない ように。v0.44.0）
    const book = el('p', 'kgb-guess-zukan-book', '');
    const labels = String(d.groupLabel || '').split(' ／ ');
    labels.forEach((s, i) => {
      if (i) book.append(' ');
      book.append(el('span', 'kgb-guess-zukan-bookpart', i < labels.length - 1 ? `${s} ／` : s));
    });
    head.append(el('p', 'kgb-guess-zukan-title', titleBreaks(d.name)), book);
    // ひとこと（v0.30.0）: 名前の すぐ 下に 出す（「きょうりゅう では ない」を 見おとさない ように）
    if (d.note) head.append(el('p', 'kgb-guess-zukan-caution', d.note));
    const pic = el('div', 'kgb-guess-zukan-bigwrap');
    // 2まいめの 絵（v0.33.2）: 1まいの 絵では つたわりにくい 種類は、見出しを つけて 2まいの 絵を ならべる（番号は 見える ほうの 絵に つく）
    if (d.second && d.views) pic.append(el('p', 'kgb-guess-zukan-view', d.views[0]));
    pic.append(bigPicture(d.art, d.points));
    if (d.second && d.views) pic.append(el('p', 'kgb-guess-zukan-view', d.views[1]), bigPicture(d.second.art, d.second.points));
    const facts = el('dl', 'kgb-guess-zukan-facts');
    for (const [label, value] of [[text.guessZukanSize, d.size], [d.whereLabel ?? text.guessZukanWhere, d.where]]) facts.append(el('dt', '', label), el('dd', '', value));
    const marksHead = el('p', 'kgb-guess-zukan-sub', text.guessZukanMarks);
    const ol = el('ol', 'kgb-guess-zukan-marks');
    d.marks.forEach((m, i) => {
      const li = el('li');
      li.append(el('span', 'kgb-guess-zukan-num', String(i + 1)), el('span', '', m));
      ol.append(li);
    });
    const parts = [head, pic, facts];
    if (d.tax?.length) {
      // ぶんるい: 目 → 科 → 属 → しゅ を かいだんの ように 1だんずつ ずらす（大きな なかまから 小さな なかまへ）
      parts.push(el('p', 'kgb-guess-zukan-sub', text.guessZukanTax));
      const ul = el('ul', 'kgb-guess-zukan-tax');
      d.tax.forEach(([rank, name], i) => {
        const li = el('li');
        li.style.paddingLeft = `${i * 16}px`;
        li.append(el('span', 'kgb-guess-zukan-rank', rank), el('span', '', titleBreaks(name)));
        ul.append(li);
      });
      parts.push(ul);
    }
    parts.push(marksHead, ol);
    if (d.similar.length) {
      parts.push(el('p', 'kgb-guess-zukan-sub', text.guessZukanSimilar));
      const row = el('div', 'kgb-guess-zukan-grid is-similar');
      for (const other of d.similar) row.append(cell(other, thumbOf(other))); // 一覧と 同じ 絵（一覧に もどると、また 一覧へ うつる）
      parts.push(row);
    }
    parts.push(closeButton(text.guessZukanBack, 'back'));
    overlay.replaceChildren(...parts);
    overlay.scrollTop = 0;
    wantPaint();
  }

  // ---------- 入力（overlay に 1つ） ----------

  overlay.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target || !overlay.contains(target)) return;
    const action = target.dataset.action;
    opts.onTap?.();
    if (action === 'tab') {
      tab = target.dataset.tab;
      renderList();
    } else if (action === 'detail') {
      renderDetail(target.dataset.id);
    } else if (action === 'back') {
      renderList();
      overlay.scrollTop = listScroll;
    } else if (action === 'close') {
      close();
    }
  }, { signal });

  function close() {
    ctrl.abort();
    overlay.hidden = true;
    overlay.replaceChildren();
    thumbs.clear();
    opts.onClose?.();
  }

  renderList();
  overlay.scrollTop = 0;
  overlay.hidden = false;
  return close;
}
