(function () {
  'use strict';
  const E = window.TypingEngine;
  const $ = id => document.getElementById(id);
  const storageKey = 'fingertips-typing-lab-v1';
  const defaultTip = '打错会停在当前字符，按对后继续。空格也需要输入。';
  let storageAvailable = true;
  let saved = { version: 1, lastLesson: 'index', best: {}, examples: {}, history: [] };
  let session, activeLesson, activeExampleIndex = 0, chars = [], flashTimer, saveTimer;
  function loadSaved() {
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (!raw || raw.version !== 1) return;
      if (E.lessons.some(l => l.id === raw.lastLesson)) saved.lastLesson = raw.lastLesson;
      if (raw.examples && typeof raw.examples === 'object') {
        for (const lesson of E.lessons) {
          if (Number.isInteger(raw.examples[lesson.id])) saved.examples[lesson.id] = E.normalizeExampleIndex(lesson.id, raw.examples[lesson.id]);
        }
      }
      if (raw.best && typeof raw.best === 'object') {
        for (const l of E.lessons) {
          const score = raw.best[l.id];
          if (Number.isFinite(score) && score >= 0 && score <= 100) saved.best[l.id] = score;
        }
      }
      if (Array.isArray(raw.history)) {
        saved.history = raw.history.filter(r => r &&
          (r.lessonId === 'review' || E.lessons.some(l => l.id === r.lessonId)) &&
          Number.isFinite(r.completedAt) && Number.isFinite(r.elapsedMs) && r.elapsedMs >= 0 &&
          Number.isFinite(r.accuracy) && r.accuracy >= 0 && r.accuracy <= 100 &&
          Number.isFinite(r.errors) && r.errors >= 0).slice(-200);
      }
    } catch (err) {
      try { localStorage.getItem(storageKey); } catch (unavailable) { storageAvailable = false; }
    }
  }
  function persist() {
    if (!storageAvailable) return;
    try { localStorage.setItem(storageKey, JSON.stringify(saved)); }
    catch (err) { storageAvailable = false; }
    $('storage-status').textContent = storageAvailable ? '进度保存在当前浏览器' : '当前浏览器无法保存进度，本次练习仍可使用';
  }
  function formatTime(ms) {
    const seconds = Math.floor(ms / 1000);
    return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  }
  function displayKey(key) { return key === ' ' ? '空格' : key.toUpperCase(); }
  function tip(message, warning) {
    $('input-tip').textContent = message;
    $('input-tip').classList.toggle('warning', !!warning);
  }
  function elapsedNow() { return session && session.attempts ? E.elapsed(session, performance.now()) : 0; }
  function renderStats() {
    if (!session) return;
    const s = E.stats(session, performance.now());
    const ms = session.attempts ? s.elapsedMs : 0;
    $('accuracy-stat').textContent = session.attempts ? Math.round(s.accuracy) + '%' : '—';
    $('time-stat').textContent = formatTime(ms);
    $('speed-stat').textContent = ms >= 1000 ? String(s.cpm) : '—';
    $('lesson-fill').style.width = s.percent + '%';
    $('lesson-position').textContent = session.position + ' / ' + session.text.length;
    const date = new Date().toDateString();
    let todayMs = saved.history.filter(r => new Date(r.completedAt).toDateString() === date).reduce((sum, r) => sum + r.elapsedMs, 0);
    if (session.phase !== 'completed') todayMs += ms;
    const seconds = Math.floor(todayMs / 1000);
    $('daily-time').textContent = seconds < 60 ? (seconds ? seconds + ' 秒' : '0 分钟') : Math.floor(seconds / 60) + ' 分 ' + seconds % 60 + ' 秒';
  }
  function renderLessons() {
    const list = $('lesson-list');
    list.replaceChildren();
    let group = '';
    E.lessons.forEach((lesson, index) => {
      if (lesson.group !== group) {
        group = lesson.group;
        const heading = document.createElement('div');
        heading.className = 'lesson-group';
        heading.textContent = group;
        list.append(heading);
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'lesson-button' + (activeLesson && activeLesson.id === lesson.id ? ' active' : '');
      button.dataset.lessonId = lesson.id;
      button.setAttribute('aria-current', activeLesson && activeLesson.id === lesson.id ? 'step' : 'false');
      const number = document.createElement('span');
      number.className = 'lesson-index';
      number.textContent = String(index + 1).padStart(2, '0');
      const title = document.createElement('span');
      title.textContent = lesson.title;
      button.append(number, title);
      if (saved.best[lesson.id] >= 95) {
        const check = document.createElement('span');
        check.className = 'lesson-check';
        check.textContent = '✓';
        check.setAttribute('aria-label', '已达到建议正确率');
        button.append(check);
      }
      button.addEventListener('click', () => selectLesson(lesson.id));
      list.append(button);
    });
    const passed = E.lessons.filter(l => saved.best[l.id] >= 95).length;
    $('course-count').textContent = passed + ' / ' + E.lessons.length;
    $('overall-fill').style.width = passed / E.lessons.length * 100 + '%';
    const weak = weakKeys();
    $('review-button').disabled = !weak.length;
    $('review-caption').textContent = weak.length ? '重点复习 ' + weak.slice(0, 5).map(displayKey).join(' · ') : '完成练习后，按错键生成';
  }
  function renderHands() {
    $('hands-visual').innerHTML = '<svg viewBox="0 0 240 145" role="img" aria-label="双手指法提示，黄色表示当前应使用的手指">' +
      '<path class="hand-palm" d="M24 66 Q24 58 34 58 H89 Q96 58 96 71 V102 Q96 122 65 123 Q28 120 25 105Z"/>' +
      '<rect class="hand-finger" data-finger="lp" x="24" y="38" width="14" height="51" rx="7"/>' +
      '<rect class="hand-finger" data-finger="lr" x="42" y="24" width="14" height="63" rx="7"/>' +
      '<rect class="hand-finger" data-finger="lm" x="60" y="15" width="14" height="72" rx="7"/>' +
      '<rect class="hand-finger" data-finger="li" x="78" y="24" width="14" height="61" rx="7"/>' +
      '<rect class="hand-finger" data-finger="left-thumb" x="100" y="67" width="15" height="43" rx="7" transform="rotate(25 100 88)"/>' +
      '<path class="hand-palm" d="M216 66 Q216 58 206 58 H151 Q144 58 144 71 V102 Q144 122 175 123 Q212 120 215 105Z"/>' +
      '<rect class="hand-finger" data-finger="ri" x="148" y="24" width="14" height="61" rx="7"/>' +
      '<rect class="hand-finger" data-finger="rm" x="166" y="15" width="14" height="72" rx="7"/>' +
      '<rect class="hand-finger" data-finger="rr" x="184" y="24" width="14" height="63" rx="7"/>' +
      '<rect class="hand-finger" data-finger="rp" x="202" y="38" width="14" height="51" rx="7"/>' +
      '<rect class="hand-finger" data-finger="right-thumb" x="125" y="67" width="15" height="43" rx="7" transform="rotate(-25 140 88)"/>' +
      '<text class="hand-text" x="64" y="141" text-anchor="middle">左手</text><text class="hand-text" x="176" y="141" text-anchor="middle">右手</text></svg>';
  }
  function renderKeyboard() {
    const rows = [
      [{ label: 'Tab', type: 'utility' }, ...'qwertyuiop', { label: '⌫', type: 'utility' }],
      [{ label: 'Caps', type: 'utility caps' }, ...'asdfghjkl;', { label: 'Enter', type: 'utility enter' }],
      [{ label: 'Shift', type: 'utility shift-left' }, ...'zxcvbnm,./', { label: 'Shift', type: 'utility shift-right' }]
    ];
    const container = $('keyboard');
    container.replaceChildren();
    rows.forEach(row => {
      const rowEl = document.createElement('div');
      rowEl.className = 'key-row';
      row.forEach(item => {
        const key = document.createElement('div');
        key.className = 'key';
        if (typeof item === 'string') {
          const owner = E.fingerFor(item);
          const f = E.fingers[owner];
          key.classList.add(f.color);
          key.dataset.key = item;
          key.textContent = displayKey(item);
          key.setAttribute('aria-label', displayKey(item) + '，' + f.name);
          if (item === f.home) key.classList.add('home');
        } else {
          key.className += ' ' + item.type;
          key.textContent = item.label;
        }
        rowEl.append(key);
      });
      container.append(rowEl);
    });
    const spaceRow = document.createElement('div');
    spaceRow.className = 'key-row key-space-row';
    const space = document.createElement('div');
    space.className = 'key space-key';
    space.dataset.key = ' ';
    space.textContent = '空格 · 拇指';
    spaceRow.append(space);
    container.append(spaceRow);
  }
  function renderTarget() {
    const expected = session.text[session.position];
    document.querySelectorAll('.key.next').forEach(el => el.classList.remove('next'));
    document.querySelectorAll('.hand-finger.selected').forEach(el => el.classList.remove('selected'));
    if (expected === undefined) {
      $('next-key').textContent = '✓';
      $('next-key').classList.remove('space-label');
      $('finger-name').textContent = '本节完成';
      $('return-home').textContent = '让双手放松一下';
      $('finger-instruction').textContent = '准备好以后，可以再练一遍或进入下一节。';
      return;
    }
    const fingerId = E.fingerFor(expected);
    const f = E.fingers[fingerId];
    $('next-key').textContent = displayKey(expected);
    $('next-key').classList.toggle('space-label', expected === ' ');
    $('finger-name').textContent = expected === ' ' ? '右手拇指' : f.name;
    $('return-home').textContent = expected === ' ' ? '先固定用这一侧' : '基准位置 ' + displayKey(f.home);
    $('finger-instruction').textContent = expected === ' ' ? '用拇指轻按空格，让其他手指留在各自的位置。' : expected === f.home ? '轻轻搭在 ' + displayKey(f.home) + ' 上，按完保持原位。' : '从 ' + displayKey(f.home) + ' 伸到 ' + displayKey(expected) + '，按完再回到 ' + displayKey(f.home) + '。';
    document.querySelectorAll('.key[data-key]').forEach(el => { if (el.dataset.key === expected) el.classList.add('next'); });
    const hand = document.querySelector('.hand-finger[data-finger="' + (fingerId === 'thumb' ? 'right-thumb' : fingerId) + '"]');
    if (hand) hand.classList.add('selected');
  }
  function renderPosition() {
    chars.forEach((span, index) => {
      span.classList.toggle('correct', index < session.position);
      span.classList.toggle('current', index === session.position);
      span.classList.remove('error');
    });
    renderTarget();
    renderStats();
  }
  function renderPhase() {
    const labels = { ready: '准备开始', running: session.attempts ? '练习中' : '等待输入', paused: '已暂停', completed: '已完成' };
    $('phase-label').textContent = labels[session.phase];
    $('phase-label').classList.toggle('running', session.phase === 'running');
    $('typing-input').disabled = session.phase !== 'running';
    $('typing-input').placeholder = session.phase === 'running' ? '使用英文输入状态，直接输入上面的字符' : session.phase === 'paused' ? '练习已暂停，点击「继续练习」' : session.phase === 'completed' ? '本节已完成，可以再练一遍' : '点击「开始练习」，再用键盘输入上面的字符';
    $('start-button').innerHTML = (session.phase === 'running' ? '暂停' : session.phase === 'paused' ? '继续练习' : session.phase === 'completed' ? '再练一遍' : '开始练习') + ' <span aria-hidden="true">' + (session.phase === 'running' ? 'Ⅱ' : '→') + '</span>';
  }
  function selectLesson(id, reviewKeys, exampleIndex) {
    clearTimeout(flashTimer);
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    const targetReviewKeys = reviewKeys || (activeLesson && activeLesson.id === 'review' ? activeLesson.reviewKeys : weakKeys());
    if (id === 'review') {
      activeLesson = { id: 'review', title: '练练容易打错的键', description: '每次从基准位置出发，把容易按错的键再练熟一点。', reviewKeys: targetReviewKeys, text: E.reviewText(targetReviewKeys) };
      activeExampleIndex = 0;
    } else {
      const lesson = E.lessons.find(l => l.id === id) || E.lessons[0];
      activeExampleIndex = E.normalizeExampleIndex(lesson.id, exampleIndex === undefined ? saved.examples[lesson.id] : exampleIndex);
      activeLesson = { ...lesson, text: E.exampleText(lesson.id, activeExampleIndex) };
      saved.examples[lesson.id] = activeExampleIndex;
    }
    session = E.createSession(activeLesson.text, activeLesson.id);
    const index = E.lessons.findIndex(l => l.id === activeLesson.id);
    $('lesson-number').textContent = index < 0 ? 'PERSONAL PRACTICE' : 'LESSON ' + String(index + 1).padStart(2, '0');
    $('lesson-title').textContent = activeLesson.title;
    $('lesson-description').textContent = activeLesson.description;
    $('example-label').textContent = activeLesson.id === 'review' ? '根据最近的错键生成' : '第 ' + (activeExampleIndex + 1) + ' 组 / 共 ' + E.examples[activeLesson.id].length + ' 组';
    $('change-example-button').hidden = activeLesson.id === 'review';
    $('next-example-button').hidden = activeLesson.id === 'review';
    $('typing-text').replaceChildren();
    chars = [...session.text].map(char => {
      const span = document.createElement('span');
      span.className = 'char' + (char === ' ' ? ' space' : '');
      span.textContent = char;
      $('typing-text').append(span);
      return span;
    });
    $('typing-text').setAttribute('aria-label', '练习文本：' + session.text);
    $('typing-input').value = '';
    tip(defaultTip);
    renderPosition();
    renderPhase();
    renderLessons();
    if (activeLesson.id !== 'review') { saved.lastLesson = activeLesson.id; persist(); }
  }
  function changeExample() {
    if (activeLesson.id === 'review') return;
    selectLesson(activeLesson.id, undefined, activeExampleIndex + 1);
    tip('已换一组练习。摆好手指，点击「开始练习」。');
  }
  function startOrPause() {
    if (session.phase === 'running') { pause(); return; }
    if (session.phase === 'completed') selectLesson(activeLesson.id);
    E.start(session, performance.now());
    renderPhase();
    tip(session.attempts ? defaultTip : '输入第一个字符开始计时。请使用英文输入状态。');
    $('typing-input').focus();
  }
  function pause(message) {
    if (session.phase !== 'running') return;
    E.pause(session, performance.now());
    if (!session.attempts) session.accumulatedMs = 0;
    renderPhase();
    renderStats();
    tip(message || '已暂停，准备好后点击「继续练习」。');
  }
  function weakKeys() {
    const counts = {};
    saved.history.slice(-20).forEach(record => {
      if (record.errorsByKey && typeof record.errorsByKey === 'object') {
        Object.entries(record.errorsByKey).forEach(([key, count]) => {
          if (key !== ' ' && E.fingerFor(key) && Number.isFinite(count) && count > 0) counts[key] = (counts[key] || 0) + count;
        });
      }
    });
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 5);
  }
  function finish() {
    const s = E.stats(session, performance.now());
    saved.history.push({ lessonId: activeLesson.id, exampleIndex: activeLesson.id === 'review' ? null : activeExampleIndex, completedAt: Date.now(), accuracy: s.accuracy, elapsedMs: s.elapsedMs, cpm: s.cpm, errors: s.errors, correct: s.correct, errorsByKey: { ...session.errorsByKey } });
    saved.history = saved.history.slice(-200);
    if (activeLesson.id !== 'review') saved.best[activeLesson.id] = Math.max(saved.best[activeLesson.id] || 0, s.accuracy);
    persist();
    renderLessons();
    renderStats();
    renderPhase();
    $('result-accuracy').textContent = s.accuracy.toFixed(1) + '%';
    $('result-time').textContent = formatTime(s.elapsedMs);
    $('result-errors').textContent = String(s.errors);
    $('result-subtitle').textContent = s.accuracy >= 95 ? '正确率已达到建议目标。确认用对手指后，可以继续下一节。' : '可以把速度放慢一点，再练一遍，先把正确率练到 95% 左右。';
    const wrong = Object.keys(session.errorsByKey).sort((a, b) => session.errorsByKey[b] - session.errorsByKey[a]).slice(0, 5);
    $('result-weak').textContent = wrong.length ? '可以再练：' + wrong.map(k => displayKey(k) + '（' + session.errorsByKey[k] + ' 次）').join('、') : '这一节没有错键。下一次仍然记得使用对应的手指。';
    $('next-button').innerHTML = (s.accuracy < 95 ? '先复习这一节' : activeLesson.id === 'review' ? '返回课程' : activeLesson.id === E.lessons[E.lessons.length - 1].id ? '回到第一节' : '下一节') + ' <span aria-hidden="true">→</span>';
    tip('本节完成。让双手放松一下，再继续。');
    $('result-dialog').showModal();
  }
  function handleKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey || session.phase !== 'running') return;
    if (event.isComposing || event.key === 'Process' || event.keyCode === 229) {
      pause('请先切换到英文输入状态，再点击「继续练习」。');
      tip('检测到输入法组合输入。切到英文状态后再练。', true);
      return;
    }
    if (event.key === 'Enter') { event.preventDefault(); pause(); return; }
    if (event.key === 'Backspace') {
      event.preventDefault();
      tip('错键不会让进度前进，不需要删除。按对当前字符就能继续。');
      return;
    }
    if (event.key === 'Escape') { event.preventDefault(); pause(); return; }
    if (event.key.length !== 1 || event.repeat) { if (event.repeat) event.preventDefault(); return; }
    event.preventDefault();
    const now = performance.now();
    if (!session.attempts) { session.startedAt = now; session.accumulatedMs = 0; }
    const key = event.key.toLowerCase();
    const result = E.input(session, key, now);
    if (!result.accepted) return;
    clearTimeout(flashTimer);
    renderPosition();
    renderPhase();
    const actualKey = [...document.querySelectorAll('.key[data-key]')].find(el => el.dataset.key === key);
    document.querySelectorAll('.key.pressed,.key.wrong-key').forEach(el => el.classList.remove('pressed', 'wrong-key'));
    if (actualKey) actualKey.classList.add(result.correct ? 'pressed' : 'wrong-key');
    if (!result.correct) {
      if (chars[session.position]) chars[session.position].classList.add('error');
      const f = E.fingers[E.fingerFor(result.expected)];
      tip('这一键应是 ' + displayKey(result.expected) + '，用' + f.name + '。慢一点，再试一次。', true);
    } else tip(defaultTip);
    flashTimer = setTimeout(() => {
      document.querySelectorAll('.key.pressed,.key.wrong-key,.char.error').forEach(el => el.classList.remove('pressed', 'wrong-key', 'error'));
    }, 230);
    if (result.completed) finish();
  }
  function openDialog(id) {
    pause();
    if (id === 'history-dialog') renderHistory();
    $(id).showModal();
  }
  function renderHistory() {
    const area = $('history-content');
    area.replaceChildren();
    if (!saved.history.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-history';
      empty.textContent = '这里还没有练习记录。\n从第一节开始，完成后就能看到你的进步。';
      area.append(empty);
      return;
    }
    const table = document.createElement('table');
    table.className = 'history-table';
    const head = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['时间', '练习', '正确率', '时长'].forEach(label => { const th = document.createElement('th'); th.scope = 'col'; th.textContent = label; headRow.append(th); });
    head.append(headRow);
    table.append(head);
    const body = document.createElement('tbody');
    saved.history.slice(-12).reverse().forEach(record => {
      const row = document.createElement('tr');
      const date = new Date(record.completedAt);
      const time = (date.getMonth() + 1) + '/' + date.getDate() + ' ' + String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
      const lessonId = record.lessonId;
      const name = lessonId === 'review' ? '易错键复习' : E.lessons.find(l => l.id === lessonId).title + ' · 第' + (E.normalizeExampleIndex(lessonId, record.exampleIndex) + 1) + '组';
      [time, name, record.accuracy.toFixed(1) + '%', formatTime(record.elapsedMs)].forEach(value => { const cell = document.createElement('td'); cell.textContent = value; row.append(cell); });
      body.append(row);
    });
    table.append(body);
    area.append(table);
  }
  function renderMap() {
    const order = ['lp', 'ri', 'lr', 'rm', 'lm', 'rr', 'li', 'rp'];
    order.forEach(id => {
      const f = E.fingers[id];
      const row = document.createElement('div');
      row.className = 'finger-map-row';
      const dot = document.createElement('i'); dot.className = 'swatch ' + f.color;
      const label = document.createElement('b'); label.textContent = f.name;
      const keys = document.createElement('code'); keys.textContent = [...f.keys.toUpperCase()].join(' ');
      const home = document.createElement('small'); home.textContent = '基准位置 ' + displayKey(f.home);
      row.append(dot, label, keys, home);
      $('finger-map-table').append(row);
    });
  }
  loadSaved();
  if (!storageAvailable) $('storage-status').textContent = '当前浏览器无法保存进度，本次练习仍可使用';
  renderHands();
  renderKeyboard();
  renderMap();
  selectLesson(saved.lastLesson);
  $('start-button').addEventListener('click', startOrPause);
  $('change-example-button').addEventListener('click', changeExample);
  $('next-example-button').addEventListener('click', changeExample);
  $('restart-button').addEventListener('click', () => selectLesson(activeLesson.id));
  $('typing-input').addEventListener('keydown', handleKey);
  $('typing-input').addEventListener('input', () => { $('typing-input').value = ''; });
  $('typing-input').addEventListener('compositionstart', () => {
    pause('切到英文输入状态后，点击「继续练习」。');
    tip('这套课程先练字母指法，请使用英文输入状态。', true);
  });
  $('typing-input').addEventListener('paste', event => { event.preventDefault(); tip('请逐键输入练习内容，让对应的手指参与。'); });
  $('typing-input').addEventListener('blur', () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { if (session.phase === 'running' && document.activeElement !== $('typing-input') && document.activeElement !== $('start-button')) pause('离开输入区域，练习已暂停。点击「继续练习」即可接着练。'); }, 0);
  });
  window.addEventListener('blur', () => pause('窗口失去焦点，计时已暂停。准备好后点击「继续练习」。'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause('离开页面，计时已暂停。'); });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.target === $('typing-input') || document.querySelector('dialog[open]')) return;
    if (event.target.closest('button,input,select,textarea,a')) return;
    event.preventDefault();
    startOrPause();
  });
  $('map-button').addEventListener('click', () => openDialog('map-dialog'));
  $('history-button').addEventListener('click', () => openDialog('history-dialog'));
  $('review-button').addEventListener('click', () => { if (weakKeys().length) selectLesson('review', weakKeys()); });
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => $(button.dataset.close).close()));
  document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }));
  $('repeat-button').addEventListener('click', () => selectLesson(activeLesson.id));
  $('next-button').addEventListener('click', () => {
    if (E.stats(session, performance.now()).accuracy < 95) { selectLesson(activeLesson.id); return; }
    if (activeLesson.id === 'review') { selectLesson(saved.lastLesson); return; }
    const index = E.lessons.findIndex(l => l.id === activeLesson.id);
    selectLesson(E.lessons[(index + 1) % E.lessons.length].id);
  });
  setInterval(renderStats, 250);
})();