(function () {
  'use strict';

  let activeTimers = [];

  function cleanup() {
    for (const id of activeTimers) clearInterval(id);
    activeTimers = [];
  }

  function registerTimer(id) {
    activeTimers.push(id);
    return id;
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a;
  }

  function isPrime(n) {
    if (!Number.isInteger(n) || n < 2) return false;
    if (n === 2) return true;
    if (n % 2 === 0) return false;
    for (let i = 3; i * i <= n; i += 2) {
      if (n % i === 0) return false;
    }
    return true;
  }

  function rsaMult(x, y, n) {
    let k = 1;
    const modX = ((x % n) + n) % n;
    for (let j = 1; j <= y; j++) {
      k = (k * modX) % n;
    }
    return k;
  }

  function computeCrcCCITT(bits) {
    const g = [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const N = 17;
    const n = bits.length;
    const data = bits.concat(new Array(N - 1).fill(0));
    const runDiv = (arr) => {
      const cs = arr.slice(0, N);
      let i = N;
      do {
        if (cs[0] === 1) {
          for (let c = 0; c < N; c++) cs[c] = cs[c] === g[c] ? 0 : 1;
        }
        let c = 0;
        for (; c < N - 1; c++) cs[c] = cs[c + 1];
        cs[c] = i < arr.length ? arr[i] : 0;
        i++;
      } while (i <= n + N - 1);
      return cs;
    };
    const rem = runDiv(data);
    const checksum = rem.slice(0, N - 1);
    const codeword = bits.concat(checksum);
    return { g, augmented: data, checksum, codeword, runDiv };
  }

  // ==================== SIM 1: 3-NODE P2P (NS2) ====================
  function mountProg1(container) {
    const st = { qLimit: 0, bw: '100.0Mb' };

    function render() {
      const drops = st.qLimit === 0 ? (st.bw === '1.0Mb' ? 4 : st.bw === '10.0Mb' ? 2 : 1)
        : (st.qLimit === 2 ? (st.bw === '1.0Mb' ? 3 : 1) : 0);
      const linkColor = drops > 0 ? 'var(--fail)' : 'var(--pass)';
      const traceLines = [
        `<span class="sim-line-muted">+ 1.000000 0 1 tcp 40 ------- 0 0.0 2.0 0 0</span>`,
        `<span class="sim-line-muted">- 1.000000 0 1 tcp 40 ------- 0 0.0 2.0 0 0</span>`,
        `<span class="sim-line-muted">r 1.010003 0 1 tcp 40 ------- 0 0.0 2.0 0 0</span>`
      ];
      if (drops > 0) {
        for (let k = 0; k < drops; k++) {
          const ts = (1.010003 + k * 0.042).toFixed(6);
          traceLines.push(`<span class="sim-line-drop">d ${ts} 1 2 tcp 1500 ------- 0 0.0 2.0 ${k} ${k}   &lt;-- $1 == "d" (drop #${k + 1})</span>`);
        }
      } else {
        traceLines.push(`<span class="sim-line-ok">+ 1.010003 1 2 tcp 1500 ------- 0 0.0 2.0 0 0</span>`);
        traceLines.push(`<span class="sim-line-ok">- 1.010003 1 2 tcp 1500 ------- 0 0.0 2.0 0 0</span>`);
        traceLines.push(`<span class="sim-line-ok">r 1.020123 1 2 tcp 1500 ------- 0 0.0 2.0 0 0   &lt;-- delivered to n2</span>`);
      }

      container.innerHTML = `
        <div class="sim-body">
          <div class="sim-controls">
            <label class="sim-field">
              n1&rarr;n2 queue-limit:
              <select class="sim-select" id="s1Queue">
                <option value="50" ${st.qLimit === 50 ? 'selected' : ''}>50 (default)</option>
                <option value="2" ${st.qLimit === 2 ? 'selected' : ''}>2 (tight)</option>
                <option value="0" ${st.qLimit === 0 ? 'selected' : ''}>0 (PDF edit)</option>
              </select>
            </label>
            <label class="sim-field">
              Bandwidth:
              <select class="sim-select" id="s1Bw">
                <option value="100.0Mb" ${st.bw === '100.0Mb' ? 'selected' : ''}>100.0Mb</option>
                <option value="10.0Mb" ${st.bw === '10.0Mb' ? 'selected' : ''}>10.0Mb</option>
                <option value="1.0Mb" ${st.bw === '1.0Mb' ? 'selected' : ''}>1.0Mb</option>
              </select>
            </label>
          </div>

          <div class="sim-svg-wrap">
            <svg viewBox="0 0 420 142" role="img" aria-label="3-node point-to-point topology">
              <line x1="78" y1="88" x2="210" y2="34" stroke="var(--accent)" stroke-width="2.5"/>
              <line x1="210" y1="34" x2="342" y2="88" stroke="${linkColor}" stroke-width="2.5" stroke-dasharray="${drops > 0 ? '6,4' : ''}"/>
              <line x1="78" y1="88" x2="78" y2="122" stroke="var(--border-strong)" stroke-width="1.5"/>
              <line x1="342" y1="88" x2="342" y2="122" stroke="var(--border-strong)" stroke-width="1.5"/>
              <line x1="78" y1="122" x2="342" y2="122" stroke="#d97706" stroke-width="1.4" stroke-dasharray="4,3"/>
              <line x1="38" y1="122" x2="78" y2="122" stroke="var(--pass)" stroke-width="1.5"/>

              <text x="128" y="49" fill="var(--text-secondary)" font-size="10.5" font-family="var(--mono)">${esc(st.bw)} · q=50</text>
              <text x="262" y="49" fill="${linkColor}" font-size="10.5" font-weight="700" font-family="var(--mono)">${esc(st.bw)} · q=${st.qLimit}</text>
              ${drops > 0 ? `<text x="275" y="79" fill="var(--fail)" font-size="11" font-weight="700" font-family="var(--mono)">DROP (${drops})</text>` : ''}

              <circle cx="78" cy="88" r="16" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
              <text x="78" y="92" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700" font-family="var(--mono)">n0</text>

              <circle cx="210" cy="34" r="16" fill="var(--surface)" stroke="var(--text)" stroke-width="2"/>
              <text x="210" y="38" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700" font-family="var(--mono)">n1</text>

              <circle cx="342" cy="88" r="16" fill="var(--surface)" stroke="${linkColor}" stroke-width="2"/>
              <text x="342" y="92" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700" font-family="var(--mono)">n2</text>

              <rect x="18" y="112" width="38" height="19" rx="4" fill="var(--pass-bg)" stroke="var(--pass-border)"/>
              <text x="37" y="125" text-anchor="middle" fill="var(--pass)" font-size="10" font-weight="600" font-family="var(--mono)">ftp0</text>

              <rect x="61" y="112" width="36" height="19" rx="4" fill="var(--accent-bg)" stroke="var(--accent)"/>
              <text x="79" y="125" text-anchor="middle" fill="var(--accent)" font-size="10" font-weight="600" font-family="var(--mono)">tcp0</text>

              <rect x="321" y="112" width="42" height="19" rx="4" fill="var(--surface)" stroke="var(--border-strong)"/>
              <text x="342" y="125" text-anchor="middle" fill="var(--text)" font-size="10" font-weight="600" font-family="var(--mono)">sink1</text>
            </svg>
          </div>

          <div class="sim-stat-row">
            <span class="sim-pill">TCL: $ns queue-limit $n1 $n2 ${st.qLimit}</span>
            <span class="sim-pill ${drops > 0 ? 'fail' : 'pass'}">Dropped: ${drops}</span>
          </div>

          <div class="sim-terminal"><span class="sim-line-info">$ ns 23CP1.tcl   # writes out.tr &amp; out.nam</span>
${traceLines.join('\n')}

<span class="sim-line-info">$ awk -f 23CP1.awk out.tr</span>
<span class="${drops > 0 ? 'sim-line-drop' : 'sim-line-ok'}">no.of packet dropped=${drops}</span></div>
        </div>
      `;

      container.querySelector('#s1Queue').addEventListener('change', (e) => {
        st.qLimit = Number(e.target.value);
        render();
      });
      container.querySelector('#s1Bw').addEventListener('change', (e) => {
        st.bw = e.target.value;
        render();
      });
    }
    render();
  }

  // ==================== SIM 2: 6-NODE PING (NS2) ====================
  function mountProg2(container) {
    const st = { q34: 0, awkTarget: 'out.tr' };

    function render() {
      const dropsN4 = st.q34 === 0 ? 4 : 0;
      const awkResult = st.awkTarget === 'exp2.tcl' ? 0 : dropsN4;
      const link34Color = dropsN4 > 0 ? 'var(--fail)' : 'var(--pass)';

      const pingConsole = [];
      [1.0, 1.1, 1.2, 1.3].forEach((t, idx) => {
        if (dropsN4 === 0) {
          pingConsole.push(`<span class="sim-line-ok">Node 0 receives response from 4 with RTT=${(40.24 + idx * 0.02).toFixed(2)} ms</span>`);
        } else {
          pingConsole.push(`<span class="sim-line-drop">d ${(t + 0.01012).toFixed(6)} 3 4 ping 1500 --- n0->n4 dropped at n3 (q=0)</span>`);
        }
        pingConsole.push(`<span class="sim-line-ok">Node 1 receives response from 5 with RTT=${(40.24 + idx * 0.03).toFixed(2)} ms</span>`);
      });

      const trapNote = st.awkTarget === 'exp2.tcl'
        ? `\n<span class="sim-line-warn">! PDF BUG: exp2.tcl has no "d" trace rows, so AWK wrongly reports 0! Switch target to out.tr.</span>`
        : '';

      container.innerHTML = `
        <div class="sim-body">
          <div class="sim-controls">
            <label class="sim-field">
              n3&rarr;n4 queue-limit:
              <select class="sim-select" id="s2Queue">
                <option value="0" ${st.q34 === 0 ? 'selected' : ''}>0 (Drops n0&rarr;n4)</option>
                <option value="50" ${st.q34 === 50 ? 'selected' : ''}>50 (No drops)</option>
              </select>
            </label>
            <label class="sim-field">
              AWK input file:
              <select class="sim-select" id="s2Target">
                <option value="out.tr" ${st.awkTarget === 'out.tr' ? 'selected' : ''}>out.tr (Fixed)</option>
                <option value="exp2.tcl" ${st.awkTarget === 'exp2.tcl' ? 'selected' : ''}>exp2.tcl (PDF bug)</option>
              </select>
            </label>
          </div>

          <div class="sim-svg-wrap">
            <svg viewBox="0 0 420 156" role="img" aria-label="6-node ping topology around central node n3">
              <line x1="68" y1="28" x2="210" y2="78" stroke="var(--accent)" stroke-width="2"/>
              <line x1="68" y1="78" x2="210" y2="78" stroke="var(--pass)" stroke-width="2"/>
              <line x1="68" y1="128" x2="210" y2="78" stroke="var(--border-strong)" stroke-width="1.8"/>
              <line x1="210" y1="78" x2="352" y2="42" stroke="${link34Color}" stroke-width="2.4" stroke-dasharray="${dropsN4 > 0 ? '6,4' : ''}"/>
              <line x1="210" y1="78" x2="352" y2="116" stroke="var(--pass)" stroke-width="2"/>

              <text x="276" y="47" fill="${link34Color}" font-size="10.5" font-weight="700" font-family="var(--mono)">q=${st.q34}</text>
              <text x="276" y="114" fill="var(--pass)" font-size="10.5" font-family="var(--mono)">q=50</text>

              <circle cx="68" cy="28" r="15" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
              <text x="68" y="32" text-anchor="middle" fill="var(--text)" font-size="11" font-weight="700" font-family="var(--mono)">n0</text>
              <text x="22" y="32" fill="var(--accent)" font-size="10" font-family="var(--mono)">p0</text>

              <circle cx="68" cy="78" r="15" fill="var(--surface)" stroke="var(--pass)" stroke-width="2"/>
              <text x="68" y="82" text-anchor="middle" fill="var(--text)" font-size="11" font-weight="700" font-family="var(--mono)">n1</text>
              <text x="22" y="82" fill="var(--pass)" font-size="10" font-family="var(--mono)">p1</text>

              <circle cx="68" cy="128" r="15" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.8"/>
              <text x="68" y="132" text-anchor="middle" fill="var(--text-muted)" font-size="11" font-family="var(--mono)">n2</text>

              <circle cx="210" cy="78" r="18" fill="var(--surface)" stroke="var(--text)" stroke-width="2"/>
              <text x="210" y="82" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700" font-family="var(--mono)">n3</text>

              <circle cx="352" cy="42" r="15" fill="var(--surface)" stroke="${link34Color}" stroke-width="2"/>
              <text x="352" y="46" text-anchor="middle" fill="var(--text)" font-size="11" font-weight="700" font-family="var(--mono)">n4</text>
              <text x="378" y="46" fill="${link34Color}" font-size="10" font-family="var(--mono)">p3</text>

              <circle cx="352" cy="116" r="15" fill="var(--surface)" stroke="var(--pass)" stroke-width="2"/>
              <text x="352" y="120" text-anchor="middle" fill="var(--text)" font-size="11" font-weight="700" font-family="var(--mono)">n5</text>
              <text x="378" y="120" fill="var(--pass)" font-size="10" font-family="var(--mono)">p4</text>
            </svg>
          </div>

          <div class="sim-terminal"><span class="sim-line-info">$ ns exp2.tcl</span>
${pingConsole.join('\n')}

<span class="sim-line-info">$ awk -f exp2.awk ${esc(st.awkTarget)}</span>
<span class="${awkResult > 0 ? 'sim-line-drop' : 'sim-line-ok'}">No. of packets dropped = ${awkResult}</span>${trapNote}</div>
        </div>
      `;

      container.querySelector('#s2Queue').addEventListener('change', (e) => {
        st.q34 = Number(e.target.value);
        render();
      });
      container.querySelector('#s2Target').addEventListener('change', (e) => {
        st.awkTarget = e.target.value;
        render();
      });
    }
    render();
  }

  // ==================== SIM 3: ETHERNET LAN & XGRAPH ====================
  function mountProg3(container) {
    const st = { mode: 'ab', bwScale: 1 };

    // Realistic TCP Tahoe (drops to 1) vs TCP Reno (Fast Recovery halves cwnd)
    const baseTahoe = [
      [1.0, 1], [1.2, 2], [1.4, 4], [1.6, 8], [1.8, 14], [2.2, 18], [2.6, 22], [3.0, 26],
      [3.2, 1], [3.4, 2], [3.6, 4], [3.8, 8], [4.0, 13], [4.5, 15], [5.0, 18], [5.5, 21],
      [6.0, 24], [6.2, 1], [6.4, 2], [6.6, 4], [6.8, 8], [7.2, 12], [7.8, 16], [8.5, 20], [9.0, 22]
    ];
    const baseReno = [
      [1.0, 1], [1.2, 2], [1.4, 4], [1.6, 8], [1.8, 15], [2.2, 19], [2.6, 23], [3.0, 27],
      [3.2, 13.5], [3.8, 16], [4.4, 19], [5.0, 22], [5.6, 25], [6.2, 12.5], [6.8, 15.5],
      [7.4, 18.5], [8.0, 21.5], [8.6, 24], [9.0, 25.5]
    ];

    function render() {
      const W = 400, H = 175, padL = 36, padR = 14, padT = 16, padB = 26;
      const maxT = 9.5;
      const maxY = Math.round(30 * st.bwScale);
      const sx = (t) => padL + ((t - 1.0) / (maxT - 1.0)) * (W - padL - padR);
      const sy = (y) => H - padB - ((y * st.bwScale) / maxY) * (H - padT - padB);
      const toPath = (pts) => pts.map(([t, y], i) => `${i === 0 ? 'M' : 'L'}${sx(t).toFixed(1)},${sy(y).toFixed(1)}`).join(' ');

      const showA = st.mode === 'a' || st.mode === 'ab';
      const showB = st.mode === 'b' || st.mode === 'ab';
      const cmd = st.mode === 'ab' ? 'xgraph a b' : (st.mode === 'a' ? 'xgraph a' : 'xgraph b');

      container.innerHTML = `
        <div class="sim-body">
          <div class="sim-controls">
            <button class="btn btn-xs ${st.mode === 'ab' ? 'btn-active' : ''}" data-xg="ab">xgraph a b</button>
            <button class="btn btn-xs ${st.mode === 'a' ? 'btn-active' : ''}" data-xg="a">xgraph a (TCP)</button>
            <button class="btn btn-xs ${st.mode === 'b' ? 'btn-active' : ''}" data-xg="b">xgraph b (Reno)</button>
            <label class="sim-field" style="margin-left:auto;">
              LAN:
              <select class="sim-select" id="s3Bw">
                <option value="0.7" ${st.bwScale === 0.7 ? 'selected' : ''}>0.5Mb</option>
                <option value="1" ${st.bwScale === 1 ? 'selected' : ''}>1Mb</option>
                <option value="1.35" ${st.bwScale === 1.35 ? 'selected' : ''}>2Mb</option>
              </select>
            </label>
          </div>

          <div class="sim-svg-wrap">
            <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="xgraph congestion window comparison">
              <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="var(--border-strong)" stroke-width="1.2"/>
              <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="var(--border-strong)" stroke-width="1.2"/>
              ${[0.25, 0.5, 0.75, 1].map((frac) => {
                const gy = H - padB - frac * (H - padT - padB);
                const val = Math.round(maxY * frac);
                return `
                  <line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="var(--border)" stroke-dasharray="3,3"/>
                  <text x="${padL - 5}" y="${gy + 3}" text-anchor="end" fill="var(--text-muted)" font-size="9.5" font-family="var(--mono)">${val}</text>
                `;
              }).join('')}
              ${[1, 3, 5, 7, 9].map((t) => `
                <text x="${sx(t)}" y="${H - 9}" text-anchor="middle" fill="var(--text-muted)" font-size="9.5" font-family="var(--mono)">${t}s</text>
              `).join('')}
              <text x="12" y="${H / 2}" text-anchor="middle" transform="rotate(-90 12 ${H / 2})" fill="var(--text-muted)" font-size="9.5" font-family="var(--mono)">cwnd_</text>
              ${showA ? `<path d="${toPath(baseTahoe)}" fill="none" stroke="#2563eb" stroke-width="2.1"/>` : ''}
              ${showB ? `<path d="${toPath(baseReno)}" fill="none" stroke="#16a34a" stroke-width="2.1"/>` : ''}
            </svg>
          </div>

          <div class="sim-stat-row">
            <span class="sim-pill accent">Blue (a): TCP Tahoe — resets cwnd to 1</span>
            <span class="sim-pill pass">Green (b): TCP/Reno — halves cwnd (Fast Recovery)</span>
          </div>

          <div class="sim-terminal"><span class="sim-line-info">$ awk -f prg3.awk f1.tr &gt; a &amp;&amp; awk -f prg3.awk f2.tr &gt; b</span>
<span class="sim-line-info">$ ${cmd}</span>
<span class="sim-line-muted"># Sample extracted rows ($1=time, $7=cwnd_) from f1.tr (a) &amp; f2.tr (b):</span>
3.000000	${(26 * st.bwScale).toFixed(6)}   <span class="sim-line-muted"># TCP Tahoe peak before congestion</span>
3.200000	${(1 * st.bwScale).toFixed(6)}    <span class="sim-line-drop"># Tahoe drops to 1 MSS</span>
3.200000	${(13.5 * st.bwScale).toFixed(6)}  <span class="sim-line-ok"># TCP/Reno halves cwnd via Fast Recovery</span></div>
        </div>
      `;

      container.querySelectorAll('[data-xg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          st.mode = btn.dataset.xg;
          render();
        });
      });
      container.querySelector('#s3Bw').addEventListener('change', (e) => {
        st.bwScale = Number(e.target.value);
        render();
      });
    }
    render();
  }

  // ==================== SIM 4: CRC-CCITT 16-BIT ====================
  function mountProg4(container) {
    const st = { dataStr: '1011001', inject: 0, pos: 3 };

    function render() {
      const cleaned = st.dataStr.replace(/[^01]/g, '');
      const bits = (cleaned.length > 0 ? cleaned : '1011001').slice(0, 32).split('').map(Number);
      const { g, augmented, checksum, codeword, runDiv } = computeCrcCCITT(bits);
      const totalLen = codeword.length;
      const safePos = Math.max(0, Math.min(totalLen - 1, Number(st.pos) || 0));
      const received = codeword.slice();
      if (st.inject === 0) {
        received[safePos] = received[safePos] === 0 ? 1 : 0;
      }
      const rxRem = runDiv(received);
      const hasError = rxRem.slice(0, 16).some((b) => b !== 0);

      container.innerHTML = `
        <div class="sim-body">
          <div class="sim-controls">
            <label class="sim-field">
              Dataword:
              <input id="s4Data" class="sim-input sim-input-md" value="${esc(st.dataStr)}" placeholder="e.g. 1011001">
            </label>
            <label class="sim-field">
              Error Test:
              <select id="s4Inject" class="sim-select">
                <option value="0" ${st.inject === 0 ? 'selected' : ''}>0 (Yes - flip bit)</option>
                <option value="1" ${st.inject === 1 ? 'selected' : ''}>1 (No error)</option>
              </select>
            </label>
            ${st.inject === 0 ? `
              <label class="sim-field">
                Pos (0..${totalLen - 1}):
                <input id="s4Pos" type="number" min="0" max="${totalLen - 1}" class="sim-input sim-input-sm" value="${safePos}">
              </label>
            ` : ''}
          </div>

          <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:2px;">
            Received Codeword (${bits.length} data bits + 16 CRC bits${st.inject === 0 ? `, flipped index ${safePos}` : ''}):
          </div>
          <div class="bit-row">
            ${received.map((b, idx) => {
              const cls = ['bit-cell'];
              if (idx >= bits.length) cls.push('crc-bit');
              if (st.inject === 0 && idx === safePos) cls.push('flipped');
              return `<span class="${cls.join(' ')}" title="index ${idx}">${b}</span>`;
            }).join('')}
          </div>

          <div class="sim-stat-row">
            <span class="sim-pill">Divisor g(17): ${g.join('')}</span>
            <span class="sim-pill ${hasError ? 'fail' : 'pass'}">${hasError ? 'ERROR DETECTED' : 'NO ERROR'}</span>
          </div>

          <div class="sim-terminal">Dataword (${bits.length} bits)   : ${bits.join('')}
Augmented (+16 zeros): ${augmented.join('')}
CRC Checksum (16b)   : <span class="sim-line-info">${checksum.join('')}</span>
Final Codeword       : ${codeword.join('')}
${st.inject === 0 ? `Data with error [${safePos}] : <span class="sim-line-drop">${received.join('')}</span>\n` : ''}Receiver Checksum    : <span class="${hasError ? 'sim-line-drop' : 'sim-line-ok'}">${rxRem.slice(0, 16).join('')}</span>
Result               : <span class="${hasError ? 'sim-line-drop' : 'sim-line-ok'}">${hasError ? 'There is a error in the codeword' : 'No error in recieved codeword'}</span></div>
        </div>
      `;

      container.querySelector('#s4Data').addEventListener('input', (e) => {
        st.dataStr = e.target.value;
        render();
        const inp = container.querySelector('#s4Data');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      });
      container.querySelector('#s4Inject').addEventListener('change', (e) => {
        st.inject = Number(e.target.value);
        render();
      });
      container.querySelector('#s4Pos')?.addEventListener('input', (e) => {
        st.pos = Number(e.target.value);
        render();
      });
    }
    render();
  }

  // ==================== SIM 5: SLIDING WINDOW ====================
  function mountProg5(container) {
    const st = { windowSize: 8, totalFrames: 10, includeLoss: true, stepIdx: 0, timer: null };

    function buildSteps() {
      const W = Math.max(1, Math.min(10, st.windowSize));
      const T = Math.max(2, Math.min(15, st.totalFrames));
      const steps = [];
      let sendBase = 0;
      let nextSeqNum = 0;
      const acked = new Array(T).fill(false);
      const sent = new Array(T).fill(false);
      const log = [`Window size = ${W}, Total frames = ${T}`];

      steps.push({
        sendBase, nextSeqNum, acked: acked.slice(), sent: sent.slice(), lost: false,
        msg: `Start: sendBase=0, nextSeqNum=0, window=[0..${Math.min(W - 1, T - 1)}].`,
        log: log.slice()
      });

      let round = 0;
      while (sendBase < T && round < 20) {
        round++;
        const batch = [];
        while (nextSeqNum < sendBase + W && nextSeqNum < T) {
          sent[nextSeqNum] = true;
          batch.push(nextSeqNum);
          log.push(`Sending frame ${nextSeqNum}`);
          nextSeqNum++;
        }
        if (batch.length > 0) {
          steps.push({
            sendBase, nextSeqNum, acked: acked.slice(), sent: sent.slice(), lost: false,
            msg: `Sent frames ${batch[0]}..${batch[batch.length - 1]} inside window [${sendBase}..${Math.min(sendBase + W - 1, T - 1)}].`,
            log: log.slice()
          });
        }

        // Deterministic illustrative sequence matching PDF behavior + optional loss
        if (st.includeLoss && round === 2 && sendBase < T - 1) {
          log.push('Acknowledgment lost!');
          log.push('Timeout! Resending frames...');
          steps.push({
            sendBase, nextSeqNum, acked: acked.slice(), sent: sent.slice(), lost: true,
            msg: 'ACK lost (10% chance)! Timeout triggered — sendBase stays at ' + sendBase + '.',
            log: log.slice()
          });
          continue;
        }

        const advance = round === 1 ? Math.max(1, Math.min(W - 1, T - sendBase - 1)) : W;
        const ackFrame = sendBase + advance - 1;
        const printedAck = (sendBase + W > T && round > 1) ? sendBase + Math.min(W - 1, 4) : ackFrame;
        log.push(`Acknowledgment received for frame ${printedAck}`);
        const prevBase = sendBase;
        while (sendBase <= printedAck && sendBase < T) {
          acked[sendBase] = true;
          log.push(`Frame ${sendBase} acknowledged.`);
          sendBase++;
        }
        steps.push({
          sendBase, nextSeqNum, acked: acked.slice(), sent: sent.slice(), lost: false,
          msg: `Cumulative ACK ${printedAck}: acknowledged frames ${prevBase}..${sendBase - 1}; sendBase slides to ${sendBase}.`,
          log: log.slice()
        });
      }
      return steps;
    }

    function stopTimer() {
      if (st.timer) { clearInterval(st.timer); st.timer = null; }
    }

    function render() {
      const steps = buildSteps();
      st.stepIdx = Math.min(st.stepIdx, steps.length - 1);
      const cur = steps[st.stepIdx];
      const W = Math.max(1, Math.min(10, st.windowSize));
      const T = Math.max(2, Math.min(15, st.totalFrames));

      container.innerHTML = `
        <div class="sim-body">
          <div class="sim-controls">
            <label class="sim-field">W:
              <input id="s5W" type="number" min="1" max="10" class="sim-input sim-input-sm" value="${W}">
            </label>
            <label class="sim-field">Frames:
              <input id="s5T" type="number" min="2" max="15" class="sim-input sim-input-sm" value="${T}">
            </label>
            <label class="sim-field" style="cursor:pointer;">
              <input id="s5Loss" type="checkbox" ${st.includeLoss ? 'checked' : ''}> ACK loss
            </label>
          </div>

          <div class="sim-controls">
            <button class="btn btn-xs" id="s5Prev" ${st.stepIdx === 0 ? 'disabled' : ''}>Prev</button>
            <button class="btn btn-xs btn-primary" id="s5Next" ${st.stepIdx >= steps.length - 1 ? 'disabled' : ''}>Next step</button>
            <button class="btn btn-xs" id="s5Play">${st.timer ? 'Pause' : 'Auto-play'}</button>
            <button class="btn btn-xs btn-ghost" id="s5Reset">Reset</button>
            <span style="margin-left:auto;font-family:var(--mono);font-size:11.5px;color:var(--text-muted);">${st.stepIdx + 1} / ${steps.length}</span>
          </div>

          <div class="stepper-msg">${esc(cur.msg)}</div>

          <div class="sim-frame-grid">
            ${Array.from({ length: T }, (_, i) => {
              const inWin = i >= cur.sendBase && i < cur.sendBase + W;
              const cls = ['sim-frame-cell'];
              let tag = 'wait';
              if (cur.acked[i]) { cls.push('acked'); tag = 'ACKed'; }
              else if (cur.lost && inWin && cur.sent[i]) { cls.push('lost'); tag = 'lost!'; }
              else if (inWin) {
                cls.push('in-win');
                if (cur.sent[i]) { cls.push('sent'); tag = 'sent'; }
                else tag = 'window';
              }
              return `
                <div class="${cls.join(' ')}">
                  <div>F${i}</div>
                  <div class="sim-frame-sub">${tag}</div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="sim-terminal">${cur.log.slice(-10).map((l) => {
            if (l.includes('lost') || l.includes('Timeout')) return `<span class="sim-line-drop">${esc(l)}</span>`;
            if (l.includes('acknowledged')) return `<span class="sim-line-ok">${esc(l)}</span>`;
            return esc(l);
          }).join('\n')}</div>
        </div>
      `;

      container.querySelector('#s5W').addEventListener('change', (e) => {
        stopTimer(); st.windowSize = Number(e.target.value) || 4; st.stepIdx = 0; render();
      });
      container.querySelector('#s5T').addEventListener('change', (e) => {
        stopTimer(); st.totalFrames = Number(e.target.value) || 8; st.stepIdx = 0; render();
      });
      container.querySelector('#s5Loss').addEventListener('change', (e) => {
        stopTimer(); st.includeLoss = e.target.checked; st.stepIdx = 0; render();
      });
      container.querySelector('#s5Prev').addEventListener('click', () => {
        if (st.stepIdx > 0) { st.stepIdx--; render(); }
      });
      container.querySelector('#s5Next').addEventListener('click', () => {
        if (st.stepIdx < steps.length - 1) { st.stepIdx++; render(); }
      });
      container.querySelector('#s5Reset').addEventListener('click', () => {
        stopTimer(); st.stepIdx = 0; render();
      });
      container.querySelector('#s5Play').addEventListener('click', () => {
        if (st.timer) {
          stopTimer(); render();
        } else {
          if (st.stepIdx >= steps.length - 1) st.stepIdx = 0;
          st.timer = registerTimer(setInterval(() => {
            const total = buildSteps().length;
            if (st.stepIdx < total - 1) { st.stepIdx++; render(); }
            else { stopTimer(); render(); }
          }, 1050));
          render();
        }
      });
    }
    render();
  }

  // ==================== SIM 6: BELLMAN-FORD / DVT ====================
  function mountProg6(container) {
    const st = {
      n: 3,
      mat: [
        [0, 1, 2],
        [1, 0, 7],
        [2, 7, 0]
      ]
    };

    function render() {
      const n = st.n;
      const dist = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0));
      const from = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0));
      const relaxedMap = {};
      const updates = [];

      for (let i = 1; i <= n; i++) {
        for (let j = 1; j <= n; j++) {
          const val = i === j ? 0 : (Number(st.mat[i - 1][j - 1]) || 0);
          dist[i][j] = val;
          from[i][j] = j;
        }
      }

      for (let i = 1; i <= n; i++) {
        for (let j = 1; j <= n; j++) {
          for (let k = 1; k <= n; k++) {
            if (dist[i][j] > dist[i][k] + dist[k][j]) {
              const old = dist[i][j];
              dist[i][j] = dist[i][k] + dist[k][j];
              from[i][j] = k;
              relaxedMap[`${i}_${j}`] = true;
              updates.push(`dist[${i}][${j}]: ${old} -> ${dist[i][j]} (via next-hop ${k})`);
            }
          }
        }
      }

      container.innerHTML = `
        <div class="sim-body">
          <div class="sim-controls">
            <span class="sim-field">Editable cost matrix (1-based):</span>
            <button class="btn btn-xs" id="s6PdfPreset">PDF 3&times;3 sample</button>
            <button class="btn btn-xs" id="s6FourPreset">4&times;4 sample</button>
          </div>

          <table class="sim-matrix">
            <thead>
              <tr>
                <th>&rarr;</th>
                ${Array.from({ length: n }, (_, j) => `<th>N${j + 1}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${Array.from({ length: n }, (_, i) => `
                <tr>
                  <th>N${i + 1}</th>
                  ${Array.from({ length: n }, (_, j) => `
                    <td>
                      <input type="number" min="0" max="999" class="sim-matrix-input" data-r="${i}" data-c="${j}" value="${i === j ? 0 : st.mat[i][j]}" ${i === j ? 'disabled' : ''}>
                    </td>
                  `).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="stepper-msg">
            ${updates.length > 0
              ? `Relaxations (${updates.length}): ${esc(updates.join('  |  '))}`
              : 'All direct edges are already shortest paths (0 relaxations). Try raising an edge like N2->N3 to 7.'}
          </div>

          <div class="sim-router-tables">
            ${Array.from({ length: n }, (_, idx) => {
              const i = idx + 1;
              return `
                <div class="sim-rtable-card">
                  <div class="sim-rtable-head">FromRouter Node :${i}</div>
                  <table class="sim-rtable">
                    <thead><tr><th>Desti</th><th>Next-Hop</th><th>dist</th></tr></thead>
                    <tbody>
                      ${Array.from({ length: n }, (_, jIdx) => {
                        const j = jIdx + 1;
                        const isRel = Boolean(relaxedMap[`${i}_${j}`]);
                        return `<tr class="${isRel ? 'relaxed' : ''}"><td>${j}</td><td>${from[i][j]}</td><td>${dist[i][j]}</td></tr>`;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      container.querySelectorAll('.sim-matrix-input').forEach((inp) => {
        inp.addEventListener('change', () => {
          const r = Number(inp.dataset.r);
          const c = Number(inp.dataset.c);
          st.mat[r][c] = Math.max(0, Number(inp.value) || 0);
          render();
        });
      });
      container.querySelector('#s6PdfPreset').addEventListener('click', () => {
        st.n = 3;
        st.mat = [[0, 1, 2], [1, 0, 7], [2, 7, 0]];
        render();
      });
      container.querySelector('#s6FourPreset').addEventListener('click', () => {
        st.n = 4;
        st.mat = [
          [0, 2, 99, 1],
          [2, 0, 3, 7],
          [99, 3, 0, 11],
          [1, 7, 11, 0]
        ];
        render();
      });
    }
    render();
  }

  // ==================== SIM 7: TCP CLIENT-SERVER ====================
  function mountProg7(container) {
    const virtualFiles = {
      'test.txt': 'CANARA ENGINEERING COLLEGE\nMANGALURU-575219',
      'cn_notes.txt': 'TCP uses ServerSocket(4000) & Socket("127.0.0.1", 4000).\nPrintWriter(ostream, true) auto-flushes lines.'
    };
    const st = {
      serverRunning: false,
      fname: 'test.txt',
      serverLog: ['[Stopped] Click "Start Server" first.'],
      clientLog: ['[Idle] Enter a filename and click "Run Client".']
    };

    function render() {
      container.innerHTML = `
        <div class="sim-body">
          <div class="sim-controls">
            <button class="btn btn-xs ${st.serverRunning ? 'btn-active' : 'btn-primary'}" id="s7StartSrv">
              ${st.serverRunning ? 'Server Listening (:4000)' : '1. Start Server'}
            </button>
            <label class="sim-field">
              File:
              <select id="s7File" class="sim-select">
                <option value="test.txt" ${st.fname === 'test.txt' ? 'selected' : ''}>test.txt (exists)</option>
                <option value="cn_notes.txt" ${st.fname === 'cn_notes.txt' ? 'selected' : ''}>cn_notes.txt (exists)</option>
                <option value="missing.txt" ${st.fname === 'missing.txt' ? 'selected' : ''}>missing.txt (not found)</option>
              </select>
            </label>
            <button class="btn btn-xs btn-primary" id="s7RunCli">2. Run Client</button>
            <button class="btn btn-xs btn-ghost" id="s7Reset">Reset</button>
          </div>

          <div class="sim-term-pair">
            <div class="sim-term-box">
              <div class="sim-term-title"><span>Terminal 1: ContentsServer</span><span>:4000</span></div>
              <div class="sim-term-body">${st.serverLog.join('\n')}</div>
            </div>
            <div class="sim-term-box">
              <div class="sim-term-title"><span>Terminal 2: ContentsClient</span><span>127.0.0.1</span></div>
              <div class="sim-term-body">${st.clientLog.join('\n')}</div>
            </div>
          </div>
        </div>
      `;

      container.querySelector('#s7File').addEventListener('change', (e) => {
        st.fname = e.target.value;
      });
      container.querySelector('#s7StartSrv').addEventListener('click', () => {
        st.serverRunning = true;
        st.serverLog = [
          `<span class="sim-line-info">$ java ContentsServer</span>`,
          `Server ready for connection`,
          `<span class="sim-line-muted">(blocked on sersock.accept() at port 4000...)</span>`
        ];
        render();
      });
      container.querySelector('#s7RunCli').addEventListener('click', () => {
        if (!st.serverRunning) {
          st.clientLog = [
            `<span class="sim-line-info">$ java ContentsClient</span>`,
            `<span class="sim-line-drop">Exception: java.net.ConnectException: Connection refused (port 4000)</span>`,
            `<span class="sim-line-warn">Fix: Start ContentsServer in Terminal 1 FIRST!</span>`
          ];
          render();
          return;
        }
        st.serverLog.push(`Connection is successful and wating for chatting`);
        if (Object.prototype.hasOwnProperty.call(virtualFiles, st.fname)) {
          st.serverLog.push(`<span class="sim-line-ok">Contents of the file is sent...</span>`);
          st.serverRunning = false;
          st.clientLog = [
            `<span class="sim-line-info">$ java ContentsClient</span>`,
            `Enter the file name: ${esc(st.fname)}`,
            `Contents of the File:`,
            `<span class="sim-line-ok">${esc(virtualFiles[st.fname])}</span>`
          ];
        } else {
          st.serverLog.push(`<span class="sim-line-drop">java.io.FileNotFoundException: ${esc(st.fname)} (No such file)</span>`);
          st.serverRunning = false;
          st.clientLog = [
            `<span class="sim-line-info">$ java ContentsClient</span>`,
            `Enter the file name: ${esc(st.fname)}`,
            `Contents of the File:`,
            `<span class="sim-line-warn">(EOF — server crashed because ${esc(st.fname)} does not exist)</span>`
          ];
        }
        render();
      });
      container.querySelector('#s7Reset').addEventListener('click', () => {
        st.serverRunning = false;
        st.serverLog = ['[Stopped] Click "1. Start Server" first.'];
        st.clientLog = ['[Idle] Enter a filename and click "2. Run Client".'];
        render();
      });
    }
    render();
  }

  // ==================== SIM 8: UDP DATAGRAM ====================
  function mountProg8(container) {
    const st = {
      port: 3000,
      msg: 'Hello CANARA!!!',
      receiverListening: false,
      rxLog: ['[Idle] Start DReceiver FIRST so UDP port is bound.'],
      txLog: ['[Idle] Type a message and click "Run DSender".']
    };

    function render() {
      container.innerHTML = `
        <div class="sim-body">
          <div class="sim-controls">
            <label class="sim-field">
              Port:
              <select id="s8Port" class="sim-select">
                <option value="3000" ${st.port === 3000 ? 'selected' : ''}>3000 (Safe on Linux)</option>
                <option value="21" ${st.port === 21 ? 'selected' : ''}>21 (PDF — Linux root error)</option>
              </select>
            </label>
            <label class="sim-field">
              Message:
              <input id="s8Msg" class="sim-input sim-input-md" value="${esc(st.msg)}">
            </label>
          </div>
          <div class="sim-controls">
            <button class="btn btn-xs ${st.receiverListening ? 'btn-active' : 'btn-primary'}" id="s8StartRx">
              ${st.receiverListening ? `DReceiver Waiting (:${st.port})` : '1. Start DReceiver'}
            </button>
            <button class="btn btn-xs btn-primary" id="s8Send">2. Run DSender</button>
            <button class="btn btn-xs btn-ghost" id="s8Reset">Reset</button>
          </div>

          <div class="sim-term-pair">
            <div class="sim-term-box">
              <div class="sim-term-title"><span>Terminal 1: DReceiver</span><span>:${st.port}</span></div>
              <div class="sim-term-body">${st.rxLog.join('\n')}</div>
            </div>
            <div class="sim-term-box">
              <div class="sim-term-title"><span>Terminal 2: DSender</span><span>UDP</span></div>
              <div class="sim-term-body">${st.txLog.join('\n')}</div>
            </div>
          </div>
        </div>
      `;

      container.querySelector('#s8Port').addEventListener('change', (e) => {
        st.port = Number(e.target.value);
        st.receiverListening = false;
        render();
      });
      container.querySelector('#s8Msg').addEventListener('input', (e) => {
        st.msg = e.target.value;
      });
      container.querySelector('#s8StartRx').addEventListener('click', () => {
        if (st.port === 21) {
          st.receiverListening = false;
          st.rxLog = [
            `<span class="sim-line-info">$ java DReceiver</span>`,
            `<span class="sim-line-drop">java.net.BindException: Permission denied (port 21 &lt; 1024 on Linux)</span>`,
            `<span class="sim-line-warn">Fix: Switch port to 3000 in both DSender &amp; DReceiver!</span>`
          ];
          render();
          return;
        }
        st.receiverListening = true;
        st.rxLog = [
          `<span class="sim-line-info">$ java DReceiver</span>`,
          `<span class="sim-line-muted">(bound UDP port ${st.port}, blocked on ds.receive(dp)...)</span>`
        ];
        render();
      });
      container.querySelector('#s8Send').addEventListener('click', () => {
        const text = st.msg || 'Hello CANARA!!!';
        st.txLog = [
          `<span class="sim-line-info">$ java DSender</span>`,
          `Enter the Message and press ENTER to Send`,
          esc(text),
          `<span class="sim-line-muted">(UDP packet sent to 127.0.0.1:${st.port}; DSender exits)</span>`
        ];
        if (st.receiverListening) {
          st.rxLog.push(`Message from Server:`);
          st.rxLog.push(`<span class="sim-line-ok">${esc(text)}</span>`);
          st.receiverListening = false;
        } else {
          st.txLog.push(`<span class="sim-line-drop">! DReceiver was NOT running — datagram silently dropped!</span>`);
        }
        render();
      });
      container.querySelector('#s8Reset').addEventListener('click', () => {
        st.receiverListening = false;
        st.rxLog = ['[Idle] Start DReceiver FIRST so UDP port is bound.'];
        st.txLog = ['[Idle] Type a message and click "Run DSender".'];
        render();
      });
    }
    render();
  }

  // ==================== SIM 9: RSA CALCULATOR ====================
  function mountProg9(container) {
    const st = { p: 13, q: 29, e: 31, msg: 'CANARA ENGINEERING COLLEGE' };

    function render() {
      const p = Number(st.p) || 0;
      const q = Number(st.q) || 0;
      const e = Number(st.e) || 0;
      const n = p * q;
      const Z = (p - 1) * (q - 1);
      const warnings = [];

      if (!isPrime(p)) warnings.push(`p=${p} is not prime.`);
      if (!isPrime(q)) warnings.push(`q=${q} is not prime.`);
      if (p === q && p > 1) warnings.push('p and q should be distinct primes.');
      if (n <= 127) warnings.push(`n=${n} <= 127: ASCII chars wrap mod n and won't decrypt back!`);

      let d = 0;
      if (Z > 1 && e > 1 && e < Z && gcd(e, Z) === 1) {
        for (let cand = 1; cand < Z; cand++) {
          if ((e * cand) % Z === 1) { d = cand; break; }
        }
      } else {
        warnings.push(`e=${e} must satisfy 1 < e < Z (${Z}) and gcd(e, Z) == 1.`);
      }

      const chars = Array.from(st.msg || '');
      const pt = chars.map((ch) => ch.charCodeAt(0));
      const ct = n > 1 && e > 0 ? pt.map((m) => rsaMult(m, e, n)) : [];
      const dec = n > 1 && d > 0 ? ct.map((c) => rsaMult(c, d, n)) : [];
      const decStr = dec.map((code) => String.fromCharCode(code)).join('');
      const exactMatch = warnings.length === 0 && decStr === st.msg;

      container.innerHTML = `
        <div class="sim-body">
          <div class="sim-controls">
            <label class="sim-field">p: <input id="s9P" type="number" class="sim-input sim-input-sm" value="${p}"></label>
            <label class="sim-field">q: <input id="s9Q" type="number" class="sim-input sim-input-sm" value="${q}"></label>
            <label class="sim-field">e: <input id="s9E" type="number" class="sim-input sim-input-sm" value="${e}"></label>
            <button class="btn btn-xs" id="s9Preset">PDF Sample</button>
          </div>
          <div class="sim-controls">
            <label class="sim-field" style="flex:1;">
              Message:
              <input id="s9Msg" class="sim-input sim-input-lg" value="${esc(st.msg)}">
            </label>
          </div>

          <div class="sim-stat-row">
            <span class="sim-pill">n = ${n}</span>
            <span class="sim-pill">Z = ${Z}</span>
            <span class="sim-pill ${d > 0 ? 'accent' : 'fail'}">d = ${d > 0 ? d : 'invalid'}</span>
            <span class="sim-pill ${exactMatch ? 'pass' : 'warn'}">${exactMatch ? 'Exact round-trip' : 'Check params'}</span>
          </div>

          ${warnings.length > 0 ? `<div class="stepper-msg" style="border-color:var(--warn-border);background:var(--warn-bg);color:var(--warn);">${esc(warnings.join(' '))}</div>` : ''}

          <div class="sim-terminal">p=${p}  q=${q}  n=${n}  z=${Z}  e=${e}  d=${d}

Cipher Text =
<span class="sim-line-info">${ct.join('  ')}</span>

Plain Text =
<span class="${exactMatch ? 'sim-line-ok' : 'sim-line-drop'}">${esc(decStr || '(cannot decrypt with invalid key)')}</span></div>
        </div>
      `;

      container.querySelector('#s9P').addEventListener('change', (eEv) => { st.p = Number(eEv.target.value); render(); });
      container.querySelector('#s9Q').addEventListener('change', (eEv) => { st.q = Number(eEv.target.value); render(); });
      container.querySelector('#s9E').addEventListener('change', (eEv) => { st.e = Number(eEv.target.value); render(); });
      container.querySelector('#s9Msg').addEventListener('input', (eEv) => {
        st.msg = eEv.target.value;
        render();
        const inp = container.querySelector('#s9Msg');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      });
      container.querySelector('#s9Preset').addEventListener('click', () => {
        st.p = 13; st.q = 29; st.e = 31; st.msg = 'CANARA ENGINEERING COLLEGE';
        render();
      });
    }
    render();
  }

  // ==================== SIM 10: LEAKY BUCKET ====================
  function mountProg10(container) {
    const st = { size: 50, packetsStr: '35 76 10', opr: 10, stepIdx: 0, timer: null };

    function buildSteps() {
      const size = Math.max(1, Number(st.size) || 50);
      const opr = Math.max(1, Number(st.opr) || 10);
      const packets = st.packetsStr.trim().split(/[\s,]+/).map(Number).filter((x) => !Number.isNaN(x) && x >= 0);
      const steps = [];
      const log = [`Bucket size = ${size}, Packets = [${packets.join(', ')}], Output rate = ${opr}`];

      steps.push({
        level: 0, size, overflow: false, pktIdx: -1,
        msg: `Ready: empty bucket (capacity ${size}), constant leak rate ${opr}/tick.`,
        log: log.slice()
      });

      packets.forEach((pkt, idx) => {
        if (pkt > size) {
          log.push(`bucket overflow   (packet #${idx + 1} = ${pkt} > ${size})`);
          steps.push({
            level: pkt, size, overflow: true, pktIdx: idx,
            msg: `Packet #${idx + 1} (${pkt}) > bucket size (${size}) -> DROPPED: "bucket overflow".`,
            log: log.slice()
          });
        } else {
          let temp = pkt;
          steps.push({
            level: temp, size, overflow: false, pktIdx: idx,
            msg: `Packet #${idx + 1} (${pkt}) accepted into bucket (${temp}/${size}).`,
            log: log.slice()
          });
          while (temp > opr) {
            log.push(`packet transmission${opr}`);
            temp -= opr;
            steps.push({
              level: temp, size, overflow: false, pktIdx: idx,
              msg: `Leaked ${opr} units -> ${temp} remaining in bucket.`,
              log: log.slice()
            });
          }
          log.push(`packet transmission${temp}`);
          steps.push({
            level: 0, size, overflow: false, pktIdx: idx,
            msg: `Flushed final ${temp} units -> bucket empty (0/${size}).`,
            log: log.slice()
          });
        }
      });

      return { steps, packets };
    }

    function stopTimer() {
      if (st.timer) { clearInterval(st.timer); st.timer = null; }
    }

    function render() {
      const { steps } = buildSteps();
      st.stepIdx = Math.min(st.stepIdx, steps.length - 1);
      const cur = steps[st.stepIdx];
      const pct = cur.overflow ? 100 : Math.min(100, Math.round((cur.level / cur.size) * 100));

      container.innerHTML = `
        <div class="sim-body">
          <div class="sim-controls">
            <label class="sim-field">Size: <input id="s10Size" type="number" min="1" class="sim-input sim-input-sm" value="${st.size}"></label>
            <label class="sim-field">OPR: <input id="s10Opr" type="number" min="1" class="sim-input sim-input-sm" value="${st.opr}"></label>
            <label class="sim-field">Packets: <input id="s10Pkts" class="sim-input sim-input-md" value="${esc(st.packetsStr)}"></label>
          </div>
          <div class="sim-controls">
            <button class="btn btn-xs" id="s10Prev" ${st.stepIdx === 0 ? 'disabled' : ''}>Prev</button>
            <button class="btn btn-xs btn-primary" id="s10Next" ${st.stepIdx >= steps.length - 1 ? 'disabled' : ''}>Next step</button>
            <button class="btn btn-xs" id="s10Play">${st.timer ? 'Pause' : 'Auto-play'}</button>
            <button class="btn btn-xs btn-ghost" id="s10Reset">Reset</button>
            <span style="margin-left:auto;font-family:var(--mono);font-size:11.5px;color:var(--text-muted);">${st.stepIdx + 1} / ${steps.length}</span>
          </div>

          <div class="stepper-msg">${esc(cur.msg)}</div>

          <div class="sim-bucket-layout">
            <div class="sim-bucket-tank ${cur.overflow ? 'overflow' : ''}">
              <div class="sim-bucket-fill" style="height:${pct}%;"></div>
              <div class="sim-bucket-label">
                <span>${cur.overflow ? 'OVERFLOW' : `${cur.level} / ${cur.size}`}</span>
                <span style="font-size:10px;opacity:0.85;">${cur.overflow ? `${cur.level} > ${cur.size}` : `${pct}% full`}</span>
              </div>
            </div>

            <div class="sim-terminal">${cur.log.map((l) => {
              if (l.includes('overflow')) return `<span class="sim-line-drop">${esc(l)}</span>`;
              if (l.includes('packet transmission')) return `<span class="sim-line-ok">${esc(l)}</span>`;
              return `<span class="sim-line-muted">${esc(l)}</span>`;
            }).join('\n')}</div>
          </div>
        </div>
      `;

      container.querySelector('#s10Size').addEventListener('change', (e) => { stopTimer(); st.size = Number(e.target.value) || 50; st.stepIdx = 0; render(); });
      container.querySelector('#s10Opr').addEventListener('change', (e) => { stopTimer(); st.opr = Number(e.target.value) || 10; st.stepIdx = 0; render(); });
      container.querySelector('#s10Pkts').addEventListener('change', (e) => { stopTimer(); st.packetsStr = e.target.value; st.stepIdx = 0; render(); });
      container.querySelector('#s10Prev').addEventListener('click', () => { if (st.stepIdx > 0) { st.stepIdx--; render(); } });
      container.querySelector('#s10Next').addEventListener('click', () => { if (st.stepIdx < steps.length - 1) { st.stepIdx++; render(); } });
      container.querySelector('#s10Reset').addEventListener('click', () => { stopTimer(); st.stepIdx = 0; render(); });
      container.querySelector('#s10Play').addEventListener('click', () => {
        if (st.timer) { stopTimer(); render(); }
        else {
          if (st.stepIdx >= steps.length - 1) st.stepIdx = 0;
          st.timer = registerTimer(setInterval(() => {
            const total = buildSteps().steps.length;
            if (st.stepIdx < total - 1) { st.stepIdx++; render(); }
            else { stopTimer(); render(); }
          }, 950));
          render();
        }
      });
    }
    render();
  }

  function mount(progId, container) {
    cleanup();
    if (!container) return;
    const map = {
      prog1: mountProg1,
      prog2: mountProg2,
      prog3: mountProg3,
      prog4: mountProg4,
      prog5: mountProg5,
      prog6: mountProg6,
      prog7: mountProg7,
      prog8: mountProg8,
      prog9: mountProg9,
      prog10: mountProg10
    };
    const fn = map[progId];
    if (fn) fn(container);
  }

  window.CN_SIMULATORS = {
    mount,
    cleanup,
    computeCrcCCITT,
    rsaMult
  };
})();
