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

  // 每題補上題號（依檔案內順序）
  BANKS.forEach(b => b.questions.forEach((q, i) => { q.no = i + 1; q.imgs = [].concat(q.img || []); }));

  const wrongSet = bank => new Set(store.get('wrong:' + bank.id, []));
  const setWrong = (bank, q, isWrong) => {
    const s = wrongSet(bank);
    isWrong ? s.add(q.id) : s.delete(q.id);
    store.set('wrong:' + bank.id, [...s]);
  };
  const cats = bank => [...new Set(bank.questions.map(q => q.cat))];

  // 一張圖＋箭頭
  const pic = (q, k = 0) => {
    const m = k === 0 ? q.marker : null;
    return `<span class="pic"><img src="${esc(q.imgs[k])}" alt="第 ${q.no} 題圖片" loading="lazy">` +
      (m ? `<span class="mark" style="left:${+m.x}%;top:${+m.y}%;transform:rotate(${+m.from || 0}deg)" aria-hidden="true"><svg viewBox="0 0 48 20"><path d="M0 10 L18 1 V6.5 H48 V13.5 H18 V19 Z"/></svg></span>` : '') + '</span>';
  };
  const answerHtml = q => `<p class="ans">${esc(q.answers[0])}</p>` +
    (q.answers.length > 1 ? `<p class="alt">也接受：${q.answers.slice(1).map(esc).join('、')}</p>` : '') +
    (q.note ? `<p class="note">${esc(q.note)}</p>` : '');

  window.DQ = { $, $$, esc, pic, answerHtml, setWrong };

  const sampleBanner = '<p class="sample-banner"><b>範例題</b>目前是示範用的題目與手繪示意圖，不代表任何考試範圍。</p>';

  function home() {
    document.title = '牙醫系複習題庫';
    app.innerHTML = `<header class="top"><h1>牙醫系複習題庫</h1><p class="sub">看圖認構造 · 自訂測驗 · 錯題本</p></header>
      <main class="home">${BANKS.some(b => b.sample) ? sampleBanner : ''}<div class="banks">${BANKS.map(b => {
        const w = wrongSet(b).size;
        return `<a class="bank" href="#/${encodeURIComponent(b.id)}"><h2>${esc(b.title)}${b.sample ? '<span class="tag">範例</span>' : ''}</h2>
          <p>${cats(b).map(esc).join('、')} · ${b.questions.length} 題</p>${w ? `<p class="wrong-n">錯題本 ${w} 題</p>` : ''}</a>`;
      }).join('')}</div></main>
      <footer>作答紀錄只存在這台裝置的瀏覽器裡</footer>`;
  }

  function bankPage(bank) {
    document.title = bank.title + '｜牙醫系複習題庫';
    let filter = '全部', term = '', onlyWrong = false, showAll = false;
    app.innerHTML = `<header class="top bankhead">
        <a class="back" href="#/">← 牙醫系複習題庫</a>
        <h1>${esc(bank.title)}</h1>
        <p class="sub">題庫更新時間 ${esc(bank.updated || '—')}</p>
        <nav>
          ${['全部', ...cats(bank)].map(c => `<button type="button" data-cat="${esc(c)}"${c === '全部' ? ' class="active"' : ''}>${esc(c)}</button>`).join('')}
          <input id="search" type="search" placeholder="搜尋答案或題目" aria-label="搜尋答案或題目">
          <button type="button" id="toggle">顯示全部答案</button>
          <button type="button" id="immerse">沉浸模式</button>
          <button type="button" id="custom" class="pri">自訂測驗</button>
          <button type="button" id="onlyWrong"></button>
        </nav>
        <p id="count" aria-live="polite"></p>
      </header>
      ${bank.sample ? `<div class="wrap">${sampleBanner}</div>` : ''}
      <main class="cards">${bank.questions.map(q => `<article data-id="${esc(q.id)}">
        <h2>${q.no} · ${esc(q.cat)}${bank.sample ? '<span class="tag">範例</span>' : ''}</h2>
        <p class="prompt">${esc(q.prompt || '')}</p>
        ${q.imgs.map((_, k) => `<button type="button" class="picbtn" data-k="${k}" aria-label="放大圖片">${pic(q, k)}</button>`).join('')}
        <details><summary>答案</summary>${answerHtml(q)}</details>
      </article>`).join('')}</main>`;

    const cards = $$('article');
    const byId = new Map(bank.questions.map(q => [q.id, q]));
    const visible = () => cards.filter(c => !c.hidden).map(c => byId.get(c.dataset.id));
    const refresh = () => {
      const w = wrongSet(bank);
      cards.forEach(c => {
        const q = byId.get(c.dataset.id);
        const text = [q.no, q.cat, q.prompt, ...q.answers, q.note].join(' ').toLowerCase();
        c.hidden = !((filter === '全部' || q.cat === filter) && text.includes(term) && (!onlyWrong || w.has(q.id)));
        c.classList.toggle('is-wrong', w.has(q.id));
      });
      const n = visible().length;
      $('#count').textContent = `顯示 ${n} 題` + (n ? '' : onlyWrong && !w.size ? '（錯題本是空的）' : '（沒有符合的題目）');
      $('#onlyWrong').textContent = `只看錯題（${w.size}）`;
      $('#onlyWrong').classList.toggle('active', onlyWrong);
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
    $('#immerse').onclick = () => Viewer.browse(visible(), 0, refresh);
    $$('.picbtn').forEach(b => b.onclick = () => {
      const list = visible(), q = byId.get(b.closest('article').dataset.id);
      Viewer.browse(list, list.indexOf(q), refresh, +b.dataset.k);
    });
    $('#custom').onclick = () => quizDialog(bank, refresh);
    refresh();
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
      if (el.shuffle.checked) {
        list = [...list];
        for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
      }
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
    const bank = BANKS.find(b => b.id === id);
    bank ? bankPage(bank) : home();
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  addEventListener('DOMContentLoaded', route);
})();
