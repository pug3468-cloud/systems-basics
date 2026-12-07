(function () {
  var root = document.documentElement;
  root.classList.remove('no-js');

  /* 深色模式 */
  var themeBtn = document.getElementById('theme-btn');
  function setTheme(t) { root.setAttribute('data-theme', t); try { localStorage.setItem('theme', t); } catch (e) {} if (themeBtn) themeBtn.textContent = t === 'dark' ? '☀' : '☾'; }
  setTheme(root.getAttribute('data-theme') || 'light');
  if (themeBtn) themeBtn.addEventListener('click', function () { setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); });

  /* 手機選單 */
  var menuBtn = document.getElementById('menu-btn'), nav = document.getElementById('mainnav');
  if (menuBtn) menuBtn.addEventListener('click', function () { var o = nav.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', o); });

  /* 閱讀進度條 */
  var bar = document.querySelector('.progress');
  function onScroll() { var h = document.documentElement; var p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight); if (bar) bar.style.width = (p * 100).toFixed(1) + '%'; }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* 本頁大綱 + 標題錨點 */
  var art = document.querySelector('article'), toc = document.getElementById('toc-list');
  if (art) {
    var hs = art.querySelectorAll('h2[id], h3[id]');
    hs.forEach(function (h) { var a = document.createElement('a'); a.className = 'anchor'; a.href = '#' + h.id; a.textContent = '#'; a.setAttribute('aria-label', '連結到這一節'); h.appendChild(a); });
    if (toc) {
      var links = [];
      art.querySelectorAll('h2[id]').forEach(function (h) {
        var li = document.createElement('li'), a = document.createElement('a');
        a.href = '#' + h.id; a.textContent = h.getAttribute('data-short') || h.childNodes[h.querySelector('.sn') ? 1 : 0].textContent.trim();
        li.appendChild(a); toc.appendChild(li); links.push([h, a]);
      });
      if (!links.length) toc.parentNode.style.display = 'none';
      var spy = function () { var cur = null; links.forEach(function (p) { if (p[0].getBoundingClientRect().top < 120) cur = p[1]; }); links.forEach(function (p) { p[1].classList.toggle('on', p[1] === cur); }); };
      window.addEventListener('scroll', spy, { passive: true }); spy();
    }
  }

  /* 逐步圖解 */
  document.querySelectorAll('figure.diagram').forEach(function (fig) {
    var frames = fig.querySelectorAll('.frame'), caps = JSON.parse(fig.getAttribute('data-caps') || '[]');
    var cap = fig.querySelector('.cap'), ctrl = fig.querySelector('.ctrl'), i = 0, timer = null;
    if (!frames.length) return;
    if (frames.length === 1) { frames[0].classList.add('on'); if (ctrl) ctrl.remove(); if (cap) cap.innerHTML = caps[0] || ''; return; }
    var prev = ctrl.querySelector('.prev'), next = ctrl.querySelector('.next'), play = ctrl.querySelector('.play'), dots = ctrl.querySelector('.dots');
    frames.forEach(function (_, k) { var d = document.createElement('i'); d.title = '第 ' + (k + 1) + ' 步'; d.addEventListener('click', function () { stop(); show(k); }); dots.appendChild(d); });
    function show(k) {
      i = k; frames.forEach(function (f, j) { f.classList.toggle('on', j === k); });
      dots.querySelectorAll('i').forEach(function (d, j) { d.classList.toggle('on', j === k); });
      cap.innerHTML = '<span class="stepno">' + (k + 1) + ' / ' + frames.length + '</span>' + (caps[k] || '');
      prev.disabled = k === 0; next.disabled = k === frames.length - 1;
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; play.textContent = '▶ 自動播放'; } }
    prev.addEventListener('click', function () { stop(); if (i > 0) show(i - 1); });
    next.addEventListener('click', function () { stop(); if (i < frames.length - 1) show(i + 1); });
    play.addEventListener('click', function () {
      if (timer) return stop();
      if (i === frames.length - 1) show(0);
      play.textContent = '❚❚ 暫停';
      timer = setInterval(function () { if (i < frames.length - 1) show(i + 1); else stop(); }, 3200);
    });
    show(0);
  });

  /* 選擇題：可以改答案，再點一次取消 */
  document.querySelectorAll('.quiz').forEach(function (q) {
    var opts = q.querySelectorAll('button.opt'), fb = q.querySelector('.fb');
    opts.forEach(function (b) {
      b.addEventListener('click', function () {
        var was = b.classList.contains('right') || b.classList.contains('wrong');
        opts.forEach(function (o) { o.classList.remove('right', 'wrong'); });
        if (was) { fb.classList.remove('show'); return; }
        b.classList.add(b.dataset.ok ? 'right' : 'wrong');
        fb.innerHTML = (b.dataset.ok ? '✅ ' : '❌ ') + b.dataset.fb; fb.classList.add('show');
      });
    });
  });

  /* 程式碼上色與複製 */
  var KW = /\b(int|long|char|void|return|for|while|if|else|struct|include|pid_t|pthread_t|pthread_mutex_t|const|double|static|unsigned|def|import|from|print|with|as|in|True|False|None|while)\b/g;
  document.querySelectorAll('.code.c pre, .code.py pre').forEach(function (pre) {
    var py = pre.parentNode.classList.contains('py');
    var src = pre.textContent, out = '', re = py ? /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(\b\d+\b)/g : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*")|(\b\d+\b)/g, last = 0, m;
    function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function kw(s) { return esc(s).replace(KW, '<span class="kw">$1</span>'); }
    while ((m = re.exec(src))) { out += kw(src.slice(last, m.index)); out += m[1] ? '<span class="cm">' + esc(m[1]) + '</span>' : m[2] ? '<span class="st">' + esc(m[2]) + '</span>' : '<span class="nu">' + m[3] + '</span>'; last = re.lastIndex; }
    pre.innerHTML = out + kw(src.slice(last));
  });
  document.querySelectorAll('.code .copy').forEach(function (b) {
    b.addEventListener('click', function () { var t = b.closest('.code').querySelector('pre').innerText; navigator.clipboard && navigator.clipboard.writeText(t).then(function () { b.textContent = '已複製'; setTimeout(function () { b.textContent = '複製'; }, 1500); }); });
  });

  /* 詞彙表搜尋 */
  var gs = document.getElementById('gl-search');
  if (gs) gs.addEventListener('input', function () {
    var v = gs.value.trim().toLowerCase();
    document.querySelectorAll('.glossary .entry').forEach(function (e) { e.style.display = !v || e.textContent.toLowerCase().indexOf(v) >= 0 ? '' : 'none'; });
  });
})();
