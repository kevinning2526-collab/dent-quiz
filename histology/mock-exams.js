window.MockExams = (() => {
  const minutes = 13;
  const pointsPerQuestion = 4;
  const fallback = new Map();
  let dispose = () => {};

  function readAttempt(number, size) {
    let attempt;
    try {
      attempt = JSON.parse(sessionStorage.getItem('dq:mock:v1:' + number));
    } catch {}
    attempt ??= fallback.get(number);
    return attempt?.answers?.length === size ? attempt : null;
  }

  function saveAttempt(number, attempt) {
    fallback.set(number, attempt);
    try {
      sessionStorage.setItem('dq:mock:v1:' + number, JSON.stringify(attempt));
    } catch {}
  }

  function reset() {
    dispose();
    dispose = () => {};
  }

  function open(app, route) {
    const number = Number(route.split('/')[1]);
    if (!number) return showIndex(app);
    const byId = new Map(BANKS.flatMap(bank => bank.questions.map(q => [q.id, q])));
    const questions = MOCK_EXAM_QUESTIONS[number - 1].map(id => byId.get(id));
    const title = `全範圍模擬考第 ${number} 份`;
    const header = `<header class="top"><a class="back" href="#/mock">← 全範圍模擬考</a>
      <h1>${title}</h1><p class="sub">${questions.length} 題 · ${minutes} 分鐘 · 英文作答</p></header>`;
    document.title = title + '｜組織學三考複習題庫';

    let attempt = readAttempt(number, questions.length);

    function start(answers) {
      attempt = { deadline: Date.now() + minutes * 60_000, answers, submitted: null };
      saveAttempt(number, attempt);
      showQuestions();
      app.querySelector('.mock-question h2').focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }

    function showQuestions() {
      const { esc, pic, answerHtml } = DQ;
      const submitted = attempt.submitted !== null;
      const correct = submitted ? questions.map((question, index) => Viewer.isCorrect(question, attempt.answers[index])) : [];
      const answered = attempt.answers.filter(answer => answer.trim()).length;
      const score = correct.filter(Boolean).length;
      const status = submitted
        ? `<section class="mock-result" aria-labelledby="mock-result-title">
            <h2 id="mock-result-title" tabindex="-1">${attempt.submitted === 'timeout' ? '時間到，已自動交卷' : '已交卷'}</h2>
            <p class="mock-score">${score * pointsPerQuestion} 分 <small>／ ${questions.length * pointsPerQuestion} 分</small></p>
            <p>答對 ${score} 題 · 答錯 ${answered - score} 題 · 未作答 ${questions.length - answered} 題</p>
            <button type="button" id="mock-retry" class="pri">再做一遍</button>
            <a class="review-link" href="#/wrong">查看錯題庫</a>
          </section>`
        : `<div class="mock-controls"><span id="mock-progress">已作答 ${answered} / ${questions.length}</span>
            <span class="mock-clock" id="mock-clock" role="timer" aria-label="剩餘時間"></span>
            <button type="button" class="pri" id="mock-submit">交卷並評分</button></div>`;

      app.innerHTML = header + `<main class="mock-paper">${status}
        <div class="mock-questions">${questions.map((q, index) => {
          const num = index + 1;
          const value = attempt.answers[index];
          const verdict = correct[index] ? '答對' : value.trim() ? '答錯' : '未作答';
          return `<article class="mock-question" data-number="${num}">
            <h2 tabindex="-1">第 ${num} 題</h2>
            <p class="prompt" id="mock-prompt-${num}">${esc(q.prompt)}</p>
            <div class="mock-pics">${q.imgs.map((_, k) => `<button type="button" class="mock-pic-button" data-image="${k}" aria-label="放大第 ${num} 題圖 ${k + 1}">${pic(q, k, num)}${q.imgs.length > 1 ? `<span class="mock-figure">圖 ${k + 1}</span>` : ''}</button>`).join('')}</div>
            ${submitted ? `<div class="mock-feedback ${correct[index] ? 'mock-correct' : ''}">
              <p><b>${verdict}</b> · 你的答案 ${esc(value.trim()) || '（空白）'}</p>${answerHtml(q)}</div>`
              : `<label class="mock-answer">英文答案
                 <input type="text" lang="en" aria-describedby="mock-prompt-${num}" value="${esc(value)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label>`}
          </article>`;
        }).join('')}</div>
        ${submitted ? '' : '<div class="mock-end"><button type="button" class="pri" id="mock-submit-end">交卷並評分</button></div>'}
        <dialog class="mock-magnifier" aria-label="放大題圖"><button type="button">關閉圖片</button><div></div></dialog>
      </main>`;

      const magnifier = app.querySelector('.mock-magnifier');
      magnifier.querySelector('button').onclick = () => magnifier.close();
      app.querySelector('.mock-questions').onclick = event => {
        const button = event.target.closest('[data-image]');
        if (!button) return;
        const num = Number(button.closest('article').dataset.number);
        magnifier.querySelector('div').innerHTML = pic(questions[num - 1], Number(button.dataset.image), num);
        magnifier.showModal();
      };

      if (submitted) {
        app.querySelector('#mock-retry').onclick = () => showIntro();
        return;
      }
      const clock = app.querySelector('#mock-clock');
      const progress = app.querySelector('#mock-progress');
      const inputs = [...app.querySelectorAll('.mock-answer input')];

      function finish(reason) {
        if (attempt.submitted !== null) return;
        questions.forEach((q, index) => {
          const value = attempt.answers[index].trim();
          if (value) DQ.setWrong(DQ.bankFor(q), q, !Viewer.isCorrect(q, value));
          else if (reason === 'timeout') DQ.recordResult(DQ.bankFor(q), q, 'unanswered');
        });
        attempt.submitted = reason;
        saveAttempt(number, attempt);
        reset();
        showQuestions();
        app.querySelector('#mock-result-title').focus({ preventScroll: true });
        window.scrollTo(0, 0);
      }

      function updateClock() {
        const remaining = Math.max(0, Math.ceil((attempt.deadline - Date.now()) / 1000));
        clock.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
        clock.classList.toggle('mock-urgent', remaining <= 60);
        if (!remaining) finish('timeout');
      }

      function expired() {
        return Date.now() >= attempt.deadline;
      }

      inputs.forEach((input, index) => {
        input.oninput = () => {
          if (expired()) return finish('timeout');
          attempt.answers[index] = input.value;
          saveAttempt(number, attempt);
          progress.textContent = `已作答 ${attempt.answers.filter(answer => answer.trim()).length} / ${questions.length}`;
        };
      });
      const submit = () => finish(expired() ? 'timeout' : 'manual');
      app.querySelector('#mock-submit').onclick = submit;
      app.querySelector('#mock-submit-end').onclick = submit;
      const interval = setInterval(updateClock, 200);
      document.addEventListener('visibilitychange', updateClock);
      dispose = () => {
        clearInterval(interval);
        document.removeEventListener('visibilitychange', updateClock);
        if (magnifier.open) magnifier.close();
      };
      updateClock();
    }

    function showIntro(resume = false) {
      app.innerHTML = header + `<main class="mock-paper"><section class="mock-result">
        <p>四個單元混合出題，每題 ${pointsPerQuestion} 分。開始後往下滑可查看全部 ${questions.length} 題。</p>
        <p>按開始即倒數 ${minutes} 分鐘。時間到會自動交卷並顯示分數，未作答的題目會加入錯題庫。</p>
        ${resume ? '<p>先前的答案已保留，按開始後可以繼續作答。</p>' : ''}
        <button type="button" class="pri" id="mock-start">開始考試</button>
      </section></main>`;
      app.querySelector('#mock-start').onclick = () => start(resume ? attempt.answers : questions.map(() => ''));
      window.scrollTo(0, 0);
    }

    if (attempt && (attempt.submitted !== null || attempt.deadline !== null)) showQuestions();
    else showIntro(!!attempt);
  }

  function showIndex(app) {
    document.title = '全範圍模擬考｜組織學三考複習題庫';
    app.innerHTML = `<header class="top"><a class="back" href="#/">← 組織學三考複習題庫</a>
      <h1>全範圍模擬考</h1><p class="sub">每份 25 題 · 涵蓋內分泌、泌尿、女性生殖、男性生殖</p></header>
      <main class="mock-index wrap"><section>
        <h2>計時考卷 · 每份 ${minutes} 分鐘</h2>
        <div class="mock-list">${MOCK_EXAM_QUESTIONS.map((_, index) => index + 1)
          .map(number => `<a class="mock-option" href="#/mock/${number}" aria-label="第 ${number} 份">
            <span>第 ${number} 份</span><span aria-hidden="true">↗</span></a>`).join('')}</div>
      </section></main>`;
  }

  return { open, reset };
})();
