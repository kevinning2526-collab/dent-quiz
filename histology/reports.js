
window.ReportBook = (() => {
  const sharedForm = {
    url: 'https://docs.google.com/forms/d/e/1FAIpQLSeBKloaBkrSE4zbJoi7mJETpNcTRxvhgbe6VnzvXeYufVnY-g/viewform?usp=pp_url',
    unitField: 'entry.1215735229',
    questionField: 'entry.445332744',
  };

  function sharedReportUrl(config, bank, question) {
    const url = new URL(config.url);
    url.searchParams.set(config.unitField, DQ.bankName(bank));
    url.searchParams.set(config.questionField, question ? String(question.no) : '整個單元');
    return url;
  }

  function openShared(config, bank, question, openPrevious) {
    const url = sharedReportUrl(config, bank, question);
    const embedded = new URL(url);
    embedded.searchParams.set('embedded', 'true');
    const dialog = document.createElement('dialog');
    dialog.className = 'shared-report';
    dialog.setAttribute('aria-labelledby', 'shared-report-title');
    dialog.innerHTML = `<header>
      <h3 id="shared-report-title"></h3>
      <button type="button">關閉</button>
      </header>
      <iframe title="題庫問題回報表"></iframe>
      <footer><a target="_blank" rel="noopener">在新分頁開啟回報表</a>
      ${openPrevious ? '<button type="button" class="report-previous">查看此裝置的舊回報</button>' : ''}</footer>`;
    const unit = DQ.bankName(bank);
    dialog.querySelector('h3').textContent = question ? `${unit}第 ${question.no} 題回報` : `${unit} · 回報題庫問題`;
    dialog.querySelector('iframe').src = embedded.href;
    dialog.querySelector('a').href = url.href;
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.querySelector('.report-previous')?.addEventListener('click', () => {
      dialog.close();
      openPrevious();
    });
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  }

  function create(bank) {
    const key = 'dq:reports:' + bank.id;
    let items = [];
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(saved)) items = saved;
    } catch {}
    const count = id => items.filter(item => item.question === id).length;
    const reportedCount = () => new Set(items.map(item => item.question).filter(Boolean)).size;

    function open(question, onChange) {
      const previous = count(question?.id ?? null) ? () => openLocal(question, onChange) : null;
      openShared(sharedForm, bank, question, previous);
    }

    function openLocal(question, onChange) {
      const dialog = document.createElement('dialog');
      dialog.className = 'setup report-dialog';
      dialog.innerHTML = `<form>
        <h3></h3>
        <p class="sub">這些是先前存在此瀏覽器的回報。</p>
        <div class="report-history"></div>
        <div class="row"><span class="msg" role="status"></span><button type="button" class="cancel">關閉</button></div>
      </form>`;
      document.body.append(dialog);
      const history = dialog.querySelector('.report-history');
      const msg = dialog.querySelector('.msg');
      const id = question?.id ?? null;
      dialog.querySelector('h3').textContent = question ? '第 ' + question.no + ' 題舊回報' : '題庫舊回報';
      const render = () => {
        history.replaceChildren();
        for (const item of items.filter(entry => entry.question === id)) {
          const row = document.createElement('div');
          const text = document.createElement('p');
          text.textContent = item.type + ' · ' + item.text;
          const remove = document.createElement('button');
          remove.type = 'button';
          remove.textContent = '刪除';
          remove.onclick = () => save(items.filter(entry => entry.id !== item.id));
          row.append(text, remove);
          history.append(row);
        }
        history.hidden = !history.childElementCount;
      };
      const save = next => {
        try { localStorage.setItem(key, JSON.stringify(next)); }
        catch { msg.textContent = '瀏覽器無法儲存，請允許本機儲存後再試。'; return false; }
        items = next;
        render();
        onChange();
        return true;
      };
      dialog.querySelector('.cancel').onclick = () => dialog.close();
      dialog.onclose = () => dialog.remove();
      render();
      dialog.showModal();
    }
    return {count, reportedCount, open};
  }
  return {create};
})();
