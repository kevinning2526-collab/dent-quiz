
window.ReportBook = (() => {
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
      const dialog = document.createElement('dialog');
      dialog.className = 'setup report-dialog';
      dialog.innerHTML = `<form>
        <h3></h3>
        <p class="sub">回報存在這個瀏覽器，可在複習時查看。</p>
        <label>問題類型 <select name="type"><option>答案有誤</option><option value="箭頭位置">圖片標示位置</option><option>圖片或網頁異常</option><option>其他建議</option></select></label>
        <label>問題說明 <textarea name="text" rows="4" maxlength="600" required></textarea></label>
        <div class="report-history"></div>
        <div class="row"><span class="msg" role="status"></span><button type="button" class="cancel">關閉</button><button type="submit" class="pri">儲存回報</button></div>
      </form>`;
      document.body.append(dialog);
      const form = dialog.querySelector('form');
      const history = dialog.querySelector('.report-history');
      const msg = dialog.querySelector('.msg');
      const id = question?.id ?? null;
      dialog.querySelector('h3').textContent = question ? '回報第 ' + question.no + ' 題' : '回報題庫問題';
      if (!question) form.elements.type.value = '其他建議';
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
      form.onsubmit = event => {
        event.preventDefault();
        const text = form.elements.text.value.trim();
        if (!text) { msg.textContent = '請輸入問題說明。'; return; }
        const item = {id: globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2),
          question:id, type:form.elements.type.value, text};
        if (save([...items, item])) {
          form.elements.text.value = '';
          msg.textContent = '已儲存';
        }
      };
      render();
      dialog.showModal();
    }
    return {count, reportedCount, open};
  }
  return {create};
})();
