(function () {
  'use strict';

  function stripJavaComments(code) {
    return String(code || '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/[^\n]*/g, '');
  }

  function stripHashComments(code) {
    return String(code || '')
      .replace(/^[ \t]*#[^\n]*/gm, '')
      .replace(/\/\/[^\n]*/g, '');
  }

  function hasBalancedBraces(code) {
    const clean = String(code || '')
      .replace(/"(?:\\.|[^"\\])*"/g, '""')
      .replace(/'(?:\\.|[^'\\])*'/g, "''");
    let depth = 0;
    for (let i = 0; i < clean.length; i++) {
      if (clean[i] === '{') depth++;
      else if (clean[i] === '}') {
        depth--;
        if (depth < 0) return false;
      }
    }
    return depth === 0;
  }

  function hasSmartQuotes(code) {
    return /[“”‘’]/.test(String(code || ''));
  }

  function hasUnclosedStringLiteral(code) {
    const lines = String(code || '').split('\n');
    for (const raw of lines) {
      const line = raw.replace(/\/\/.*$/, '');
      let inStr = false;
      let escaped = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (escaped) { escaped = false; continue; }
        if (ch === '\\') { escaped = true; continue; }
        if (ch === '"') inStr = !inStr;
      }
      if (inStr) return true;
    }
    return false;
  }

  // ==================== LCS LINE-BY-LINE DIFF ====================
  function computeLcsDiff(userText, refText) {
    const a = String(userText || '').split('\n');
    const b = String(refText || '').split('\n');
    const m = a.length;
    const n = b.length;

    // DP table of LCS lengths
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
        else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }

    const ops = [];
    let i = 0, j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        ops.push({ type: 'same', text: a[i] });
        i++; j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.push({ type: 'del', text: a[i] });
        i++;
      } else {
        ops.push({ type: 'add', text: b[j] });
        j++;
      }
    }
    while (i < m) { ops.push({ type: 'del', text: a[i++] }); }
    while (j < n) { ops.push({ type: 'add', text: b[j++] }); }
    return ops;
  }

  // ==================== PROGRAM CHECKS ====================
  function testProg1(files) {
    const awkRaw = files['23CP1.awk'] || '';
    const tclRaw = files['23CP1.tcl'] || '';
    const awk = stripHashComments(awkRaw);
    const tcl = stripHashComments(tclRaw);

    const tests = [
      {
        name: '23CP1.awk: BEGIN block initializes counter to 0',
        pass: /BEGIN\s*\{[\s\S]*?\b(count|Count|c)\s*=\s*0/i.test(awk),
        hint: 'Add BEGIN { count=0; } at the top of 23CP1.awk.'
      },
      {
        name: '23CP1.awk: Checks $1 == "d" and increments drop counter',
        pass: /if\s*\(\s*\$1\s*==\s*"d"\s*\)/.test(awk) && /(\b(count|Count|c)\s*\+\+|\+\+\s*(count|Count|c)|\b(count|Count|c)\s*=\s*(count|Count|c)\s*\+\s*1)/.test(awk),
        hint: 'Use if($1=="d") { count++; } inside the main AWK block.'
      },
      {
        name: '23CP1.awk: END block prints total packets dropped',
        pass: /END\s*\{[\s\S]*?(printf|print)\s*\(?[\s\S]*?(count|Count|c)/i.test(awk),
        hint: 'Add END { printf("no.of packet dropped=%d\\n", count); }.'
      },
      {
        name: '23CP1.awk: Balanced braces & straight ASCII quotes',
        pass: awk.trim().length > 0 && hasBalancedBraces(awk) && !hasSmartQuotes(awkRaw),
        hint: 'Ensure every { has a matching } and replace curly quotes with straight ".'
      },
      {
        name: '23CP1.tcl: Defines 3 nodes (n0, n1, n2) & duplex DropTail links',
        pass: /set\s+n0\s+\[\$ns\s+node\]/.test(tcl) && /set\s+n1\s+\[\$ns\s+node\]/.test(tcl) && /set\s+n2\s+\[\$ns\s+node\]/.test(tcl) && /\$ns\s+duplex-link\s+\$n0\s+\$n1[\s\S]*DropTail/.test(tcl) && /\$ns\s+duplex-link\s+\$n1\s+\$n2[\s\S]*DropTail/.test(tcl),
        hint: 'Define n0, n1, n2 and duplex-link $n0 $n1 and $n1 $n2 with DropTail.'
      },
      {
        name: '23CP1.tcl: Modifies queue-limit $n1 $n2 to 0 to trigger drops',
        pass: /\$ns\s+queue-limit\s+\$n1\s+\$n2\s+0\b/.test(tcl),
        hint: 'Change "$ns queue-limit $n1 $n2 50" to "$ns queue-limit $n1 $n2 0".'
      },
      {
        name: '23CP1.tcl: Attaches TCP on n0, TCPSink on n2, connects & starts FTP',
        pass: /Agent\/TCP\b/.test(tcl) && /Agent\/TCPSink\b/.test(tcl) && /\$ns\s+connect\s+\$tcp0\s+\$sink1/.test(tcl) && /Application\/FTP\b/.test(tcl),
        hint: 'Attach Agent/TCP to n0, Agent/TCPSink to n2, connect them, and attach Application/FTP.'
      }
    ];

    const ok = tests.every((t) => t.pass);
    const consoleOutput = ok
      ? `$ ns 23CP1.tcl\n  -> generated out.tr and out.nam (queue-limit $n1 $n2 = 0)\n$ awk -f 23CP1.awk out.tr\nno.of packet dropped=1`
      : `Verification incomplete — review the failed check hints below.`;
    return { tests, ok, consoleOutput };
  }

  function testProg2(files) {
    const tclRaw = files['exp2.tcl'] || '';
    const awkRaw = files['exp2.awk'] || '';
    const tcl = stripHashComments(tclRaw);
    const awk = stripHashComments(awkRaw);

    const tests = [
      {
        name: 'exp2.tcl: Defines 6 nodes (n0–n5) & star links through central node n3',
        pass: ['n0', 'n1', 'n2', 'n3', 'n4', 'n5'].every((n) => new RegExp(`set\\s+${n}\\s+\\[\\$ns\\s+node\\]`).test(tcl))
          && /\$ns\s+duplex-link\s+\$n0\s+\$n3/.test(tcl)
          && /\$ns\s+duplex-link\s+\$n3\s+\$n4/.test(tcl)
          && /\$ns\s+duplex-link\s+\$n3\s+\$n5/.test(tcl),
        hint: 'Create n0..n5 and duplex links n0-n3, n1-n3, n2-n3, n3-n4, n3-n5.'
      },
      {
        name: 'exp2.tcl: Defines Agent/Ping instproc recv {from rtt} with $self instvar node_',
        pass: /Agent\/Ping\s+instproc\s+recv\s*\{\s*from\s+rtt\s*\}/.test(tcl) && /\$self\s+instvar\s+node_/.test(tcl) && /puts\s+/.test(tcl),
        hint: 'Include Agent/Ping instproc recv {from rtt} { $self instvar node_; puts ... }.'
      },
      {
        name: 'exp2.tcl: Connects two Agent/Ping flows (p0-p3 & p1-p4) with packetSize_ 1500',
        pass: (tcl.match(/new\s+Agent\/Ping/g) || []).length >= 4 && /\$ns\s+connect\s+\$p0\s+\$p3/.test(tcl) && /\$ns\s+connect\s+\$p1\s+\$p4/.test(tcl) && /packetSize_\s+1500/.test(tcl),
        hint: 'Create 4 Agent/Ping objects (p0 on n0, p3 on n4, p1 on n1, p4 on n5), connect them, and set packetSize_ 1500.'
      },
      {
        name: 'exp2.tcl: Schedules "$p0 send" and "$p1 send" events',
        pass: /\$ns\s+at\s+1\.0\s+"\$p0\s+send"/.test(tcl) && /\$ns\s+at\s+1\.0\s+"\$p1\s+send"/.test(tcl) && (tcl.match(/send"/g) || []).length >= 4,
        hint: 'Schedule "$p0 send" and "$p1 send" at 1.0, 1.1, 1.2, 1.3.'
      },
      {
        name: 'exp2.tcl: Sets queue-limit $n3 $n4 0 for congestion drops',
        pass: /\$ns\s+queue-limit\s+\$n3\s+\$n4\s+0\b/.test(tcl),
        hint: 'Modify link n3->n4 queue-limit to 0: $ns queue-limit $n3 $n4 0.'
      },
      {
        name: 'exp2.awk: Counts $1 == "d" with straight quotes & prints total in END',
        pass: /BEGIN\s*\{[\s\S]*?=\s*0/.test(awk) && /if\s*\(\s*\$1\s*==\s*"d"\s*\)/.test(awk) && /END\s*\{[\s\S]*?(printf|print)/i.test(awk) && !hasSmartQuotes(awkRaw) && hasBalancedBraces(awk),
        hint: 'Check if($1=="d") with straight ASCII quotes (not PDF smart quotes) and print Count in END.'
      }
    ];

    const ok = tests.every((t) => t.pass);
    const consoleOutput = ok
      ? `$ ns exp2.tcl\nNode 1 receives response from 5 with RTT=40.24 ms\nNode 1 receives response from 5 with RTT=40.27 ms\n(n0 -> n4 pings dropped at bottleneck n3->n4 with queue-limit 0)\n$ awk -f exp2.awk out.tr   # Fixed from PDF's exp2.tcl bug!\nNo. of packets dropped = 4`
      : `Verification incomplete — review the failed check hints below.`;
    return { tests, ok, consoleOutput };
  }

  function testProg3(files) {
    const tclRaw = files['prg3.tcl'] || '';
    const awkRaw = files['prg3.awk'] || '';
    const tcl = stripHashComments(tclRaw);
    const awk = stripHashComments(awkRaw);

    const hasLan = /\$ns\s+newLan\s+"\$n3\s+\$n4\s+\$n5"[\s\S]*?(LL\s+Queue\/DropTail|LLQueue\/DropTail)\s+Mac\/802_3\s+(Channel|channel)\b/.test(tcl);
    const hasAwkCond = /if\s*\(\s*\$6\s*==\s*"cwnd_"\s*\)/.test(awk) || /if\s*\(\s*"\$6\s*==\s*cwnd_"\s*\)/.test(awk);

    const tests = [
      {
        name: 'prg3.tcl: Creates newLan for "$n3 $n4 $n5" with DropTail & Mac/802_3',
        pass: hasLan,
        hint: 'Add: set lan [$ns newLan "$n3 $n4 $n5" 1Mb 40ms LL Queue/DropTail Mac/802_3 Channel] (or exact PDF manual line).'
      },
      {
        name: 'prg3.tcl: Attaches Agent/TCP (n0) and Agent/TCP/Reno (n1) with FTP apps',
        pass: /new\s+Agent\/TCP\b/.test(tcl) && /new\s+Agent\/TCP\/Reno\b/.test(tcl) && /Application\/FTP\b/.test(tcl),
        hint: 'Use Agent/TCP for tcp0 on n0 and Agent/TCP/Reno for tcp1 on n1, with Application/FTP attached.'
      },
      {
        name: 'prg3.tcl: Opens f1.tr & f2.tr, attaches to tcp0/tcp1, and traces cwnd_',
        pass: /open\s+f1\.tr\s+w/.test(tcl) && /open\s+f2\.tr\s+w/.test(tcl) && /\$tcp0\s+attach\s+\$f1/.test(tcl) && /\$tcp1\s+attach\s+\$f2/.test(tcl) && /\$tcp0\s+trace\s+cwnd_/.test(tcl) && /\$tcp1\s+trace\s+cwnd_/.test(tcl),
        hint: 'Open f1.tr and f2.tr, attach them to $tcp0 and $tcp1, and run "$tcp0 trace cwnd_" & "$tcp1 trace cwnd_".'
      },
      {
        name: 'prg3.awk: Checks column $6 against cwnd_',
        pass: hasAwkCond,
        hint: 'Check $6 == "cwnd_" (Note: PDF prints if("$6 == cwnd_") — in real lab Linux, use if($6 == "cwnd_")).'
      },
      {
        name: 'prg3.awk: Prints time ($1) and cwnd_ ($7) tab-separated',
        pass: /printf\s*\(\s*"%f\\t%f\\n"\s*,\s*\$1\s*,\s*\$7\s*\)/.test(awk) || /print\s+\$1\s*,?\s*\$7/.test(awk),
        hint: 'Output time and cwnd with printf("%f\\t%f\\n", $1, $7);'
      },
      {
        name: 'Both files: Balanced braces & no curly smart quotes',
        pass: tcl.trim().length > 0 && awk.trim().length > 0 && hasBalancedBraces(tcl) && hasBalancedBraces(awk) && !hasSmartQuotes(tclRaw) && !hasSmartQuotes(awkRaw),
        hint: 'Check matching braces {} and replace any curly smart quotes.'
      }
    ];

    const ok = tests.every((t) => t.pass);
    const pdfNote = (/LLQueue\/DropTail/.test(tcl) || /if\s*\(\s*"\$6\s*==\s*cwnd_"\s*\)/.test(awk))
      ? '\nNote: Matches exact PDF code. On real NS2/Linux, remember space in "LL Queue/DropTail", capital "Channel", and if($6 == "cwnd_").'
      : '';
    const consoleOutput = ok
      ? `$ ns prg3.tcl\n$ awk -f prg3.awk f1.tr > a\n$ awk -f prg3.awk f2.tr > b\n$ xgraph a b\n  -> Plotting TCP Tahoe (a) vs TCP/Reno (b) cwnd_ curves over 802.3 LAN.${pdfNote}`
      : `Verification incomplete — review the failed check hints below.`;
    return { tests, ok, consoleOutput };
  }

  function testProg4(files) {
    const raw = files['CRC.java'] || '';
    const code = stripJavaComments(raw);

    const tests = [
      {
        name: 'Declares class CRC with N=17 and 17-bit CRC-CCITT generator g[]',
        pass: /class\s+CRC\b/.test(code) && /\bN\s*=\s*17\b/.test(code) && /\{\s*1\s*,\s*0\s*,\s*0\s*,\s*0\s*,\s*1\s*,\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*,\s*1\s*,\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*,\s*1\s*\}/.test(code),
        hint: 'Define class CRC, N = 17, and g[] = {1,0,0,0,1,0,0,0,0,0,0,1,0,0,0,0,1}.'
      },
      {
        name: 'Implements xor() performing modulo-2 XOR between cs[] and g[]',
        pass: /void\s+xor\s*\(\s*\)/.test(code) && (/cs\s*\[\s*c\s*\]\s*=\s*\(\s*\(?\s*cs\s*\[\s*c\s*\]\s*==\s*g\s*\[\s*c\s*\]/.test(code) || /cs\s*\[\s*c\s*\]\s*(\^=|=[ \t]*cs\s*\[\s*c\s*\]\s*\^)\s*g\s*\[\s*c\s*\]/.test(code)),
        hint: 'In xor(), loop c=0..N-1 and set cs[c] = ((cs[c] == g[c]) ? 0 : 1).'
      },
      {
        name: 'Implements crc() shift-register division with do-while (i <= n+N-1)',
        pass: /void\s+crc\s*\(\s*\)/.test(code) && /if\s*\(\s*cs\s*\[\s*0\s*\]\s*==\s*1\s*\)\s*xor\s*\(\s*\)/.test(code) && /cs\s*\[\s*c\s*\]\s*=\s*cs\s*\[\s*c\s*\+\s*1\s*\]/.test(code) && /while\s*\(\s*i\s*<=\s*n\s*\+\s*N\s*-\s*1\s*\)/.test(code),
        hint: 'In crc(), check if(cs[0]==1) xor(); shift cs[c]=cs[c+1]; pull data[i++]; while(i <= n+N-1).'
      },
      {
        name: 'Appends N-1 zeros, computes crc(), and builds final codeword',
        pass: /for\s*\(\s*i\s*=\s*n\s*;\s*i\s*<\s*n\s*\+\s*N\s*-\s*1\s*;\s*i\+\+\s*\)/.test(code) && /data\s*\[\s*i\s*\]\s*=\s*cs\s*\[\s*i\s*-\s*n\s*\]/.test(code),
        hint: 'Append 0s for i=n..n+N-2, call crc(), then copy cs[i-n] into data[i].'
      },
      {
        name: 'Supports single-bit error injection toggle (0=yes, flips data[pos])',
        pass: /if\s*\(\s*e\s*==\s*0\s*\)/.test(code) && /data\s*\[\s*pos\s*\]\s*=\s*\(\s*data\s*\[\s*pos\s*\]\s*==\s*0\s*\)\s*\?\s*1\s*:\s*0/.test(code),
        hint: 'When e==0, read pos and toggle data[pos] = (data[pos] == 0) ? 1 : 0.'
      },
      {
        name: 'Runs receiver crc() and detects any non-zero remainder bit',
        pass: (code.match(/\bcrc\s*\(\s*\)\s*;/g) || []).length >= 2 && /if\s*\(\s*cs\s*\[\s*i\s*\]\s*!=\s*0\s*\)/.test(code),
        hint: 'Call crc() a second time on the received codeword and check if(cs[i] != 0) for i=0..N-2.'
      },
      {
        name: 'Valid Java structure (main method, balanced braces, no smart quotes)',
        pass: /public\s+static\s+void\s+main\s*\(/.test(code) && hasBalancedBraces(code) && !hasSmartQuotes(raw) && !hasUnclosedStringLiteral(code),
        hint: 'Check main signature, matching braces {}, and straight quotes.'
      }
    ];

    const ok = tests.every((t) => t.pass);
    let consoleOutput = 'Verification incomplete — review the failed check hints below.';
    if (ok && window.CN_SIMULATORS) {
      const sample = window.CN_SIMULATORS.computeCrcCCITT([1, 0, 1, 1, 0, 0, 1]);
      consoleOutput = `$ javac CRC.java && java CRC\nSample dataword : 1011001\nDivisor g(17)   : ${sample.g.join('')}\nCRC Checksum    : ${sample.checksum.join('')}\nFinal Codeword  : ${sample.codeword.join('')}\nReceiver Check  : 0000000000000000 -> No error in recieved codeword`;
    }
    return { tests, ok, consoleOutput };
  }

  function testProg5(files) {
    const raw = files['SlidingWindowProtocol.java'] || '';
    const code = stripJavaComments(raw);

    const tests = [
      {
        name: 'Declares SlidingWindowProtocol with windowSize, totalFrames, sendBase, nextSeqNum & acknowledged[]',
        pass: /class\s+SlidingWindowProtocol\b/.test(code) && /\bwindowSize\b/.test(code) && /\btotalFrames\b/.test(code) && /\bsendBase\b/.test(code) && /\bnextSeqNum\b/.test(code) && /boolean\s*\[\s*\]\s*acknowledged|boolean\s+acknowledged\s*\[\s*\]/.test(code),
        hint: 'Declare static ints windowSize, totalFrames, sendBase, nextSeqNum and boolean[] acknowledged.'
      },
      {
        name: 'Implements sendFrame(int frameNumber)',
        pass: /void\s+sendFrame\s*\(\s*int\s+\w+\s*\)/.test(code) && /System\.out\.println/.test(code),
        hint: 'Define static void sendFrame(int frameNumber) printing "Sending frame " + frameNumber.'
      },
      {
        name: 'Implements receiveAck() with 90% probability and -1 on loss',
        pass: /int\s+receiveAck\s*\(\s*\)/.test(code) && /Random/.test(code) && /nextInt\s*\(\s*100\s*\)\s*<\s*90/.test(code) && /return\s+-1\s*;/.test(code),
        hint: 'In receiveAck(), check rand.nextInt(100) < 90 to return sendBase + rand.nextInt(windowSize), else return -1.'
      },
      {
        name: 'Implements cumulative slideWindow(int ackFrame) bounded by totalFrames',
        pass: /void\s+slideWindow\s*\(\s*int\s+\w+\s*\)/.test(code) && /while\s*\(\s*sendBase\s*<=\s*ackFrame\s*&&\s*sendBase\s*<\s*totalFrames\s*\)/.test(code) && /acknowledged\s*\[\s*sendBase\s*\]\s*=\s*true/.test(code) && /sendBase\+\+/.test(code),
        hint: 'Loop while (sendBase <= ackFrame && sendBase < totalFrames), mark acknowledged[sendBase]=true, sendBase++.'
      },
      {
        name: 'Implements runSlidingWindow() with window sending, ACK/timeout & Thread.sleep',
        pass: /void\s+runSlidingWindow\s*\(\s*\)/.test(code) && /while\s*\(\s*nextSeqNum\s*<\s*sendBase\s*\+\s*windowSize\s*&&\s*nextSeqNum\s*<\s*totalFrames\s*\)/.test(code) && /slideWindow\s*\(\s*ackFrame\s*\)/.test(code) && /Thread\.sleep\s*\(/.test(code),
        hint: 'Send frames while nextSeqNum < sendBase + windowSize && nextSeqNum < totalFrames, call receiveAck/slideWindow, and sleep.'
      },
      {
        name: 'main() reads inputs, allocates acknowledged[], and invokes runSlidingWindow()',
        pass: /public\s+static\s+void\s+main\s*\(/.test(code) && /new\s+boolean\s*\[\s*totalFrames\s*\]/.test(code) && /runSlidingWindow\s*\(\s*\)\s*;/.test(code),
        hint: 'In main(), read windowSize & totalFrames, allocate acknowledged = new boolean[totalFrames], call runSlidingWindow().'
      },
      {
        name: 'Balanced curly braces & valid quotes',
        pass: hasBalancedBraces(code) && !hasSmartQuotes(raw) && !hasUnclosedStringLiteral(code),
        hint: 'Verify all braces {} match and quotes are straight ASCII.'
      }
    ];

    const ok = tests.every((t) => t.pass);
    const consoleOutput = ok
      ? `$ javac SlidingWindowProtocol.java && java SlidingWindowProtocol\nEnter the window size: 8\nEnter the total number of frames to be sent: 10\nSending frame 0 .. Sending frame 7\nAcknowledgment received for frame 6 -> Frame 0..6 acknowledged.\nSending frame 8 .. Sending frame 9 -> Frame 7..9 acknowledged.`
      : `Verification incomplete — review the failed check hints below.`;
    return { tests, ok, consoleOutput };
  }

  function testProg6(files) {
    const raw = files['DVT.java'] || '';
    const code = stripJavaComments(raw);

    const tests = [
      {
        name: 'Declares class DVT (or BellmanFord) with dist, from, costmat 2D arrays',
        pass: /class\s+(DVT|BellmanFord)\b/.test(code) && /\bdist\b/.test(code) && /\bfrom\b/.test(code) && /\bcostmat\b/.test(code) && (code.match(/new\s+int\s*\[\s*\d+\s*\]\s*\[\s*\d+\s*\]/g) || []).length >= 3,
        hint: 'Declare class DVT and three 2D int arrays: dist, from, and costmat.'
      },
      {
        name: 'Initializes 1-based matrices (i=1..nodes): self-cost 0, dist=costmat, from=j',
        pass: /for\s*\(\s*i\s*=\s*1\s*;\s*i\s*<=\s*nodes\s*;\s*i\+\+\s*\)/.test(code) && /costmat\s*\[\s*i\s*\]\s*\[\s*i\s*\]\s*=\s*0/.test(code) && /dist\s*\[\s*i\s*\]\s*\[\s*j\s*\]\s*=\s*costmat\s*\[\s*i\s*\]\s*\[\s*j\s*\]/.test(code) && /from\s*\[\s*i\s*\]\s*\[\s*j\s*\]\s*=\s*j/.test(code),
        hint: 'Loop 1..nodes: read costmat[i][j], set costmat[i][i]=0, dist[i][j]=costmat[i][j], from[i][j]=j.'
      },
      {
        name: 'Implements Bellman-Ford / DVT triple relaxation loop (i, j, k from 1..nodes)',
        pass: /for\s*\(\s*k\s*=\s*1\s*;\s*k\s*<=\s*nodes\s*;\s*k\+\+\s*\)/.test(code) && /if\s*\(\s*\(?\s*dist\s*\[\s*i\s*\]\s*\[\s*j\s*\]\s*\)?\s*>\s*dist\s*\[\s*i\s*\]\s*\[\s*k\s*\]\s*\+\s*dist\s*\[\s*k\s*\]\s*\[\s*j\s*\]\s*\)/.test(code),
        hint: 'Add nested i, j, k loops (1..nodes) checking if(dist[i][j] > dist[i][k] + dist[k][j]).'
      },
      {
        name: 'Updates both shortest distance dist[i][j] and next-hop from[i][j] = k',
        pass: /dist\s*\[\s*i\s*\]\s*\[\s*j\s*\]\s*=\s*dist\s*\[\s*i\s*\]\s*\[\s*k\s*\]\s*\+\s*dist\s*\[\s*k\s*\]\s*\[\s*j\s*\]\s*;/.test(code) && /from\s*\[\s*i\s*\]\s*\[\s*j\s*\]\s*=\s*k\s*;/.test(code),
        hint: 'Inside the if block, set dist[i][j] = dist[i][k] + dist[k][j]; and from[i][j] = k;.'
      },
      {
        name: 'Prints routing table for each router (destination j, next-hop from[i][j], dist[i][j])',
        pass: /System\.out\.println[\s\S]*from\s*\[\s*i\s*\]\s*\[\s*j\s*\][\s\S]*dist\s*\[\s*i\s*\]\s*\[\s*j\s*\]/.test(code),
        hint: 'Print j, from[i][j], and dist[i][j] inside the output loops.'
      },
      {
        name: 'Valid Java syntax (main, balanced braces, no smart quotes)',
        pass: /public\s+static\s+void\s+main\s*\(/.test(code) && hasBalancedBraces(code) && !hasSmartQuotes(raw) && !hasUnclosedStringLiteral(code),
        hint: 'Ensure all { } braces balance cleanly.'
      }
    ];

    const ok = tests.every((t) => t.pass);
    const consoleOutput = ok
      ? `$ javac DVT.java && java DVT\nInput (3 nodes): [0 1 2 | 1 0 7 | 2 7 0]\nFromRouter Node :1 -> (1,1,0) (2,2,1) (3,3,2)\nFromRouter Node :2 -> (1,1,1) (2,2,0) (3,1,3)  [relaxed 7 -> 3 via 1]\nFromRouter Node :3 -> (1,1,2) (2,1,3) (3,3,0)  [relaxed 7 -> 3 via 1]`
      : `Verification incomplete — review the failed check hints below.`;
    return { tests, ok, consoleOutput };
  }

  function testProg7(files) {
    const srvRaw = files['ContentsServer.java'] || '';
    const cliRaw = files['ContentsClient.java'] || '';
    const srv = stripJavaComments(srvRaw);
    const cli = stripJavaComments(cliRaw);

    const tests = [
      {
        name: 'ContentsServer: Creates ServerSocket(4000) and blocks on accept()',
        pass: /import\s+java\.net\.\*/.test(srv) && /class\s+ContentsServer\b/.test(srv) && /new\s+ServerSocket\s*\(\s*4000\s*\)/.test(srv) && /\.accept\s*\(\s*\)/.test(srv),
        hint: 'Import java.net.*, create ServerSocket(4000), and call sersock.accept().'
      },
      {
        name: 'ContentsServer: Reads filename from socket & opens FileReader(fname)',
        pass: /\.getInputStream\s*\(\s*\)/.test(srv) && /BufferedReader/.test(srv) && /\.readLine\s*\(\s*\)/.test(srv) && /new\s+FileReader\s*\(/.test(srv),
        hint: 'Read fname from sock.getInputStream() with BufferedReader, then open new FileReader(fname).'
      },
      {
        name: 'ContentsServer: Streams file lines via PrintWriter(ostream, true) & closes sockets',
        pass: /new\s+PrintWriter\s*\([\s\S]*?,\s*true\s*\)/.test(srv) && /while\s*\([\s\S]*?readLine\s*\(\s*\)[\s\S]*?!=\s*null\s*\)/.test(srv) && /\.println\s*\(\s*str\s*\)/.test(srv) && /\.close\s*\(\s*\)/.test(srv),
        hint: 'Use PrintWriter(ostream, true) inside while((str = contentRead.readLine()) != null) and close sockets.'
      },
      {
        name: 'ContentsServer: Balanced braces (PDF missing final }) & straight quotes',
        pass: srv.trim().length > 0 && hasBalancedBraces(srv) && !hasSmartQuotes(srvRaw) && !hasUnclosedStringLiteral(srv),
        hint: 'Remember PDF page 25 is missing the final closing brace } for class ContentsServer and has curly quotes!'
      },
      {
        name: 'ContentsClient: Connects to Socket("127.0.0.1", 4000) & sends filename',
        pass: /class\s+ContentsClient\b/.test(cli) && /new\s+Socket\s*\(\s*"127\.0\.0\.1"\s*,\s*4000\s*\)/.test(cli) && /System\.in/.test(cli) && /new\s+PrintWriter\s*\([\s\S]*?,\s*true\s*\)/.test(cli) && /\.println\s*\(\s*fname\s*\)/.test(cli),
        hint: 'Connect to ("127.0.0.1", 4000), read fname from System.in, and send it with PrintWriter(..., true).'
      },
      {
        name: 'ContentsClient: Reads server response lines until null & balanced braces',
        pass: /\.getInputStream\s*\(\s*\)/.test(cli) && /while\s*\([\s\S]*?readLine\s*\(\s*\)[\s\S]*?!=\s*null\s*\)/.test(cli) && hasBalancedBraces(cli) && !hasSmartQuotes(cliRaw),
        hint: 'Loop while((str = socketRead.readLine()) != null) printing str, and ensure braces balance.'
      }
    ];

    const ok = tests.every((t) => t.pass);
    const consoleOutput = ok
      ? `Terminal 1: $ javac ContentsServer.java && java ContentsServer\n  Server ready for connection\n  Connection is successful and wating for chatting\n  Contents of the file is sent...\nTerminal 2: $ javac ContentsClient.java && java ContentsClient\n  Enter the file name: test.txt\n  Contents of the File:\n  CANARA ENGINEERING COLLEGE`
      : `Verification incomplete — review the failed check hints below.`;
    return { tests, ok, consoleOutput };
  }

  function testProg8(files) {
    const txRaw = files['DSender.java'] || '';
    const rxRaw = files['DReceiver.java'] || '';
    const tx = stripJavaComments(txRaw);
    const rx = stripJavaComments(rxRaw);

    const txPortMatch = tx.match(/new\s+DatagramPacket\s*\([^;]+,\s*(\d+)\s*\)/);
    const rxPortMatch = rx.match(/new\s+DatagramSocket\s*\(\s*(\d+)\s*\)/);
    const txPort = txPortMatch ? Number(txPortMatch[1]) : null;
    const rxPort = rxPortMatch ? Number(rxPortMatch[1]) : null;

    const tests = [
      {
        name: 'DSender: Creates DatagramSocket() & reads message via Scanner',
        pass: /import\s+java\.net\.\*/.test(tx) && /class\s+DSender\b/.test(tx) && /new\s+DatagramSocket\s*\(\s*\)/.test(tx) && /Scanner/.test(tx) && /nextLine\s*\(\s*\)/.test(tx),
        hint: 'Import java.net.*, create new DatagramSocket(), and read input line using Scanner.nextLine().'
      },
      {
        name: 'DSender: Resolves 127.0.0.1, packs DatagramPacket & calls ds.send(dp)',
        pass: /InetAddress\.getByName\s*\(\s*"127\.0\.0\.1"\s*\)/.test(tx) && /new\s+DatagramPacket\s*\([\s\S]*?getBytes\s*\(\s*\)/.test(tx) && /\.send\s*\(\s*dp\s*\)/.test(tx),
        hint: 'Use InetAddress.getByName("127.0.0.1"), DatagramPacket(str.getBytes(), str.length(), ip, port), and ds.send(dp).'
      },
      {
        name: 'DReceiver: Binds DatagramSocket(port) matching DSender port',
        pass: /class\s+DReceiver\b/.test(rx) && txPort !== null && rxPort !== null && txPort === rxPort,
        hint: `Both DSender and DReceiver must use the exact same UDP port (detected sender=${txPort}, receiver=${rxPort}).`
      },
      {
        name: 'DReceiver: Allocates byte[1024], calls ds.receive(dp) & decodes with dp.getLength()',
        pass: /new\s+byte\s*\[\s*1024\s*\]/.test(rx) && /new\s+DatagramPacket\s*\(\s*buf\s*,\s*1024\s*\)/.test(rx) && /\.receive\s*\(\s*dp\s*\)/.test(rx) && /new\s+String\s*\(\s*dp\.getData\s*\(\s*\)\s*,\s*0\s*,\s*dp\.getLength\s*\(\s*\)\s*\)/.test(rx),
        hint: 'Allocate byte[1024], pass (buf, 1024) to DatagramPacket, call ds.receive(dp), and decode with dp.getLength().'
      },
      {
        name: 'Valid matching UDP port configured on both DSender and DReceiver',
        pass: rxPort !== null && rxPort > 0 && txPort === rxPort,
        hint: 'Use the same port in both DSender and DReceiver (PDF uses 21; on Linux without root use 3000).'
      },
      {
        name: 'Both files: Balanced curly braces & valid quotes',
        pass: tx.trim().length > 0 && rx.trim().length > 0 && hasBalancedBraces(tx) && hasBalancedBraces(rx) && !hasSmartQuotes(txRaw) && !hasSmartQuotes(rxRaw),
        hint: 'Check braces {} and straight quotes in DSender.java and DReceiver.java.'
      }
    ];

    const ok = tests.every((t) => t.pass);
    const portNote = rxPort !== null && rxPort < 1024
      ? `\nNote: Matches exact PDF port ${rxPort}. On Linux lab machines without root, change ${rxPort} to 3000 in both files to avoid BindException.`
      : '';
    const consoleOutput = ok
      ? `Terminal 1 (start FIRST!): $ java DReceiver   [listening UDP :${rxPort}]\nTerminal 2: $ java DSender\n  Enter the Message and press ENTER to Send\n  Hello CANARA!!!\nTerminal 1 output:\n  Message from Server:\n  Hello CANARA!!!${portNote}`
      : `Verification incomplete — review the failed check hints below.`;
    return { tests, ok, consoleOutput };
  }

  function testProg9(files) {
    const raw = files['RSA.java'] || '';
    const code = stripJavaComments(raw);

    const tests = [
      {
        name: 'Implements mult(int x, int y, int n) modular exponentiation',
        pass: /class\s+RSA\b/.test(code) && /static\s+int\s+mult\s*\(\s*int\s+x\s*,\s*int\s+y\s*,\s*int\s+n\s*\)/.test(code) && /k\s*=\s*\(\s*k\s*\*\s*x\s*\)\s*%\s*n/.test(code),
        hint: 'Define static int mult(int x, int y, int n) computing k = (k * x) % n in a loop j=1..y.'
      },
      {
        name: 'Computes modulus n = p * q and Euler totient Z = (p - 1) * (q - 1)',
        pass: /\bn\s*=\s*p\s*\*\s*q\s*;/.test(code) && /\bZ\s*=\s*\(\s*p\s*-\s*1\s*\)\s*\*\s*\(\s*q\s*-\s*1\s*\)\s*;/.test(code),
        hint: 'Compute n = p * q; and Z = (p - 1) * (q - 1);.'
      },
      {
        name: 'Finds private exponent d via ((e * d) % Z) == 1',
        pass: /for\s*\(\s*d\s*=\s*1\s*;\s*d\s*<\s*Z\s*;\s*(\+\+d|d\+\+)\s*\)/.test(code) && /if\s*\(\s*\(?\s*\(?\s*e\s*\*\s*d\s*\)?\s*%\s*Z\s*\)?\s*==\s*1\s*\)\s*break/.test(code),
        hint: 'Loop for(d=1; d<Z; ++d) if(((e*d)%Z)==1) break;.'
      },
      {
        name: 'Encrypts pt[i] with mult(pt[i], e, n) and decrypts with mult(ct[i], d, n)',
        pass: /ct\s*\[\s*i\s*\]\s*=\s*mult\s*\(\s*pt\s*\[\s*i\s*\]\s*,\s*e\s*,\s*n\s*\)/.test(code) && /pt\s*\[\s*i\s*\]\s*=\s*mult\s*\(\s*ct\s*\[\s*i\s*\]\s*,\s*d\s*,\s*n\s*\)/.test(code) && /\(\s*char\s*\)\s*pt\s*\[\s*i\s*\]/.test(code),
        hint: 'Encrypt via mult(pt[i], e, n), decrypt via mult(ct[i], d, n), and print (char)pt[i].'
      },
      {
        name: 'No broken multi-line string literal (fixes PDF page 31 println split bug)',
        pass: code.trim().length > 0 && !hasUnclosedStringLiteral(code) && !hasSmartQuotes(raw),
        hint: 'PDF page 31 splits System.out.println("p="+" across a raw newline — keep string literals closed on one line!'
      },
      {
        name: 'Valid main method & balanced curly braces',
        pass: /public\s+static\s+void\s+main\s*\(/.test(code) && hasBalancedBraces(code),
        hint: 'Check main signature and matching curly braces {}.'
      }
    ];

    const ok = tests.every((t) => t.pass);
    const consoleOutput = ok
      ? `$ javac RSA.java && java RSA\np=13  q=29  n=377  z=336  e=31  d=271\nCipher Text = 323 169 286 169 368 169 85 316 286 254 330 ...\nPlain Text  = CANARA ENGINEERING COLLEGE`
      : `Verification incomplete — review the failed check hints below.`;
    return { tests, ok, consoleOutput };
  }

  function testProg10(files) {
    const raw = files['Leakybucket.java'] || '';
    const code = stripJavaComments(raw);

    const tests = [
      {
        name: 'Declares class pg12 (exact PDF) or class Leakybucket',
        pass: /class\s+(pg12|Leakybucket)\b/.test(code),
        hint: 'Declare class pg12 (as in PDF page 32) or class Leakybucket (matching Leakybucket.java).'
      },
      {
        name: 'Reads bucket size, nop, datarate[] array, and output rate opr',
        pass: /Scanner/.test(code) && /\bsize\s*=\s*\w+\.nextInt\s*\(\s*\)/.test(code) && /\bnop\s*=\s*\w+\.nextInt\s*\(\s*\)/.test(code) && /datarate\s*\[\s*i\s*\]\s*=\s*\w+\.nextInt\s*\(\s*\)/.test(code) && /\bopr\s*=\s*\w+\.nextInt\s*\(\s*\)/.test(code),
        hint: 'Read size, nop, datarate[i] (loop 0..nop-1), and opr via Scanner.nextInt().'
      },
      {
        name: 'Checks bucket overflow condition if(datarate[i] > size)',
        pass: /if\s*\(\s*datarate\s*\[\s*i\s*\]\s*>\s*size\s*\)/.test(code) && /bucket\s+overflow/i.test(code),
        hint: 'Check if(datarate[i] > size) and print "bucket overflow".'
      },
      {
        name: 'Drains accepted packets using while(temp > opr) subtracting opr each step',
        pass: /temp\s*=\s*datarate\s*\[\s*i\s*\]\s*;/.test(code) && /while\s*\(\s*temp\s*>\s*opr\s*\)/.test(code) && /(temp\s*=\s*temp\s*-\s*opr|temp\s*-=\s*opr)/.test(code),
        hint: 'In else: set temp = datarate[i]; while(temp > opr) { print opr; temp = temp - opr; }.'
      },
      {
        name: 'Transmits final residual temp after the while loop',
        pass: /System\.out\.println\s*\([^;]*\+\s*temp\s*\)/.test(code),
        hint: 'Print remaining bytes after the while loop: System.out.println("packet transmission" + temp);.'
      },
      {
        name: 'Valid Java syntax (main, balanced braces, no smart quotes)',
        pass: /public\s+static\s+void\s+main\s*\(/.test(code) && hasBalancedBraces(code) && !hasSmartQuotes(raw) && !hasUnclosedStringLiteral(code),
        hint: 'Check main signature and matching braces {}.'
      }
    ];

    const ok = tests.every((t) => t.pass);
    const consoleOutput = ok
      ? `$ javac Leakybucket.java && java Leakybucket\nInput: size=50, nop=3, datarate=[35, 76, 10], opr=10\npacket transmission10\npacket transmission10\npacket transmission10\npacket transmission5\nbucket overflow\npacket transmission10`
      : `Verification incomplete — review the failed check hints below.`;
    return { tests, ok, consoleOutput };
  }

  function runProgramTests(progId, filesMap) {
    const runners = {
      prog1: testProg1,
      prog2: testProg2,
      prog3: testProg3,
      prog4: testProg4,
      prog5: testProg5,
      prog6: testProg6,
      prog7: testProg7,
      prog8: testProg8,
      prog9: testProg9,
      prog10: testProg10
    };
    const fn = runners[progId];
    if (!fn) return { tests: [], ok: false, consoleOutput: 'No test runner found.' };
    return fn(filesMap || {});
  }

  window.CN_TESTER = {
    runProgramTests,
    computeLcsDiff
  };
})();
