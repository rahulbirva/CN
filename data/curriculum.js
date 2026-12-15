(function () {
  'use strict';

  const studyBlocks = [
    {
      id: 1,
      title: 'Part 1: NS2 Simulations (Programs 1–3)',
      goal: 'NSG2.1 topology, TCL link/agent edits, AWK scripts & xgraph',
      programs: ['prog1', 'prog2', 'prog3']
    },
    {
      id: 2,
      title: 'Part 2: Data Link & Routing Algorithms (Programs 4–6)',
      goal: 'CRC-CCITT 16-bit, Sliding Window & Bellman-Ford DVT',
      programs: ['prog4', 'prog5', 'prog6']
    },
    {
      id: 3,
      title: 'Part 3: Socket Programming (Programs 7–8)',
      goal: 'TCP/IP file transfer & UDP datagram client-server',
      programs: ['prog7', 'prog8']
    },
    {
      id: 4,
      title: 'Part 4: Cryptography & Congestion Control (Programs 9–10)',
      goal: 'RSA encryption/decryption & Leaky Bucket shaping',
      programs: ['prog9', 'prog10']
    }
  ];

  const manualGotchas = [
    {
      program: 'Program 1',
      title: 'Filename mismatch in PDF commands (23CP1 vs exp1)',
      detail: 'PDF saves the TCL and AWK files as 23CP1.tcl and 23CP1.awk, then screenshots ns exp1.tcl and writes awk -f exp1.awk out.tr in Modifications Step 3. Always keep the filename consistent: ns 23CP1.tcl and awk -f 23CP1.awk out.tr.'
    },
    {
      program: 'Program 2',
      title: 'AWK run on exp2.tcl instead of out.tr (fatal manual bug)',
      detail: 'PDF Step 12 writes "awk -f exp2.awk exp2.tcl". Running AWK on the TCL source file always prints 0 drops because trace events ("d", "+", "-", "r") only exist in the trace file out.tr! Always run: awk -f exp2.awk out.tr.'
    },
    {
      program: 'Program 2',
      title: 'Smart quotes in PDF AWK code',
      detail: 'PDF prints curly quotes if($1==”d”) and printf(“No. of packets dropped = %d”, Count). Replace with straight ASCII quotes " in gedit or awk will throw a syntax error.'
    },
    {
      program: 'Program 3',
      title: 'Broken AWK condition if("$6 == cwnd_")',
      detail: 'Putting quotes around the whole condition makes AWK evaluate a non-empty string (always true!), printing garbage rows to xgraph. It MUST be if($6 == "cwnd_") so column 6 is compared to the string "cwnd_".'
    },
    {
      program: 'Program 3',
      title: 'Broken newLan arguments: LLQueue/DropTail & lowercase channel',
      detail: 'PDF prints LLQueue/DropTail Mac/802_3 channel with curly quotes around "$n3 $n4 $n5". NS2 requires a space between LL and Queue/DropTail, capital Channel, and straight quotes: set lan [$ns newLan "$n3 $n4 $n5" 1Mb 40ms LL Queue/DropTail Mac/802_3 Channel].'
    },
    {
      program: 'Program 4',
      title: 'Save as CRC.java & note receiver checksum loop length',
      detail: 'PDF says gedit filename.java, but the class is class CRC — save as CRC.java and run javac CRC.java && java CRC. Also note the PDF prints N (17) bits for Receiver Checksum even though the actual CRC remainder is N-1 (16) bits.'
    },
    {
      program: 'Program 5',
      title: 'ACK number can exceed totalFrames & timeout does not rewind nextSeqNum',
      detail: 'In PDF receiveAck(), sendBase + rand.nextInt(windowSize) can print "frame 11" when totalFrames=10 (as seen in PDF output!). slideWindow guards with sendBase < totalFrames, so it still terminates. On ACK loss (-1), timeout prints a message without resetting nextSeqNum = sendBase.'
    },
    {
      program: 'Program 6',
      title: 'Class name DVT vs BellmanFord output screenshot',
      detail: 'PDF defines class DVT on page 22, but page 24 shows javac BellmanFord.java / java BellmanFord. Save and run matching the class name (DVT.java -> java DVT). Also costmat is int[10][10] with 1-based loops (1..nodes), so keep nodes <= 9.'
    },
    {
      program: 'Program 7',
      title: 'Missing closing brace } in ContentsServer.java & smart quotes',
      detail: 'Page 25 omits the final closing brace } for class ContentsServer, and uses curly quotes “ ” in println calls. Always add the final }, use straight quotes, create test.txt in the server folder, and start ContentsServer BEFORE ContentsClient.'
    },
    {
      program: 'Program 8',
      title: 'Privileged port 21 fails on Linux & wrong start order loses packet',
      detail: 'PDF binds DatagramSocket(21), which is a privileged port (<1024) and throws BindException: Permission denied on Linux without root. Change port 21 to 3000 in BOTH DSender and DReceiver. Always run java DReceiver FIRST, then java DSender in a second terminal.'
    },
    {
      program: 'Program 9',
      title: 'Split string literal across newline & n > 127 requirement',
      detail: 'Page 31 breaks System.out.println("p="+" across two lines inside a string literal — a compile error. Keep it on one line. Also pick primes p, q with n = p*q > 127 (e.g., p=13, q=29, n=377, e=31) so ASCII values survive mod n and gcd(e, Z) == 1.'
    },
    {
      program: 'Program 10',
      title: 'Class name pg12 vs Leakybucket.java & "dara rate" typo',
      detail: 'Page 32 declares class pg12, while page 33 compiles javac Leakybucket.java and runs java Leakybucket. Rename class pg12 to class Leakybucket (or run java pg12). Also PDF prints "enter the dara rate".'
    }
  ];

  const programs = [
    // ==================== PROGRAM 1 ====================
    {
      id: 'prog1',
      number: '1',
      part: 1,
      category: 'ns2',
      shortTitle: '3-Node P2P (NS2)',
      title: '3-Node Point-to-Point Network & Packet Drop Analysis',
      summary: 'Design a 3-node wired duplex topology in NSG2.1, attach TCP/FTP traffic, change n1–n2 queue-limit from 50 to 0, and count drops with AWK.',
      tech: 'NS2 · TCL · AWK',
      estMinutes: 25,
      entryFile: '23CP1.awk',
      runCommands: 'java -jar NSG2.1.jar  |  ns 23CP1.tcl  |  awk -f 23CP1.awk out.tr',
      prompt: 'Aim: Implement Three nodes point-to-point network with duplex links between them for different topologies. Set the queue size, vary the bandwidth, and find the number of packets dropped for various iterations.',
      files: [
        {
          name: '23CP1.awk',
          solution: `BEGIN{
  count=0;
}
{
  if($1=="d")
  {
    count++;
  }
}
END{
  printf("no.of packet dropped=%d\\n",count);
}`,
          scaffold: `BEGIN{
  // Initialize drop counter to 0
}
{
  // Check if column 1 ($1) equals "d" (dropped packet event)
  // Increment count
}
END{
  // Print: no.of packet dropped=<count>
}`,
          blank: ''
        },
        {
          name: '23CP1.tcl',
          solution: `#===================================
#     Simulation parameters setup
#===================================
set val(stop)   10.0

#===================================
#        Initialization
#===================================
set ns [new Simulator]
set tracefile [open out.tr w]
$ns trace-all $tracefile
set namfile [open out.nam w]
$ns namtrace-all $namfile

#===================================
#        Nodes Definition
#===================================
set n0 [$ns node]
set n1 [$ns node]
set n2 [$ns node]

#===================================
#        Links Definition
#===================================
#Createlinks between nodes
$ns duplex-link $n0 $n1 100.0Mb 10ms DropTail
$ns queue-limit $n0 $n1 50
$ns duplex-link $n1 $n2 100.0Mb 10ms DropTail
$ns queue-limit $n1 $n2 0

#===================================
#        Agents Definition
#===================================
set tcp0 [new Agent/TCP]
$ns attach-agent $n0 $tcp0
set sink1 [new Agent/TCPSink]
$ns attach-agent $n2 $sink1
$ns connect $tcp0 $sink1
$tcp0 set packetSize_ 1500

#===================================
#        Applications Definition
#===================================
set ftp0 [new Application/FTP]
$ftp0 attach-agent $tcp0
$ns at 1.0 "$ftp0 start"
$ns at 2.0 "$ftp0 stop"

#===================================
#        Termination
#===================================
proc finish {} {
  global ns tracefile namfile
  $ns flush-trace
  close $tracefile
  close $namfile
  exec nam out.nam &
  exit 0
}
$ns at $val(stop) "$ns nam-end-wireless $val(stop)"
$ns at $val(stop) "finish"
$ns at $val(stop) "puts \\"done\\" ; $ns halt"
$ns run`,
          scaffold: `# 1. Create Simulator, open out.tr & out.nam
# 2. Define 3 nodes: n0, n1, n2
# 3. Links Definition:
#    duplex-link $n0 $n1 100.0Mb 10ms DropTail + queue-limit 50
#    duplex-link $n1 $n2 100.0Mb 10ms DropTail + queue-limit 0 (modified from 50)
# 4. Attach Agent/TCP (tcp0) to n0, Agent/TCPSink (sink1) to n2, connect them
# 5. Attach Application/FTP (ftp0) to tcp0, start at 1.0, stop at 2.0
# 6. Define finish proc and call $ns run`,
          blank: ''
        },
        {
          name: 'NSG2_Steps.txt',
          solution: `Program 1 — NSG2.1 GUI & Terminal Steps (PDF Pages 1–6)

1. Open Terminal and run:
   java -jar NSG2.1.jar
2. Click: Scenario -> New wired scenario
3. Click Node and place 3 nodes: n0, n1, n2
4. Click Link -> duplex-link: connect n0 to n1, and n1 to n2
5. Click Agent -> TCP -> click n0 and drag down (creates tcp0)
6. Click Agent -> TCPSink -> click n2 and drag down (creates sink1)
7. Click tcp0 then click sink1 (connects them with an orange line)
8. Click Application -> FTP (Start time 1, Stop time 2) -> click tcp0 and drag (creates ftp0)
9. Click Parameters -> Save as Default -> Done
10. Click TCL -> save as 23CP1.tcl and exit NSG2.1
11. Run simulation:
    ns 23CP1.tcl
    (Click Play in NAM window to watch packets move from n0 -> n1 -> n2)
12. Create AWK script: gedit 23CP1.awk
13. Run AWK on trace file:
    awk -f 23CP1.awk out.tr
    Output (with queue-limit 50): no.of packet dropped=0

Modifications (to observe packet drops):
14. Open TCL script: gedit 23CP1.tcl
15. Under #Links Definition, change:
    $ns queue-limit $n1 $n2 50   -->   $ns queue-limit $n1 $n2 0
16. Re-run simulation & AWK:
    ns 23CP1.tcl
    awk -f 23CP1.awk out.tr
    Output (with queue-limit 0): no.of packet dropped=1`,
          scaffold: `1. java -jar NSG2.1.jar -> Scenario -> New wired scenario
2. Add 3 nodes (n0, n1, n2) & duplex-link (n0-n1, n1-n2)
3. Agent: TCP on n0, TCPSink on n2, connect tcp0 -> sink1
4. Application: FTP on tcp0 (start 1, stop 2)
5. Parameters -> Save as Default -> Done; TCL -> save 23CP1.tcl
6. Run: ns 23CP1.tcl  |  awk -f 23CP1.awk out.tr
7. Edit queue-limit $n1 $n2 from 50 to 0 and re-run`,
          blank: ''
        }
      ],
      annotatedSections: [
        {
          title: 'NSG2.1 Topology & Duplex Links',
          explanation: 'Three nodes (n0, n1, n2) are connected in a chain via 100.0Mb, 10ms DropTail duplex links. DropTail queues incoming packets FIFO and drops any packet arriving when the queue is full.'
        },
        {
          title: 'TCP Agent & FTP Traffic Source',
          explanation: 'Agent/TCP (tcp0) on n0 connects to Agent/TCPSink (sink1) on n2. Application/FTP (ftp0) generates bulk traffic from t = 1.0s to t = 2.0s.'
        },
        {
          title: 'Queue-Limit Modification (50 -> 0)',
          explanation: 'With queue-limit 50 on n1–n2, no congestion occurs (0 drops). Setting "$ns queue-limit $n1 $n2 0" leaves zero buffer slots on the bottleneck link so packets are immediately dropped and logged with event "d" in out.tr.'
        },
        {
          title: 'AWK Drop Counter (23CP1.awk)',
          explanation: 'BEGIN sets count=0. For every line in out.tr, AWK splits columns by whitespace; column $1 is the event code ("+" enqueue, "-" dequeue, "r" receive, "d" drop). Whenever $1=="d", count++ runs. END prints the final total.'
        }
      ],
      gotchas: [
        'PDF Modifications Step 3 writes "awk -f exp1.awk out.tr" even though Step 12 created 23CP1.awk — always match your actual filename.',
        'You MUST re-run "ns 23CP1.tcl" after editing queue-limit in gedit, otherwise out.tr still holds the old run with 0 drops.',
        'In AWK, string equality uses double quotes: if($1=="d"). Do not use single quotes around "d".',
        'In NSG2.1, remember to click tcp0 then sink1 to form the orange connection line before attaching FTP.'
      ],
      mentalModel: [
        { step: '1. Launch NSG2.1', summary: 'java -jar NSG2.1.jar -> Scenario -> New wired scenario.' },
        { step: '2. Build 3-node chain', summary: 'n0 --duplex-- n1 --duplex-- n2; TCP on n0, TCPSink on n2, connect, FTP on tcp0.' },
        { step: '3. Export & run baseline', summary: 'Save Default -> TCL -> 23CP1.tcl -> ns 23CP1.tcl -> awk -f 23CP1.awk out.tr (0 drops).' },
        { step: '4. Trigger drops', summary: 'Edit $ns queue-limit $n1 $n2 50 to 0, re-run ns & awk (drops >= 1).' }
      ],
      blanksDrill: {
        template: `# --- 23CP1.tcl (Links & Traffic) ---
$ns {{b1}} $n0 $n1 {{b9}} 10ms {{b2}}
$ns {{b3}} $n0 $n1 50
$ns duplex-link $n1 $n2 100.0Mb 10ms DropTail
$ns queue-limit $n1 $n2 {{b4}}

set tcp0 [new {{b10}}]
$ns {{b11}} $n0 $tcp0
set sink1 [new {{b12}}]
$ns attach-agent $n2 $sink1
$ns {{b13}} $tcp0 $sink1

# --- 23CP1.awk ---
{{b5}}{
  count=0;
}
{
  if({{b6}}=="{{b7}}")
  {
    {{b14}};
  }
}
{{b8}}{
  printf("no.of packet dropped=%d\\n",count);
}

# --- Terminal Commands ---
# ns {{b15}}
# awk -f 23CP1.awk {{b16}}`,
        blanks: [
          { id: 'b1', level: 'guided', answer: 'duplex-link', hint: 'NS2 command to create a bidirectional link between two nodes' },
          { id: 'b2', level: 'guided', answer: 'DropTail', hint: 'FIFO queue management policy that drops arriving packets when full' },
          { id: 'b3', level: 'guided', answer: 'queue-limit', hint: 'NS2 command to set the maximum queue size on a link' },
          { id: 'b4', level: 'guided', answer: '0', hint: 'Modified queue size on n1->n2 link to force packet drops' },
          { id: 'b5', level: 'guided', answer: 'BEGIN', hint: 'AWK block executed once before reading trace lines' },
          { id: 'b6', level: 'guided', answer: '$1', hint: 'AWK field representing the trace event type (first column)' },
          { id: 'b7', level: 'guided', answer: 'd', hint: 'Single-letter NS2 trace event code for a dropped packet' },
          { id: 'b8', level: 'guided', answer: 'END', hint: 'AWK block executed once after all lines are processed' },
          { id: 'b9', level: 'hard', answer: '100.0Mb', accept: ['100.0Mb', '100Mb'], hint: 'Default link bandwidth in NSG2.1 wired scenario' },
          { id: 'b10', level: 'hard', answer: 'Agent/TCP', hint: 'NS2 class for a TCP source agent' },
          { id: 'b11', level: 'hard', answer: 'attach-agent', hint: 'NS2 method to bind an agent to a node' },
          { id: 'b12', level: 'hard', answer: 'Agent/TCPSink', hint: 'NS2 class for a TCP receiver sink' },
          { id: 'b13', level: 'hard', answer: 'connect', hint: 'NS2 method to link source and destination agents' },
          { id: 'b14', level: 'hard', answer: 'count++', accept: ['count++', '++count', 'count=count+1'], hint: 'Increment the drop counter' },
          { id: 'b15', level: 'hard', answer: '23CP1.tcl', hint: 'TCL script filename run with ns' },
          { id: 'b16', level: 'hard', answer: 'out.tr', hint: 'NS2 trace output file parsed by AWK' }
        ]
      },
      viva: [
        { q: 'What are the four event symbols in column $1 of an NS2 trace file (out.tr)?', a: '"+" = packet enqueued, "-" = packet dequeued, "r" = packet received at destination node, and "d" = packet dropped due to queue overflow.' },
        { q: 'What does DropTail mean in $ns duplex-link $n0 $n1 100.0Mb 10ms DropTail?', a: 'DropTail is a simple FIFO (First-In-First-Out) queue discipline where newly arriving packets at the tail of the queue are dropped once the buffer reaches queue-limit.' },
        { q: 'What is the difference between out.tr and out.nam in NS2?', a: 'out.tr is a text trace file logging every packet event for numerical analysis (e.g., AWK), while out.nam is a Network Animator file used to visually animate packet flow.' },
        { q: 'Why does changing queue-limit $n1 $n2 from 50 to 0 cause packet drops?', a: 'A queue-limit of 0 means node n1 has no buffer capacity on the outgoing link to n2, so packets arriving for forwarding cannot be queued and are dropped immediately.' },
        { q: 'What is the role of BEGIN and END blocks in an AWK script?', a: 'BEGIN runs once before reading the first line (ideal for initializing count=0), the middle block runs for every line in the file, and END runs once after EOF to print totals.' }
      ]
    },

    // ==================== PROGRAM 2 ====================
    {
      id: 'prog2',
      number: '2',
      part: 1,
      category: 'ns2',
      shortTitle: '6-Node Ping (NS2)',
      title: '6-Node Ping Messages & Congestion Packet Drops',
      summary: 'Build a 6-node hub topology (n0,n1,n2 -> n3 -> n4,n5), replace TCP with Agent/Ping + recv instproc, schedule 8 pings, and force drops on n3->n4.',
      tech: 'NS2 · Ping · AWK',
      estMinutes: 25,
      entryFile: 'exp2.tcl',
      runCommands: 'java -jar NSG2.1.jar  |  ns exp2.tcl  |  awk -f exp2.awk out.tr',
      prompt: 'Aim: Implement transmission of ping messages/trace route over a network topology consisting of 6 nodes and find the number of packets dropped due to congestion in the network.',
      files: [
        {
          name: 'exp2.tcl',
          solution: `#===================================
#     Simulation parameters setup
#===================================
set val(stop)   5.0

#===================================
#        Initialization
#===================================
set ns [new Simulator]
set tracefile [open out.tr w]
$ns trace-all $tracefile
set namfile [open out.nam w]
$ns namtrace-all $namfile

#===================================
#        Nodes Definition
#===================================
set n0 [$ns node]
set n1 [$ns node]
set n2 [$ns node]
set n3 [$ns node]
set n4 [$ns node]
set n5 [$ns node]

#===================================
#        Links Definition
#===================================
#Createlinks between nodes
$ns duplex-link $n0 $n3 100.0Mb 10ms DropTail
$ns queue-limit $n0 $n3 50
$ns duplex-link $n1 $n3 100.0Mb 10ms DropTail
$ns queue-limit $n1 $n3 50
$ns duplex-link $n2 $n3 100.0Mb 10ms DropTail
$ns queue-limit $n2 $n3 50
$ns duplex-link $n3 $n4 100.0Mb 10ms DropTail
$ns queue-limit $n3 $n4 0
$ns duplex-link $n3 $n5 100.0Mb 10ms DropTail
$ns queue-limit $n3 $n5 50

#===================================
#        Agents Definition
#===================================
Agent/Ping instproc recv {from rtt} {
  $self instvar node_
  puts "Node [$node_ id] receives response from $from with RTT=$rtt ms"
}

#Setup a Ping connection (n0 -> n4)
set p0 [new Agent/Ping]
$ns attach-agent $n0 $p0
set p3 [new Agent/Ping]
$ns attach-agent $n4 $p3
$ns connect $p0 $p3
$p0 set packetSize_ 1500

#Setup a Ping connection (n1 -> n5)
set p1 [new Agent/Ping]
$ns attach-agent $n1 $p1
set p4 [new Agent/Ping]
$ns attach-agent $n5 $p4
$ns connect $p1 $p4
$p1 set packetSize_ 1500

#===================================
#        Applications Definition
#===================================
$ns at 1.0 "$p0 send"
$ns at 1.1 "$p0 send"
$ns at 1.2 "$p0 send"
$ns at 1.3 "$p0 send"
$ns at 1.0 "$p1 send"
$ns at 1.1 "$p1 send"
$ns at 1.2 "$p1 send"
$ns at 1.3 "$p1 send"

#===================================
#        Termination
#===================================
proc finish {} {
  global ns tracefile namfile
  $ns flush-trace
  close $tracefile
  close $namfile
  exec nam out.nam &
  exit 0
}
$ns at $val(stop) "finish"
$ns run`,
          scaffold: `# 1. Nodes n0..n5; duplex links n0-n3, n1-n3, n2-n3, n3-n4 (queue-limit 0), n3-n5 (queue-limit 50)
# 2. Define Agent/Ping instproc recv {from rtt} printing Node [$node_ id], $from, $rtt ms
# 3. Create Agent/Ping p0 on n0, p3 on n4, connect p0 p3, packetSize_ 1500
# 4. Create Agent/Ping p1 on n1, p4 on n5, connect p1 p4, packetSize_ 1500
# 5. Schedule "$p0 send" and "$p1 send" at 1.0, 1.1, 1.2, 1.3
# 6. Define finish proc and call $ns run`,
          blank: ''
        },
        {
          name: 'exp2.awk',
          solution: `BEGIN{
  Count=0;
}
{
  if($1=="d")
  {
    Count++;
  }
}
END{
  printf("No. of packets dropped = %d\\n", Count);
}`,
          scaffold: `BEGIN{
  // Initialize Count=0
}
{
  // If $1=="d", increment Count
}
END{
  // printf("No. of packets dropped = %d\\n", Count);
}`,
          blank: ''
        },
        {
          name: 'NSG2_Steps.txt',
          solution: `Program 2 — NSG2.1 & Terminal Steps (PDF Pages 7–9)

1. Run: java -jar NSG2.1.jar -> Scenario -> New wired scenario
2. Place 6 nodes: n0, n1, n2, n3, n4, n5
3. Link -> duplex-link:
   n0 -> n3, n1 -> n3, n2 -> n3, n3 -> n4, n3 -> n5
4. Agent -> TCP on n0 & n1; TCPSink on n4 & n5; connect tcp0->sink2 and tcp1->sink3
5. Parameters -> Save as Default -> Done -> TCL -> save as exp2.tcl
6. Edit exp2.tcl: gedit exp2.tcl
   - Replace #Agents Definition with Agent/Ping instproc recv + p0/p3 (n0-n4) & p1/p4 (n1-n5)
   - Replace #Applications Definition with 8 "$p0 send" / "$p1 send" schedules at 1.0..1.3
7. Create exp2.awk: gedit exp2.awk
8. Run baseline (queue-limit 50 on all links):
   ns exp2.tcl
   awk -f exp2.awk out.tr     (NOTE: PDF says exp2.tcl — MUST be out.tr!)
9. Edit #Links Definition in exp2.tcl:
   $ns queue-limit $n3 $n4 0
10. Re-run simulation & AWK:
    ns exp2.tcl
    awk -f exp2.awk out.tr     (Shows dropped pings from n0 -> n4!)`,
          scaffold: `1. NSG2.1: 6 nodes (n0..n5), hub n3 connected to n0,n1,n2,n4,n5
2. Save exp2.tcl, replace Agents with Agent/Ping instproc recv + p0/p3 & p1/p4
3. Schedule $p0 send & $p1 send at 1.0, 1.1, 1.2, 1.3
4. Run ns exp2.tcl, then awk -f exp2.awk out.tr (NOT exp2.tcl!)
5. Change queue-limit $n3 $n4 to 0 and re-run`,
          blank: ''
        }
      ],
      annotatedSections: [
        {
          title: '6-Node Star/Hub Topology around n3',
          explanation: 'Nodes n0, n1, and n2 feed into central router n3, which forwards traffic out to n4 and n5 via 100.0Mb 10ms DropTail duplex links.'
        },
        {
          title: 'Custom Agent/Ping recv Handler',
          explanation: 'NS2 requires defining "Agent/Ping instproc recv {from rtt}" so whenever a ping reply returns, the node prints its ID ($node_ id), the responder ($from), and Round Trip Time ($rtt ms).'
        },
        {
          title: 'Two Ping Flows & Packet Size',
          explanation: 'Flow 1 pairs p0 (n0) with p3 (n4); Flow 2 pairs p1 (n1) with p4 (n5). Both senders set packetSize_ 1500 bytes and fire 4 pings each at 1.0s, 1.1s, 1.2s, and 1.3s.'
        },
        {
          title: 'Bottleneck Queue-Limit on n3 -> n4',
          explanation: 'Setting "$ns queue-limit $n3 $n4 0" causes all 4 pings destined for n4 (p0 -> p3) to drop at n3 while pings on n3 -> n5 (queue-limit 50) still succeed and report RTT.'
        }
      ],
      gotchas: [
        'CRITICAL PDF BUG: Step 12 says "awk -f exp2.awk exp2.tcl". That scans the TCL source file instead of out.tr and ALWAYS prints 0! Always run: awk -f exp2.awk out.tr.',
        'Replace curly quotes “ ” in PDF exp2.awk with straight ASCII double quotes " before saving.',
        'Do not forget "$self instvar node_" inside Agent/Ping instproc recv, otherwise [$node_ id] throws an undefined variable error.',
        'Watch the space in [$node_ id] and trailing underscore in node_ and packetSize_.'
      ],
      mentalModel: [
        { step: '1. Topology', summary: '6 nodes; n3 is the central router connected to n0, n1, n2, n4, n5.' },
        { step: '2. Ping recv proc', summary: 'Agent/Ping instproc recv {from rtt} { $self instvar node_; puts ... }.' },
        { step: '3. Connect & schedule', summary: 'p0(n0)<->p3(n4), p1(n1)<->p4(n5), packetSize_ 1500, send at 1.0..1.3.' },
        { step: '4. Drop & count', summary: 'Set queue-limit $n3 $n4 0 -> ns exp2.tcl -> awk -f exp2.awk out.tr.' }
      ],
      blanksDrill: {
        template: `{{b1}} instproc {{b2}} {from {{b3}}} {
  $self {{b9}} {{b10}}
  puts "Node [$node_ id] receives response from $from with RTT=$rtt ms"
}

set p0 [new {{b4}}]
$ns attach-agent $n0 $p0
set p3 [new Agent/Ping]
$ns attach-agent {{b11}} $p3
$ns connect $p0 $p3
$p0 set {{b5}} 1500

set p1 [new Agent/Ping]
$ns attach-agent $n1 $p1
set p4 [new Agent/Ping]
$ns attach-agent {{b12}} $p4
$ns connect $p1 $p4
$p1 set packetSize_ 1500

$ns at 1.0 "$p0 {{b6}}"
$ns at 1.1 "$p0 send"
$ns at 1.2 "$p0 send"
$ns at 1.3 "$p0 send"
$ns at 1.0 "$p1 send"

# Bottleneck link modification:
$ns {{b7}} $n3 $n4 {{b8}}

# AWK command (FIXED from PDF):
# awk -f {{b13}} {{b14}}`,
        blanks: [
          { id: 'b1', level: 'guided', answer: 'Agent/Ping', hint: 'NS2 agent class used for ICMP-style ping messages' },
          { id: 'b2', level: 'guided', answer: 'recv', hint: 'Callback procedure invoked when a ping reply arrives' },
          { id: 'b3', level: 'guided', answer: 'rtt', hint: 'Second parameter holding Round Trip Time in ms' },
          { id: 'b4', level: 'guided', answer: 'Agent/Ping', hint: 'Agent class instantiated for p0' },
          { id: 'b5', level: 'guided', answer: 'packetSize_', hint: 'Agent attribute setting packet size in bytes (note trailing underscore)' },
          { id: 'b6', level: 'guided', answer: 'send', hint: 'Method invoked on a Ping agent to transmit an echo request' },
          { id: 'b7', level: 'guided', answer: 'queue-limit', hint: 'Link command modified to trigger congestion drops' },
          { id: 'b8', level: 'guided', answer: '0', hint: 'Queue size set on link n3->n4 to cause drops' },
          { id: 'b9', level: 'hard', answer: 'instvar', hint: 'OTcl keyword to import an instance variable into instproc scope' },
          { id: 'b10', level: 'hard', answer: 'node_', hint: 'Instance variable referencing the node hosting the Ping agent' },
          { id: 'b11', level: 'hard', answer: '$n4', hint: 'Destination node for Ping agent p3' },
          { id: 'b12', level: 'hard', answer: '$n5', hint: 'Destination node for Ping agent p4' },
          { id: 'b13', level: 'hard', answer: 'exp2.awk', hint: 'AWK drop counter script filename' },
          { id: 'b14', level: 'hard', answer: 'out.tr', hint: 'Trace file (NOT exp2.tcl!) passed to AWK' }
        ]
      },
      viva: [
        { q: 'What protocol does Ping use in real networks, and what does RTT measure?', a: 'Ping uses ICMP (Echo Request / Echo Reply). RTT (Round Trip Time) measures the total time for a packet to travel from source to destination and back.' },
        { q: 'Why do we write "$self instvar node_" inside Agent/Ping instproc recv?', a: 'In OTcl, instance variables are not automatically visible inside instprocs; instvar binds the agent’s node_ reference so [$node_ id] can print the receiving node number.' },
        { q: 'Why does the PDF command "awk -f exp2.awk exp2.tcl" give 0 dropped packets?', a: 'Because exp2.tcl is the simulation script, not the trace output. Packet events (+, -, r, d) are written to out.tr, so AWK must read out.tr.' },
        { q: 'In Program 2, when queue-limit $n3 $n4 is set to 0, which pings still succeed?', a: 'Pings from n1 to n5 (p1 <-> p4) still succeed because links n1–n3 and n3–n5 still have queue-limit 50; only n0 -> n4 packets drop at n3.' },
        { q: 'What is the theoretical minimum RTT from n1 to n5 if both hops have 10ms propagation delay?', a: 'Each one-way trip crosses two 10ms links (20ms), so round trip propagation delay is 40ms plus small transmission delay (~40.2ms for 1500B at 100Mb).' }
      ]
    },

    // ==================== PROGRAM 3 ====================
    {
      id: 'prog3',
      number: '3',
      part: 1,
      category: 'ns2',
      shortTitle: 'Ethernet LAN (NS2)',
      title: 'Ethernet LAN & TCP vs TCP/Reno Congestion Window Plot',
      summary: 'Create a 6-node network with an IEEE 802.3 LAN on n3–n5, trace cwnd_ for TCP Tahoe (n0) & TCP/Reno (n1) into f1.tr/f2.tr, extract via AWK, and compare in xgraph.',
      tech: 'NS2 · LAN · xgraph',
      estMinutes: 30,
      entryFile: 'prg3.tcl',
      runCommands: 'ns prg3.tcl  |  awk -f prg3.awk f1.tr > a  |  awk -f prg3.awk f2.tr > b  |  xgraph a b',
      prompt: 'Aim: Implement an Ethernet LAN using n nodes and set multiple traffic nodes and plot congestion window for different source / destination.',
      files: [
        {
          name: 'prg3.tcl',
          solution: `#===================================
#     Simulation parameters setup
#===================================
set val(stop)   10.0

#===================================
#        Initialization
#===================================
set ns [new Simulator]
set tracefile [open out.tr w]
$ns trace-all $tracefile
set namfile [open out.nam w]
$ns namtrace-all $namfile

#===================================
#        Nodes Definition
#===================================
set n0 [$ns node]
set n1 [$ns node]
set n2 [$ns node]
set n3 [$ns node]
set n4 [$ns node]
set n5 [$ns node]

#===================================
#        Links Definition
#===================================
$ns duplex-link $n0 $n2 100.0Mb 10ms DropTail
$ns queue-limit $n0 $n2 50
$ns duplex-link $n1 $n2 100.0Mb 10ms DropTail
$ns queue-limit $n1 $n2 50
$ns duplex-link $n2 $n3 100.0Mb 10ms DropTail
$ns queue-limit $n2 $n3 50

# Ethernet LAN (802.3) connecting n3, n4, n5
set lan [$ns newLan "$n3 $n4 $n5" 1Mb 40ms LL Queue/DropTail Mac/802_3 Channel]

#===================================
#        Agents Definition
#===================================
set tcp0 [new Agent/TCP]
$ns attach-agent $n0 $tcp0
set sink2 [new Agent/TCPSink]
$ns attach-agent $n4 $sink2
$ns connect $tcp0 $sink2
$tcp0 set packetSize_ 1500

set tcp1 [new Agent/TCP/Reno]
$ns attach-agent $n1 $tcp1
set sink3 [new Agent/TCPSink]
$ns attach-agent $n5 $sink3
$ns connect $tcp1 $sink3
$tcp1 set packetSize_ 1500

#===================================
#        Applications Definition
#===================================
set ftp0 [new Application/FTP]
$ftp0 attach-agent $tcp0
$ns at 1.0 "$ftp0 start"
$ns at 9.0 "$ftp0 stop"

set ftp1 [new Application/FTP]
$ftp1 attach-agent $tcp1
$ns at 1.0 "$ftp1 start"
$ns at 9.0 "$ftp1 stop"

# Trace Congestion Window (cwnd_)
set f1 [open f1.tr w]
$tcp0 attach $f1
$tcp0 trace cwnd_

set f2 [open f2.tr w]
$tcp1 attach $f2
$tcp1 trace cwnd_

#===================================
#        Termination
#===================================
proc finish {} {
  global ns tracefile namfile f1 f2
  $ns flush-trace
  close $tracefile
  close $namfile
  close $f1
  close $f2
  exec nam out.nam &
  exit 0
}
$ns at $val(stop) "finish"
$ns run`,
          scaffold: `# 1. Nodes n0..n5; duplex links n0-n2, n1-n2, n2-n3
# 2. Ethernet LAN: set lan [$ns newLan "$n3 $n4 $n5" 1Mb 40ms LL Queue/DropTail Mac/802_3 Channel]
# 3. Agents: Agent/TCP (tcp0) on n0 -> sink2 on n4; Agent/TCP/Reno (tcp1) on n1 -> sink3 on n5
# 4. Applications: ftp0 on tcp0, ftp1 on tcp1
# 5. Open f1.tr & f2.tr, attach to tcp0 & tcp1, trace cwnd_ on both
# 6. finish proc + $ns run`,
          blank: ''
        },
        {
          name: 'prg3.awk',
          solution: `BEGIN{
}
{
  if($6 == "cwnd_")
  {
    printf("%f\\t%f\\n", $1, $7);
  }
}
END{
}`,
          scaffold: `BEGIN{
}
{
  // IMPORTANT: Compare column 6 ($6) to "cwnd_" (NOT "$6 == cwnd_"!)
  // Print time ($1) tab cwnd value ($7)
}
END{
}`,
          blank: ''
        },
        {
          name: 'NSG2_Steps.txt',
          solution: `Program 3 — NSG2.1, AWK & xgraph Steps (PDF Pages 10–11)

1. Run: java -jar NSG2.1.jar -> Scenario -> New wired scenario
2. Create 6 nodes: n0, n1, n2, n3, n4, n5
   - Duplex links: n0-n2, n1-n2, n2-n3 (leave n3, n4, n5 unlinked for LAN)
   - Agents: TCP (tcp0) on n0 -> TCPSink (sink2) on n4
   - Agents: TCPReno (tcp1) on n1 -> TCPSink (sink3) on n5
   - Applications: FTP (ftp0) on tcp0, FTP (ftp1) on tcp1
3. Parameters -> Save as Default -> Done -> TCL -> save as prg3.tcl
4. Edit prg3.tcl (gedit prg3.tcl):
   Under #Links Definition add:
     set lan [$ns newLan "$n3 $n4 $n5" 1Mb 40ms LL Queue/DropTail Mac/802_3 Channel]
   Under #Applications Definition add:
     set f1 [open f1.tr w]
     $tcp0 attach $f1
     set f2 [open f2.tr w]
     $tcp1 attach $f2
     $tcp0 trace cwnd_
     $tcp1 trace cwnd_
5. Run simulation:
   ns prg3.tcl
6. Create prg3.awk (FIXED condition: if($6 == "cwnd_"))
7. Extract time vs cwnd_ data:
   awk -f prg3.awk f1.tr > a
   awk -f prg3.awk f2.tr > b
8. Plot individually and compare together:
   xgraph a
   xgraph b
   xgraph a b`,
          scaffold: `1. NSG2.1: n0,n1 -> n2 -> n3; TCP on n0->n4, TCPReno on n1->n5, FTP on both
2. Edit prg3.tcl: add newLan for "$n3 $n4 $n5", open f1.tr & f2.tr, trace cwnd_
3. Run: ns prg3.tcl
4. Write prg3.awk with if($6 == "cwnd_") printf("%f\\t%f\\n", $1, $7);
5. Run: awk -f prg3.awk f1.tr > a ; awk -f prg3.awk f2.tr > b ; xgraph a b`,
          blank: ''
        }
      ],
      annotatedSections: [
        {
          title: 'newLan IEEE 802.3 Shared Ethernet Segment',
          explanation: 'set lan [$ns newLan "$n3 $n4 $n5" 1Mb 40ms LL Queue/DropTail Mac/802_3 Channel] joins nodes n3, n4, and n5 onto a 1 Mbps, 40 ms shared Ethernet LAN using CSMA/CD (Mac/802_3).'
        },
        {
          title: 'TCP Tahoe (tcp0) vs TCP Reno (tcp1)',
          explanation: 'Node n0 runs classic Agent/TCP (Tahoe: drops cwnd back to 1 on packet loss), while node n1 runs Agent/TCP/Reno (Fast Recovery: halves cwnd on triple duplicate ACKs instead of collapsing to 1).'
        },
        {
          title: 'Tracing cwnd_ to Separate Trace Files',
          explanation: 'Opening f1.tr and f2.tr, attaching them to $tcp0 and $tcp1, and invoking "$tcp0 trace cwnd_" writes every congestion window update with field $1 = timestamp, $6 = "cwnd_", and $7 = window size.'
        },
        {
          title: 'AWK Extraction & xgraph Comparison',
          explanation: 'prg3.awk filters lines where $6 == "cwnd_" and outputs tab-separated (time, cwnd) pairs into files a and b. Running "xgraph a b" overlays both curves on one graph.'
        }
      ],
      gotchas: [
        'FATAL PDF BUG #1: PDF writes if("$6 == cwnd_"). Putting quotes around the entire expression makes it a non-empty string (always true!). You MUST write: if($6 == "cwnd_").',
        'FATAL PDF BUG #2: PDF writes LLQueue/DropTail Mac/802_3 channel. Put a space between LL and Queue/DropTail, capitalize Channel, and use straight ASCII quotes around "$n3 $n4 $n5".',
        'Remember to select TCP/Reno (not plain TCP) for node n1 in NSG2.1 so both curves actually differ in xgraph a b.',
        'Do not link n3-n4 or n3-n5 with duplex-link in NSG2.1; they are connected by newLan.'
      ],
      mentalModel: [
        { step: '1. Topology', summary: 'n0,n1 -> n2 -> n3 duplex links; n3, n4, n5 joined via newLan 802_3.' },
        { step: '2. Two TCP variants', summary: 'Agent/TCP on n0->n4, Agent/TCP/Reno on n1->n5, FTP on both.' },
        { step: '3. Trace cwnd_', summary: 'open f1.tr/f2.tr -> attach -> trace cwnd_.' },
        { step: '4. AWK + xgraph', summary: 'if($6 == "cwnd_") printf("%f\\t%f\\n", $1, $7) -> redirect > a, > b -> xgraph a b.' }
      ],
      blanksDrill: {
        template: `# --- prg3.tcl (LAN & cwnd_ Trace) ---
set lan [$ns {{b1}} "{{b2}}" 1Mb 40ms {{b3}} {{b4}} {{b5}} {{b6}}]

set tcp0 [new Agent/TCP]
set tcp1 [new {{b7}}]

set f1 [open {{b11}} w]
$tcp0 {{b12}} $f1
set f2 [open {{b13}} w]
$tcp1 attach $f2
$tcp0 {{b8}} {{b9}}
$tcp1 trace cwnd_

# --- prg3.awk (FIXED) ---
BEGIN{
}
{
  if({{b10}} == "{{b14}}")
  {
    printf("%f\\t%f\\n", {{b15}}, {{b16}});
  }
}
END{
}

# --- Plot both curves together ---
# awk -f prg3.awk f1.tr > a
# awk -f prg3.awk f2.tr > b
# {{b17}} a b`,
        blanks: [
          { id: 'b1', level: 'guided', answer: 'newLan', hint: 'NS2 method to create a shared LAN across multiple nodes' },
          { id: 'b2', level: 'guided', answer: '$n3 $n4 $n5', hint: 'Three space-separated nodes joined into the Ethernet LAN' },
          { id: 'b3', level: 'guided', answer: 'LL', hint: 'Link Layer parameter (separate token before Queue/DropTail!)' },
          { id: 'b4', level: 'guided', answer: 'Queue/DropTail', hint: 'Queue type for the LAN interface' },
          { id: 'b5', level: 'guided', answer: 'Mac/802_3', hint: 'Ethernet IEEE 802.3 MAC protocol class in NS2' },
          { id: 'b6', level: 'guided', answer: 'Channel', hint: 'Capitalized Channel class (PDF wrongly prints lowercase channel)' },
          { id: 'b7', level: 'guided', answer: 'Agent/TCP/Reno', hint: 'TCP variant attached to node n1' },
          { id: 'b8', level: 'guided', answer: 'trace', hint: 'Method called on a TCP agent to trace a variable' },
          { id: 'b9', level: 'guided', answer: 'cwnd_', hint: 'Congestion window variable name in NS2 TCP (with underscore)' },
          { id: 'b10', level: 'hard', answer: '$6', hint: 'Column number containing the variable name "cwnd_"' },
          { id: 'b11', level: 'hard', answer: 'f1.tr', hint: 'Trace file opened for tcp0' },
          { id: 'b12', level: 'hard', answer: 'attach', hint: 'Method to attach an open trace file handle to a TCP agent' },
          { id: 'b13', level: 'hard', answer: 'f2.tr', hint: 'Trace file opened for tcp1' },
          { id: 'b14', level: 'hard', answer: 'cwnd_', hint: 'Quoted string matched against column 6' },
          { id: 'b15', level: 'hard', answer: '$1', hint: 'Column holding simulation time' },
          { id: 'b16', level: 'hard', answer: '$7', hint: 'Column holding the numeric congestion window value' },
          { id: 'b17', level: 'hard', answer: 'xgraph', hint: 'Plotting utility used to visualize files a and b' }
        ]
      },
      viva: [
        { q: 'What is the main difference between TCP Tahoe (Agent/TCP) and TCP Reno (Agent/TCP/Reno)?', a: 'On packet loss detected by triple duplicate ACKs, Tahoe resets cwnd to 1 MSS (Slow Start), whereas Reno enters Fast Recovery and halves cwnd (cwnd = ssthresh = cwnd/2).' },
        { q: 'What does each parameter in newLan "$n3 $n4 $n5" 1Mb 40ms LL Queue/DropTail Mac/802_3 Channel specify?', a: 'Nodes in the LAN, bandwidth (1 Mbps), delay (40 ms), Link Layer (LL), queue type (DropTail), Ethernet CSMA/CD MAC (Mac/802_3), and physical medium (Channel).' },
        { q: 'What do columns $1, $6, and $7 represent in f1.tr / f2.tr?', a: '$1 is the simulation timestamp (seconds), $6 is the traced parameter name ("cwnd_"), and $7 is the current congestion window value in packets.' },
        { q: 'What is Slow Start vs Congestion Avoidance in TCP congestion control?', a: 'Slow Start grows cwnd exponentially (+1 per ACK, doubling each RTT) until ssthresh; Congestion Avoidance then grows cwnd linearly (+1 MSS per RTT) to probe bandwidth gently.' },
        { q: 'Why did the PDF AWK line if("$6 == cwnd_") fail in practice?', a: 'In AWK, quoting the whole expression makes it a non-empty string literal, which always evaluates to true. Only the literal text "cwnd_" should be quoted: if($6 == "cwnd_").' }
      ]
    },

    // ==================== PROGRAM 4 ====================
    {
      id: 'prog4',
      number: '4',
      part: 2,
      category: 'java',
      shortTitle: 'CRC-CCITT 16-bit',
      title: 'Error Detecting Code Using CRC-CCITT (16-Bit)',
      summary: 'Implement 16-bit CRC-CCITT polynomial division (x¹⁶+x¹²+x⁵+1) in Java with xor(), crc(), codeword generation, single-bit error injection, and receiver check.',
      tech: 'Java · Data Link',
      estMinutes: 30,
      entryFile: 'CRC.java',
      runCommands: 'javac CRC.java  &&  java CRC',
      prompt: 'Aim: Write a program for error detecting code using CRC-CCITT (16-bits).',
      files: [
        {
          name: 'CRC.java',
          solution: `//CRC program
import java.util.*;
class CRC{
  static int n,i,N=17,e,c,pos;
  static int data[],cs[];
  static int g[] = {1,0,0,0,1,0,0,0,0,0,0,1,0,0,0,0,1};

  static void xor(){
    for(c=0;c < N;c++)
    {
      cs[c] = (( cs[c] == g[c]) ? 0:1);
    }
  }

  static void crc(){
    for(i = 0; i < N; i++)
    {
      cs[i] = data[i];
    }
    do{
      if(cs[0] == 1) xor();
      for(c=0; c < N-1 ;c++)
      {
        cs[c] = cs[c+1];
      }
      cs[c] = data[i++];
    }while(i <= n+N-1);
  }

  public static void main(String args[]){
    cs = new int[100];
    data = new int[100];

    Scanner s = new Scanner(System.in);

    System.out.println("Enter the no. of bits in dataword:");
    n = s.nextInt();

    System.out.println("Enter the dataword:");
    for(i=0; i< n;i++)
    {
      data[i] = s.nextInt();
    }

    //Appending Zero
    for(i = n; i < n+N-1; i++)
    {
      data[i] = 0;
    }

    System.out.print("The generated divisor is:");
    for(i=0; i < N;i++)
    {
      System.out.print(g[i]);
    }
    System.out.println();

    System.out.print("The new augmented dataword is:");
    for(i = 0; i < n+N-1; i++)
    {
      System.out.print(data[i]);
    }

    crc();
    System.out.print("\\n CRC Checksum is:");
    for(i=0; i < N-1; i++)
    {
      System.out.print(cs[i]);
    }

    for(i = n; i < n+N-1; i++)
    {
      data[i] = cs[i-n];
    }

    System.out.print("\\nThe Final Codeword is:");
    for(i = 0; i < n+N-1; i++)
    {
      System.out.print(data[i]);
    }

    System.out.println("\\n\\nTest Error Detection 0(yes) 1(no)?:");
    e = s.nextInt();
    if(e == 0)
    {
      System.out.println("Enter the position where error must be inserted:");
      pos = s.nextInt();
      data[pos] = (data[pos] == 0) ? 1:0;
      System.out.print("data with error is:");
      for(i = 0; i < n+N-1;i++)
      {
        System.out.print(data[i]);
      }
    }

    crc();
    System.out.println("\\n Receiver Checksum:");
    for(i=0;i<N;i++)
    {
      System.out.print(cs[i]);
    }

    for(i=0;i<N-1;i++)
    {
      if(cs[i] != 0)
      {
        System.out.println("\\n There is a error in the codeword");
        System.exit(0);
      }
    }
    System.out.println("\\n No error in recieved codeword");
  }
}`,
          scaffold: `import java.util.*;
class CRC {
  // Static variables: n, i, N=17, e, c, pos; data[], cs[];
  // Generator g[] = 17 bits for CRC-CCITT: x^16 + x^12 + x^5 + 1
  static void xor() {
    // XOR cs[0..N-1] with g[0..N-1]
  }
  static void crc() {
    // Load first N bits from data[] into cs[]
    // do { if(cs[0]==1) xor(); shift left cs[0..N-2]; pull data[i++]; } while(i <= n+N-1);
  }
  public static void main(String args[]) {
    // 1. Read n and n bits into data[]
    // 2. Append N-1 (16) zeros from i=n to n+N-1
    // 3. Call crc(), append cs[0..N-2] onto data[n..n+N-2] to form codeword
    // 4. Ask Test Error Detection 0(yes) 1(no); if 0, flip data[pos]
    // 5. Call crc() again; if any cs[0..N-2] != 0 -> error, else no error
  }
}`,
          blank: ''
        }
      ],
      annotatedSections: [
        {
          title: '17-Bit CRC-CCITT Generator Polynomial',
          explanation: 'CRC-CCITT is x¹⁶ + x¹² + x⁵ + 1, which has degree 16 and therefore N = 17 bits: {1,0,0,0,1,0,0,0,0,0,0,1,0,0,0,0,1} (ones at bit powers 16, 12, 5, 0).'
        },
        {
          title: 'xor() — Modulo-2 Subtraction',
          explanation: 'Loops c from 0 to N-1 and sets cs[c] = (cs[c] == g[c]) ? 0 : 1. In GF(2) binary polynomial arithmetic, subtraction is identical to bitwise XOR.'
        },
        {
          title: 'crc() — Shift-Register Long Division',
          explanation: 'Copies the first N bits into cs[], then repeats: if leading bit cs[0] is 1, call xor(); shift cs left by 1 bit; bring down the next bit data[i++] until i > n + N - 1.'
        },
        {
          title: 'Sender Augmentation & Codeword Assembly',
          explanation: 'Appends N-1 = 16 zeros after the n-bit dataword, computes crc(), then replaces those 16 trailing zeros with the 16-bit remainder cs[0..N-2] (data[i] = cs[i-n]).'
        },
        {
          title: 'Error Injection & Receiver Verification',
          explanation: 'If the user enters 0 (yes), flips data[pos] using ternary toggle (0->1, 1->0). Calling crc() on the received codeword must produce an all-zero remainder (cs[0..N-2] == 0); any non-zero bit flags an error.'
        }
      ],
      gotchas: [
        'Generator g[] has 17 elements (N = 17), NOT 16! Easy way to remember the zeros between the four 1s: 1 - (three 0s) - 1 - (six 0s) - 1 - (four 0s) - 1.',
        'Save the file as CRC.java (matching class CRC), NOT filename.java.',
        'When entering the dataword in Java Scanner, enter space-separated or newline-separated bits (e.g., 1 0 1 1 0 0 1), NOT a single glued integer like 1011001!',
        'Loop condition in crc() is "while(i <= n+N-1)" (inclusive <=) so the last remainder shift finishes cleanly.'
      ],
      mentalModel: [
        { step: '1. Generator g[17]', summary: '10001000000100001 (zeros between 1s: 3, 6, 4) -> N = 17.' },
        { step: '2. xor() & crc()', summary: 'If cs[0]==1 xor(); shift cs left; bring down data[i++] while i <= n+N-1.' },
        { step: '3. Sender side', summary: 'Read data[0..n-1] -> append 16 zeros -> crc() -> copy cs[i-n] into data[n..n+N-2].' },
        { step: '4. Receiver side', summary: 'Optional bit flip at pos -> crc() -> check all cs[0..N-2] == 0.' }
      ],
      blanksDrill: {
        template: `class {{b1}}{
  static int n,i,N={{b2}},e,c,pos;
  static int data[],cs[];
  static int g[] = {{{b3}}};

  static void xor(){
    for(c=0;c < N;c++)
      cs[c] = (( cs[c] == {{b4}}) ? 0:1);
  }

  static void crc(){
    for(i = 0; i < N; i++) cs[i] = data[i];
    do{
      if({{b5}} == 1) {{b6}};
      for(c=0; c < {{b10}}; c++) cs[c] = {{b11}};
      cs[c] = {{b12}};
    }while(i <= {{b7}});
  }

  // In main(): Appending N-1 zeros
  for(i = n; i < {{b13}}; i++) data[i] = 0;
  crc();

  // Attaching checksum to form Final Codeword
  for(i = n; i < n+N-1; i++) data[i] = {{b8}};

  // Flipping bit at error position
  data[pos] = (data[pos] == 0) ? {{b14}};

  // Receiver check
  crc();
  for(i=0; i < N-1; i++)
    if({{b9}} != 0) { System.out.println("Error"); System.exit(0); }
}`,
        blanks: [
          { id: 'b1', level: 'guided', answer: 'CRC', hint: 'Class name matching CRC.java' },
          { id: 'b2', level: 'guided', answer: '17', hint: 'Bit length of the 16-degree CRC-CCITT generator polynomial' },
          { id: 'b3', level: 'guided', answer: '1,0,0,0,1,0,0,0,0,0,0,1,0,0,0,0,1', hint: '17 comma-separated bits for x^16 + x^12 + x^5 + 1 (3, 6, 4 zeros between 1s)' },
          { id: 'b4', level: 'guided', answer: 'g[c]', hint: 'Corresponding generator polynomial bit compared in XOR' },
          { id: 'b5', level: 'guided', answer: 'cs[0]', hint: 'Leading bit of the current checksum window' },
          { id: 'b6', level: 'guided', answer: 'xor()', hint: 'Method called when leading bit cs[0] is 1' },
          { id: 'b7', level: 'guided', answer: 'n+N-1', hint: 'Total codeword length stopping bound in do-while loop' },
          { id: 'b8', level: 'guided', answer: 'cs[i-n]', hint: 'Checksum bit copied into position i of the final codeword' },
          { id: 'b9', level: 'guided', answer: 'cs[i]', hint: 'Receiver remainder bit checked for non-zero error' },
          { id: 'b10', level: 'hard', answer: 'N-1', hint: 'Upper bound when shifting cs left by 1 position' },
          { id: 'b11', level: 'hard', answer: 'cs[c+1]', hint: 'Next bit shifted left into cs[c]' },
          { id: 'b12', level: 'hard', answer: 'data[i++]', hint: 'Next input bit pulled down from data[]' },
          { id: 'b13', level: 'hard', answer: 'n+N-1', hint: 'Loop upper bound when appending 16 zeros' },
          { id: 'b14', level: 'hard', answer: '1:0', accept: ['1:0', '1 : 0'], hint: 'Ternary true:false values to flip a bit' }
        ]
      },
      viva: [
        { q: 'What is the CRC-CCITT 16-bit generator polynomial and its binary representation?', a: 'G(x) = x¹⁶ + x¹² + x⁵ + 1. In binary it has 17 bits: 10001000000100001 (positions 16, 12, 5, and 0 are 1).' },
        { q: 'Why do we append N-1 (16) zeros to the dataword before computing CRC?', a: 'Appending 16 zeros multiplies the message polynomial M(x) by x¹⁶, reserving 16 bit positions at the end for the remainder R(x) so that T(x) = M(x)·x¹⁶ + R(x) is exactly divisible by G(x).' },
        { q: 'Why is XOR used instead of ordinary subtraction in CRC division?', a: 'CRC operates in GF(2) (modulo-2 arithmetic) with no borrows or carries; both addition and subtraction of bits reduce to bitwise XOR.' },
        { q: 'What types of errors can a 16-bit CRC-CCITT detect?', a: 'All single-bit errors, all double-bit errors, any odd number of bit errors, and all burst errors of length <= 16 bits (plus 99.998% of longer bursts).' },
        { q: 'Can CRC correct errors or only detect them?', a: 'CRC is an error-detecting code (not error-correcting). When the receiver gets a non-zero remainder, it discards the frame and requests retransmission (ARQ).' }
      ]
    },

    // ==================== PROGRAM 5 ====================
    {
      id: 'prog5',
      number: '5',
      part: 2,
      category: 'java',
      shortTitle: 'Sliding Window',
      title: 'Sliding Window Protocol in the Data Link Layer',
      summary: 'Simulate a sliding window sender using sendBase, nextSeqNum, windowSize, cumulative slideWindow(ackFrame), and 90% ACK probability in receiveAck().',
      tech: 'Java · Data Link',
      estMinutes: 25,
      entryFile: 'SlidingWindowProtocol.java',
      runCommands: 'javac SlidingWindowProtocol.java  &&  java SlidingWindowProtocol',
      prompt: 'Aim: Develop a program to implement a sliding window protocol in the data link layer.',
      files: [
        {
          name: 'SlidingWindowProtocol.java',
          solution: `import java.util.Scanner;
import java.util.Random;

public class SlidingWindowProtocol {
  static int windowSize, totalFrames, sendBase, nextSeqNum;
  static boolean[] acknowledged;

  // Simulate sending a frame
  static void sendFrame(int frameNumber) {
    System.out.println("Sending frame " + frameNumber);
  }

  // Simulate receiving acknowledgment with random loss
  static int receiveAck() {
    Random rand = new Random();
    // 90% chance of receiving ACK successfully
    if (rand.nextInt(100) < 90) {
      int ackFrame = sendBase + rand.nextInt(windowSize);
      System.out.println("Acknowledgment received for frame " + ackFrame);
      return ackFrame;
    } else {
      System.out.println("Acknowledgment lost!");
      return -1; // No acknowledgment
    }
  }

  // Slide the window when an ACK is received
  static void slideWindow(int ackFrame) {
    while (sendBase <= ackFrame && sendBase < totalFrames) {
      acknowledged[sendBase] = true;
      System.out.println("Frame " + sendBase + " acknowledged.");
      sendBase++;
    }
  }

  // Run the sliding window protocol
  static void runSlidingWindow() {
    while (sendBase < totalFrames) {
      // Send frames within the window
      while (nextSeqNum < sendBase + windowSize && nextSeqNum < totalFrames) {
        sendFrame(nextSeqNum);
        nextSeqNum++;
      }

      // Simulate receiving an acknowledgment
      int ackFrame = receiveAck();
      if (ackFrame != -1) {
        slideWindow(ackFrame);
      } else {
        System.out.println("Timeout! Resending frames...");
      }

      // Simulate delay
      try {
        Thread.sleep(1000);
      } catch (InterruptedException e) {
        System.out.println(e);
      }
    }
  }

  public static void main(String[] args) {
    Scanner sc = new Scanner(System.in);
    // Input the window size and total number of frames
    System.out.println("Enter the window size: ");
    windowSize = sc.nextInt();
    System.out.println("Enter the total number of frames to be sent: ");
    totalFrames = sc.nextInt();

    // Initialize variables
    acknowledged = new boolean[totalFrames];
    sendBase = 0;
    nextSeqNum = 0;

    // Run the sliding window protocol
    runSlidingWindow();
    sc.close();
  }
}`,
          scaffold: `import java.util.Scanner;
import java.util.Random;

public class SlidingWindowProtocol {
  static int windowSize, totalFrames, sendBase, nextSeqNum;
  static boolean[] acknowledged;

  static void sendFrame(int frameNumber) {
    // Print "Sending frame " + frameNumber
  }

  static int receiveAck() {
    // 90% chance: ackFrame = sendBase + rand.nextInt(windowSize); return ackFrame;
    // 10% chance: print "Acknowledgment lost!" and return -1;
  }

  static void slideWindow(int ackFrame) {
    // While sendBase <= ackFrame && sendBase < totalFrames:
    // mark acknowledged[sendBase] = true, print, increment sendBase
  }

  static void runSlidingWindow() {
    // While sendBase < totalFrames:
    //   send all frames with nextSeqNum < sendBase + windowSize && nextSeqNum < totalFrames
    //   call receiveAck(); if != -1 call slideWindow(ackFrame) else print Timeout
    //   Thread.sleep(1000) in try/catch
  }

  public static void main(String[] args) {
    // Read windowSize & totalFrames, init acknowledged[], sendBase=0, nextSeqNum=0, call runSlidingWindow()
  }
}`,
          blank: ''
        }
      ],
      annotatedSections: [
        {
          title: 'State Variables & Window Bounds',
          explanation: 'sendBase tracks the oldest unacknowledged frame; nextSeqNum tracks the next unsent frame. The active window covers [sendBase, sendBase + windowSize - 1], capped at totalFrames.'
        },
        {
          title: 'sendFrame(int frameNumber)',
          explanation: 'Outputs "Sending frame <n>" for every frame transmitted inside the inner while loop as nextSeqNum advances up to sendBase + windowSize.'
        },
        {
          title: 'receiveAck() — Random 90% Delivery',
          explanation: 'Uses Random.nextInt(100) < 90 to simulate a 90% ACK success rate. On success it returns a random frame index inside the current window (sendBase + rand.nextInt(windowSize)); on loss it returns -1.'
        },
        {
          title: 'slideWindow(int ackFrame) — Cumulative ACK',
          explanation: 'Advances sendBase from its current value up through ackFrame (bounded by totalFrames), marking acknowledged[sendBase] = true for each frame — demonstrating cumulative acknowledgment like Go-Back-N.'
        },
        {
          title: 'runSlidingWindow() Main Loop & Delay',
          explanation: 'Repeats until sendBase reaches totalFrames: pipelines unsent frames inside the window, checks receiveAck(), slides the window or logs timeout, and pauses 1 second via Thread.sleep(1000).'
        }
      ],
      gotchas: [
        'Public class name MUST match the filename exactly: SlidingWindowProtocol.java.',
        'Notice in PDF output (windowSize=8, totalFrames=10): when sendBase=7, sendBase + rand.nextInt(8) can print "Acknowledgment received for frame 11" — slideWindow avoids ArrayIndexOutOfBoundsException only because of "&& sendBase < totalFrames".',
        'Both while loops MUST include the guard "< totalFrames" to avoid sending or acknowledging beyond the array size.',
        'Thread.sleep(1000) throws a checked InterruptedException, so wrap it in try { ... } catch (InterruptedException e) { ... }.'
      ],
      mentalModel: [
        { step: '1. 4 ints + 1 boolean[]', summary: 'windowSize, totalFrames, sendBase, nextSeqNum, acknowledged[].' },
        { step: '2. sendFrame + receiveAck', summary: '90% returns sendBase + rand.nextInt(windowSize); 10% returns -1.' },
        { step: '3. slideWindow', summary: 'while (sendBase <= ackFrame && sendBase < totalFrames) mark true & sendBase++.' },
        { step: '4. runSlidingWindow', summary: 'Send frames in window -> receiveAck -> slide or timeout -> Thread.sleep(1000).' }
      ],
      blanksDrill: {
        template: `public class {{b1}} {
  static int windowSize, totalFrames, {{b2}}, {{b3}};
  static {{b9}}[] acknowledged;

  static void sendFrame(int frameNumber) {
    System.out.println("Sending frame " + frameNumber);
  }

  static int receiveAck() {
    Random rand = new Random();
    if (rand.nextInt(100) < {{b4}}) {
      int ackFrame = {{b5}} + rand.nextInt({{b10}});
      System.out.println("Acknowledgment received for frame " + ackFrame);
      return ackFrame;
    } else {
      System.out.println("Acknowledgment lost!");
      return {{b6}};
    }
  }

  static void slideWindow(int ackFrame) {
    while (sendBase <= {{b7}} && sendBase < {{b11}}) {
      acknowledged[sendBase] = {{b12}};
      System.out.println("Frame " + sendBase + " acknowledged.");
      {{b13}};
    }
  }

  static void runSlidingWindow() {
    while (sendBase < totalFrames) {
      while (nextSeqNum < {{b8}} && nextSeqNum < totalFrames) {
        sendFrame(nextSeqNum);
        nextSeqNum++;
      }
      int ackFrame = receiveAck();
      if (ackFrame != -1) slideWindow(ackFrame);
      else System.out.println("Timeout! Resending frames...");
      try { {{b14}}(1000); } catch (InterruptedException e) { System.out.println(e); }
    }
  }
}`,
        blanks: [
          { id: 'b1', level: 'guided', answer: 'SlidingWindowProtocol', hint: 'Exact public class name matching SlidingWindowProtocol.java' },
          { id: 'b2', level: 'guided', answer: 'sendBase', hint: 'Oldest unacknowledged frame index (left edge of window)' },
          { id: 'b3', level: 'guided', answer: 'nextSeqNum', hint: 'Next sequence number ready to be sent' },
          { id: 'b4', level: 'guided', answer: '90', hint: 'Percentage probability of successful ACK delivery' },
          { id: 'b5', level: 'guided', answer: 'sendBase', hint: 'Window start offset added to random index' },
          { id: 'b6', level: 'guided', answer: '-1', hint: 'Sentinel return value indicating a lost ACK' },
          { id: 'b7', level: 'guided', answer: 'ackFrame', hint: 'Cumulative ACK frame number up to which window slides' },
          { id: 'b8', level: 'guided', answer: 'sendBase + windowSize', accept: ['sendBase + windowSize', 'sendBase+windowSize'], hint: 'Upper window boundary expression' },
          { id: 'b9', level: 'hard', answer: 'boolean', hint: 'Data type of acknowledged[] array' },
          { id: 'b10', level: 'hard', answer: 'windowSize', hint: 'Upper bound passed to rand.nextInt(...)' },
          { id: 'b11', level: 'hard', answer: 'totalFrames', hint: 'Guard preventing array index out of bounds' },
          { id: 'b12', level: 'hard', answer: 'true', hint: 'Boolean value marking a frame acknowledged' },
          { id: 'b13', level: 'hard', answer: 'sendBase++', accept: ['sendBase++', '++sendBase'], hint: 'Advance left edge of the window by 1' },
          { id: 'b14', level: 'hard', answer: 'Thread.sleep', hint: 'Java method used to pause 1000ms between rounds' }
        ]
      },
      viva: [
        { q: 'How does Sliding Window improve efficiency over Stop-and-Wait ARQ?', a: 'Stop-and-Wait allows only 1 unacknowledged frame in flight at a time, wasting link bandwidth. Sliding Window pipelines up to windowSize frames before waiting for an ACK.' },
        { q: 'What is the difference between Go-Back-N and Selective Repeat?', a: 'Go-Back-N uses cumulative ACKs and retransmits the lost frame plus all subsequent frames in the window. Selective Repeat buffers out-of-order frames and retransmits only the lost frame.' },
        { q: 'What do sendBase and nextSeqNum represent?', a: 'sendBase is the sequence number of the oldest unacknowledged frame (left edge of the window); nextSeqNum is the next frame to transmit (must stay < sendBase + windowSize).' },
        { q: 'Why does slideWindow() use a while loop instead of marking only acknowledged[ackFrame]?', a: 'Because ACKs are cumulative: receiving ACK for frame k confirms that all frames from sendBase up through k were received in order.' },
        { q: 'What happens if the window size is too large compared to sequence number space?', a: 'With k-bit sequence numbers (2^k IDs), Go-Back-N requires W <= 2^k - 1 and Selective Repeat requires W <= 2^(k-1); otherwise old and new frames become indistinguishable.' }
      ]
    },

    // ==================== PROGRAM 6 ====================
    {
      id: 'prog6',
      number: '6',
      part: 2,
      category: 'java',
      shortTitle: 'Bellman-Ford / DVT',
      title: 'Shortest Path Routing Using Bellman-Ford / Distance Vector',
      summary: 'Read a 1-based adjacency cost matrix, initialize dist & from tables, relax all paths via dist[i][j] > dist[i][k] + dist[k][j], and print routing tables.',
      tech: 'Java · Network Layer',
      estMinutes: 25,
      entryFile: 'DVT.java',
      runCommands: 'javac DVT.java  &&  java DVT',
      prompt: 'Aim: Write a program to find the shortest path between vertices using Bellman-Ford algorithm (Distance Vector Routing Table).',
      files: [
        {
          name: 'DVT.java',
          solution: `import java.util.*;
class DVT
{
  public static void main(String args[])
  {
    int dist[][]=new int[20][20];
    int from[][]=new int[20][20];
    int costmat[][]=new int[10][10];
    int i,j,k,nodes;
    Scanner s=new Scanner(System.in);
    System.out.println("\\nEnter the number of nodes :");
    nodes=s.nextInt();
    System.out.println("\\nEnter the cost matrix :\\n");
    for(i=1;i<=nodes;i++)
    {
      for(j=1;j<=nodes;j++)
      {
        costmat[i][j]=s.nextInt();
        costmat[i][i]=0;
        dist[i][j]=costmat[i][j];
        from[i][j]=j;
      }
    }
    for(i=1;i<=nodes;i++)
    {
      for(j=1;j<=nodes;j++)
      {
        for(k=1;k<=nodes;k++)
        {
          if((dist[i][j])>dist[i][k]+dist[k][j])
          {
            dist[i][j]=dist[i][k]+dist[k][j];
            from[i][j]=k;
          }
        }
      }
    }
    for(i=1;i<=nodes;i++)
    {
      System.out.println("\\n\\nFromRouter Node :"+i);
      System.out.println("\\nDesti Node\\tNext-Hop\\tdistance\\n");
      for(j=1;j<=nodes;j++)
      {
        System.out.println(j +"\\t \\t "+from[i][j]+" \\t\\t"+dist[i][j]);
      }
    }
    System.out.println("\\n\\n");
  }
}`,
          scaffold: `import java.util.*;
class DVT {
  public static void main(String args[]) {
    // Declare dist[20][20], from[20][20], costmat[10][10]
    // 1. Read nodes and 1-based cost matrix (i=1..nodes, j=1..nodes):
    //    costmat[i][i] = 0; dist[i][j] = costmat[i][j]; from[i][j] = j;
    // 2. Triple loop (i, j, k from 1..nodes):
    //    if (dist[i][j] > dist[i][k] + dist[k][j]) -> update dist[i][j] & from[i][j] = k
    // 3. Print FromRouter Node :i table with Desti Node, Next-Hop (from[i][j]), distance (dist[i][j])
  }
}`,
          blank: ''
        }
      ],
      annotatedSections: [
        {
          title: 'Three 2D Matrices (costmat, dist, from)',
          explanation: 'costmat[i][j] stores direct link costs, dist[i][j] holds the current shortest known distance from router i to j, and from[i][j] stores the next-hop router to reach j from i.'
        },
        {
          title: '1-Based Matrix Initialization',
          explanation: 'Loops run from 1 to nodes inclusive. Self-cost costmat[i][i] is forced to 0, initial distance dist[i][j] equals direct link cost, and initial next-hop from[i][j] is j itself.'
        },
        {
          title: 'Distance Vector Relaxation Triple Loop',
          explanation: 'Checks every pair (i, j) via intermediate router k: if dist[i][j] > dist[i][k] + dist[k][j], router i updates its distance to dist[i][k] + dist[k][j] and sets next-hop from[i][j] = k.'
        },
        {
          title: 'Formatted Routing Table Output',
          explanation: 'Prints one routing table per router i (1..nodes) listing each destination j, next-hop from[i][j], and shortest distance dist[i][j]. For sample 0 1 2 / 1 0 7 / 2 7 0, route 2->3 drops from 7 to 3 via next-hop 1.'
        }
      ],
      gotchas: [
        'PDF CLASS MISMATCH: Page 22 names the class "class DVT", whereas page 24 runs "javac BellmanFord.java" and "java BellmanFord". Always match filename and class name (DVT.java -> java DVT)!',
        'Loops are 1-based (i=1; i<=nodes; i++), NOT 0-based. Forgetting <= skips the last router!',
        'costmat is declared new int[10][10], so with 1-based indexing the maximum safe nodes value is 9.',
        'For disconnected nodes in lab exams, enter a large number like 99 or 999 (not Integer.MAX_VALUE, which overflows when added!).'
      ],
      mentalModel: [
        { step: '1. Matrices', summary: 'dist[20][20], from[20][20], costmat[10][10].' },
        { step: '2. Read 1..nodes', summary: 'costmat[i][j] = nextInt(); costmat[i][i]=0; dist=costmat; from[i][j]=j.' },
        { step: '3. Relax', summary: '3 loops i,j,k (1..nodes): if (dist[i][j] > dist[i][k] + dist[k][j]) update dist & from=k.' },
        { step: '4. Print tables', summary: 'For each router i, print j, from[i][j], dist[i][j].' }
      ],
      blanksDrill: {
        template: `class {{b1}}
{
  public static void main(String args[])
  {
    int dist[][] = new int[20][20];
    int {{b2}}[][] = new int[20][20];
    int costmat[][] = new int[{{b13}}][10];
    int i,j,k,nodes;
    Scanner s = new Scanner(System.in);
    nodes = s.nextInt();

    for(i=1; i <= {{b3}}; i++)
    {
      for(j=1; j <= nodes; j++)
      {
        costmat[i][j] = s.{{b14}}();
        costmat[i][i] = {{b9}};
        dist[i][j] = {{b4}};
        from[i][j] = {{b5}};
      }
    }

    for(i=1; i <= nodes; i++)
      for(j=1; j <= nodes; j++)
        for(k=1; k <= {{b10}}; k++)
          if((dist[i][j]) > {{b6}} + {{b7}})
          {
            dist[i][j] = dist[i][k] + dist[k][j];
            from[i][j] = {{b8}};
          }

    for(i=1; i <= nodes; i++)
    {
      System.out.println("\\n\\nFromRouter Node :" + i);
      System.out.println("\\nDesti Node\\tNext-Hop\\tdistance\\n");
      for(j=1; j <= nodes; j++)
        System.out.println(j + "\\t \\t " + {{b11}} + " \\t\\t" + {{b12}});
    }
  }
}`,
        blanks: [
          { id: 'b1', level: 'guided', answer: 'DVT', hint: 'Class name defined in PDF page 22 (Distance Vector Table)' },
          { id: 'b2', level: 'guided', answer: 'from', hint: '2D array storing the next-hop router for each (i, j) pair' },
          { id: 'b3', level: 'guided', answer: 'nodes', hint: 'Number of routers in the 1-based loop bound' },
          { id: 'b4', level: 'guided', answer: 'costmat[i][j]', hint: 'Initial shortest distance copied from direct edge cost' },
          { id: 'b5', level: 'guided', answer: 'j', hint: 'Initial next-hop router when going directly from i to j' },
          { id: 'b6', level: 'guided', answer: 'dist[i][k]', hint: 'Distance from source router i to intermediate router k' },
          { id: 'b7', level: 'guided', answer: 'dist[k][j]', hint: 'Distance from intermediate router k to destination j' },
          { id: 'b8', level: 'guided', answer: 'k', hint: 'Updated next-hop router when path via k is shorter' },
          { id: 'b9', level: 'hard', answer: '0', hint: 'Distance from any router to itself' },
          { id: 'b10', level: 'hard', answer: 'nodes', hint: 'Upper bound of intermediate router loop k' },
          { id: 'b11', level: 'hard', answer: 'from[i][j]', hint: 'Next-hop column printed in routing table' },
          { id: 'b12', level: 'hard', answer: 'dist[i][j]', hint: 'Shortest distance column printed in routing table' },
          { id: 'b13', level: 'hard', answer: '10', hint: 'Dimension of costmat array in PDF (new int[10][10])' },
          { id: 'b14', level: 'hard', answer: 'nextInt', hint: 'Scanner method reading each integer edge weight' }
        ]
      },
      viva: [
        { q: 'What is the Bellman-Ford relaxation equation used in Distance Vector Routing?', a: 'd_x(y) = min_v { c(x, v) + d_v(y) }, i.e., if dist[i][j] > dist[i][k] + dist[k][j], update dist[i][j] via neighbor k.' },
        { q: 'What is the time complexity of this triple-loop DVT implementation?', a: 'O(V³) because three nested loops each iterate from 1 to nodes (V). Standard single-source Bellman-Ford is O(V·E).' },
        { q: 'What is the Count-to-Infinity problem in Distance Vector Routing?', a: 'When a link fails, routers keep advertising stale routes through each other and increment hop counts slowly until reaching infinity. Split Horizon and Poison Reverse mitigate it.' },
        { q: 'Can Bellman-Ford handle negative edge weights? What about Dijkstra?', a: 'Bellman-Ford handles negative edge weights and can detect negative weight cycles; Dijkstra requires all edge weights to be non-negative.' },
        { q: 'Name a real-world routing protocol based on Bellman-Ford / Distance Vector.', a: 'RIP (Routing Information Protocol), which uses hop count as its metric with a maximum hop count of 15 (16 means unreachable).' }
      ]
    },

    // ==================== PROGRAM 7 ====================
    {
      id: 'prog7',
      number: '7',
      part: 3,
      category: 'java',
      shortTitle: 'TCP File Transfer',
      title: 'TCP/IP Client–Server File Transfer (Sockets)',
      summary: 'Bind ServerSocket on port 4000, accept a client Socket from 127.0.0.1, read the requested filename, stream file lines back via PrintWriter, and display on client.',
      tech: 'Java · TCP Sockets',
      estMinutes: 30,
      entryFile: 'ContentsServer.java',
      runCommands: 'Terminal 1: javac ContentsServer.java && java ContentsServer  |  Terminal 2: javac ContentsClient.java && java ContentsClient',
      prompt: 'Aim: Using TCP/IP sockets, write a client–server program to make the client send the file name and to make the server send back the contents of the requested file if present.',
      files: [
        {
          name: 'ContentsServer.java',
          solution: `import java.net.*;
import java.io.*;

public class ContentsServer
{
  public static void main(String args[]) throws Exception
  {
    // establishing the connection with the server
    ServerSocket sersock = new ServerSocket(4000);
    System.out.println("Server ready for connection");
    Socket sock = sersock.accept(); // binding with port: 4000
    System.out.println("Connection is successful and wating for chatting");

    // reading the file name from client
    InputStream istream = sock.getInputStream();
    BufferedReader fileRead = new BufferedReader(new InputStreamReader(istream));
    String fname = fileRead.readLine();

    // reading file contents
    BufferedReader contentRead = new BufferedReader(new FileReader(fname));

    // keeping output stream ready to send the contents
    OutputStream ostream = sock.getOutputStream();
    PrintWriter pwrite = new PrintWriter(ostream, true);

    String str;
    // reading line-by-line from file
    while((str = contentRead.readLine()) != null)
    {
      pwrite.println(str); // sending each line to client
    }

    System.out.println("Contents of the file is sent...");
    sock.close();
    sersock.close(); // closing network sockets
    pwrite.close();
    fileRead.close();
    contentRead.close();
  }
}`,
          scaffold: `import java.net.*;
import java.io.*;

public class ContentsServer {
  public static void main(String args[]) throws Exception {
    // 1. ServerSocket sersock = new ServerSocket(4000); Socket sock = sersock.accept();
    // 2. Read fname from sock.getInputStream() via BufferedReader + InputStreamReader
    // 3. Open file using BufferedReader contentRead = new BufferedReader(new FileReader(fname));
    // 4. Create PrintWriter pwrite = new PrintWriter(sock.getOutputStream(), true);
    // 5. Loop while((str = contentRead.readLine()) != null) pwrite.println(str);
    // 6. Close sock, sersock, pwrite, fileRead, contentRead (don't forget final closing brace!)
  }
}`,
          blank: ''
        },
        {
          name: 'ContentsClient.java',
          solution: `import java.net.*;
import java.io.*;

public class ContentsClient
{
  public static void main(String args[]) throws Exception
  {
    Socket sock = new Socket("127.0.0.1", 4000);

    // reading the file name from keyboard. Uses input stream
    System.out.print("Enter the file name: ");
    BufferedReader keyRead = new BufferedReader(new InputStreamReader(System.in));
    String fname = keyRead.readLine();

    // sending the file name to server. Uses PrintWriter
    OutputStream ostream = sock.getOutputStream();
    PrintWriter pwrite = new PrintWriter(ostream, true);
    pwrite.println(fname);

    // receiving the contents from server. Uses input stream
    System.out.println("Contents of the File:");
    InputStream istream = sock.getInputStream();
    BufferedReader socketRead = new BufferedReader(new InputStreamReader(istream));

    String str;
    while((str = socketRead.readLine()) != null) // reading line-by-line
    {
      System.out.println(str);
    }

    pwrite.close();
    socketRead.close();
    keyRead.close();
    sock.close();
  }
}`,
          scaffold: `import java.net.*;
import java.io.*;

public class ContentsClient {
  public static void main(String args[]) throws Exception {
    // 1. Socket sock = new Socket("127.0.0.1", 4000);
    // 2. Read fname from keyboard (System.in) via BufferedReader
    // 3. Send fname to server via PrintWriter(sock.getOutputStream(), true)
    // 4. Read response lines from sock.getInputStream() until null and print each line
    // 5. Close pwrite, socketRead, keyRead, sock
  }
}`,
          blank: ''
        }
      ],
      annotatedSections: [
        {
          title: 'ServerSocket(4000) & accept() Handshake',
          explanation: 'ContentsServer listens on TCP port 4000. sersock.accept() blocks until ContentsClient connects to 127.0.0.1:4000, completing the 3-way TCP handshake and returning a connected Socket.'
        },
        {
          title: 'Client Sends Filename via PrintWriter',
          explanation: 'ContentsClient reads a filename (e.g., test.txt) from System.in and writes it to the socket with PrintWriter(ostream, true) — the second parameter true enables autoFlush on println().'
        },
        {
          title: 'Server Reads File & Streams Line-by-Line',
          explanation: 'ContentsServer reads fname from sock.getInputStream(), opens it with FileReader wrapped in BufferedReader, and sends every line back until readLine() returns null.'
        },
        {
          title: 'Closing Sockets Signals EOF to Client',
          explanation: 'When the server closes pwrite and sock, TCP sends a FIN segment. That makes socketRead.readLine() on the client return null, cleanly ending the client loop.'
        }
      ],
      gotchas: [
        'PDF BUG: Page 25 omits the final closing brace "}" of class ContentsServer! Always add two closing braces at the end (one for main, one for class).',
        'PDF uses curly smart quotes (“ ”) in println strings — type straight ASCII quotes (") in your editor.',
        'Create test.txt in the SAME directory as ContentsServer.class before running, otherwise FileReader(fname) throws FileNotFoundException.',
        'Always start ContentsServer in Terminal 1 FIRST, then run ContentsClient in Terminal 2. Always pass true to PrintWriter(ostream, true) so the filename flushes immediately.'
      ],
      mentalModel: [
        { step: '1. Server binds', summary: 'ServerSocket(4000) -> accept() -> read fname from getInputStream().' },
        { step: '2. Server streams', summary: 'FileReader(fname) -> while(readLine != null) pwrite.println(str) -> close().' },
        { step: '3. Client connects', summary: 'Socket("127.0.0.1", 4000) -> read fname from System.in -> pwrite.println(fname).' },
        { step: '4. Client reads', summary: 'while((str = socketRead.readLine()) != null) System.out.println(str).' }
      ],
      blanksDrill: {
        template: `// === ContentsServer.java ===
import {{b1}};
import java.io.*;
public class ContentsServer {
  public static void main(String args[]) throws Exception {
    {{b2}} sersock = new ServerSocket({{b3}});
    Socket sock = sersock.{{b4}}();
    InputStream istream = sock.{{b10}}();
    BufferedReader fileRead = new BufferedReader(new InputStreamReader(istream));
    String fname = fileRead.{{b5}}();
    BufferedReader contentRead = new BufferedReader(new {{b6}}(fname));
    OutputStream ostream = sock.{{b11}}();
    PrintWriter pwrite = new PrintWriter(ostream, {{b7}});
    String str;
    while((str = contentRead.readLine()) != {{b12}}) {
      pwrite.println(str);
    }
    sock.close(); sersock.close();
  }
}

// === ContentsClient.java ===
Socket sock = new {{b8}}("{{b9}}", 4000);
BufferedReader keyRead = new BufferedReader(new InputStreamReader({{b13}}));
String fname = keyRead.readLine();
PrintWriter pwrite = new PrintWriter(sock.getOutputStream(), true);
pwrite.println(fname);
BufferedReader socketRead = new BufferedReader(new InputStreamReader(sock.getInputStream()));
while((str = socketRead.readLine()) != null) {
  System.out.println({{b14}});
}`,
        blanks: [
          { id: 'b1', level: 'guided', answer: 'java.net.*', hint: 'Package containing ServerSocket and Socket' },
          { id: 'b2', level: 'guided', answer: 'ServerSocket', hint: 'Class used by TCP server to listen for incoming connections' },
          { id: 'b3', level: 'guided', answer: '4000', hint: 'TCP port number used in Program 7' },
          { id: 'b4', level: 'guided', answer: 'accept', hint: 'Blocking method that waits for a client TCP connection' },
          { id: 'b5', level: 'guided', answer: 'readLine', hint: 'BufferedReader method to read one line of text' },
          { id: 'b6', level: 'guided', answer: 'FileReader', hint: 'Stream class used to open a local text file by name' },
          { id: 'b7', level: 'guided', answer: 'true', hint: 'autoFlush boolean so println() sends bytes immediately over the socket' },
          { id: 'b8', level: 'guided', answer: 'Socket', hint: 'Client-side TCP socket class' },
          { id: 'b9', level: 'guided', answer: '127.0.0.1', hint: 'Loopback IPv4 address for localhost' },
          { id: 'b10', level: 'hard', answer: 'getInputStream', hint: 'Socket method returning incoming byte stream' },
          { id: 'b11', level: 'hard', answer: 'getOutputStream', hint: 'Socket method returning outgoing byte stream' },
          { id: 'b12', level: 'hard', answer: 'null', hint: 'Value returned by readLine() at end of file / stream' },
          { id: 'b13', level: 'hard', answer: 'System.in', hint: 'Standard keyboard input stream' },
          { id: 'b14', level: 'hard', answer: 'str', hint: 'Line variable received from server and printed on client' }
        ]
      },
      viva: [
        { q: 'What is the difference between ServerSocket and Socket in Java?', a: 'ServerSocket only listens on a port and waits for incoming client requests via accept(); Socket represents the actual bidirectional TCP connection between client and server.' },
        { q: 'Why do we pass "true" as the second argument in new PrintWriter(ostream, true)?', a: 'It enables auto-flush so that every println() call flushes the buffer immediately over the TCP socket; without it, both sides can deadlock waiting for buffered bytes.' },
        { q: 'What is 127.0.0.1 and why is it used in lab exams?', a: '127.0.0.1 is the IPv4 loopback address (localhost), letting client and server processes communicate over TCP/IP on the exact same machine.' },
        { q: 'Why does the client while-loop terminate when the server finishes sending the file?', a: 'When the server calls sock.close(), TCP sends a FIN packet. The client’s socketRead.readLine() sees end-of-stream and returns null, exiting the while loop.' },
        { q: 'What happens if you run ContentsClient before ContentsServer?', a: 'Java throws java.net.ConnectException: Connection refused because no process is listening on TCP port 4000 to answer the SYN packet.' }
      ]
    },

    // ==================== PROGRAM 8 ====================
    {
      id: 'prog8',
      number: '8',
      part: 3,
      category: 'java',
      shortTitle: 'UDP Datagram',
      title: 'UDP Datagram Socket Client–Server Messaging',
      summary: 'Send a typed message from DSender (server) to DReceiver (client) using connectionless DatagramSocket and DatagramPacket over UDP.',
      tech: 'Java · UDP Sockets',
      estMinutes: 20,
      entryFile: 'DSender.java',
      runCommands: 'Terminal 1 (FIRST!): javac DReceiver.java && java DReceiver  |  Terminal 2: javac DSender.java && java DSender',
      prompt: 'Aim: Write a program on datagram socket for client/server to display the messages on client side, typed at the server side.',
      files: [
        {
          name: 'DSender.java',
          solution: `//DSender.java
import java.net.*;
import java.util.*;

public class DSender
{
  public static void main(String[] args) throws Exception
  {
    DatagramSocket ds = new DatagramSocket();
    Scanner s = new Scanner(System.in);
    System.out.println("Enter the Message and press ENTER to Send");
    String str = s.nextLine();
    InetAddress ip = InetAddress.getByName("127.0.0.1");
    // NOTE: Use port 3000 on Linux (PDF port 21 needs root privileges)
    DatagramPacket dp = new DatagramPacket(str.getBytes(), str.length(), ip, 3000);
    ds.send(dp);
    ds.close();
  }
}`,
          scaffold: `import java.net.*;
import java.util.*;

public class DSender {
  public static void main(String[] args) throws Exception {
    // 1. Create DatagramSocket ds = new DatagramSocket();
    // 2. Read message string using Scanner.nextLine()
    // 3. Resolve InetAddress.getByName("127.0.0.1")
    // 4. Wrap bytes in DatagramPacket(str.getBytes(), str.length(), ip, 3000)
    // 5. ds.send(dp); ds.close();
  }
}`,
          blank: ''
        },
        {
          name: 'DReceiver.java',
          solution: `//DReceiver.java
import java.net.*;

public class DReceiver
{
  public static void main(String[] args) throws Exception
  {
    // NOTE: Must match DSender port (3000 on Linux; PDF shows 21)
    DatagramSocket ds = new DatagramSocket(3000);
    byte[] buf = new byte[1024];
    DatagramPacket dp = new DatagramPacket(buf, 1024);
    ds.receive(dp);
    String str = new String(dp.getData(), 0, dp.getLength());
    System.out.println("Message from Server:");
    System.out.println(str);
    ds.close();
  }
}`,
          scaffold: `import java.net.*;

public class DReceiver {
  public static void main(String[] args) throws Exception {
    // 1. Bind DatagramSocket ds = new DatagramSocket(3000);
    // 2. Allocate byte[] buf = new byte[1024];
    // 3. Create DatagramPacket dp = new DatagramPacket(buf, 1024);
    // 4. Call ds.receive(dp);
    // 5. Extract String(dp.getData(), 0, dp.getLength()) and print it
    // 6. ds.close();
  }
}`,
          blank: ''
        }
      ],
      annotatedSections: [
        {
          title: 'Two DatagramPacket Constructors',
          explanation: 'Sending uses the 4-argument constructor DatagramPacket(bytes, length, ip, port) so UDP knows where to route the packet. Receiving uses the 2-argument constructor DatagramPacket(buf, 1024) as an empty envelope.'
        },
        {
          title: 'Port Binding (DReceiver) vs Ephemeral Port (DSender)',
          explanation: 'DReceiver binds an explicit port (new DatagramSocket(3000)) so it can wait for incoming datagrams. DSender uses new DatagramSocket() with no port so the OS picks any free ephemeral port.'
        },
        {
          title: 'Extracting Exact Payload Length',
          explanation: 'new String(dp.getData(), 0, dp.getLength()) converts only the actual received bytes rather than all 1024 zero-padded bytes in buf.'
        },
        {
          title: 'Why Start Order Matters in UDP',
          explanation: 'UDP has no connection setup or buffering for unbound ports. If DSender sends before DReceiver calls ds.receive(dp), the datagram is immediately discarded with zero error message on DSender!'
        }
      ],
      gotchas: [
        'LINUX PRIVILEGED PORT TRAP: PDF uses port 21 (well-known FTP port < 1024). On Linux lab machines, new DatagramSocket(21) throws BindException: Permission denied! Change 21 to 3000 in BOTH DSender.java and DReceiver.java.',
        'START ORDER TRAP: Always run "java DReceiver" FIRST in Terminal 1, then run "java DSender" in Terminal 2. Unlike TCP, DSender will NOT warn you if DReceiver is not running — the packet just vanishes!',
        'Notice the role twist in the Aim: DSender is the "Server" (types message) and DReceiver is the "Client" (displays message), yet DReceiver is the one that binds the listening port first.',
        'Always use dp.getLength() when constructing the String on the receiver so trailing null bytes are not printed.'
      ],
      mentalModel: [
        { step: '1. Start DReceiver FIRST', summary: 'DatagramSocket(3000) -> byte[1024] -> DatagramPacket(buf, 1024) -> ds.receive(dp).' },
        { step: '2. Run DSender SECOND', summary: 'DatagramSocket() -> Scanner.nextLine() -> InetAddress.getByName("127.0.0.1").' },
        { step: '3. Pack & send', summary: 'DatagramPacket(str.getBytes(), str.length(), ip, 3000) -> ds.send(dp) -> close().' },
        { step: '4. Unpack & print', summary: 'new String(dp.getData(), 0, dp.getLength()) -> println -> close().' }
      ],
      blanksDrill: {
        template: `// === DSender.java ===
{{b1}} ds = new DatagramSocket();
Scanner s = new Scanner(System.in);
String str = s.{{b9}}();
{{b2}} ip = InetAddress.{{b3}}("127.0.0.1");
{{b4}} dp = new DatagramPacket(str.{{b5}}(), str.length(), ip, {{b10}});
ds.{{b6}}(dp);
ds.close();

// === DReceiver.java ===
DatagramSocket ds = new DatagramSocket({{b11}});
{{b12}}[] buf = new byte[1024];
DatagramPacket dp = new DatagramPacket(buf, {{b13}});
ds.{{b7}}(dp);
String str = new String(dp.{{b8}}(), 0, dp.{{b14}}());
System.out.println("Message from Server:");
System.out.println(str);
ds.close();`,
        blanks: [
          { id: 'b1', level: 'guided', answer: 'DatagramSocket', hint: 'Java UDP socket class used by both sender and receiver' },
          { id: 'b2', level: 'guided', answer: 'InetAddress', hint: 'Class representing an IP address in java.net' },
          { id: 'b3', level: 'guided', answer: 'getByName', hint: 'Static InetAddress factory method taking a host/IP string' },
          { id: 'b4', level: 'guided', answer: 'DatagramPacket', hint: 'Container class holding UDP payload bytes and addressing info' },
          { id: 'b5', level: 'guided', answer: 'getBytes', hint: 'String method converting text into a byte[] array' },
          { id: 'b6', level: 'guided', answer: 'send', hint: 'DatagramSocket method that transmits a DatagramPacket' },
          { id: 'b7', level: 'guided', answer: 'receive', hint: 'Blocking DatagramSocket method waiting for an incoming packet' },
          { id: 'b8', level: 'guided', answer: 'getData', hint: 'DatagramPacket method returning the received byte buffer' },
          { id: 'b9', level: 'hard', answer: 'nextLine', hint: 'Scanner method reading an entire line including spaces' },
          { id: 'b10', level: 'hard', answer: '3000', accept: ['3000', '21'], hint: 'Destination UDP port (3000 safe on Linux; PDF uses 21)' },
          { id: 'b11', level: 'hard', answer: '3000', accept: ['3000', '21'], hint: 'Listening port matching DSender' },
          { id: 'b12', level: 'hard', answer: 'byte', hint: 'Primitive array type used as UDP receive buffer' },
          { id: 'b13', level: 'hard', answer: '1024', hint: 'Buffer size in bytes' },
          { id: 'b14', level: 'hard', answer: 'getLength', hint: 'Method returning actual received payload byte count' }
        ]
      },
      viva: [
        { q: 'Key differences between TCP (Program 7) and UDP (Program 8)?', a: 'TCP is connection-oriented, reliable, ordered, and stream-based (ServerSocket/Socket). UDP is connectionless, best-effort, message-based, and faster (DatagramSocket/DatagramPacket).' },
        { q: 'Why does port 21 cause an error on Linux when running DReceiver?', a: 'Ports 0–1023 are privileged well-known ports (21 is FTP). On Linux/Unix, non-root users cannot bind ports below 1024, causing a BindException; use a port >= 1024 like 3000.' },
        { q: 'Why must DReceiver be started before DSender?', a: 'Because UDP is connectionless and does not queue datagrams for closed ports. If DSender runs first, the OS drops the packet silently and DReceiver blocks forever.' },
        { q: 'Why do we pass (dp.getData(), 0, dp.getLength()) instead of just (dp.getData()) to new String()?', a: 'buf has size 1024 bytes. Using dp.getLength() trims the string to only the bytes actually sent, avoiding hundreds of trailing null characters.' },
        { q: 'Does DSender know if DReceiver successfully received the message?', a: 'No. UDP provides no acknowledgments or delivery guarantee; reliability must be implemented at the application layer if needed.' }
      ]
    },

    // ==================== PROGRAM 9 ====================
    {
      id: 'prog9',
      number: '9',
      part: 4,
      category: 'java',
      shortTitle: 'RSA Crypto',
      title: 'RSA Public-Key Encryption & Decryption Algorithm',
      summary: 'Generate RSA keys (n=p*q, Z=(p-1)*(q-1), d via e*d mod Z == 1) and encrypt/decrypt ASCII messages character-by-character using mult(x, y, n).',
      tech: 'Java · Cryptography',
      estMinutes: 30,
      entryFile: 'RSA.java',
      runCommands: 'javac RSA.java  &&  java RSA',
      prompt: 'Aim: Write a program for simple RSA algorithm to encrypt and decrypt the data.',
      files: [
        {
          name: 'RSA.java',
          solution: `import java.util.*;
import java.io.*;

class RSA
{
  static int mult(int x, int y, int n)
  {
    int k=1;
    int j;
    for (j=1; j<=y; j++) k = (k * x) % n;
    return (int) k;
  }

  public static void main(String arg[]) throws Exception
  {
    Scanner s = new Scanner(System.in);
    InputStreamReader r = new InputStreamReader(System.in);
    BufferedReader br = new BufferedReader(r);
    String msg1;
    int pt[] = new int[100];
    int ct[] = new int[100];
    int a, b, n, d, e, Z, p, q, i, temp, et;

    System.out.println("Enter prime No.s p,q :");
    p = s.nextInt();
    q = s.nextInt();
    n = p * q;
    Z = (p - 1) * (q - 1);

    System.out.println("\\nSelect e value:");
    e = s.nextInt();

    System.out.printf("Enter message : ");
    msg1 = br.readLine();
    char msg[] = msg1.toCharArray();

    for(i=0; i<msg.length; i++)
      pt[i] = msg[i];

    for(d=1; d<Z; ++d)
      if(((e * d) % Z) == 1) break;

    System.out.println("p=" + p + "\\tq=" + q + "\\tn=" + n + "\\tz=" + Z + "\\te=" + e + "\\td=" + d);

    System.out.println("\\nCipher Text = ");
    for(i=0; i<msg.length; i++)
      ct[i] = mult(pt[i], e, n);
    for(i=0; i<msg.length; i++)
      System.out.print("\\t" + ct[i]);

    System.out.println("\\nPlain Text = ");
    for(i=0; i<msg.length; i++)
      pt[i] = mult(ct[i], d, n);
    for(i=0; i<msg.length; i++)
      System.out.print((char)pt[i]);
    System.out.println();
  }
}`,
          scaffold: `import java.util.*;
import java.io.*;

class RSA {
  static int mult(int x, int y, int n) {
    // Compute (x^y) % n iteratively: k=1; for(j=1; j<=y; j++) k=(k*x)%n; return k;
  }

  public static void main(String arg[]) throws Exception {
    // 1. Read primes p, q -> compute n = p*q and Z = (p-1)*(q-1)
    // 2. Read public exponent e (coprime with Z)
    // 3. Read message string via BufferedReader.readLine(), convert to char[] -> pt[i]
    // 4. Find private key d: for(d=1; d<Z; ++d) if(((e*d)%Z)==1) break;
    // 5. Encrypt: ct[i] = mult(pt[i], e, n) and print
    // 6. Decrypt: pt[i] = mult(ct[i], d, n) and print (char)pt[i]
  }
}`,
          blank: ''
        }
      ],
      annotatedSections: [
        {
          title: 'mult(int x, int y, int n) — Modular Exponentiation',
          explanation: 'Computes x^y mod n safely without integer overflow by multiplying by x and taking % n on every iteration (j = 1 to y).'
        },
        {
          title: 'Key Generation (n, Z, e, d)',
          explanation: 'Given primes p and q, modulus n = p * q and Euler’s totient Z = φ(n) = (p - 1)(q - 1). Private exponent d is the modular inverse of e mod Z, found where (e * d) % Z == 1.'
        },
        {
          title: 'Why Both Scanner and BufferedReader Are Used',
          explanation: 'Scanner reads integer inputs p, q, e, while BufferedReader.readLine() reads the full message line (including spaces like "CANARA ENGINEERING COLLEGE").'
        },
        {
          title: 'Character-by-Character Encryption & Decryption',
          explanation: 'Each character’s ASCII code pt[i] is encrypted as ct[i] = mult(pt[i], e, n) using the public key (e, n), and decrypted back to ASCII as mult(ct[i], d, n) using the private key (d, n), then cast via (char)pt[i].'
        }
      ],
      gotchas: [
        'PDF COMPILE ERROR: Page 31 splits System.out.println("p="+" across a raw newline inside a string literal! Join it on a single line as shown above.',
        'ASCII RANGE REQUIREMENT: Choose primes so n = p * q > 127 (e.g., p=13, q=29 -> n=377, Z=336, e=31 -> d=271). If n <= 127, ASCII characters wrap modulo n and decrypt to garbage!',
        'COPRIME REQUIREMENT: e must satisfy gcd(e, Z) == 1 (1 < e < Z). If you pick an even e (when Z is even), the loop finishes with d == Z and decryption fails!',
        'Keep p and q small primes (like 13 & 29) so (k * x) never overflows 32-bit int.'
      ],
      mentalModel: [
        { step: '1. mult(x, y, n)', summary: 'k=1; for(j=1; j<=y; j++) k=(k*x)%n; return k.' },
        { step: '2. Keys', summary: 'n = p*q (>127), Z = (p-1)*(q-1), find d where (e*d)%Z == 1.' },
        { step: '3. Encrypt', summary: 'ct[i] = mult(pt[i], e, n) for each char in msg.' },
        { step: '4. Decrypt', summary: 'pt[i] = mult(ct[i], d, n) -> print (char)pt[i].' },
        { step: '5. Golden test input', summary: 'p=13, q=29, e=31 (gives n=377, Z=336, d=271).' }
      ],
      blanksDrill: {
        template: `class {{b1}}
{
  static int {{b2}}(int x, int y, int n)
  {
    int k = 1;
    int j;
    for (j=1; j <= {{b9}}; j++) k = {{b3}};
    return (int) k;
  }

  public static void main(String arg[]) throws Exception
  {
    Scanner s = new Scanner(System.in);
    BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
    int p = s.nextInt(), q = s.nextInt();
    int n = {{b4}};
    int Z = {{b5}};
    int e = s.nextInt();
    String msg1 = br.{{b10}}();
    char msg[] = msg1.{{b11}}();

    int pt[] = new int[100], ct[] = new int[100], i, d;
    for(i=0; i < msg.length; i++) pt[i] = msg[i];

    for(d=1; d < {{b12}}; ++d)
      if({{b6}} == 1) break;

    // Encryption
    for(i=0; i < msg.length; i++)
      ct[i] = mult(pt[i], {{b7}}, n);

    // Decryption
    for(i=0; i < msg.length; i++)
      pt[i] = mult(ct[i], {{b8}}, n);
    for(i=0; i < msg.length; i++)
      System.out.print(({{b13}})pt[i]);
  }
}`,
        blanks: [
          { id: 'b1', level: 'guided', answer: 'RSA', hint: 'Class name matching RSA.java' },
          { id: 'b2', level: 'guided', answer: 'mult', hint: 'Helper method computing modular exponentiation x^y mod n' },
          { id: 'b3', level: 'guided', answer: '(k * x) % n', accept: ['(k * x) % n', '(k*x)%n'], hint: 'Step inside loop preventing overflow during x^y mod n' },
          { id: 'b4', level: 'guided', answer: 'p * q', accept: ['p * q', 'p*q'], hint: 'RSA modulus formula' },
          { id: 'b5', level: 'guided', answer: '(p - 1) * (q - 1)', accept: ['(p - 1) * (q - 1)', '(p-1)*(q-1)'], hint: 'Euler totient function Z = phi(n)' },
          { id: 'b6', level: 'guided', answer: '((e * d) % Z)', accept: ['((e * d) % Z)', '(e * d) % Z', '(e*d)%Z', '((e*d)%Z)'], hint: 'Modular multiplicative inverse condition for private key d' },
          { id: 'b7', level: 'guided', answer: 'e', hint: 'Public exponent used for encryption' },
          { id: 'b8', level: 'guided', answer: 'd', hint: 'Private exponent used for decryption' },
          { id: 'b9', level: 'hard', answer: 'y', hint: 'Exponent upper bound in mult() loop' },
          { id: 'b10', level: 'hard', answer: 'readLine', hint: 'BufferedReader method to capture message with spaces' },
          { id: 'b11', level: 'hard', answer: 'toCharArray', hint: 'String method converting message into char[]' },
          { id: 'b12', level: 'hard', answer: 'Z', hint: 'Upper bound when searching for private key d' },
          { id: 'b13', level: 'hard', answer: 'char', hint: 'Type cast converting decrypted ASCII int back to character' }
        ]
      },
      viva: [
        { q: 'What are the public key and private key in RSA?', a: 'The public key is the pair (e, n) used for encryption; the private key is the pair (d, n) kept secret for decryption.' },
        { q: 'Why must n = p * q be strictly greater than 127 in this program?', a: 'Because each message character is encoded as its 7-bit ASCII value (0–127), and RSA decryption computes M mod n. If M >= n, M mod n cannot recover the original character.' },
        { q: 'What condition must public exponent e satisfy?', a: '1 < e < Z and gcd(e, Z) = 1 (e and Z = (p-1)(q-1) must be coprime) so that a unique modular inverse d exists.' },
        { q: 'Why is RSA considered secure in real-world cryptography?', a: 'Multiplying two huge primes p and q (1024+ bits each) is fast, but factoring n back into p and q to find Z and d is computationally infeasible.' },
        { q: 'Why does mult() take % n inside every iteration instead of computing Math.pow(x, y) % n?', a: 'Even for small values like 67^31, x^y is vastly larger than 64-bit long/double precision. Taking % n at each multiplication keeps intermediate values < n².' }
      ]
    },

    // ==================== PROGRAM 10 ====================
    {
      id: 'prog10',
      number: '10',
      part: 4,
      category: 'java',
      shortTitle: 'Leaky Bucket',
      title: 'Congestion Control Using Leaky Bucket Algorithm',
      summary: 'Enforce traffic shaping by rejecting packets exceeding bucket size ("bucket overflow") and draining accepted packets at a constant output rate opr.',
      tech: 'Java · Congestion Control',
      estMinutes: 20,
      entryFile: 'Leakybucket.java',
      runCommands: 'javac Leakybucket.java  &&  java Leakybucket',
      prompt: 'Aim: Write a program for congestion control using leaky bucket algorithm.',
      files: [
        {
          name: 'Leakybucket.java',
          solution: `import java.util.*;

class Leakybucket
{
  public static void main(String args[])
  {
    Scanner sc = new Scanner(System.in);
    int i, size, nop, opr, temp = 0;
    int[] datarate = new int[100];

    System.out.println("enter the bucket size");
    size = sc.nextInt();

    System.out.println("enter the number of packets");
    nop = sc.nextInt();

    System.out.println("enter the data rate");
    for(i=0; i<nop; i++)
      datarate[i] = sc.nextInt();

    System.out.println("enter the output rate");
    opr = sc.nextInt();

    for(i=0; i<nop; i++)
    {
      if(datarate[i] > size)
        System.out.println("bucket overflow");
      else
      {
        temp = datarate[i];
        while(temp > opr)
        {
          System.out.println("packet transmission" + opr);
          temp = temp - opr;
        }
        System.out.println("packet transmission" + temp);
      }
    }
  }
}`,
          scaffold: `import java.util.*;

class Leakybucket {
  public static void main(String args[]) {
    // 1. Read bucket size (size), number of packets (nop), datarate[0..nop-1], output rate (opr)
    // 2. For each packet i from 0 to nop-1:
    //    - If datarate[i] > size -> print "bucket overflow"
    //    - Else: temp = datarate[i];
    //            while (temp > opr) { print "packet transmission" + opr; temp = temp - opr; }
    //            print "packet transmission" + temp;
  }
}`,
          blank: ''
        }
      ],
      annotatedSections: [
        {
          title: 'Inputs: Bucket Size, Incoming Packet Rates & Output Rate',
          explanation: 'Reads bucket capacity (size, e.g., 50), number of incoming packets (nop, e.g., 3), each packet’s size into datarate[] (e.g., 35 76 10), and the constant leak/output rate (opr, e.g., 10).'
        },
        {
          title: 'Overflow Check (datarate[i] > size)',
          explanation: 'If an incoming packet exceeds the bucket capacity (like 76 > 50), it cannot enter the bucket and is immediately dropped with "bucket overflow".'
        },
        {
          title: 'Constant-Rate Draining Loop (while temp > opr)',
          explanation: 'For accepted packets (like 35 with opr=10), the loop leaks chunks of size opr repeatedly (10, 10, 10) while subtracting opr from temp.'
        },
        {
          title: 'Final Residual Transmission',
          explanation: 'Once temp <= opr (e.g., remaining 5 from 35, or full 10 for packet 10), one final println transmits the remaining temp bytes.'
        }
      ],
      gotchas: [
        'PDF CLASS NAME MISMATCH: Page 32 declares "class pg12", while page 33 compiles "javac Leakybucket.java" and runs "java Leakybucket". Rename the class to Leakybucket so it runs with java Leakybucket!',
        'PDF prompt has a minor typo "enter the dara rate" (fixed to "data rate" here).',
        'Condition in the while loop is strict "temp > opr" (NOT >=), so when temp == opr (like packet 10 with opr 10), it skips the loop and prints once cleanly without printing a trailing 0!',
        'Remember the PDF sample inputs: size=50, nop=3, datarate="35 76 10", opr=10 -> outputs 10,10,10,5 then "bucket overflow" then 10.'
      ],
      mentalModel: [
        { step: '1. Read 4 inputs', summary: 'size, nop, datarate[0..nop-1], opr.' },
        { step: '2. Overflow branch', summary: 'if (datarate[i] > size) -> "bucket overflow".' },
        { step: '3. Leak loop', summary: 'temp = datarate[i]; while (temp > opr) { print opr; temp -= opr; }.' },
        { step: '4. Flush remainder', summary: 'After while loop, print remaining temp.' }
      ],
      blanksDrill: {
        template: `import java.util.*;
class {{b1}}
{
  public static void main(String args[])
  {
    Scanner sc = new Scanner(System.in);
    int i, {{b2}}, {{b3}}, {{b4}}, temp = 0;
    int[] datarate = new int[100];
    size = sc.nextInt();
    nop = sc.nextInt();
    for(i=0; i < {{b9}}; i++)
      datarate[i] = sc.{{b10}}();
    opr = sc.nextInt();

    for(i=0; i < nop; i++)
    {
      if({{b5}} > {{b6}})
        System.out.println("{{b11}}");
      else
      {
        temp = datarate[i];
        while({{b7}} > {{b8}})
        {
          System.out.println("packet transmission" + {{b12}});
          temp = {{b13}};
        }
        System.out.println("packet transmission" + {{b14}});
      }
    }
  }
}`,
        blanks: [
          { id: 'b1', level: 'guided', answer: 'Leakybucket', accept: ['Leakybucket', 'pg12'], hint: 'Class name matching Leakybucket.java (PDF code wrote pg12)' },
          { id: 'b2', level: 'guided', answer: 'size', hint: 'Variable storing maximum bucket capacity' },
          { id: 'b3', level: 'guided', answer: 'nop', hint: 'Variable storing number of packets' },
          { id: 'b4', level: 'guided', answer: 'opr', hint: 'Variable storing constant output/leak rate' },
          { id: 'b5', level: 'guided', answer: 'datarate[i]', hint: 'Current incoming packet size' },
          { id: 'b6', level: 'guided', answer: 'size', hint: 'Bucket limit compared against incoming packet size' },
          { id: 'b7', level: 'guided', answer: 'temp', hint: 'Remaining unsent portion of the current packet' },
          { id: 'b8', level: 'guided', answer: 'opr', hint: 'Constant output rate threshold in while condition' },
          { id: 'b9', level: 'hard', answer: 'nop', hint: 'Loop upper bound for reading incoming packets' },
          { id: 'b10', level: 'hard', answer: 'nextInt', hint: 'Scanner method reading an integer' },
          { id: 'b11', level: 'hard', answer: 'bucket overflow', hint: 'Message printed when datarate[i] > size' },
          { id: 'b12', level: 'hard', answer: 'opr', hint: 'Amount transmitted in each full leak tick' },
          { id: 'b13', level: 'hard', answer: 'temp - opr', accept: ['temp - opr', 'temp-opr'], hint: 'Remaining packet bytes after leaking opr' },
          { id: 'b14', level: 'hard', answer: 'temp', hint: 'Final residual bytes transmitted after the while loop' }
        ]
      },
      viva: [
        { q: 'What is the purpose of the Leaky Bucket algorithm?', a: 'Traffic shaping and congestion control: it converts bursty, irregular input traffic into a smooth, constant output flow into the network, dropping excess packets on overflow.' },
        { q: 'How does Leaky Bucket differ from Token Bucket?', a: 'Leaky Bucket outputs packets strictly at a fixed constant rate regardless of idle periods. Token Bucket accumulates tokens during idle periods, allowing controlled bursts up to bucket capacity.' },
        { q: 'Why does the loop use while(temp > opr) instead of while(temp >= opr)?', a: 'If temp equals opr (e.g., 10 with opr=10), >= would transmit 10, set temp=0, and then the post-loop statement would wrongly print "packet transmission0". Strict > avoids printing a zero chunk.' },
        { q: 'Is Leaky Bucket an open-loop or closed-loop congestion control mechanism?', a: 'Open-loop (preventive) congestion control, because it shapes traffic at the sender/entry point before congestion occurs, without relying on feedback signals from the network.' },
        { q: 'Trace size=50, packets="35 76 10", opr=10 by hand.', a: '35 <= 50 leaks 10, 10, 10, 5; 76 > 50 prints "bucket overflow"; 10 <= 50 skips while loop and leaks 10.' }
      ]
    }
  ];

  window.CN_CURRICULUM = {
    studyBlocks,
    manualGotchas,
    programs
  };
})();
