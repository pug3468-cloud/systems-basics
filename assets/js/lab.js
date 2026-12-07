/* 可以實際操作的計數器：單人版（.lab-single）與多人版（.lab-multi） */
(function () {
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- 單人版 ---------- */
  document.querySelectorAll('.lab-single').forEach(function (root) {
    root.innerHTML =
      '<div class="lab-h"><span class="tag">動手試試</span>單人計數器：按一下，看 CPU 做了哪三步</div>' +
      '<div class="lab-body"><div class="lab-machine">' +
      '<div class="lab-box cpu"><div class="lab-t">CPU 核心</div><div class="lab-sub">register eax</div><div class="lab-val" data-k="eax">？</div></div>' +
      '<div class="lab-arrow" data-k="arrow"></div>' +
      '<div class="lab-box mem"><div class="lab-t">記憶體</div><div class="lab-sub">count 那一格</div><div class="lab-val big" data-k="mem">0</div></div></div>' +
      '<ol class="lab-steps"><li data-s="0"><code>movl count, %eax</code>　讀：記憶體 → register</li><li data-s="1"><code>addl $1, %eax</code>　加：在 register 裡加 1</li><li data-s="2"><code>movl %eax, count</code>　寫：register → 記憶體</li></ol>' +
      '<div class="lab-ctrl"><button class="lab-btn primary" data-k="press">＋1 按一下</button>' +
      '<label class="lab-chk"><input type="checkbox" data-k="slow" checked> 慢動作</label>' +
      '<button class="lab-btn" data-k="reset">歸零</button><span class="lab-note" data-k="note">按了 0 下</span></div></div>';
    var q = function (k) { return root.querySelector('[data-k="' + k + '"]'); };
    var mem = 0, eax = null, presses = 0, busy = false;
    function hl(i) { root.querySelectorAll('.lab-steps li').forEach(function (li, j) { li.classList.toggle('on', j === i); }); }
    function draw(which) {
      q('eax').textContent = eax == null ? '？' : eax; q('mem').textContent = mem;
      q('eax').classList.toggle('flash', which === 'eax'); q('mem').classList.toggle('flash', which === 'mem');
      q('note').textContent = '按了 ' + presses + ' 下';
    }
    q('press').addEventListener('click', async function () {
      if (busy) return; busy = true; presses++; var slow = q('slow').checked, d = slow ? 750 : 0;
      q('press').disabled = slow;
      hl(0); q('arrow').textContent = '← 讀'; eax = mem; draw('eax'); if (d) await sleep(d);
      hl(1); q('arrow').textContent = ''; eax = eax + 1; draw('eax'); if (d) await sleep(d);
      hl(2); q('arrow').textContent = '寫 →'; mem = eax; draw('mem'); if (d) await sleep(d);
      hl(-1); q('arrow').textContent = ''; draw(); q('press').disabled = false; busy = false;
    });
    q('reset').addEventListener('click', function () { if (busy) return; mem = 0; eax = null; presses = 0; hl(-1); draw(); });
  });

  /* ---------- 多人版 ---------- */
  document.querySelectorAll('.lab-multi').forEach(function (root) {
    var lockMode = root.getAttribute('data-lock'); // "off" / "on" / "toggle"
    root.innerHTML =
      '<div class="lab-h"><span class="tag">動手試試</span>' + (lockMode === 'on' ? '兩個人同時按，這次有 lock' : '兩個人同時按同一個計數器') + '</div>' +
      '<div class="lab-body">' +
      '<p class="lab-help">A 和 B 是兩條 thread，各在一個核心上，各有自己的 eax。先按「按一下」排入要做的加法，再輪流按「下一步」，自己決定兩邊的步驟怎麼交錯；或直接按下面的「自動」，讓電腦隨機交錯。</p>' +
      '<div class="lab-multi-grid">' + ['A', 'B'].map(function (n, i) {
        return '<div class="lab-th" data-t="' + i + '"><div class="lab-t">使用者 ' + n + '（Thread ' + n + '，核心 ' + i + '）</div>' +
          '<div class="lab-sub">register eax</div><div class="lab-val" data-k="eax">？</div>' +
          '<ol class="lab-steps small" data-k="steps"></ol><div class="lab-state" data-k="state">閒著</div>' +
          '<div class="lab-ctrl"><button class="lab-btn" data-k="press">＋1 按一下</button><button class="lab-btn primary" data-k="step">下一步 ▶</button></div>' +
          '<div class="lab-note" data-k="pending">待做：0 次</div></div>';
      }).join('') +
      '<div class="lab-shared"><div class="lab-box mem"><div class="lab-t">共用的記憶體</div><div class="lab-sub">count</div><div class="lab-val big" data-k="mem">0</div></div>' +
      '<div class="lab-box lock" data-k="lockbox"><div class="lab-t">mutex m</div><div class="lab-val" data-k="lock">沒人拿</div></div>' +
      '<div class="lab-score"><div>總共按了 <b data-k="total">0</b> 下</div><div>count 現在是 <b data-k="mem2">0</b></div><div class="lost">不見了 <b data-k="lost">0</b> 次</div></div></div></div>' +
      '<div class="lab-ctrl wrap">' + (lockMode === 'toggle' ? '<label class="lab-chk"><input type="checkbox" data-k="lockon"> 加上 lock（mutex）</label>' : '') +
      '<button class="lab-btn primary" data-k="auto">自動：兩人各按 1000 次</button><button class="lab-btn" data-k="reset">重設</button></div>' +
      '<div class="lab-log" data-k="log"></div></div>';
    var q = function (k, el) { return (el || root).querySelector('[data-k="' + k + '"]'); };
    var panels = root.querySelectorAll('.lab-th');
    var S;
    function lockOn() { return lockMode === 'on' || (lockMode === 'toggle' && q('lockon').checked); }
    function prog() { return lockOn() ? ['lock', 'read', 'add', 'write', 'unlock'] : ['read', 'add', 'write']; }
    var LABEL = { lock: '拿鎖 lock(&m)', read: '讀：count → eax', add: '加：eax + 1', write: '寫：eax → count', unlock: '還鎖 unlock(&m)' };
    function reset() {
      S = { mem: 0, owner: null, total: 0, t: [0, 1].map(function () { return { pc: -1, eax: null, pending: 0, waiting: false }; }), log: [] };
      render();
    }
    function log(s) { S.log.unshift(s); if (S.log.length > 6) S.log.pop(); }
    function step(i, quiet) {
      var t = S.t[i], P = prog(), n = 'AB'[i];
      if (t.pc === -1) { if (!t.pending) return false; t.pending--; t.pc = 0; }
      var op = P[t.pc];
      if (op === 'lock') { if (S.owner !== null && S.owner !== i) { t.waiting = true; if (!quiet) log(n + '：想拿鎖，但 m 在 ' + 'AB'[S.owner] + ' 手上，只能等'); return true; } S.owner = i; t.waiting = false; if (!quiet) log(n + '：拿到 m'); }
      if (op === 'read') { t.eax = S.mem; if (!quiet) log(n + '：從記憶體讀 count（' + S.mem + '）進自己的 eax'); }
      if (op === 'add') { t.eax++; if (!quiet) log(n + '：在自己的 eax 裡加 1 → ' + t.eax + '（記憶體還是 ' + S.mem + '）'); }
      if (op === 'write') { var old = S.mem; S.mem = t.eax; if (!quiet) log(n + '：把 eax（' + t.eax + '）寫回記憶體' + (old >= t.eax ? '，蓋掉了原本的 ' + old + '！' : '')); }
      if (op === 'unlock') { S.owner = null; if (!quiet) log(n + '：還 m'); }
      t.pc++; if (t.pc >= P.length) t.pc = -1;
      return true;
    }
    function render() {
      var P = prog();
      panels.forEach(function (p, i) {
        var t = S.t[i];
        q('eax', p).textContent = t.eax == null ? '？' : t.eax;
        q('steps', p).innerHTML = P.map(function (op, j) { return '<li class="' + (j === t.pc ? (t.waiting ? 'wait' : 'on') : '') + '">' + LABEL[op] + '</li>'; }).join('');
        q('state', p).textContent = t.waiting ? '等鎖中…' : t.pc === -1 ? (t.pending ? '準備開始下一次加法' : '閒著') : '下一步要做第 ' + (t.pc + 1) + ' 步';
        q('state', p).className = 'lab-state' + (t.waiting ? ' wait' : '');
        q('pending', p).textContent = '待做：' + t.pending + ' 次';
        q('step', p).disabled = t.pc === -1 && !t.pending;
      });
      q('mem').textContent = S.mem; q('mem2').textContent = S.mem; q('total').textContent = S.total;
      var busy = S.t.some(function (t) { return t.pc !== -1 || t.pending; });
      var lost = S.total - S.mem - S.t.reduce(function (a, t) { return a + t.pending + (t.pc !== -1 ? 1 : 0); }, 0);
      q('lost').textContent = Math.max(0, lost);
      q('lost').parentNode.classList.toggle('bad', lost > 0);
      q('lock').textContent = S.owner === null ? '沒人拿' : ('AB'[S.owner] + ' 拿著');
      q('lockbox').style.display = lockOn() ? '' : 'none';
      q('log').innerHTML = S.log.map(function (s) { return '<div>' + s + '</div>'; }).join('');
    }
    panels.forEach(function (p, i) {
      q('press', p).addEventListener('click', function () { S.t[i].pending++; S.total++; log('AB'[i] + '：按了一下（排入一次加法）'); render(); });
      q('step', p).addEventListener('click', function () { step(i); render(); });
    });
    q('auto').addEventListener('click', function () {
      reset(); S.total = 2000; S.t[0].pending = 1000; S.t[1].pending = 1000;
      var guard = 0;
      while (S.t.some(function (t) { return t.pc !== -1 || t.pending; }) && guard++ < 100000) {
        var i = Math.random() < 0.5 ? 0 : 1;
        if (S.t[i].pc === -1 && !S.t[i].pending) i = 1 - i;
        step(i, true);
      }
      log('自動跑完：兩人各按 1000 次，共 2000 次；count = ' + S.mem + (S.mem < 2000 ? '，有 ' + (2000 - S.mem) + ' 次加法被別人蓋掉了' : '，一次都沒少'));
      render();
    });
    q('reset').addEventListener('click', reset);
    if (lockMode === 'toggle') q('lockon').addEventListener('change', reset);
    reset();
  });
})();
