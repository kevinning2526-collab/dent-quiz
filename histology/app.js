/* 首頁、題庫頁、自訂測驗設定。圖片全螢幕與作答畫面在 viewer.js */
(() => {
  const app = document.getElementById('app');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- 紀錄只存在使用者自己的瀏覽器 ----
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('dq:' + k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('dq:' + k, JSON.stringify(v)); } catch (e) {} },
  };

  const questionBanks = new WeakMap();
  BANKS.forEach(bank => bank.questions.forEach((q, i) => {
    q.no = i + 1;
    q.imgs = [].concat(q.img || []);
    questionBanks.set(q, bank);
  }));
  const bankFor = q => questionBanks.get(q);
  const bankName = bank => bank.title.split('｜').at(-1);

  function wrongHistory(bank) {
    const saved = store.get('wrong:' + bank.id, []);
    return new Map(Array.isArray(saved) ? saved.map(id => [id, 'review']) : Object.entries(saved));
  }
  const wrongSet = bank => new Set([...wrongHistory(bank)].filter(([, status]) => status !== 'mastered').map(([id]) => id));
  const recordResult = (bank, q, updated) => {
    const history = wrongHistory(bank);
    if (history.get(q.id) === updated || (updated === 'mastered' && !history.has(q.id))) return;
    history.set(q.id, updated);
    store.set('wrong:' + bank.id, Object.fromEntries(history));
  };
  const setWrong = (bank, q, isWrong) => recordResult(bank, q, isWrong ? 'review' : 'mastered');
  const cats = bank => [...new Set(bank.questions.map(q => q.cat))];

  // 一張圖與定位標記
  const pic = (q, k = 0, number = q.no) => {
    const m = k === 0 ? q.marker : null;
    let marker = '';
    if (m?.outline) {
      const points = esc(m.outline);
      marker = `<svg class="mark-outline" data-color="${esc(m.color)}"${m.compact ? ' data-compact="true"' : ''} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon class="outline-halo" points="${points}"/><polygon points="${points}"/></svg>`;
    }
    if (m?.guide) {
      const drawPath = line => {
        const attrs = line.dashed ? ' data-dashed="true"' : '';
        const d = esc(line.d);
        return `<path class="outline-halo"${attrs} d="${d}"/><path${attrs} d="${d}"/>`;
      };
      marker += `<svg class="mark-outline mark-guide" data-color="${esc(m.color)}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${m.guide.map(drawPath).join('')}</svg>`;
    }
    if (m?.x != null) {
      const pointer = m.region ? 'M0 10 L18 1 V5 H48 V15 H18 V19 Z' : 'M0 10 L18 1 V6.5 H48 V13.5 H18 V19 Z';
      const cls = m.region ? 'mark mark-region' : 'mark';
      const offset = m.region ? 'translateY(-50%) ' : '';
      marker += `<span class="${cls}" style="left:${+m.x}%;top:${+m.y}%;transform:${offset}rotate(${+m.from || 0}deg)" aria-hidden="true"><svg viewBox="0 0 48 20"><path d="${pointer}"/></svg></span>`;
    }
    if (m?.pointers) {
      marker += m.pointers.map(({x, y, from}) =>
        `<span class="mark mark-fine" data-color="${esc(m.color || 'yellow')}" style="left:${+x}%;top:${+y}%;transform:translateY(-50%) rotate(${+from || 0}deg)" aria-hidden="true"><svg viewBox="0 0 48 20"><path d="M0 10 L16 2 V7.5 H48 V12.5 H16 V18 Z"/></svg></span>`
      ).join('');
    }
    if (m?.label) {
      const corners = 'M8 3H3V8 M18 3H23V8 M23 18V23H18 M8 23H3V18';
      marker += `<svg class="mark-label" style="left:${+m.label[0]}%;top:${+m.label[1]}%" viewBox="0 0 26 26" aria-hidden="true"><path class="target-halo" d="${corners}"/><path d="${corners}"/></svg>`;
    }
    return `<span class="pic"><img src="${esc(q.imgs[k])}" alt="第 ${number} 題圖片" loading="lazy">${marker}</span>`;
  };
  const answerHtml = q => `<p class="ans">${esc(q.answers[0])}</p>` +
    (q.answerGroups ? q.answerGroups.map((group, i) => group.length > 1
      ? `<p class="alt">第 ${i + 1} 項也接受：${group.slice(1).map(esc).join('、')}</p>` : '').join('')
      : q.answers.length > 1 ? `<p class="alt">也接受：${q.answers.slice(1).map(esc).join('、')}</p>` : '') +
    (q.note ? `<p class="note">${esc(q.note)}</p>` : '') +
    (q.source?.card ? `<p class="source">${esc(q.source.name)} · 本系統第 ${esc(q.source.card)} 張</p>` :
      q.source ? `<p class="source">老師教材 · ${esc(q.source.name)} 第 ${esc(q.source.page)} 頁</p>` : '');

  window.DQ = { $, $$, esc, pic, answerHtml, setWrong, recordResult, bankFor, bankName };

  const sampleBanner = '<p class="sample-banner"><b>範例題</b>目前是示範用的題目與手繪示意圖，不代表任何考試範圍。</p>';

  function home() {
    document.title = '組織學三考複習題庫';
    const totalQuestions = BANKS.reduce((total, bank) => total + bank.questions.length, 0);
    app.innerHTML = `<header class="home-mast"><div class="wrap">
      <span class="home-brand">牙醫系組織學</span><span>${totalQuestions} 題 · ${BANKS.length} 個單元</span>
    </div></header>
    <main class="home">
      <section class="homehead" aria-labelledby="home-title">
      <div class="home-intro"><h1 id="home-title">組織學三考<br>複習題庫</h1><p class="sub">看玻片辨認構造，練習用英文作答。</p>
      <div class="home-actions"><button type="button" id="randomQuiz" class="pri">英文作答 · 隨機測驗</button>
      <a class="mock-link" href="#/mock">全範圍模擬考</a>
      <a class="review-link" href="#/wrong">錯題庫</a>
      <button type="button" id="clearWrong" aria-describedby="wrongSummary">清空全部錯題</button></div>
      <p id="wrongSummary" class="wrong-summary" role="status"></p></div>
      <figure class="home-slide"><img src="images/female/ppt-10-0.jpg" alt="卵巢切片中的初級卵泡" fetchpriority="high"><figcaption>卵巢切片 · 初級卵泡</figcaption></figure>
      </section>
      <section class="home-banks" aria-labelledby="banks-title">
        <h2 id="banks-title">分單元複習</h2>
        ${BANKS.some(b => b.sample) ? sampleBanner : ''}<div class="banks">${BANKS.map(b => {
        const image = b.questions[0]?.imgs[0];
        return `<a class="bank" href="#/${encodeURIComponent(b.id)}">
          ${image ? `<img class="bank-thumb" src="${esc(image)}" alt="" loading="lazy">` : ''}
          <div class="bank-copy"><h3>${esc(bankName(b))}${b.sample ? '<span class="tag">範例</span>' : ''}</h3>
          <p class="bank-count">${b.questions.length} 題</p><p class="bank-cats">${cats(b).map(esc).join('、')}</p><p class="wrong-n" hidden></p></div>
          <span class="bank-arrow" aria-hidden="true">↗</span></a>`;
      }).join('')}</div></section></main>
      <footer>作答紀錄只存在這台裝置的瀏覽器裡</footer>`;
    const badges = $$('.bank .wrong-n');
    const summary = $('#wrongSummary'), clear = $('#clearWrong');
    const refreshWrongSummary = () => {
      let total = 0, mastered = 0;
      BANKS.forEach((bank, index) => {
        const history = wrongHistory(bank);
        const count = [...history.values()].filter(status => status !== 'mastered').length;
        badges[index].hidden = count === 0;
        badges[index].textContent = `錯題本 ${count} 題`;
        total += history.size;
        mastered += history.size - count;
      });
      summary.textContent = `錯題本共 ${total} 題` + (mastered ? ` · 待複習 ${total - mastered} 題 · 已學會 ${mastered} 題` : '');
      clear.disabled = total === 0;
      return total;
    };
    clear.onclick = () => {
      const total = refreshWrongSummary();
      if (!total || !confirm(`確定要清空這個瀏覽器上四個單元的 ${total} 筆錯題紀錄嗎？待複習和已學會的題目都會移除。`)) return;
      BANKS.forEach(bank => store.set('wrong:' + bank.id, []));
      const remaining = refreshWrongSummary();
      summary.textContent = remaining ? `仍有 ${remaining} 筆錯題未清除` : '已清空全部錯題';
    };
    refreshWrongSummary();
    $('#randomQuiz').onclick = () => randomQuizDialog(refreshWrongSummary);
  }

  function wrongPage() {
    document.title = '錯題庫｜組織學三考複習題庫';
    let filter = 'all';
    app.innerHTML = `<header class="top"><a class="back" href="#/">← 組織學三考複習題庫</a>
      <h1>錯題庫</h1>
      <div class="bank-tools">
        <button type="button" data-review-filter="all"></button>
        <button type="button" data-review-filter="review"></button>
        <button type="button" data-review-filter="unanswered"></button>
        <button type="button" data-review-filter="mastered"></button>
        <button type="button" class="pri" id="retryWrong">重練待複習</button>
      </div></header>
      <p class="wrap review-empty" hidden></p>
      <main class="cards" id="wrongCards"></main>`;
    const filters = $$('[data-review-filter]');
    const retry = $('#retryWrong');
    const empty = $('.review-empty');
    const cards = $('#wrongCards');

    function refresh() {
      const entries = BANKS.flatMap(bank => {
        const history = wrongHistory(bank);
        return bank.questions.filter(q => history.has(q.id)).map(q => ({ q, status: history.get(q.id) }));
      });
      const pending = entries.filter(entry => entry.status !== 'mastered');
      const unanswered = pending.filter(entry => entry.status === 'unanswered');
      const learned = entries.filter(entry => entry.status === 'mastered');
      const views = {
        all: ['全部', [...pending, ...learned]],
        review: ['待複習', pending],
        unanswered: ['未作答', unanswered],
        mastered: ['已學會', learned],
      };
      const [, shown] = views[filter];
      filters.forEach(button => {
        const key = button.dataset.reviewFilter;
        const active = filter === key;
        const [label, questions] = views[key];
        button.textContent = `${label}（${questions.length}）`;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      retry.disabled = !pending.length;
      retry.onclick = () => Viewer.quiz(null, randomOrder(pending.map(entry => entry.q)), refresh);
      empty.hidden = !!shown.length;
      empty.textContent = !entries.length ? '測驗答錯的題目會出現在這裡。'
        : `目前沒有${views[filter][0]}的題目。`;
      cards.innerHTML = shown.map(({ q, status }, index) => `<article data-id="${esc(q.id)}" data-review-status="${status}" class="${status === 'mastered' ? 'is-mastered' : 'is-wrong'}">
        <h2><span class="qid">${q.no}</span> ${esc(bankName(bankFor(q)))} <span class="review-status">${views[status][0]}</span></h2>
        <p class="prompt">${esc(q.prompt || '')}</p>
        ${q.imgs.map((_, k) => `<button type="button" class="picbtn" data-k="${k}" data-entry="${index}" aria-label="放大圖片">${pic(q, k)}</button>`).join('')}
        <details><summary>答案</summary>${answerHtml(q)}</details>
        <button type="button" class="review-retry" data-entry="${index}">重做此題</button>
      </article>`).join('');
      cards.onclick = event => {
        const button = event.target.closest('[data-entry]');
        if (!button) return;
        const index = Number(button.dataset.entry);
        if (button.hasAttribute('data-k')) Viewer.browse(shown.map(entry => entry.q), index, null, Number(button.dataset.k));
        else Viewer.quiz(null, [shown[index].q], refresh);
      };
    }

    filters.forEach(button => button.onclick = () => { filter = button.dataset.reviewFilter; refresh(); });
    refresh();
  }

  function bankPage(bank) {
    document.title = bank.title + '｜組織學三考複習題庫';
    let filter = '全部', term = '', onlyWrong = false, onlyReported = false, showAll = false;
    const reports = ReportBook.create(bank);
    const ankiCount = bank.questions.filter(q => q.source?.card).length;
    const sourceSummary = ankiCount ? [
      bank.questions.length > ankiCount && `講義 ${bank.questions.length - ankiCount} 題`,
      `Anki ${ankiCount} 題`,
    ].filter(Boolean).join(' · ') : '依老師投影片標示';
    app.innerHTML = `<header class="top bankhead">
        <a class="back" href="#/">← 牙醫系複習題庫</a>
        <h1>${esc(bank.title)}</h1>
        <p class="sub">${bank.questions.length} 題 · ${sourceSummary}</p>
        <nav class="categories" aria-label="部位分類">
          ${['全部', ...cats(bank)].map(c => `<button type="button" data-cat="${esc(c)}"${c === '全部' ? ' class="active"' : ''}>${esc(c)}</button>`).join('')}
        </nav>
        <div class="bank-tools">
          <input id="search" type="search" placeholder="搜尋答案或題目" aria-label="搜尋答案或題目">
          <button type="button" id="toggle">顯示全部答案</button>
          <button type="button" id="immerse">沉浸模式</button>
          <button type="button" id="custom" class="pri">英文作答 · 自訂測驗</button>
          <button type="button" id="onlyWrong"></button>
          <button type="button" id="onlyReported"></button>
          <button type="button" id="reportGeneral">回報問題</button>
        </div>
        <p id="count" aria-live="polite"></p>
      </header>
      ${bank.sample ? `<div class="wrap">${sampleBanner}</div>` : ''}
      <main class="cards">${bank.questions.map(q => `<article data-id="${esc(q.id)}">
        <h2><span class="qid">${q.no}</span> ${esc(q.cat)}${bank.sample ? '<span class="tag">範例</span>' : ''}</h2>
        <p class="prompt">${esc(q.prompt || '')}</p>
        ${q.imgs.map((_, k) => `<button type="button" class="picbtn" data-k="${k}" aria-label="放大圖片">${pic(q, k)}</button>`).join('')}
        <details><summary>答案</summary>${answerHtml(q)}</details>
        <footer class="item-footer"><button type="button" class="item-report">回報此題</button><span class="report-n"></span></footer>
      </article>`).join('')}</main>`;

    const cards = $$('article');
    const byId = new Map(bank.questions.map(q => [q.id, q]));
    const visible = () => cards.filter(c => !c.hidden).map(c => byId.get(c.dataset.id));
    const refresh = () => {
      const w = wrongSet(bank);
      cards.forEach(c => {
        const q = byId.get(c.dataset.id);
        const text = [q.no, q.cat, q.prompt, ...q.answers, ...(q.answerGroups?.flat() ?? []), q.note].join(' ').toLowerCase();
        c.hidden = !((filter === '全部' || q.cat === filter) && text.includes(term) && (!onlyWrong || w.has(q.id)) && (!onlyReported || reports.count(q.id)));
        c.classList.toggle('is-wrong', w.has(q.id));
        const reportsForQuestion = reports.count(q.id);
        c.querySelector('.report-n').textContent = reportsForQuestion ? `${reportsForQuestion} 筆本機舊回報` : '';
      });
      const n = visible().length;
      $('#count').textContent = `顯示 ${n} 題` + (n ? '' : onlyWrong && !w.size ? '（錯題本是空的）' : '（沒有符合的題目）');
      $('#onlyWrong').textContent = `只看錯題（${w.size}）`;
      $('#onlyWrong').classList.toggle('active', onlyWrong);
      $('#onlyReported').textContent = `本機舊回報（${reports.reportedCount()}）`;
      $('#onlyReported').classList.toggle('active', onlyReported);
      $('#immerse').disabled = !n;
    };
    $$('[data-cat]').forEach(b => b.onclick = () => {
      filter = b.dataset.cat;
      $$('[data-cat]').forEach(x => x.classList.toggle('active', x === b));
      refresh();
    });
    $('#search').oninput = e => { term = e.target.value.trim().toLowerCase(); refresh(); };
    $('#toggle').onclick = e => {
      showAll = !showAll;
      $$('details').forEach(d => d.open = showAll);
      e.target.textContent = showAll ? '隱藏全部答案' : '顯示全部答案';
    };
    $('#onlyWrong').onclick = () => { onlyWrong = !onlyWrong; refresh(); };
    $('#onlyReported').onclick = () => { onlyReported = !onlyReported; refresh(); };
    $('#reportGeneral').onclick = () => reports.open(null, refresh);
    $$('.item-report').forEach(button => button.onclick = () => reports.open(byId.get(button.closest('article').dataset.id), refresh));
    $('#immerse').onclick = () => Viewer.browse(visible(), 0, refresh);
    $$('.picbtn').forEach(b => b.onclick = () => {
      const list = visible(), q = byId.get(b.closest('article').dataset.id);
      Viewer.browse(list, list.indexOf(q), refresh, +b.dataset.k);
    });
    $('#custom').onclick = () => quizDialog(bank, refresh);
    refresh();
  }

  function randomOrder(questions) {
    const list = [...questions];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function randomQuizDialog(done) {
    const saved = store.get('randomQuiz', {});
    const d = document.createElement('dialog');
    d.className = 'setup';
    d.innerHTML = `<form novalidate>
      <h3>英文作答 · 隨機測驗</h3>
      <fieldset><legend>單元（可複選）</legend>${BANKS.map(b =>
        `<label class="chip"><input type="checkbox" name="unit" value="${esc(b.id)}"> ${esc(bankName(b))} <small>${b.questions.length}</small></label>`
      ).join('')}</fieldset>
      <label>抽題數<input name="amount" inputmode="numeric" autocomplete="off" aria-describedby="randomQuizStatus"></label>
      <div class="row"><span class="msg" id="randomQuizStatus" aria-live="polite"></span><button type="button" value="cancel">取消</button><button type="submit" class="pri">開始作答</button></div>
    </form>`;
    document.body.append(d);
    const form = $('form', d), units = $$('input[name=unit]', d), amount = form.elements.amount;
    const status = $('.msg', d), start = $('button[type=submit]', d);
    units.forEach(box => { box.checked = !saved.units || saved.units.includes(box.value); });
    const selected = () => units.filter(box => box.checked).map(box => box.value);
    const pool = () => BANKS.filter(bank => selected().includes(bank.id)).flatMap(bank => bank.questions);
    amount.value = String(Math.min(saved.amount || 10, Math.max(pool().length, 1)));
    const count = () => {
      const value = amount.value.normalize('NFKC').trim();
      return /^\d+$/.test(value) ? Number(value) : 0;
    };
    const update = () => {
      const available = pool().length;
      const valid = count() > 0 && count() <= available;
      status.textContent = available ? `可抽 1–${available} 題，不重複` : '請至少選擇一個單元';
      status.classList.toggle('err', !valid);
      amount.setAttribute('aria-invalid', String(!valid));
      start.disabled = !valid;
    };
    form.oninput = update;
    $('button[value=cancel]', d).onclick = () => d.close();
    d.onclose = () => d.remove();
    form.onsubmit = event => {
      event.preventDefault();
      const available = pool(), size = count();
      if (size <= 0 || size > available.length) return update();
      store.set('randomQuiz', {units: selected(), amount: size});
      d.close();
      Viewer.quiz(null, randomOrder(available).slice(0, size), done);
    };
    update();
    d.showModal();
  }

  // ---- 自訂測驗設定 ----
  function quizDialog(bank, done) {
    const max = bank.questions.length;
    const saved = store.get('setup:' + bank.id, {});
    const d = document.createElement('dialog');
    d.className = 'setup';
    d.innerHTML = `<form novalidate>
      <h3>自訂測驗</h3>
      <div class="range"><label>起始題號<input name="a" inputmode="numeric" autocomplete="off" placeholder="1"></label>
      <label>結束題號<input name="b" inputmode="numeric" autocomplete="off" placeholder="${max}"></label></div>
      <fieldset><legend>分類（不勾＝全部）</legend>${cats(bank).map(c => `<label class="chip"><input type="checkbox" name="cat" value="${esc(c)}">${esc(c)} <small></small></label>`).join('')}</fieldset>
      <label class="check"><input type="checkbox" name="shuffle">隨機出題順序</label>
      <label class="check"><input type="checkbox" name="wrong">只考錯題本裡的題目（${wrongSet(bank).size}）</label>
      <div class="row"><span class="msg" aria-live="polite"></span><button type="button" value="cancel">取消</button><button type="submit" class="pri">開始</button></div>
    </form>`;
    document.body.append(d);
    const f = $('form', d), el = f.elements, msg = $('.msg', d), boxes = $$('input[name=cat]', d);
    el.a.value = saved.a || ''; el.b.value = saved.b || '';
    el.shuffle.checked = !!saved.shuffle;
    boxes.forEach(x => x.checked = (saved.cats || []).includes(x.value));

    const pick = () => {
      // 注音輸入法常打出全形數字，先轉半形
      const num = v => v.normalize('NFKC').trim();
      const va = num(el.a.value), vb = num(el.b.value);
      if ([va, vb].some(v => v && !(/^\d+$/.test(v) && +v >= 1 && +v <= max))) return `題號要在 1–${max} 之間`;
      const a = va ? +va : 1, b = vb ? +vb : max;
      if (a > b) return '起始題號不能大於結束題號';
      const w = wrongSet(bank);
      const pool = bank.questions.filter(q => q.no >= a && q.no <= b && (!el.wrong.checked || w.has(q.id)));
      boxes.forEach(x => x.nextElementSibling.textContent = pool.filter(q => q.cat === x.value).length);
      const on = boxes.filter(x => x.checked).map(x => x.value);
      const list = pool.filter(q => !on.length || on.includes(q.cat));
      return list.length ? list : '這個條件沒有題目';
    };
    const update = () => {
      const p = pick(), bad = typeof p === 'string';
      msg.textContent = bad ? p : `共 ${p.length} 題`;
      msg.classList.toggle('err', bad);
    };
    f.oninput = f.onchange = update;
    const close = () => d.close();
    $('button[value=cancel]', d).onclick = close;
    d.onclose = () => d.remove();
    f.onsubmit = e => {
      e.preventDefault();
      let list = pick();
      if (typeof list === 'string') return update();
      store.set('setup:' + bank.id, { a: el.a.value, b: el.b.value, shuffle: el.shuffle.checked, cats: boxes.filter(x => x.checked).map(x => x.value) });
      if (el.shuffle.checked) list = randomOrder(list);
      d.close();
      Viewer.quiz(bank, list, done);
    };
    update();
    d.showModal();
  }

  // ---- 網址：#/ 首頁、#/題庫id ----
  let current = null;
  function route() {
    const id = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    if (id === current) return;               // 全螢幕畫面的「返回」不用重畫頁面
    current = id;
    $$('dialog.setup').forEach(d => d.remove());
    Viewer.reset();
    MockExams.reset();
    const bank = BANKS.find(b => b.id === id);
    if (id === 'mock' || /^mock\/(?:[1-9]|10)$/.test(id)) MockExams.open(app, id);
    else if (id === 'wrong') wrongPage();
    else if (bank) bankPage(bank);
    else home();
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  addEventListener('DOMContentLoaded', route);
})();
