(function () {
  'use strict';

  const CURRICULUM = window.CN_CURRICULUM;
  const SIMULATORS = window.CN_SIMULATORS;
  const TESTER = window.CN_TESTER;
  const STORAGE_KEY = 'cn_lab_trainer_v1';

  function currentHHMM() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  const defaultState = () => ({
    progress: {},   // { [progId]: { read: bool, blanks: bool, test: bool } }
    drafts: {},     // { [progId]: { [filename]: string } }
    vivaKnown: {},  // { [cardKey]: bool }
    theme: 'light',
    startTime: currentHHMM(),
    startTimeCustom: false
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const merged = {
        ...defaultState(),
        ...parsed,
        progress: { ...(parsed.progress || {}) },
        drafts: { ...(parsed.drafts || {}) },
        vivaKnown: { ...(parsed.vivaKnown || {}) }
      };
      if (!merged.startTimeCustom) {
        merged.startTime = currentHHMM();
      }
      return merged;
    } catch (_) {
      return defaultState();
    }
  }

  let state = loadState();
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  const ui = {
    view: 'dashboard', // 'dashboard' | 'program' | 'exam' | 'viva'
    programId: 'prog1',
    programTab: 'read', // 'read' | 'blanks' | 'lab'
    readFile: null,
    activeFile: null,
    blanksLevel: 'guided',
    blanksValues: {},
    showDiff: false,
    lastTestResults: {},
    examPool: 'all', // 'all' | 'ns2' | 'java'
    examProgramId: null,
    examStartedAt: null,
    vivaFilter: 'all',
    vivaOpen: {},
    timerPresets: [25, 30, 15, 45],
    timerPresetIdx: 0,
    timerSeconds: 25 * 60,
    timerRunning: false,
    timerInterval: null
  };

  function getProgram(id) {
    return CURRICULUM.programs.find((p) => p.id === id) || CURRICULUM.programs[0];
  }

  function getProgress(progId) {
    return state.progress[progId] || { read: false, blanks: false, test: false };
  }

  function isUnitDone(progId) {
    return Boolean(getProgress(progId).test);
  }

  function setProgress(progId, key, val) {
    if (!state.progress[progId]) state.progress[progId] = { read: false, blanks: false, test: false };
    state.progress[progId][key] = Boolean(val);
    saveState();
    renderSidebar();
    updateGlobalProgress();
  }

  function getDraftFiles(prog) {
    const saved = state.drafts[prog.id] || {};
    const out = {};
    for (const f of prog.files) {
      out[f.name] = Object.prototype.hasOwnProperty.call(saved, f.name) ? saved[f.name] : f.solution;
    }
    return out;
  }

  function setDraftFile(progId, filename, content) {
    if (!state.drafts[progId]) state.drafts[progId] = {};
    state.drafts[progId][filename] = content;
    saveState();
  }

  function applyStarter(prog, kind) {
    if (!state.drafts[prog.id]) state.drafts[prog.id] = {};
    for (const f of prog.files) {
      state.drafts[prog.id][f.name] = f[kind];
    }
    saveState();
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const c = document.getElementById('toastContainer');
    if (!c) return;
    while (c.children.length >= 2) c.firstChild.remove();
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    c.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  // ==================== THEME & TIMER ====================
  function applyTheme() {
    const theme = state.theme || 'light';
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('themeToggleBtn');
    if (btn) btn.textContent = theme === 'dark' ? 'Light' : 'Dark';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#141413' : '#f8f7f4');
  }

  function formatMMSS(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function updateTimerDisplay() {
    const el = document.getElementById('timerDisplay');
    const toggle = document.getElementById('timerToggleBtn');
    const preset = document.getElementById('timerPresetBtn');
    if (el) el.textContent = formatMMSS(ui.timerSeconds);
    if (toggle) toggle.textContent = ui.timerRunning ? 'Pause' : 'Start';
    if (preset) preset.textContent = `${ui.timerPresets[ui.timerPresetIdx]}m`;
  }

  function toggleTimer() {
    if (ui.timerRunning) {
      clearInterval(ui.timerInterval);
      ui.timerRunning = false;
    } else {
      ui.timerRunning = true;
      ui.timerInterval = setInterval(() => {
        if (ui.timerSeconds > 0) {
          ui.timerSeconds--;
          updateTimerDisplay();
        } else {
          clearInterval(ui.timerInterval);
          ui.timerRunning = false;
          updateTimerDisplay();
          showToast('Timer finished.');
        }
      }, 1000);
    }
    updateTimerDisplay();
  }

  function startCustomTimer(minutes) {
    clearInterval(ui.timerInterval);
    const idx = ui.timerPresets.indexOf(minutes);
    if (idx >= 0) ui.timerPresetIdx = idx;
    ui.timerSeconds = minutes * 60;
    ui.timerRunning = false;
    toggleTimer();
  }

  // ==================== SIDEBAR & HEADER ====================
  function updateGlobalProgress() {
    const total = CURRICULUM.programs.length;
    const done = CURRICULUM.programs.filter((p) => isUnitDone(p.id)).length;
    const text = document.getElementById('globalProgressText');
    if (text) text.textContent = `${done} of ${total} tested`;
  }

  function renderSidebar() {
    document.querySelectorAll('.nav-link').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === ui.view);
    });

    const list = document.getElementById('programNavList');
    if (!list) return;
    list.innerHTML = CURRICULUM.programs.map((p) => {
      const done = isUnitDone(p.id);
      const active = ui.view === 'program' && ui.programId === p.id;
      return `
        <button class="prog-item ${active ? 'active' : ''}" data-prog-id="${p.id}">
          <span class="prog-item-left">
            <span class="prog-index">P${esc(p.number)}</span>
            <span class="prog-label">${esc(p.shortTitle)}</span>
          </span>
          ${done ? '<span class="done-mark">OK</span>' : ''}
        </button>
      `;
    }).join('');

    list.querySelectorAll('.prog-item').forEach((btn) => {
      btn.addEventListener('click', () => openProgram(btn.dataset.progId, 'read'));
    });
  }

  function closeMobileSidebar() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebarBackdrop')?.classList.remove('open');
  }

  function openMobileSidebar() {
    document.getElementById('sidebar')?.classList.add('open');
    document.getElementById('sidebarBackdrop')?.classList.add('open');
  }

  function openProgram(progId, tab = 'read') {
    SIMULATORS?.cleanup();
    const prog = getProgram(progId);
    ui.view = 'program';
    ui.programId = prog.id;
    ui.programTab = tab;
    ui.readFile = prog.entryFile;
    ui.activeFile = prog.entryFile;
    ui.showDiff = false;
    ui.blanksValues = {};
    closeMobileSidebar();
    renderSidebar();
    renderMain();
    window.scrollTo(0, 0);
  }

  function switchView(view) {
    SIMULATORS?.cleanup();
    ui.view = view;
    closeMobileSidebar();
    renderSidebar();
    renderMain();
    window.scrollTo(0, 0);
  }

  // ==================== SCHEDULE & LIVE CLOCK ====================
  const BREAKS_AFTER_BLOCK = {
    1: { label: 'Short break', minutes: 10 },
    2: { label: 'Short break', minutes: 15 },
    3: { label: 'Meal / rest break', minutes: 25 },
    4: { label: 'Short break', minutes: 10 }
  };

  function getNowMinutes() {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }

  function parseTimeToMins(hhmm) {
    const m = String(hhmm || currentHHMM()).match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return getNowMinutes();
    return Number(m[1]) * 60 + Number(m[2]);
  }

  function formatClock(totalMins) {
    const wrapped = ((totalMins % 1440) + 1440) % 1440;
    const h24 = Math.floor(wrapped / 60);
    const min = wrapped % 60;
    const suffix = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(min).padStart(2, '0')} ${suffix}`;
  }

  function formatSlot(startMin, endMin) {
    return `${formatClock(startMin)} - ${formatClock(endMin)}`;
  }

  function buildDaySchedule() {
    let cursor = parseTimeToMins(state.startTime || currentHHMM());
    const blocks = [];
    const progSlots = {};

    for (const block of CURRICULUM.studyBlocks) {
      const blockStart = cursor;
      const items = [];
      for (const pid of block.programs) {
        const p = getProgram(pid);
        if (isUnitDone(pid)) {
          progSlots[pid] = null;
          items.push({ program: p, slot: null, preStudied: true });
          continue;
        }
        const start = cursor;
        const end = cursor + p.estMinutes;
        cursor = end;
        const slot = { start, end, label: formatSlot(start, end) };
        progSlots[pid] = slot;
        items.push({ program: p, slot, preStudied: false });
      }
      const blockEnd = cursor;
      const hasRemaining = blockEnd > blockStart;
      const brk = hasRemaining ? BREAKS_AFTER_BLOCK[block.id] : null;
      let breakInfo = null;
      if (brk) {
        breakInfo = {
          label: brk.label,
          minutes: brk.minutes,
          start: cursor,
          end: cursor + brk.minutes,
          range: formatSlot(cursor, cursor + brk.minutes)
        };
        cursor += brk.minutes;
      }
      blocks.push({
        block,
        start: blockStart,
        end: blockEnd,
        range: hasRemaining ? formatSlot(blockStart, blockEnd) : 'Completed',
        items,
        breakInfo
      });
    }

    const revStart = cursor;
    const examSlot = { start: cursor, end: cursor + 30, mins: 30, label: formatSlot(cursor, cursor + 30) };
    cursor += 30;
    const vivaSlot = { start: cursor, end: cursor + 20, mins: 20, label: formatSlot(cursor, cursor + 20) };
    cursor += 20;
    const revEnd = cursor;

    return {
      startLabel: formatClock(parseTimeToMins(state.startTime || currentHHMM())),
      endLabel: formatClock(revEnd),
      blocks,
      progSlots,
      revision: {
        range: formatSlot(revStart, revEnd),
        examSlot,
        vivaSlot
      }
    };
  }

  function updateLiveClock() {
    const el = document.getElementById('liveClock');
    if (!el) return;
    el.textContent = formatClock(getNowMinutes());
  }

  // ==================== STUDY PLAN (OVERVIEW) ====================
  function renderDashboard(root) {
    const orderedIds = CURRICULUM.studyBlocks.flatMap((b) => b.programs);
    const doneCount = orderedIds.filter((id) => isUnitDone(id)).length;
    const nextPendingId = orderedIds.find((id) => !isUnitDone(id)) || null;
    const nextUnit = getProgram(nextPendingId || orderedIds[0]);
    const sched = buildDaySchedule();
    const nowMin = getNowMinutes();

    // Highlight active slot if live clock matches one; otherwise highlight the next pending program as "Now"
    let activeNowProgId = null;
    for (const pid of orderedIds) {
      const sl = sched.progSlots[pid];
      if (sl && nowMin >= sl.start && nowMin < sl.end) {
        activeNowProgId = pid;
        break;
      }
    }
    if (!activeNowProgId && nextPendingId) {
      activeNowProgId = nextPendingId;
    }

    root.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">1-Day CN Lab Study Plan (${esc(sched.startLabel)} &ndash; ${esc(sched.endLabel)})</h1>
          <p class="page-subtitle">${doneCount} of ${orderedIds.length} programs tested. Click any program to read the exact PDF code, interact with its live simulator, practice fill-in-the-blanks, and pass automated checks.</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <label class="start-time-control">
            Start:
            <input type="time" id="startTimeInput" class="time-input" value="${esc(state.startTime || currentHHMM())}">
          </label>
          <button class="btn btn-sm" id="setStartNowBtn" title="Shift schedule to start from current local time">Set to now</button>
          <button class="btn btn-primary" id="startNextBtn">Open Program ${esc(nextUnit.number)} &rarr;</button>
        </div>
      </div>

      ${sched.blocks.map((b) => `
        <section class="plan-group">
          <div class="plan-group-head">
            <h2 class="plan-group-title">${esc(b.block.title)}</h2>
            <span class="plan-group-meta">${esc(b.range)} &middot; ${esc(b.block.goal)}</span>
          </div>
          <table class="plan-table">
            <tbody>
              ${b.items.map(({ program: p, slot }) => {
                const pr = getProgress(p.id);
                const isNow = !pr.test && p.id === activeNowProgId;
                const statusText = pr.test ? 'Done' : (isNow ? 'Now' : (pr.blanks || pr.read ? 'Started' : 'To do'));
                const statusCls = pr.test ? 'status-done' : (isNow ? 'status-now' : 'status-todo');
                const timeCell = slot
                  ? `${esc(slot.label)}<div style="font-size:11px;color:var(--text-muted);">${p.estMinutes} min</div>`
                  : `<span style="color:var(--pass);">Studied</span><div style="font-size:11px;color:var(--text-muted);">Skipped in timer</div>`;
                return `
                  <tr data-open-prog="${p.id}" class="${isNow ? 'plan-row-now' : ''}">
                    <td class="plan-num">P${esc(p.number)}</td>
                    <td>
                      <div class="plan-name">${esc(p.title)}</div>
                      <div class="plan-desc">${esc(p.summary)}</div>
                    </td>
                    <td class="plan-tech">${esc(p.tech)}</td>
                    <td class="plan-time">${timeCell}</td>
                    <td class="plan-status ${statusCls}">${statusText}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </section>
        ${b.breakInfo ? `
          <div class="break-row">
            <span>${esc(b.breakInfo.label)} (${b.breakInfo.minutes} min)</span>
            <span class="break-time">${esc(b.breakInfo.range)}</span>
          </div>
        ` : ''}
      `).join('')}

      <section class="plan-group">
        <div class="plan-group-head">
          <h2 class="plan-group-title">Part 5: Final Revision &amp; Practice</h2>
          <span class="plan-group-meta">${esc(sched.revision.range)} &middot; Blind recall &amp; 50 viva questions</span>
        </div>
        <table class="plan-table">
          <tbody>
            <tr data-jump-view="exam" class="${!nextPendingId && nowMin >= sched.revision.examSlot.start && nowMin < sched.revision.examSlot.end ? 'plan-row-now' : ''}">
              <td class="plan-num">Exam</td>
              <td>
                <div class="plan-name">Mock Exam (Blind Practice)</div>
                <div class="plan-desc">Draw random NS2 (1–3) or Java (4–10) programs and write them from an empty sheet against automated checks.</div>
              </td>
              <td class="plan-tech">30m Timed</td>
              <td class="plan-time">${esc(sched.revision.examSlot.label)}<div style="font-size:11px;color:var(--text-muted);">${sched.revision.examSlot.mins} min</div></td>
              <td class="plan-status status-todo">Practice</td>
            </tr>
            <tr data-jump-view="viva" class="${!nextPendingId && nowMin >= sched.revision.vivaSlot.start && nowMin < sched.revision.vivaSlot.end ? 'plan-row-now' : ''}">
              <td class="plan-num">Viva</td>
              <td>
                <div class="plan-name">Viva Q&amp;A Revision</div>
                <div class="plan-desc">Review all 50 high-yield viva questions (5 per program) and mark each one reviewed.</div>
              </td>
              <td class="plan-tech">50 Q&amp;A</td>
              <td class="plan-time">${esc(sched.revision.vivaSlot.label)}<div style="font-size:11px;color:var(--text-muted);">${sched.revision.vivaSlot.mins} min</div></td>
              <td class="plan-status status-todo">Review</td>
            </tr>
          </tbody>
        </table>
      </section>

      <details class="panel" style="padding:12px 16px;">
        <summary style="cursor:pointer;font-weight:600;font-size:13.5px;">PDF manual typos &amp; exam pitfalls (${CURRICULUM.manualGotchas.length} critical fixes)</summary>
        <ul class="notes-list" style="margin-top:12px;">
          ${CURRICULUM.manualGotchas.map((g) => `
            <li><strong>${esc(g.program)} &mdash; ${esc(g.title)}:</strong> ${esc(g.detail)}</li>
          `).join('')}
        </ul>
      </details>
    `;

    root.querySelector('#startTimeInput').addEventListener('change', (e) => {
      state.startTime = e.target.value || currentHHMM();
      state.startTimeCustom = true;
      saveState();
      renderDashboard(root);
    });
    root.querySelector('#setStartNowBtn').addEventListener('click', () => {
      state.startTime = currentHHMM();
      state.startTimeCustom = true;
      saveState();
      renderDashboard(root);
    });
    root.querySelector('#startNextBtn').addEventListener('click', () => openProgram(nextUnit.id, 'read'));
    root.querySelectorAll('[data-open-prog]').forEach((row) => {
      row.addEventListener('click', () => openProgram(row.dataset.openProg, 'read'));
    });
    root.querySelectorAll('[data-jump-view]').forEach((row) => {
      row.addEventListener('click', () => switchView(row.dataset.jumpView));
    });
  }

  // ==================== PROGRAM VIEW SHELL ====================
  function renderProgramView(root) {
    SIMULATORS?.cleanup();
    const prog = getProgram(ui.programId);
    const pr = getProgress(prog.id);
    const slot = buildDaySchedule().progSlots[prog.id];
    const idx = CURRICULUM.programs.findIndex((p) => p.id === prog.id);
    const prevProg = idx > 0 ? CURRICULUM.programs[idx - 1] : null;
    const nextProg = idx < CURRICULUM.programs.length - 1 ? CURRICULUM.programs[idx + 1] : null;

    root.innerHTML = `
      <div class="page-head" style="margin-bottom:14px;">
        <div>
          <h1 class="page-title">Program ${esc(prog.number)}: ${esc(prog.title)}</h1>
          <p class="page-subtitle">${slot ? `${esc(slot.label)} &middot; ` : ''}${esc(prog.entryFile)} &middot; ${esc(prog.tech)} &middot; ${prog.estMinutes} min</p>
        </div>
        <div style="display:flex;gap:6px;">
          ${prevProg ? `<button class="btn btn-sm" id="prevProgBtn">&larr; Prog ${esc(prevProg.number)}</button>` : ''}
          ${nextProg ? `<button class="btn btn-sm" id="nextProgBtn">Prog ${esc(nextProg.number)} &rarr;</button>` : ''}
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn ${ui.programTab === 'read' ? 'active' : ''}" data-tab="read">1. Read &amp; Output</button>
        <button class="tab-btn ${ui.programTab === 'blanks' ? 'active' : ''}" data-tab="blanks">2. Fill Blanks${pr.blanks ? ' (done)' : ''}</button>
        <button class="tab-btn ${ui.programTab === 'lab' ? 'active' : ''}" data-tab="lab">3. Code &amp; Test${pr.test ? ' (passed)' : ''}</button>
      </div>

      <div id="programTabBody"></div>
    `;

    root.querySelector('#prevProgBtn')?.addEventListener('click', () => openProgram(prevProg.id, 'read'));
    root.querySelector('#nextProgBtn')?.addEventListener('click', () => openProgram(nextProg.id, 'read'));
    root.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        SIMULATORS?.cleanup();
        ui.programTab = btn.dataset.tab;
        renderProgramView(root);
      });
    });

    const body = root.querySelector('#programTabBody');
    if (ui.programTab === 'read') renderReadTab(body, prog);
    else if (ui.programTab === 'blanks') renderBlanksTab(body, prog);
    else renderLabTab(body, prog);
  }

  // ==================== TAB 1: READ & INTERACTIVE SIMULATOR ====================
  function renderNumberedCode(code) {
    return String(code)
      .split('\n')
      .map((line, idx) => `<div class="code-line"><span class="code-ln">${idx + 1}</span><span class="code-src">${esc(line)}</span></div>`)
      .join('');
  }

  function renderReadTab(body, prog) {
    if (!ui.readFile || !prog.files.some((f) => f.name === ui.readFile)) {
      ui.readFile = prog.entryFile;
    }
    const currentFile = prog.files.find((f) => f.name === ui.readFile) || prog.files[0];

    body.innerHTML = `
      <div class="question-block">${esc(prog.prompt)}</div>

      <div class="run-cmd-bar">
        <span class="run-cmd-label">Run commands</span>
        <span class="run-cmd-code">${esc(prog.runCommands)}</span>
      </div>

      <div class="read-grid">
        <div>
          <div class="section-label">Program code (${prog.files.length > 1 ? `${prog.files.length} files` : esc(currentFile.name)})</div>
          <div class="full-code-box">
            <div class="pane-head">
              <div class="file-tabs">
                ${prog.files.map((f) => `
                  <button class="file-tab ${ui.readFile === f.name ? 'active' : ''}" data-read-file="${esc(f.name)}">${esc(f.name)}</button>
                `).join('')}
              </div>
              <button class="btn btn-sm" id="copyFullCodeBtn">Copy</button>
            </div>
            <div class="code-numbered">${renderNumberedCode(currentFile.solution)}</div>
          </div>

          <div class="section-label">What each part does</div>
          <div class="explain-list">
            ${prog.annotatedSections.map((sec, i) => `
              <div class="explain-item">
                <span class="explain-num">${i + 1}</span>
                <div>
                  <div class="explain-title">${esc(sec.title)}</div>
                  <p class="explain-body">${esc(sec.explanation)}</p>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="notes-box">
            <div class="notes-box-title">Watch out for (exam traps &amp; PDF fixes)</div>
            <ul class="notes-list">
              ${prog.gotchas.map((g) => `<li>${esc(g)}</li>`).join('')}
            </ul>
          </div>
        </div>

        <div class="read-sticky">
          <div class="section-label">Interactive live simulator</div>
          <div class="demo-box">
            <div class="demo-bar">
              <span class="demo-bar-file">Program ${esc(prog.number)} Simulator</span>
              <span>${esc(prog.tech)}</span>
            </div>
            <div id="liveSimHost"></div>
          </div>

          <div class="panel" style="margin-top:14px;">
            <div class="section-label" style="margin-bottom:8px;">Outline to remember</div>
            <ol style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary);">
              ${prog.mentalModel.map((m) => `<li style="margin-bottom:4px;"><strong style="color:var(--text);">${esc(m.step.replace(/^\d+\.\s*/, ''))}:</strong> ${esc(m.summary)}</li>`).join('')}
            </ol>
            <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">
              <button class="btn btn-primary" id="goBlanksBtn">Practice Fill Blanks &rarr;</button>
              <button class="btn" id="goLabBtn">Open in Editor</button>
            </div>
          </div>
        </div>
      </div>
    `;

    SIMULATORS?.mount(prog.id, body.querySelector('#liveSimHost'));

    body.querySelectorAll('[data-read-file]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.readFile = btn.dataset.readFile;
        renderReadTab(body, prog);
      });
    });

    body.querySelector('#copyFullCodeBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(currentFile.solution);
        showToast(`Copied ${currentFile.name}.`);
      } catch (_) {
        showToast('Select and copy directly.');
      }
    });

    body.querySelector('#goBlanksBtn').addEventListener('click', () => {
      setProgress(prog.id, 'read', true);
      ui.programTab = 'blanks';
      renderProgramView(document.getElementById('mainContent'));
    });
    body.querySelector('#goLabBtn').addEventListener('click', () => {
      setProgress(prog.id, 'read', true);
      ui.programTab = 'lab';
      renderProgramView(document.getElementById('mainContent'));
    });
  }

  // ==================== TAB 2: FILL BLANKS ====================
  function renderBlanksTab(body, prog) {
    const drill = prog.blanksDrill;
    const activeBlanks = ui.blanksLevel === 'hard'
      ? drill.blanks
      : drill.blanks.filter((b) => b.level === 'guided');
    const activeMap = new Map(activeBlanks.map((b) => [b.id, b]));
    const allMap = new Map(drill.blanks.map((b) => [b.id, b]));

    const parts = drill.template.split(/(\{\{b\d+\}\})/g);
    const renderedHtml = parts.map((chunk) => {
      const m = chunk.match(/^\{\{(b\d+)\}\}$/);
      if (!m) return esc(chunk);
      const id = m[1];
      const spec = activeMap.get(id);
      if (!spec) return esc(allMap.get(id)?.answer || '');
      const val = ui.blanksValues[id] || '';
      const widthCh = Math.max(spec.answer.length + 3, 7);
      return `<input type="text" class="blank-input" data-blank-id="${id}" value="${esc(val)}" style="width:${widthCh}ch" autocomplete="off" spellcheck="false" aria-label="${esc(spec.hint)}">`;
    }).join('');

    body.innerHTML = `
      <div class="panel">
        <div class="blanks-bar">
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <button class="btn btn-sm ${ui.blanksLevel === 'guided' ? 'btn-active' : ''}" id="levelGuidedBtn">Basic (${drill.blanks.filter((b) => b.level === 'guided').length} blanks)</button>
            <button class="btn btn-sm ${ui.blanksLevel === 'hard' ? 'btn-active' : ''}" id="levelHardBtn">More blanks (${drill.blanks.length})</button>
            <span id="blanksScore"></span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-primary" id="checkBlanksBtn">Check</button>
            <button class="btn btn-sm" id="revealBlanksBtn">Show answers</button>
            <button class="btn btn-sm btn-ghost" id="resetBlanksBtn">Clear</button>
          </div>
        </div>

        <div class="blanks-code">${renderedHtml}</div>
        <div class="active-hint" id="activeHint">Click any blank to see a hint. Press Enter to jump to the next blank.</div>

        <div style="display:flex;justify-content:flex-end;margin-top:12px;">
          <button class="btn btn-primary" id="blanksNextLabBtn">Next: Code &amp; Test &rarr;</button>
        </div>
      </div>
    `;

    const inputs = Array.from(body.querySelectorAll('.blank-input'));
    const hintBox = body.querySelector('#activeHint');

    function gradeBlanks() {
      let correctCount = 0;
      for (const b of activeBlanks) {
        const raw = (ui.blanksValues[b.id] || '').trim();
        const accepted = (b.accept || [b.answer]).map((s) => s.trim().toLowerCase());
        const ok = accepted.includes(raw.toLowerCase());
        if (ok) correctCount++;
        inputs.filter((inp) => inp.dataset.blankId === b.id).forEach((inp) => {
          inp.classList.toggle('correct', ok);
          inp.classList.toggle('wrong', !ok);
        });
      }
      const pct = Math.round((correctCount / activeBlanks.length) * 100);
      const scoreEl = body.querySelector('#blanksScore');
      scoreEl.innerHTML = `<span class="score-inline ${pct >= 90 ? 'score-pass' : 'score-warn'}">${correctCount}/${activeBlanks.length} correct (${pct}%)</span>`;
      if (pct >= 90) {
        setProgress(prog.id, 'blanks', true);
        showToast(`Fill Blanks passed (${pct}%).`);
      }
    }

    inputs.forEach((inp, idx) => {
      inp.addEventListener('focus', () => {
        const spec = activeMap.get(inp.dataset.blankId);
        if (spec) hintBox.textContent = `Hint: ${spec.hint}`;
      });
      inp.addEventListener('input', () => {
        const id = inp.dataset.blankId;
        ui.blanksValues[id] = inp.value;
        inputs.filter((o) => o !== inp && o.dataset.blankId === id).forEach((o) => { o.value = inp.value; });
        inp.classList.remove('correct', 'wrong');
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (idx < inputs.length - 1) {
            inputs[idx + 1].focus();
          } else {
            gradeBlanks();
          }
        }
      });
    });

    body.querySelector('#checkBlanksBtn').addEventListener('click', gradeBlanks);
    body.querySelector('#levelGuidedBtn').addEventListener('click', () => { ui.blanksLevel = 'guided'; renderBlanksTab(body, prog); });
    body.querySelector('#levelHardBtn').addEventListener('click', () => { ui.blanksLevel = 'hard'; renderBlanksTab(body, prog); });
    body.querySelector('#revealBlanksBtn').addEventListener('click', () => {
      activeBlanks.forEach((b) => { ui.blanksValues[b.id] = b.answer; });
      renderBlanksTab(body, prog);
    });
    body.querySelector('#resetBlanksBtn').addEventListener('click', () => {
      ui.blanksValues = {};
      renderBlanksTab(body, prog);
    });
    body.querySelector('#blanksNextLabBtn').addEventListener('click', () => {
      ui.programTab = 'lab';
      renderProgramView(document.getElementById('mainContent'));
    });
  }

  // ==================== LCS LINE DIFF RENDERER ====================
  function renderLcsDiffHtml(userText, refText) {
    const ops = TESTER.computeLcsDiff(userText, refText);
    return ops.map((op) => {
      if (op.type === 'same') return `<div class="diff-line diff-same">  ${esc(op.text)}</div>`;
      if (op.type === 'del') return `<div class="diff-line diff-del">- ${esc(op.text)}</div>`;
      return `<div class="diff-line diff-add">+ ${esc(op.text)}</div>`;
    }).join('');
  }

  // ==================== TAB 3: CODE & TEST ====================
  function renderTestResultsHtml(res, prog) {
    if (!res || !res.tests) {
      return `
        <div class="checks-head">
          <span>Automated Checks</span>
          <span style="font-weight:400;color:var(--text-muted);font-size:12px;">Press Run &amp; Test</span>
        </div>
        <div style="font-size:13px;color:var(--text-secondary);">Checks verify every required construct, protocol detail, and PDF bug fix for Program ${esc(prog.number)}.</div>
      `;
    }
    const passed = res.tests.filter((t) => t.pass).length;
    const total = res.tests.length;
    const allPass = passed === total && total > 0;
    return `
      <div class="checks-head">
        <span>Automated Checks</span>
        <span class="score-inline ${allPass ? 'score-pass' : 'score-warn'}">${passed}/${total} passed</span>
      </div>
      ${res.tests.map((t) => `
        <div class="check-row ${t.pass ? 'pass' : 'fail'}">
          <span class="check-tag">${t.pass ? 'PASS' : 'FAIL'}</span>
          <div>
            <div>${esc(t.name)}</div>
            ${(!t.pass && t.hint) ? `<div class="check-hint">${esc(t.hint)}</div>` : ''}
          </div>
        </div>
      `).join('')}
    `;
  }

  function renderLabTab(body, prog, options = {}) {
    const isExamMode = Boolean(options.examMode);
    const filesMap = getDraftFiles(prog);
    if (!ui.activeFile || !Object.prototype.hasOwnProperty.call(filesMap, ui.activeFile)) {
      ui.activeFile = prog.entryFile;
    }
    const lastRes = ui.lastTestResults[prog.id];

    body.innerHTML = `
      <div class="lab-bar">
        <div class="lab-bar-group">
          ${!isExamMode ? `
            <span style="font-size:12.5px;color:var(--text-muted);">Load:</span>
            <button class="btn btn-sm" id="loadSolutionBtn">Full code</button>
            <button class="btn btn-sm" id="loadScaffoldBtn">With hints</button>
            <button class="btn btn-sm" id="loadBlankBtn">Empty</button>
            <button class="btn btn-sm btn-ghost" id="toggleDiffBtn">${ui.showDiff ? 'Hide diff' : 'Compare diff'}</button>
          ` : `
            <span style="font-size:12.5px;font-weight:600;color:var(--fail);">Mock Exam mode &mdash; solution &amp; diff hidden</span>
          `}
        </div>
        <div class="lab-bar-group">
          <button class="btn btn-primary" id="runAndTestBtn">Run &amp; Test (Ctrl+Enter)</button>
        </div>
      </div>

      <div class="lab-grid">
        <div class="pane">
          <div class="pane-head">
            <div class="file-tabs">
              ${prog.files.map((f) => `
                <button class="file-tab ${ui.activeFile === f.name ? 'active' : ''}" data-file="${esc(f.name)}">${esc(f.name)}</button>
              `).join('')}
            </div>
            <span style="font-family:var(--mono);font-size:11.5px;color:var(--text-muted);">${esc(prog.tech)}</span>
          </div>
          <textarea id="codeEditor" class="code-editor" spellcheck="false" autocomplete="off">${esc(filesMap[ui.activeFile] || '')}</textarea>
          <div class="pane-foot">
            <span>Tab = 2 spaces &middot; saved automatically</span>
            <span id="lineCountBadge">${(filesMap[ui.activeFile] || '').split('\n').length} lines</span>
          </div>
        </div>

        <div class="pane">
          <div class="pane-head">
            <span style="font-size:12.5px;font-weight:600;">Verification Output</span>
            <span style="font-family:var(--mono);font-size:11.5px;color:var(--text-muted);">${esc(prog.entryFile)}</span>
          </div>
          <div id="labConsoleOutput" class="lab-console">${esc(lastRes?.consoleOutput || `Ready. Click "Run & Test" (or Ctrl+Enter) to validate Program ${prog.number}.\n\nCommands: ${prog.runCommands}`)}</div>
          <div id="testsPanel" class="checks-panel">
            ${renderTestResultsHtml(lastRes, prog)}
          </div>
        </div>
      </div>

      ${(!isExamMode && ui.showDiff) ? `
        <div class="diff-panel">
          <div class="pane-head" style="background:#262626;border-bottom-color:#3a3a3a;color:#e5e5e5;">
            <span style="font-size:12px;">LCS Diff: your ${esc(ui.activeFile)} (-) vs reference (+)</span>
            <button class="btn btn-sm" id="closeDiffBtn" style="background:#333;color:#fff;border-color:#555;">Close</button>
          </div>
          <div style="max-height:320px;overflow:auto;padding:8px 0;">
            ${renderLcsDiffHtml(filesMap[ui.activeFile] || '', (prog.files.find((f) => f.name === ui.activeFile) || prog.files[0]).solution)}
          </div>
        </div>
      ` : ''}
    `;

    const editor = body.querySelector('#codeEditor');
    editor.addEventListener('input', () => {
      setDraftFile(prog.id, ui.activeFile, editor.value);
      const lc = body.querySelector('#lineCountBadge');
      if (lc) lc.textContent = `${editor.value.split('\n').length} lines`;
    });

    editor.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        editor.value = editor.value.slice(0, start) + '  ' + editor.value.slice(end);
        editor.selectionStart = editor.selectionEnd = start + 2;
        setDraftFile(prog.id, ui.activeFile, editor.value);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        executeAndGrade(body, prog, isExamMode);
      }
    });

    body.querySelectorAll('.file-tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        ui.activeFile = tabBtn.dataset.file;
        renderLabTab(body, prog, options);
      });
    });

    body.querySelector('#loadBlankBtn')?.addEventListener('click', () => {
      applyStarter(prog, 'blank');
      renderLabTab(body, prog, options);
    });
    body.querySelector('#loadScaffoldBtn')?.addEventListener('click', () => {
      applyStarter(prog, 'scaffold');
      renderLabTab(body, prog, options);
    });
    body.querySelector('#loadSolutionBtn')?.addEventListener('click', () => {
      applyStarter(prog, 'solution');
      renderLabTab(body, prog, options);
    });
    body.querySelector('#toggleDiffBtn')?.addEventListener('click', () => {
      ui.showDiff = !ui.showDiff;
      renderLabTab(body, prog, options);
    });
    body.querySelector('#closeDiffBtn')?.addEventListener('click', () => {
      ui.showDiff = false;
      renderLabTab(body, prog, options);
    });

    body.querySelector('#runAndTestBtn').addEventListener('click', () => executeAndGrade(body, prog, isExamMode));
  }

  function executeAndGrade(body, prog, isExamMode) {
    const filesMap = getDraftFiles(prog);
    const result = TESTER.runProgramTests(prog.id, filesMap);
    ui.lastTestResults[prog.id] = result;

    const outEl = body.querySelector('#labConsoleOutput');
    if (outEl) outEl.textContent = result.consoleOutput;

    const testsPanel = body.querySelector('#testsPanel');
    if (testsPanel) testsPanel.innerHTML = renderTestResultsHtml(result, prog);

    if (result.ok) {
      setProgress(prog.id, 'test', true);
      showToast(`Program ${prog.number}: all ${result.tests.length} checks passed.`);
      if (isExamMode) {
        const elapsed = Math.round((Date.now() - ui.examStartedAt) / 1000);
        const banner = document.getElementById('examStatusBanner');
        if (banner) {
          banner.innerHTML = `<span class="score-inline score-pass">Passed (${result.tests.length}/${result.tests.length}) in ${formatMMSS(elapsed)}</span>`;
        }
      }
    } else {
      const passed = result.tests.filter((t) => t.pass).length;
      showToast(`${passed} of ${result.tests.length} checks passed.`);
    }
  }

  // ==================== MOCK EXAM ====================
  function getExamPoolPrograms() {
    if (ui.examPool === 'ns2') return CURRICULUM.programs.filter((p) => p.category === 'ns2');
    if (ui.examPool === 'java') return CURRICULUM.programs.filter((p) => p.category === 'java');
    return CURRICULUM.programs;
  }

  function renderExamView(root) {
    if (!ui.examProgramId) {
      const pool = getExamPoolPrograms();
      root.innerHTML = `
        <div class="page-head">
          <div>
            <h1 class="page-title">Mock Exam</h1>
            <p class="page-subtitle">Draw a random program (All 10, NS2 1–3, or Java 4–10) or pick one manually. Opens an empty editor, hides solution &amp; diff, and starts a 30-minute timer.</p>
          </div>
          <button class="btn btn-primary" id="drawRandomChitBtn">Draw Random Program</button>
        </div>

        <div class="exam-pool-bar">
          <span style="font-size:12.5px;color:var(--text-muted);">Random draw pool:</span>
          <button class="btn btn-sm ${ui.examPool === 'all' ? 'btn-active' : ''}" data-exam-pool="all">All 10</button>
          <button class="btn btn-sm ${ui.examPool === 'ns2' ? 'btn-active' : ''}" data-exam-pool="ns2">NS2 (1&ndash;3)</button>
          <button class="btn btn-sm ${ui.examPool === 'java' ? 'btn-active' : ''}" data-exam-pool="java">Java (4&ndash;10)</button>
        </div>

        <div class="panel">
          <div class="section-label">Or pick a specific program to write blind (${pool.length} in current pool)</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${CURRICULUM.programs.map((p) => `<button class="btn btn-sm" data-exam-pick="${p.id}">P${esc(p.number)} &middot; ${esc(p.shortTitle)}</button>`).join('')}
          </div>
        </div>
      `;

      const startExam = (progId) => {
        const prog = getProgram(progId);
        ui.examProgramId = prog.id;
        ui.examStartedAt = Date.now();
        ui.activeFile = prog.entryFile;
        applyStarter(prog, 'blank');
        startCustomTimer(30);
        renderExamView(root);
      };

      root.querySelectorAll('[data-exam-pool]').forEach((b) => {
        b.addEventListener('click', () => {
          ui.examPool = b.dataset.examPool;
          renderExamView(root);
        });
      });
      root.querySelector('#drawRandomChitBtn').addEventListener('click', () => {
        const candidates = getExamPoolPrograms();
        const rand = candidates[Math.floor(Math.random() * candidates.length)];
        startExam(rand.id);
      });
      root.querySelectorAll('[data-exam-pick]').forEach((b) => {
        b.addEventListener('click', () => startExam(b.dataset.examPick));
      });
      return;
    }

    const prog = getProgram(ui.examProgramId);
    root.innerHTML = `
      <div class="page-head" style="margin-bottom:14px;">
        <div>
          <h1 class="page-title">Mock Exam: Program ${esc(prog.number)} &mdash; ${esc(prog.title)}</h1>
          <p class="page-subtitle">Write from memory without hints or diff. Press Run &amp; Test (Ctrl+Enter) to grade your solution.</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span id="examStatusBanner"></span>
          <button class="btn btn-sm" id="drawAnotherBtn">Draw another</button>
          <button class="btn btn-sm btn-ghost" id="exitExamBtn">Exit</button>
        </div>
      </div>
      <div class="question-block">${esc(prog.prompt)}</div>
      <div id="examLabHost"></div>
    `;

    root.querySelector('#exitExamBtn').addEventListener('click', () => {
      ui.examProgramId = null;
      renderExamView(root);
    });
    root.querySelector('#drawAnotherBtn').addEventListener('click', () => {
      const pool = getExamPoolPrograms();
      const others = pool.filter((p) => p.id !== ui.examProgramId);
      const list = others.length ? others : pool;
      const next = list[Math.floor(Math.random() * list.length)];
      ui.examProgramId = next.id;
      ui.examStartedAt = Date.now();
      ui.activeFile = next.entryFile;
      applyStarter(next, 'blank');
      startCustomTimer(30);
      renderExamView(root);
    });

    renderLabTab(root.querySelector('#examLabHost'), prog, { examMode: true });
  }

  // ==================== VIVA Q&A ====================
  function renderVivaView(root) {
    const allCards = [];
    for (const p of CURRICULUM.programs) {
      p.viva.forEach((v, i) => {
        allCards.push({
          key: `${p.id}_${i}`,
          progId: p.id,
          progNum: p.number,
          progName: p.shortTitle,
          q: v.q,
          a: v.a,
          known: Boolean(state.vivaKnown[`${p.id}_${i}`])
        });
      });
    }

    const filtered = allCards.filter((c) => {
      if (ui.vivaFilter === 'all') return true;
      if (ui.vivaFilter === 'review') return !c.known;
      return c.progId === ui.vivaFilter;
    });
    const knownCount = allCards.filter((c) => c.known).length;

    root.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Viva Q&amp;A</h1>
          <p class="page-subtitle">${knownCount} of ${allCards.length} reviewed. Click any question to reveal the concise exam answer.</p>
        </div>
        <button class="btn btn-sm" id="toggleAllVivaBtn">Show / hide all answers</button>
      </div>

      <div class="viva-filters">
        <button class="btn btn-sm ${ui.vivaFilter === 'all' ? 'btn-active' : ''}" data-vf="all">All (${allCards.length})</button>
        <button class="btn btn-sm ${ui.vivaFilter === 'review' ? 'btn-active' : ''}" data-vf="review">Remaining (${allCards.length - knownCount})</button>
        ${CURRICULUM.programs.map((p) => `<button class="btn btn-sm ${ui.vivaFilter === p.id ? 'btn-active' : ''}" data-vf="${p.id}">P${esc(p.number)}</button>`).join('')}
      </div>

      <div class="viva-list">
        ${filtered.length === 0 ? `
          <div class="panel">All questions in this filter are marked reviewed.</div>
        ` : filtered.map((c) => {
          const isOpen = Boolean(ui.vivaOpen[c.key]);
          return `
            <div class="viva-item">
              <div class="viva-item-top" data-viva-toggle="${c.key}">
                <div>
                  <div class="viva-meta">Program ${esc(c.progNum)} &middot; ${esc(c.progName)}</div>
                  <div class="viva-q">${esc(c.q)}</div>
                </div>
                <button class="btn btn-sm ${c.known ? 'btn-active' : 'btn-ghost'}" data-viva-known="${c.key}">
                  ${c.known ? 'Reviewed' : 'Mark done'}
                </button>
              </div>
              ${isOpen ? `<div class="viva-a">${esc(c.a)}</div>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;

    root.querySelectorAll('[data-vf]').forEach((b) => {
      b.addEventListener('click', () => {
        ui.vivaFilter = b.dataset.vf;
        renderVivaView(root);
      });
    });

    root.querySelector('#toggleAllVivaBtn').addEventListener('click', () => {
      const anyClosed = filtered.some((c) => !ui.vivaOpen[c.key]);
      filtered.forEach((c) => { ui.vivaOpen[c.key] = anyClosed; });
      renderVivaView(root);
    });

    root.querySelectorAll('[data-viva-toggle]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-viva-known]')) return;
        const k = el.dataset.vivaToggle;
        ui.vivaOpen[k] = !ui.vivaOpen[k];
        renderVivaView(root);
      });
    });

    root.querySelectorAll('[data-viva-known]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const k = btn.dataset.vivaKnown;
        state.vivaKnown[k] = !state.vivaKnown[k];
        saveState();
        renderVivaView(root);
      });
    });
  }

  function renderMain() {
    const root = document.getElementById('mainContent');
    if (!root) return;
    if (ui.view === 'dashboard') renderDashboard(root);
    else if (ui.view === 'program') renderProgramView(root);
    else if (ui.view === 'exam') renderExamView(root);
    else if (ui.view === 'viva') renderVivaView(root);
  }

  // ==================== INIT ====================
  function init() {
    applyTheme();
    updateLiveClock();
    setInterval(updateLiveClock, 15000);
    updateTimerDisplay();
    updateGlobalProgress();
    renderSidebar();
    renderMain();

    document.getElementById('brandHome').addEventListener('click', (e) => {
      e.preventDefault();
      switchView('dashboard');
    });
    document.getElementById('sidebarToggle').addEventListener('click', () => {
      const sb = document.getElementById('sidebar');
      if (sb.classList.contains('open')) closeMobileSidebar();
      else openMobileSidebar();
    });
    document.getElementById('sidebarBackdrop')?.addEventListener('click', closeMobileSidebar);
    document.getElementById('sidebarCloseBtn')?.addEventListener('click', closeMobileSidebar);
    document.querySelectorAll('.nav-link').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      saveState();
      applyTheme();
    });
    document.getElementById('timerToggleBtn').addEventListener('click', toggleTimer);
    document.getElementById('timerPresetBtn').addEventListener('click', () => {
      clearInterval(ui.timerInterval);
      ui.timerRunning = false;
      ui.timerPresetIdx = (ui.timerPresetIdx + 1) % ui.timerPresets.length;
      ui.timerSeconds = ui.timerPresets[ui.timerPresetIdx] * 60;
      updateTimerDisplay();
    });
    document.getElementById('timerResetBtn').addEventListener('click', () => {
      clearInterval(ui.timerInterval);
      ui.timerRunning = false;
      ui.timerSeconds = ui.timerPresets[ui.timerPresetIdx] * 60;
      updateTimerDisplay();
    });
    document.getElementById('resetProgressBtn').addEventListener('click', () => {
      if (!confirm('Clear all saved drafts, viva checkmarks, and progress?')) return;
      state = defaultState();
      saveState();
      ui.lastTestResults = {};
      updateGlobalProgress();
      renderSidebar();
      renderMain();
      showToast('Progress cleared.');
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
