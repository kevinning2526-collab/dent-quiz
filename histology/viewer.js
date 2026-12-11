/* 全螢幕畫面：沉浸模式（看圖翻答案）與自訂測驗（輸入作答、結果頁）。
   鍵盤：← → 換題、空白鍵展開／收起答案、Enter 送出／下一題、Esc 關閉。
   手機：左右滑換題、雙指縮放、放大後拖曳、點兩下放大／還原、返回鍵關閉。 */
window.Viewer = (() => {
  let root, list = [], i = 0, imgK = 0, mode = null, bank = null, res = [], t0 = 0, onDone = null;
  let revealed = true, showingResult = false, reviewing = false;
  let s = 1, x = 0, y = 0;                       // 縮放與平移

  const q$ = sel => root.querySelector(sel);

  // 比對時忽略大小寫、全半形、多餘空白、連字號與句點
  const norm = t => String(t).normalize('NFKC').toLowerCase().replace(/[\s\-_.。·'’]+/g, '');

  function isCorrect(q, value) {
    if (!value) return false;
    if (!q.answerGroups) return q.answers.some(answer => norm(answer) === norm(value));
    const parts = value.normalize('NFKC').split(/[,;、]/).map(norm);
    const groups = q.answerGroups.map(group => group.map(norm));
    if (parts.length !== groups.length || parts.some(part => !part)) return false;
    if (q.orderedAnswers) return parts.every((part, index) => groups[index].includes(part));
    const matched = parts.map(part => groups.findIndex(group => group.includes(part)));
    return !matched.includes(-1) && new Set(matched).size === groups.length;
  }

  function build() {
    if (root) return;
    root = document.createElement('div');
    root.id = 'viewer'; root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.innerHTML = `<div class="v-top"><span class="v-title"></span><span class="v-imgs"></span><div class="v-zoom" aria-label="玻片縮放"><button type="button" class="v-minus" aria-label="縮小">−</button><button type="button" class="v-fit" aria-label="回到原始視野">原始視野</button><button type="button" class="v-plus" aria-label="放大">+</button></div><button type="button" class="v-x" aria-label="關閉">✕</button></div>
      <div class="v-stage"></div>
      <div class="v-panel"><p class="v-prompt"></p><div class="v-box"></div>
        <div class="v-nav"><button type="button" class="v-prev">‹ 上一題</button><span class="v-count"></span><button type="button" class="v-back">回到結果</button><button type="button" class="v-next">下一題 ›</button></div>
      </div>
      <div class="v-result" hidden></div>`;
    document.body.append(root);
    q$('.v-x').onclick = requestClose;
    q$('.v-minus').onclick = () => zoom(s - .5, x, y);
    q$('.v-plus').onclick = () => zoom(s + .5, x, y);
    q$('.v-fit').onclick = () => zoom(1, 0, 0);
    q$('.v-prev').onclick = () => step(-1);
    q$('.v-next').onclick = () => step(1);
    q$('.v-back').onclick = result;
    gestures(q$('.v-stage'));
  }

  function open(m) {
    build();
    mode = m; showingResult = false; reviewing = false;
    root.className = m;
    q$('.v-result').hidden = true;
    if (root.hidden) {
      document.activeElement?.blur();
      root.hidden = false;
      document.documentElement.classList.add('lock');
      history.pushState({ viewer: 1 }, '');
    }
  }

  function browse(items, at, done, k = 0) {
    if (!items.length) return;
    list = items; onDone = done; revealed = false;
    open('browse');
    show(Math.max(at, 0), k);
  }

  function quiz(b, items, done) {
    bank = b; list = items; onDone = done; res = []; t0 = Date.now();
    open('quiz');
    show(0);
  }

  function show(n, k = 0) {
    i = (n + list.length) % list.length;
    const q = list[i];
    const unit = mode === 'quiz' && !bank ? DQ.bankName(DQ.bankFor(q)) + ' · ' : '';
    q$('.v-title').textContent = `${unit}第 ${q.no} 題 · ${q.cat}`;
    q$('.v-prompt').textContent = q.prompt || '';
    q$('.v-count').textContent = `${i + 1} / ${list.length}`;
    q$('.v-count').hidden = reviewing;
    q$('.v-back').hidden = !reviewing;
    q$('.v-prev').disabled = mode === 'quiz' && i === 0;
    const tabs = q$('.v-imgs');
    tabs.innerHTML = q.imgs.length > 1 ? q.imgs.map((_, n) => `<button type="button">圖 ${n + 1}</button>`).join('') : '';
    [...tabs.children].forEach((b, n) => b.onclick = () => setImg(n));
    setImg(k);
    panel();
  }

  function setImg(k) {
    const q = list[i];
    imgK = k;
    q$('.v-stage').innerHTML = q.imgs.length ? DQ.pic(q, k) : '<div class="textq"></div>';
    if (!q.imgs.length) q$('.textq').textContent = q.prompt || '';
    q$('.v-stage img')?.setAttribute('draggable', 'false');
    q$('.v-prompt').hidden = !q.imgs.length;
    [...q$('.v-imgs').children].forEach((b, n) => b.classList.toggle('active', n === k));
    zoom(1, 0, 0);
  }

  function panel() {
    const q = list[i], box = q$('.v-box');
    if (mode === 'browse') {
      box.innerHTML = `<button type="button" class="v-fold" aria-expanded="${revealed}">${revealed ? '收起答案 ▾' : '看答案 ▴'}</button>` +
        (revealed ? `<div class="v-ans">${DQ.answerHtml(q)}</div>` : '');
      q$('.v-fold').onclick = fold;
      return;
    }
    const r = res[i], last = i === list.length - 1;
    box.innerHTML = (r ? `<div class="v-ans" role="status"><p class="verdict ${r.ok ? 'ok' : 'bad'}">${r.ok ? '✓ 答對' : '✗ 答錯'}</p>${DQ.answerHtml(q)}</div>` : '') +
      `<form class="v-form"><input class="v-in${r ? (r.ok ? ' ok' : ' bad') : ''}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="輸入英文答案" aria-label="英文答案" lang="en"${r ? ' readonly' : ''}>
       <button type="submit" class="pri">${r ? (last ? '看結果' : '下一題 ›') : '送出'}</button></form>` +
      (r ? `<button type="button" class="v-override">${r.ok ? '改記為答錯' : '我其實答對了（改記為答對）'}</button>` : '');
    const input = q$('.v-in');
    if (r) input.value = r.val;
    q$('.v-form').onsubmit = e => {
      e.preventDefault();
      if (res[i]) return last ? result() : show(i + 1);
      const val = input.value.trim();
      mark(val, isCorrect(q, val));
    };
    q$('.v-override')?.addEventListener('click', () => mark(r.val, !r.ok));
    // 桌機自動聚焦；手機不自動跳鍵盤，免得蓋住圖片
    if (matchMedia('(pointer:fine)').matches) input.focus({ preventScroll: true });
  }

  function mark(val, ok) {
    res[i] = { val, ok };
    const question = list[i];
    DQ.setWrong(bank || DQ.bankFor(question), question, !ok);
    panel();
  }

  const fold = () => { revealed = !revealed; panel(); };

  // 測驗時不循環：第一題停住，最後一題再往下就看結果
  function step(d) {
    if (showingResult) return;
    if (mode === 'browse') return show(i + d);
    if (i + d < 0) return;
    if (i + d >= list.length) return result();
    show(i + d);
  }

  function result() {
    showingResult = true;
    document.activeElement?.blur();
    const { esc } = DQ;
    const done = res.filter(Boolean).length, ok = res.filter(r => r?.ok).length, left = list.length - done;
    const wrong = list.map((q, k) => [q, res[k], k]).filter(([, r]) => r && !r.ok);
    const sec = Math.round((Date.now() - t0) / 1000);
    const box = q$('.v-result');
    box.innerHTML = `<div class="card"><h3>測驗結果</h3>
      <p class="big">${ok}<small> / ${done} 題答對</small></p>
      <p class="stats">正確率 ${done ? Math.round(ok / done * 100) : 0}% · 答錯 ${done - ok} · 未作答 ${left} · 用時 ${Math.floor(sec / 60)} 分 ${sec % 60} 秒</p>
      ${wrong.length ? `<div class="wrongs">${wrong.map(([q, r, k]) => `<button type="button" data-k="${k}"><span>${bank ? '' : esc(DQ.bankName(DQ.bankFor(q))) + ' · '}第 ${q.no} 題</span> <s>${r.val ? esc(r.val) : '（空白）'}</s> → <b>${esc(q.answers[0])}</b></button>`).join('')}</div>` : ''}
      <div class="btns">${left ? '<button type="button" data-act="cont">繼續作答</button>' : ''}${wrong.length ? '<button type="button" data-act="again">錯題再做一次</button>' : ''}<button type="button" class="pri" data-act="close">關閉</button></div></div>`;
    box.hidden = false;
    const back = k => { box.hidden = true; showingResult = false; show(k); };
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { reviewing = true; back(+b.dataset.k); });
    box.querySelector('[data-act=cont]')?.addEventListener('click', () => { reviewing = false; back(list.findIndex((_, k) => !res[k])); });
    box.querySelector('[data-act=again]')?.addEventListener('click', () => quiz(bank, wrong.map(([q]) => q), onDone));
    box.querySelector('[data-act=close]').onclick = requestClose;
  }

  const midQuiz = () => mode === 'quiz' && !showingResult && res.some(Boolean);

  // 測驗中途關閉：答過題就先給結果
  function requestClose() {
    if (midQuiz()) return result();
    history.back();                              // 交給 popstate 收尾
  }

  function reset() {
    if (!root || root.hidden) return;
    root.hidden = true; mode = null;
    document.documentElement.classList.remove('lock');
    onDone?.();
  }

  addEventListener('popstate', () => {
    if (!root || root.hidden) return;
    if (midQuiz()) { history.pushState({ viewer: 1 }, ''); result(); }
    else reset();
  });

  addEventListener('keydown', e => {
    if (!root || root.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); return requestClose(); }
    if (e.target.matches('input') && !e.target.readOnly) return;
    if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === ' ' && mode === 'browse' && !e.target.matches('button')) { e.preventDefault(); fold(); }
  });

  // ---- 縮放與手勢 ----
  function zoom(ns, nx, ny) {
    s = Math.min(Math.max(ns, 1), 5);
    x = s === 1 ? 0 : nx; y = s === 1 ? 0 : ny;
    const p = root.querySelector('.v-stage .pic');
    q$('.v-minus').disabled = !p || s === 1;
    q$('.v-plus').disabled = !p || s === 5;
    q$('.v-fit').disabled = !p;
    q$('.v-fit').textContent = s === 1 ? 'PPT 視野' : Math.round(s * 100) + '%';
    if (!p) return;
    const mx = p.offsetWidth * (s - 1) / 2, my = p.offsetHeight * (s - 1) / 2;
    x = Math.min(Math.max(x, -mx), mx); y = Math.min(Math.max(y, -my), my);
    p.style.transform = `translate(${x}px,${y}px) scale(${s})`;
  }

  function gestures(stage) {
    const pts = new Map();
    let start = null, pinch = null, lastTap = 0;
    const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    stage.addEventListener('pointerdown', e => {
      stage.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) start = { x: e.clientX, y: e.clientY, ox: x, oy: y, multi: false };
      else if (pts.size === 2) { pinch = { d: dist(), s }; start.multi = true; }
    });
    stage.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && pinch) zoom(pinch.s * dist() / pinch.d, x, y);
      else if (pts.size === 1 && s > 1 && !start.multi) zoom(s, start.ox + e.clientX - start.x, start.oy + e.clientY - start.y);
    });
    const up = e => {
      if (!pts.delete(e.pointerId) || pts.size) return;
      pinch = null;
      if (e.type === 'pointercancel' || start.multi) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.abs(dx) + Math.abs(dy) < 8) {
        if (Date.now() - lastTap < 320) { zoom(s > 1 ? 1 : 2.5, 0, 0); lastTap = 0; }
        else lastTap = Date.now();
      } else if (s === 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', e => { e.preventDefault(); zoom(s * Math.exp(-e.deltaY / 300), x, y); }, { passive: false });
  }

  return { browse, quiz, reset, isCorrect };
})();
