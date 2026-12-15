# CN Lab — 1-Day Exam Study & Practice App

A zero-build, 100% vanilla HTML/CSS/JavaScript active-learning web app for all 10 Computer Networks Lab programs (NS2 simulations, Data Link & Routing algorithms, TCP/UDP Socket Programming, RSA Cryptography, and Leaky Bucket Congestion Control).

## Features
- **Dynamic 1-Day Study Plan**: Auto-recalculating schedule across Parts 1–4 + breaks + Final Revision, skipping completed programs and highlighting the active/next program.
- **3-Tab Learning Loop per Program**:
  1. **Read & Output**: Aim, run commands, numbered multi-file code viewer with Copy, numbered breakdown, exam-trap warnings, memory outline, and an interactive live simulator for every program (P1–P10).
  2. **Fill Blanks**: Basic (6–9 blanks) and More blanks (13–20 blanks) modes with Enter-to-next-blank navigation, hints, grading, and reveal.
  3. **Code & Test**: Auto-saved dark editor (`Tab` = 2 spaces, `Ctrl+Enter` to test), Load Full/Hints/Empty starters, LCS line-by-line diff viewer, and automated checks per program.
- **Mock Exam Mode**: Draw randomly from All 10, NS2 (1–3), or Java (4–10) — opens a blank editor, hides solutions & diff, and starts a 30-minute timer.
- **50 Viva Q&A**: 5 high-yield questions per program with filters (`All`, `Remaining`, `P1`–`P10`) and review tracking persisted in `localStorage`.
- **Editorial Light & Charcoal Dark Theme**: Responsive layout with mobile slide-over drawer.

## Deployment
Deploy directly from `index.html` on **GitHub Pages** or **Netlify** — no build step or dependencies required.
