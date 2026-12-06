/* Exam Gaze UI prototype — apple-light preset · S0 log in → examinee (S1–S6) or teacher (S9 editor, S7–S8 reports)
   Modes:  index.html                → interactive prototype
           ?export=1&screen=s5       → single static frame (1440×900) for screenshots
           ?all=1                    → all 8 static frames stacked (print to PDF)
           ?capture=1                → all frames + DOM capture → Figma JSON (base64 in #capout)  */
(() => {
'use strict';
const P = new URLSearchParams(location.search);
const CAPTURE = P.has('capture');
const ALL = P.has('all') || CAPTURE;
const EXPORT = P.has('export') || ALL;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LETTERS = ['A', 'B', 'C', 'D'];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');   // **bold**, newline
const clone = o => JSON.parse(JSON.stringify(o));
const hasNoteOf = q => !!(q.note && (String(q.note.text || '').trim() || String(q.note.title || '').trim()));
const STORE = 'examgaze.quiz.v1', STORE_META = 'examgaze.meta.v1';
const DEFAULT_QUIZ = clone(QUIZ);
const META = { title: REPORT.exam, desc: 'แบบทดสอบการอ่านภาษาอังกฤษ ทำทีละข้อ ไม่จำกัดเวลา · ใช้ทดลองระบบวิเคราะห์พฤติกรรมการอ่าน' };
const DEFAULT_META = clone(META);
/* DEMO ACCOUNTS ONLY — the prototype checks passwords in the browser. A real system must authenticate on the
   server (hashed passwords, HTTPS, server sessions) and never ship credentials in JavaScript. */
const DEMO_USERS = [
  { username: 'teacher', password: 'teach2026', role: 'teacher', name: 'อาจารย์ผู้สอน', initial: 'อ' },
  { username: 'P-07', password: 'exam2026', role: 'examinee', name: 'ผู้เข้าร่วม P-07', code: 'P-07' },
];
const SESSION = 'examgaze.user';
const findUser = u => DEMO_USERS.find(x => x.username.toLowerCase() === String(u || '').trim().toLowerCase());
function loadSaved() {
  try { const s = JSON.parse(localStorage.getItem(STORE)); if (Array.isArray(s) && s.length) QUIZ.splice(0, QUIZ.length, ...s); } catch (e) { /* ignore */ }
  try { const m = JSON.parse(localStorage.getItem(STORE_META)); if (m && typeof m.title === 'string') Object.assign(META, m); } catch (e) { /* ignore */ }
}

/* ------------------------------------------------------------------ icons */
const PATHS = {
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  slash: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.2"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/>',
  alert: '<path d="M12 7v6M12 16.6v.2"/>',
  chevL: '<path d="M15 5l-7 7 7 7"/>', chevR: '<path d="M9 5l7 7-7 7"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  pulse: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.7 3 2.4 3.5 5.2"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
  pause: '<rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/>',
  camoff: '<path d="M3 3l18 18M10 6h3a3 3 0 0 1 3 3v1l5-3v10M16 16v-.5M14 18H6a3 3 0 0 1-3-3V9a3 3 0 0 1 2-2.8"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
  text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  teacher: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="M7 12l3-3 2 2 4-4"/>',
  student: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/>',
  swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.4 4.2-7 8-7s7 2.6 8 7"/>',
  logout: '<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3"/><path d="M14 17l5-5-5-5M19 12H8"/>',
  eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
};
function ic(name, size = 20, sw = 2) {
  if (name === 'dot-blue' || name === 'dot-gray') {
    const c = name === 'dot-blue' ? '#0071E3' : '#AEAEB2';
    return `<svg width="16" height="24" viewBox="0 0 16 24"><circle cx="8" cy="12" r="3.5" fill="${c}"/></svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${PATHS[name] || ''}</svg>`;
}
function hydrate(root = document) {
  $$('[data-ic]', root).forEach(el => { el.innerHTML = ic(el.dataset.ic, +el.dataset.sz || 20, +el.dataset.sw || 2); });
}

/* ------------------------------------------------------------------ shared pieces */
const STEPS = ['ยินยอม', 'ตรวจกล้อง', 'สอบเทียบ', 'ทำข้อสอบ', 'ส่งคำตอบ'];
function stepper(cur) {
  return STEPS.map((s, i) => {
    const n = i + 1, cls = n < cur ? 'done' : n === cur ? 'current' : '';
    const badge = n < cur ? ic('check', 13, 3.2) : n;
    return `<div class="step ${cls}"><span class="n">${badge}</span>${s}</div>`;
  }).join('');
}
const BLOBS = '<i class="blob b1"></i><i class="blob b2"></i><i class="blob b3"></i>';
const BRAND = '<div class="brand"><span class="logo">' + ic('eye', 20) + '</span>ระบบวิเคราะห์การอ่านข้อสอบ</div>';

/* ------------------------------------------------------------------ state */
const state = { screen: 's0', user: null, q: 1, answers: {}, consent: [false, false], aoi: false, item: 3, timers: [],
  draft: null, meta: null, eq: 1, dirty: false, adv: false };   // adv = key-area panel open   // draft = teacher's unsaved copy of QUIZ, eq = question open in the editor
function clearTimers() { state.timers.forEach(clearTimeout); state.timers = []; }

/* ------------------------------------------------------------------ S1 consent */
function syncConsent() {
  $$('#s1 .check').forEach((b, i) => b.classList.toggle('on', state.consent[i]));
  const ok = state.consent.every(Boolean), go = $('#consentGo');
  go.disabled = !ok; go.classList.toggle('is-disabled', !ok);
}

/* ------------------------------------------------------------------ S2 camera */
function resetCamera() {
  const ck = $('#ckDist');
  ck.className = 'ck warn';
  ck.innerHTML = `<span class="ic">${ic('alert', 16, 2.6)}</span><div><div>ระยะห่างจากจอ</div><div class="hint">ขยับเข้าใกล้จออีกเล็กน้อย</div></div><span class="state">ปรับ</span>`;
  const b = $('#calGo'); b.disabled = true; b.classList.add('is-disabled'); b.textContent = 'รอให้ผ่านครบทุกข้อ';
}
function passCamera() {
  const ck = $('#ckDist');
  ck.className = 'ck ok';
  ck.innerHTML = `<span class="ic">${ic('check', 16, 2.6)}</span>ระยะห่างจากจอ<span class="state">ผ่าน</span>`;
  const b = $('#calGo'); b.disabled = false; b.classList.remove('is-disabled'); b.textContent = 'เริ่มสอบเทียบ';
}

/* ------------------------------------------------------------------ S3 calibration */
const CAL_PTS = [[96, 150], [720, 150], [1344, 150], [96, 460], [720, 460], [1344, 460], [96, 770], [720, 770], [1344, 770]];
let calIdx = 4, calPaused = false;
function drawCal(idx, pulse) {
  $('#calDots').innerHTML = CAL_PTS.map(([x, y], i) =>
    `<div class="cdot ${i < idx ? 'done' : i === idx ? 'cur' + (pulse ? ' pulse' : '') : ''}" style="left:${x}px;top:${y}px">${i === idx ? '<i style="position:absolute;left:10px;top:10px;width:10px;height:10px;border-radius:50%;background:#fff"></i>' : ''}</div>`).join('');
  const shown = Math.min(idx + 1, 9);
  $('#calLabel').textContent = `จุดที่ ${shown} จาก 9`;
  $('#calBar').style.width = (Math.min(idx, 9) / 9 * 100).toFixed(1) + '%';
}
function runCal() {
  clearTimers();
  if (calPaused) return;
  drawCal(calIdx, true);
  state.timers.push(setTimeout(() => {
    calIdx++;
    if (calIdx >= 9) { drawCal(9, false); toast(ic('check', 18, 3), 'สอบเทียบครบ 9 จุดแล้ว'); state.timers.push(setTimeout(() => go('s4'), 700)); }
    else runCal();
  }, 1250));
}
function pauseCal(on) {
  calPaused = on; $('#calPause').classList.toggle('on', on);
  if (on) clearTimers(); else runCal();
}

/* ------------------------------------------------------------------ S5 quiz */
function chartHTML(c) {
  if (c.type === 'v') {
    const grid = c.ticks.map(t => `<div class="gl" style="bottom:${t / c.max * 100}%"><span>${t.toLocaleString('en-US')}</span></div>`).join('');
    const bars = c.data.map(([l, v]) => `<div class="bcol"><div class="bar" style="height:${v / c.max * 100}%"></div></div>`).join('');
    const xl = c.data.map(([l]) => `<span>${l}</span>`).join('');
    return `<div class="vchart"><div class="plotarea">${grid}<div class="bars">${bars}</div></div><div class="xlabels">${xl}</div></div>`;
  }
  return `<div class="hchart">${c.data.map(([l, v]) => `<div class="hrow"><span class="hl">${l}</span><div class="htrack"><div class="hbar" style="width:${v / c.max * 100}%"></div></div><span class="hv num">${v}</span></div>`).join('')}</div>`;
}
function renderQuiz(qn, answers, root = $('#s5'), list = QUIZ, preview = false) {
  const q = list[qn - 1];
  const aoi = (k, label) => `<div class="aoi${q.keyAoi && q.keyAoi[k] === false ? ' off' : ''}"><span>${label}</span></div>`;
  const hasFig = !!(q.image || q.chart), hasNote = hasNoteOf(q);
  const nav = list.map(x => `<button class="qn ${x.id === qn ? 'current' : answers[x.id] ? 'answered' : ''}" data-q="${x.id}" aria-label="ข้อ ${x.id}">${x.id}</button>`).join('');
  const fig = q.image
    ? `<div class="figure glass" data-name="Image">${aoi('fig', 'FIGURE')}<div class="imgbox"><img src="${q.image.src}" alt="${esc(q.image.name)}"></div></div>`
    : q.chart ? `<div class="figure glass" data-name="Figure">${aoi('fig', 'FIGURE')}<div class="ft">${esc(q.chart.title)}</div>${chartHTML(q.chart)}</div>` : '';
  const note = hasNote ? `<div class="info glass" data-name="Text">${aoi('note', 'TEXT')}<div class="passage">${q.note.title ? `<span class="ptitle">${esc(q.note.title)}</span>` : ''}${fmt(q.note.text)}</div></div>` : '';
  const choices = q.choices.map((c, i) => {
    const L = LETTERS[i], sel = answers[qn] === L;
    return `<button class="choice glass ${sel ? 'sel' : ''}" data-choice="${L}"><span class="letter">${L}</span>${esc(c)}<span class="chk">${ic('check', 22, 2.6)}</span></button>`;
  }).join('');
  const last = qn === list.length;
  root.innerHTML = `${BLOBS}
  <header class="qbar glass" data-name="Quiz bar">
    <div class="row"><span class="qcount">ข้อ ${qn} จาก ${list.length}</span><div class="qnav">${nav}</div></div>
    <div class="row gap12"><span class="chip ok"><span class="dot"></span>กล้องทำงาน</span>
      <button class="btn secondary sm" data-action="pause">${ic('pause', 16)}พักการเก็บข้อมูล</button></div>
  </header>
  <main class="qmain">
    <div class="qleft">
      <div class="stem glass" data-name="Stem" style="${hasFig || hasNote ? '' : 'flex:1'}">${aoi('stem', 'STEM')}
        <div class="tag">คำถาม</div><p>${fmt(q.stem) || '<span style="color:#A1A1A6">ยังไม่มีโจทย์</span>'}</p></div>
      ${fig}${note}
    </div>
    <div class="qright" data-name="Choices">${aoi('choices', 'CHOICES')}${choices}</div>
  </main>
  <footer class="qfoot glass" data-name="Navigation bar">
    <button class="btn secondary" data-action="prev" ${qn === 1 ? 'disabled' : ''}>${ic('chevL', 18, 2.4)}ย้อนกลับ</button>
    <span class="hint">เปลี่ยนคำตอบได้จนกว่าจะส่งแบบทดสอบ</span>
    <button class="btn primary" data-action="next">${last ? 'ตรวจทานคำตอบ' : 'ข้อถัดไป'}${ic('chevR', 18, 2.4)}</button>
  </footer>
  ${preview ? '' : `<div class="overlay" id="pauseOverlay"><div class="modal">
    <div class="bigicon" style="background:rgba(255,159,10,.15);color:#B25000">${ic('pause', 30)}</div>
    <div class="h2">พักการเก็บข้อมูลอยู่</div>
    <p class="lead" style="margin-top:10px">ช่วงพักจะไม่ถูกนำไปวิเคราะห์ เมื่อพร้อมแล้วกดทำต่อเพื่อกลับไปที่ข้อ ${qn}</p>
    <button class="btn primary" style="margin-top:28px" data-close>ทำข้อสอบต่อ</button></div></div>`}`;
  root.classList.toggle('show-aoi', preview || state.aoi);
}

/* ------------------------------------------------------------------ S6 review */
function arc(f, cx = 66, cy = 66, r = 56) {
  if (f >= 1) return `M${cx} ${cy - r}A${r} ${r} 0 1 1 ${cx - .01} ${cy - r}`;
  const a = f * 2 * Math.PI, x = cx + r * Math.sin(a), y = cy - r * Math.cos(a);
  return `M${cx} ${cy - r}A${r} ${r} 0 ${f > .5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
}
function renderReview(answers, root = $('#s6')) {
  const done = QUIZ.filter(q => answers[q.id]).length, miss = QUIZ.length - done;
  const rows = QUIZ.map(q => {
    const a = answers[q.id];
    return a
      ? `<button class="rv" data-q="${q.id}"><span class="q">ข้อ ${q.id}</span><span class="a">ตอบแล้ว <span class="lt">${a}</span> <b>${q.choices[LETTERS.indexOf(a)]}</b></span><span class="link row gap8">แก้ไข${ic('chevR', 16, 2.4)}</span></button>`
      : `<button class="rv miss" data-q="${q.id}"><span class="q">ข้อ ${q.id}</span><span class="a row gap8">${ic('alert', 16, 2.8)}ยังไม่ได้ตอบ</span><span class="link row gap8">ไปที่ข้อ ${q.id}${ic('arrowR', 16, 2.4)}</span></button>`;
  }).join('');
  root.innerHTML = `${BLOBS}
  <header class="topbar glass" data-name="Top bar">${BRAND}<div class="topbar-right"><span class="chip ok"><span class="dot"></span>กล้องทำงาน</span></div></header>
  <nav class="stepper">${stepper(5)}</nav>
  <main class="content">
    <div class="card glass grow col" data-name="Review card">
      <div class="eyebrow">ขั้นที่ 5 จาก 5</div>
      <h2 class="h2">ตรวจทานก่อนส่ง</h2>
      <p class="small" style="margin-top:6px;margin-bottom:24px">กดที่ข้อเพื่อกลับไปแก้ไขคำตอบ</p>
      ${rows}
    </div>
    <div class="card glass col" style="width:440px" data-name="Submit card">
      <div class="h3">ส่งแบบทดสอบ</div>
      <div class="row gap24" style="margin-top:20px">
        <div class="ring"><svg width="132" height="132" viewBox="0 0 132 132"><circle cx="66" cy="66" r="56" fill="none" stroke="rgba(118,118,128,.16)" stroke-width="12"/><path d="${arc(done / QUIZ.length)}" fill="none" stroke="#0071E3" stroke-width="12" stroke-linecap="round"/></svg>
          <div class="lbl"><div><div style="font-size:30px;font-weight:600;letter-spacing:-.02em">${done}/${QUIZ.length}</div><div class="tiny">ข้อ</div></div></div></div>
        <div class="col gap8"><div style="font-size:20px;font-weight:600">ตอบแล้ว ${done} จาก ${QUIZ.length} ข้อ</div>
          ${miss ? `<span class="badge warn" style="align-self:flex-start">${ic('alert', 14, 3)}ยังไม่ได้ตอบ ${miss} ข้อ</span>` : `<span class="badge ok" style="align-self:flex-start">${ic('check', 14, 3)}ตอบครบทุกข้อ</span>`}</div>
      </div>
      <div class="notice" style="margin-top:28px"><span style="color:#0071E3;margin-top:1px">${ic('lock', 20)}</span><div>หลังส่ง ระบบจะ<b>ปิดกล้องทันที</b> และใช้ข้อมูลการมองของคุณเป็นผลรวมระดับรายข้อเท่านั้น ผู้สอนจะไม่เห็นชื่อของคุณ</div></div>
      <div class="spacer"></div>
      <button class="btn primary block" data-action="submit">${ic('send', 18, 2.2)}ส่งแบบทดสอบ</button>
      <button class="btn secondary block" style="margin-top:12px" data-action="back-quiz">กลับไปทำต่อ</button>
    </div>
  </main>
  <div class="overlay" id="doneOverlay"><div class="modal">
    <div class="bigicon" style="background:rgba(52,199,89,.14);color:#248A3D">${ic('check', 36, 3)}</div>
    <div class="h2">ส่งแบบทดสอบแล้ว</div>
    <p class="lead" style="margin-top:10px">ระบบปิดกล้องเรียบร้อย ขอบคุณที่เข้าร่วมการทดลอง</p>
    <div class="chip" style="margin-top:18px">${ic('camoff', 16)}กล้องปิดแล้ว</div>
    <div class="row gap12" style="justify-content:center;margin-top:28px"><button class="btn secondary" data-close>ปิด</button><button class="btn primary" data-action="logout">ออกจากระบบ</button></div>
  </div></div>`;
}

/* ------------------------------------------------------------------ teacher shell */
const tu = () => (state.user && state.user.role === 'teacher' ? state.user : DEMO_USERS[0]);
function teacherShell(active, body) {
  const item = ([k, i, t]) => `<button class="nav ${k === active ? 'on' : ''}" ${/^s\d$/.test(k) ? `data-go="${k}"` : `data-action="${k}"`}>${ic(i, 18)}${t}</button>`;
  return `${BLOBS}
  <header class="topbar glass" data-name="Top bar">${BRAND}<div class="topbar-right"><span class="chip">${ic('teacher', 16)}${esc(tu().name)}</span><span class="avatar">${tu().initial}</span></div></header>
  <aside class="side glass col" data-name="Sidebar">
    <div class="sec">แบบทดสอบ</div>
    <div class="exam">${esc(META.title)}<div class="tiny">${QUIZ.length} ข้อ · ผู้เข้าร่วม ${REPORT.n} คน</div></div>
    <div class="sec">ออกแบบ</div>
    <div class="col" style="gap:4px">${item(['s9', 'edit', 'ออกแบบข้อสอบ'])}</div>
    <div class="sec">รายงาน</div>
    <div class="col" style="gap:4px">${[['s7', 'grid', 'ภาพรวมรายข้อ'], ['s8', 'doc', 'รายละเอียดรายข้อ'], ['quality', 'pulse', 'คุณภาพข้อมูล'], ['csv', 'download', 'ส่งออกข้อมูล (CSV)']].map(item).join('')}</div>
    <div class="spacer"></div>
    <button class="nav" data-action="logout">${ic('logout', 18)}ออกจากระบบ</button>
    <div class="tiny row gap8" style="padding:8px 12px 0;align-items:flex-start"><span style="margin-top:2px">${ic('shield', 15)}</span>แสดงเฉพาะผลรวมของกลุ่ม ไม่แสดงชื่อผู้สอบ</div>
  </aside>
  <main class="tmain">${body}</main>`;
}

/* ------------------------------------------------------------------ S9 exam editor (teacher) — form style, like Google / Microsoft Forms
   One centred column: title card → question cards (only the selected one is expanded for editing) → "เพิ่มคำถาม".
   A floating toolbar on the right adds a question / image / text to the selected question. */
const AOI_LABEL = { stem: 'โจทย์', fig: 'รูปประกอบ', note: 'ข้อความประกอบ', choices: 'ตัวเลือก' };
const aoiKeys = q => ['stem', ...(q.image || q.chart ? ['fig'] : []), ...(hasNoteOf(q) ? ['note'] : []), 'choices'];
const curQ = () => state.draft[state.eq - 1];
const markDirty = () => { state.dirty = true; };
const renumber = () => state.draft.forEach((q, i) => { q.id = i + 1; });
const plain = s => String(s || '').replace(/\*\*/g, '').replace(/\s*\n\s*/g, ' ').trim();
function autoGrow(t) { if (!t || !t.offsetParent) return; t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }
function updateSaveState() {
  const s = $('#saveState'); if (!s) return;
  s.innerHTML = state.dirty ? '<span class="chip warn"><span class="dot"></span>ยังไม่บันทึก</span>' : '<span class="chip ok"><span class="dot"></span>บันทึกแล้ว</span>';
}
function revealActive(smooth) {
  const cv = $('#fcanvas'), a = $('#activeQ'); if (!cv || !a) return;
  const top = a.offsetTop - 12, bottom = a.offsetTop + a.offsetHeight + 12;
  let target = null;
  if (top < cv.scrollTop) target = top;
  else if (bottom > cv.scrollTop + cv.clientHeight) target = Math.min(top, bottom - cv.clientHeight);
  if (target !== null) cv.scrollTo({ top: Math.max(0, target), behavior: smooth ? 'smooth' : 'auto' });
}

function qMini(x) {
  const incomplete = !x.stem.trim() || x.choices.some(c => !c.trim());
  const bits = [x.topic ? esc(x.topic) : '',
    (x.image || x.chart) ? `<span class="m">${ic('image', 13)}รูป</span>` : '',
    hasNoteOf(x) ? `<span class="m">${ic('text', 13)}ข้อความประกอบ</span>` : '',
    incomplete ? `<span class="m" style="color:#B25000">${ic('alert', 13, 2.8)}ยังกรอกไม่ครบ</span>` : `<span class="m">${ic('check', 13, 2.8)}เฉลย ${x.key}</span>`].filter(Boolean);
  return `<div class="fcard glass qmini" data-eq="${x.id}" role="button" tabindex="0" data-name="ข้อ ${x.id} (ย่อ)">
    <span class="qno">${x.id}</span>
    <div class="grow" style="min-width:0"><div class="qs ell">${esc(plain(x.stem)) || '<span style="color:#A1A1A6">ยังไม่มีโจทย์</span>'}</div>
      <div class="meta">${bits.join('<span class="dotsep">·</span>')}</div></div>
    <span class="editico">${ic('edit', 18)}</span></div>`;
}

function qActive(q) {
  const n = q.note;
  const x = (act, label) => `<button class="att-x" data-action="${act}" title="${label}" aria-label="${label}">${ic('x', 16, 2.2)}</button>`;
  const img = q.image
    ? `<div class="att att-img" data-name="รูปประกอบ"><div class="att-head">${ic('image', 15)}<span class="grow ell">รูปประกอบ · ${esc(q.image.name)}</span><span class="tiny">${q.image.w} × ${q.image.h} px</span>
        <button class="ibtn" data-action="pick-img">เปลี่ยนรูป</button>${x('remove-img', 'ลบรูป')}</div>
      <div class="imgwrap"><img src="${q.image.src}" alt="${esc(q.image.name)}"></div></div>`
    : q.chart ? `<div class="att att-img" data-name="รูปประกอบ"><div class="att-head">${ic('image', 15)}<span class="grow">รูปประกอบ · กราฟตัวอย่างจากระบบ</span>
        <button class="ibtn" data-action="pick-img">นำเข้ารูปแทน</button>${x('remove-img', 'ลบรูป')}</div>
      <div class="chartbox"><div class="ft" style="font-size:15px;font-weight:600">${esc(q.chart.title)}</div>${chartHTML(q.chart)}</div></div>` : '';
  const txt = n ? `<div class="att att-text" data-name="ข้อความประกอบ"><div class="att-head">${ic('text', 15)}<span class="grow">ข้อความประกอบ / คำอธิบายเพิ่มเติม</span>${x('remove-note', 'ลบข้อความประกอบ')}</div>
      <div class="body"><input class="input line" data-f="noteTitle" value="${esc(n.title)}" placeholder="หัวข้อข้อความ เช่น LIBRARY NOTICE (ไม่บังคับ)">
        <textarea class="input line ta" rows="2" data-f="noteText" placeholder="ข้อความที่ผู้สอบต้องอ่าน คำอธิบายสัญลักษณ์ หรือหมายเหตุของรูป">${esc(n.text)}</textarea></div></div>` : '';
  const needImg = !q.image && !q.chart, needTxt = !n;
  const add = needImg || needTxt ? `<div class="addrow">
      ${needImg ? `<button class="addbtn" data-action="pick-img">${ic('image', 16)}เพิ่มรูปประกอบ</button>` : ''}
      ${needTxt ? `<button class="addbtn" data-action="add-note">${ic('text', 16)}เพิ่มข้อความประกอบ</button>` : ''}
      ${needImg ? '<span class="tiny">หรือลากไฟล์รูปมาวางในการ์ดนี้</span>' : ''}</div>` : '';
  const opts = q.choices.map((c, i) => {
    const L = LETTERS[i], on = q.key === L;
    return `<div class="opt-row ${on ? 'on' : ''}"><button class="radio" data-key="${L}" title="ตั้ง ${L} เป็นเฉลย" aria-label="ตั้ง ${L} เป็นเฉลย"><i></i></button><span class="optl">${L}</span>
      <input class="input optin" data-f="choice" data-i="${i}" value="${esc(c)}" placeholder="ตัวเลือก ${L}">${on ? `<span class="keytag">${ic('check', 12, 3)}เฉลย</span>` : ''}</div>`;
  }).join('');
  const panel = state.adv ? `<div class="aoipanel" data-name="ส่วนสำคัญ"><div class="h3" style="font-size:15px">ส่วนสำคัญที่ใช้วัดความครอบคลุม</div>
      <div class="tiny">ระบบตรวจว่าผู้สอบมองส่วนที่เลือกครบหรือไม่ · ส่วนที่ไม่เลือกยังบันทึกเวลามองตามปกติ</div>
      <div class="kchips">${aoiKeys(q).map(k => { const on = !(q.keyAoi && q.keyAoi[k] === false);
        return `<button class="kchip ${on ? 'on' : ''}" data-kaoi="${k}" aria-pressed="${on}">${on ? ic('check', 13, 3) : ''}${AOI_LABEL[k]}</button>`; }).join('')}</div></div>` : '';
  return `<div class="fcard glass active" id="activeQ" data-drop data-name="ข้อ ${q.id} (กำลังแก้ไข)"><div class="lbar"></div>
    <div class="qhead"><span class="qno">${q.id}</span>
      <input class="input line topic" data-f="topic" value="${esc(q.topic)}" placeholder="หัวข้อของข้อ เช่น การอ่านกราฟ (ไม่บังคับ)">
      <span class="chip">${ic('check', 14, 2.6)}ปรนัย 4 ตัวเลือก</span></div>
    <textarea class="input line ta big" rows="2" data-f="stem" placeholder="พิมพ์คำถาม">${esc(q.stem)}</textarea>
    <div class="tiny" style="margin-top:6px">ทำตัวหนาด้วย **ข้อความ** · กด Enter เพื่อขึ้นบรรทัดใหม่</div>
    ${img}${txt}${add}
    <div class="opts">${opts}</div>
    ${panel}
    <div class="qfootbar"><span class="tiny grow">กดวงกลมหน้าตัวเลือกเพื่อกำหนดเฉลย</span>
      <button class="ibtn ${state.adv ? 'on' : ''}" data-action="aoi-panel">${ic('eye', 16)}ส่วนสำคัญ</button><span class="vsep"></span>
      <button class="ibtn" data-action="dup-q">${ic('copy', 16)}ทำสำเนา</button>
      <button class="ibtn" data-action="del-q" ${state.draft.length < 2 ? 'disabled' : ''}>${ic('trash', 16)}ลบ</button></div>
  </div>`;
}

function renderEditor(opts = {}) {
  if (!state.draft) state.draft = clone(QUIZ);
  if (!state.meta) state.meta = clone(META);
  const D = state.draft, M = state.meta;
  state.eq = Math.max(1, Math.min(state.eq, D.length));
  const old = $('#fcanvas'), keep = old ? old.scrollTop : 0;
  const imgs = D.filter(x => x.image || x.chart).length;
  $('#s9').innerHTML = teacherShell('s9', `
    <div class="fbar">
      <div class="row gap12"><span class="h2" style="font-size:24px">ออกแบบข้อสอบ</span><span id="saveState"></span></div>
      <div class="row gap12"><button class="btn secondary sm" data-action="try-q">${ic('eye', 16)}ดูตัวอย่าง</button>
        <button class="btn primary sm" data-action="save">${ic('check', 16, 2.6)}บันทึก</button></div>
    </div>
    <div class="fcanvas" id="fcanvas">
      <div class="fcol">
        <div class="fcard glass title" data-name="ชื่อและคำอธิบายแบบทดสอบ"><div class="accent"></div>
          <input class="input line title-in" data-f="title" value="${esc(M.title)}" placeholder="ชื่อแบบทดสอบ">
          <textarea class="input line ta" rows="1" data-f="desc" placeholder="คำอธิบายแบบทดสอบ (ไม่บังคับ)" style="margin-top:10px">${esc(M.desc)}</textarea>
          <div class="meta-row"><span class="m">${ic('doc', 14)}${D.length} ข้อ</span><span class="m">${ic('image', 14)}มีรูป ${imgs} ข้อ</span><span class="m">${ic('check', 14, 2.6)}ปรนัย 4 ตัวเลือก</span></div>
        </div>
        ${D.map(x => x.id === state.eq ? qActive(x) : qMini(x)).join('')}
        <button class="addq" data-action="add-q">${ic('plus', 18, 2.4)}เพิ่มคำถาม</button>
        <button class="restore" data-action="restore">คืนค่าข้อสอบตัวอย่าง</button>
      </div>
      <div class="ftools glass" data-name="แถบเครื่องมือ">
        <button class="tool" data-action="add-q" title="เพิ่มคำถามใหม่">${ic('plus', 20, 2.2)}เพิ่มข้อ</button>
        <button class="tool" data-action="pick-img" title="เพิ่มรูปในข้อที่เลือก">${ic('image', 20)}รูป</button>
        <button class="tool" data-action="add-note" title="เพิ่มข้อความประกอบในข้อที่เลือก" ${curQ().note ? 'disabled' : ''}>${ic('text', 20)}ข้อความ</button>
        <button class="tool" data-action="dup-q" title="ทำสำเนาข้อที่เลือก">${ic('copy', 20)}สำเนา</button>
      </div>
    </div>`);
  $('#fcanvas').scrollTop = keep;
  $$('#s9 textarea.ta').forEach(autoGrow);
  if (opts.reveal) revealActive(!EXPORT);
  updateSaveState();
}

function saveDraft() {
  const D = state.draft;
  const bad = D.find(q => !q.stem.trim() || q.choices.some(c => !c.trim()));
  if (bad) {
    state.eq = bad.id; renderEditor({ reveal: true });
    if (!bad.stem.trim()) $('#s9 [data-f="stem"]').classList.add('invalid');
    bad.choices.forEach((c, i) => { if (!c.trim()) $(`#s9 [data-f="choice"][data-i="${i}"]`).closest('.opt-row').classList.add('invalid'); });
    toast(ic('alert', 18, 2.6), `ข้อ ${bad.id}: กรอกโจทย์และตัวเลือกให้ครบก่อนบันทึก`);
    return false;
  }
  QUIZ.splice(0, QUIZ.length, ...clone(D));
  if (!state.meta.title.trim()) state.meta.title = 'แบบทดสอบไม่มีชื่อ';
  Object.assign(META, clone(state.meta));
  Object.keys(state.answers).forEach(k => { if (+k > QUIZ.length) delete state.answers[k]; });
  state.dirty = false;
  let stored = true;
  try { localStorage.setItem(STORE_META, JSON.stringify(META)); localStorage.setItem(STORE, JSON.stringify(QUIZ)); } catch (e) { stored = false; }
  renderEditor();
  toast(ic('check', 18, 3), stored ? 'บันทึกข้อสอบแล้ว' : 'บันทึกแล้ว แต่รูปใหญ่เกินกว่าจะเก็บไว้หลังปิดหน้า');
  return true;
}

function importImage(file) {
  if (!file || !/^image\//.test(file.type)) { toast(ic('alert', 18, 2.6), 'รองรับเฉพาะไฟล์รูปภาพ'); return; }
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => {
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
    const draw = opaque => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      if (opaque) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); } g.drawImage(im, 0, 0, w, h); return c; };
    const keepAlpha = /png|gif|svg|webp/.test(file.type);
    let src = keepAlpha ? draw(false).toDataURL('image/png') : draw(true).toDataURL('image/jpeg', .88);
    if (src.length > 1.5e6) src = draw(true).toDataURL('image/jpeg', .85);      // big PNGs → JPEG
    URL.revokeObjectURL(url);
    const q = curQ(); q.image = { src, name: file.name, w, h };
    markDirty(); renderEditor();
    toast(ic('image', 18), `นำเข้ารูป ${file.name} แล้ว`);
  };
  im.onerror = () => { URL.revokeObjectURL(url); toast(ic('alert', 18, 2.6), 'เปิดไฟล์รูปนี้ไม่ได้'); };
  im.src = url;
}

const DISCLAIMER = `<div class="disclaimer">${ic('info', 16)}ตัวเลขเป็นผลรวมของกลุ่ม ไม่แสดงชื่อผู้สอบ · เป็นหลักฐานประกอบการพิจารณา ไม่ใช่การตัดสินความเข้าใจหรือความตั้งใจของผู้สอบ · ข้อมูลจำลอง</div>`;

/* ------------------------------------------------------------------ S7 overview */
function renderOverview(root = $('#s7')) {
  const R = REPORT, review = R.items.filter(i => i.flag === 'review').length, insuf = R.items.filter(i => i.flag === 'insufficient').length;
  const rows = R.items.map(it => {
    const pc = Math.round(it.correct / R.n * 100);
    const cover = it.cover ? `<div><span class="num">${Math.round(it.cover[0] / it.cover[1] * 100)}%</span> <span class="sub">(${it.cover[0]}/${it.cover[1]})</span><div class="mbar"><i style="width:${it.cover[0] / it.cover[1] * 100}%"></i></div></div>` : '<span class="sub">— ไม่แสดง</span>';
    const usable = it.flag === 'insufficient'
      ? `<span class="badge warn">${ic('alert', 13, 3)}${it.usable}/${R.n} ไม่เพียงพอ</span>`
      : `<span class="badge gray num"><span class="dot" style="background:#34C759"></span>${it.usable}/${R.n} คน</span>`;
    const obs = it.flag === 'review' ? `<div class="obs"><span class="badge warn" style="flex:none">${ic('flag', 13, 2.6)}ควรทบทวน</span>${it.obs}</div>`
      : it.flag === 'insufficient' ? `<div class="obs" style="color:#6E6E73">${it.obs}</div>` : '<span class="sub">—</span>';
    return `<div class="tr td ${it.id === 3 ? 'hl' : ''}" data-item="${it.id}">
      <span class="qq">ข้อ ${it.id}</span>
      <div><span class="num">${pc}%</span> <span class="sub">(${it.correct}/${R.n})</span><div class="mbar gray"><i style="width:${pc}%"></i></div></div>
      <span class="num">${it.time} วินาที</span>
      ${cover}${usable}${obs}
      <span style="color:#AEAEB2">${ic('chevR', 18, 2.4)}</span></div>`;
  }).join('');
  root.innerHTML = teacherShell('s7', `
    <div class="row" style="justify-content:space-between;align-items:flex-end">
      <div><h1 class="h1" style="font-size:34px">ภาพรวมรายข้อ</h1><div class="small" style="margin-top:4px">${R.exam} · ผู้เข้าร่วม ${R.n} คน · ข้อมูลจำลองเพื่อแสดงหน้าจอ</div></div>
      <button class="btn secondary sm" data-action="csv">${ic('download', 16)}ส่งออก CSV</button>
    </div>
    <div class="row gap16" style="margin-top:20px">
      <div class="stat glass"><span class="ticon amber" style="width:44px;height:44px;border-radius:13px">${ic('flag', 22)}</span><span class="v num">${review}</span><span class="l">ข้อที่ควรทบทวน</span></div>
      <div class="stat glass"><span class="ticon gray" style="width:44px;height:44px;border-radius:13px">${ic('pulse', 22)}</span><span class="v num">${insuf}</span><span class="l">ข้อที่ข้อมูลการมอง<br>ไม่เพียงพอ</span></div>
      <div class="stat glass"><span class="ticon blue" style="width:44px;height:44px;border-radius:13px">${ic('users', 22)}</span><span class="v num">${R.n}</span><span class="l">ผู้เข้าร่วมทั้งหมด</span></div>
    </div>
    <div class="tbl glass" data-name="Item table">
      <div class="tr th"><span>ข้อ</span><span>ตอบถูก</span><span>เวลาเฉลี่ย</span><span>มองส่วนสำคัญครบ</span><span>ข้อมูลการมองที่ใช้ได้</span><span>ข้อสังเกต</span><span></span></div>
      ${rows}
    </div>
    ${DISCLAIMER}`);
}

/* ------------------------------------------------------------------ S8 detail */
const AOI_NAME = { stem: 'โจทย์', fig: 'ภาพ/ข้อความ', choices: 'ตัวเลือก' };
function renderDetail(id, root = $('#s8')) {
  const R = REPORT, it = R.items.find(i => i.id === id), q = { ...DEFAULT_QUIZ[id - 1], topic: (QUIZ[id - 1] || DEFAULT_QUIZ[id - 1]).topic };
  const seg = R.items.map(i => `<button class="${i.id === id ? 'on' : ''}" data-item="${i.id}">ข้อ ${i.id}</button>`).join('');
  const legend = `<div class="legend"><span><i style="width:10px;height:10px;border-radius:3px;background:#0071E3;display:inline-block"></i>ตอบถูก</span><span><i style="width:10px;height:10px;border-radius:3px;background:#FF9F0A;display:inline-block"></i>ตอบผิด</span></div>`;
  const sub = it.split ? `ตอบถูก ${it.correct} จาก ${R.n} คน · ข้อมูลการมองใช้ได้ ${it.usable} คน (ตอบถูก ${it.split[0]} · ตอบผิด ${it.split[1]}) · ข้อมูลจำลอง`
    : `ตอบถูก ${it.correct} จาก ${R.n} คน · ข้อมูลการมองใช้ได้ ${it.usable} คน · ข้อมูลจำลอง`;

  const total = Object.values(it.answers).reduce((a, b) => a + b, 0), amax = Math.max(...Object.values(it.answers));
  const answers = `<div class="dcard glass" data-name="Answers"><div class="h3">คำตอบที่เลือก</div><div class="tiny">จำนวนผู้สอบ (ทั้งหมด ${total} คน)</div><div style="margin-top:12px">
    ${LETTERS.map(L => `<div class="arow ${L === q.key ? 'key' : ''}"><span class="row gap8" style="font-weight:600">${L}${L === q.key ? '<span class="badge blue" style="height:22px;padding:0 8px;font-size:12px">เฉลย</span>' : ''}</span><div class="track"><i style="width:${it.answers[L] / amax * 100}%"></i></div><span class="v num">${it.answers[L]}</span></div>`).join('')}</div></div>`;
  const ex = it.excluded, exN = ex.face + ex.head;
  const quality = `<div class="dcard glass" data-name="Data quality"><div class="h3">คุณภาพข้อมูล</div>
    <div class="row" style="align-items:baseline;gap:8px;margin-top:10px"><span style="font-size:32px;font-weight:600;letter-spacing:-.02em" class="num">${it.usable}/${R.n}</span><span class="small">คนที่ข้อมูลใช้ได้</span></div>
    <div class="progress" style="width:100%;margin-top:10px"><i style="width:${it.usable / R.n * 100}%;background:${it.flag === 'insufficient' ? '#FF9F0A' : '#34C759'}"></i></div>
    <div class="small" style="margin-top:12px">ไม่นำมาวิเคราะห์ ${exN} คน: ไม่พบใบหน้า ${ex.face} · ศีรษะขยับมาก ${ex.head}</div></div>`;

  let body;
  if (it.flag === 'insufficient') {
    body = `<div class="dgrid">
      <div class="col gap16">${quality}<div class="dcard glass" style="flex:1"><div class="empty"><div><span class="ticon amber" style="width:56px;height:56px;border-radius:16px;margin:0 auto 14px">${ic('pulse', 28)}</span><div class="h3" style="color:#1D1D1F">ข้อมูลการมองไม่เพียงพอ</div>ข้อมูลที่ใช้ได้ต่ำกว่าเกณฑ์ ระบบจึง<b>ไม่แสดงตัวชี้วัดการมอง</b>ของข้อนี้ เพื่อไม่ให้นำไปสรุปผิด</div></div></div></div>
      <div class="col gap16"><div class="dcard glass" style="flex:1"><div class="empty"><div>${ic('eye', 30)}<div style="margin-top:10px">เวลามองต่อพื้นที่ · ลำดับการมอง · การมองซ้ำ<br><b>ไม่แสดง</b> สำหรับข้อนี้</div></div></div></div></div>
      <div class="col gap16">${answers}<div class="dcard glass" style="flex:1"><div class="h3">เวลาตอบเฉลี่ย</div><div class="row" style="align-items:baseline;gap:8px;margin-top:10px"><span style="font-size:32px;font-weight:600" class="num">${it.time}</span><span class="small">วินาที</span></div><div class="small" style="margin-top:8px">คำตอบและเวลายังแสดงได้ เพราะไม่ขึ้นกับการติดตามสายตา</div></div></div>
    </div>`;
  } else {
    const hasFig = 'fig' in it.aoi;
    const zone = (k, st) => { const p = it.aoi[k], low = p < 80; return `<div class="az" style="${st};background:${low ? 'rgba(255,159,10,.16)' : `rgba(0,113,227,${(.06 + .16 * p / 100).toFixed(3)})`};border:1px solid ${low ? 'rgba(255,159,10,.45)' : 'rgba(0,113,227,.22)'}"><span style="color:${low ? '#B25000' : '#0B4F9C'}">${k === 'fig' ? it.figLabel : AOI_NAME[k]}</span><span class="pct num" style="color:${low ? '#B25000' : '#1D1D1F'}">${p}%</span></div>`; };
    const map = hasFig ? zone('stem', 'left:12px;top:12px;width:calc(60% - 18px);height:72px') + zone('fig', 'left:12px;top:96px;width:calc(60% - 18px);bottom:12px') + zone('choices', 'right:12px;top:12px;width:calc(40% - 18px);bottom:12px')
      : zone('stem', 'left:12px;top:12px;width:calc(60% - 18px);bottom:12px') + zone('choices', 'right:12px;top:12px;width:calc(40% - 18px);bottom:12px');
    const dmax = Math.max(...Object.values(it.dwell).flat()) * 1.1;
    const dwell = Object.entries(it.dwell).map(([k, [a, b]]) => `<div class="bargrp"><div class="bt">${k === 'fig' ? it.figLabel : AOI_NAME[k]}</div>
      <div class="brow"><span>ตอบถูก</span><div class="track"><i class="c-ok" style="width:${a / dmax * 100}%"></i></div><span class="v num">${a} วิ</span></div>
      <div class="brow"><span>ตอบผิด</span><div class="track"><i class="c-no" style="width:${b / dmax * 100}%"></i></div><span class="v num">${b} วิ</span></div></div>`).join('');
    const path = arr => arr.map((p, i) => `${i ? '<span class="arr">→</span>' : ''}<span class="p">${p}</span>`).join('');
    body = `<div class="dgrid">
      <div class="col gap16">
        <div class="dcard glass" data-name="AOI map"><div class="h3">พื้นที่บนข้อสอบ และสัดส่วนผู้ที่มอง</div><div class="tiny">ร้อยละของผู้สอบที่มองพื้นที่นั้นอย่างน้อยหนึ่งครั้ง</div><div class="aoimap">${map}</div></div>
        ${quality.replace('class="dcard glass"', 'class="dcard glass" style="flex:1"')}
      </div>
      <div class="col gap16">
        <div class="dcard glass" data-name="Dwell time"><div class="h3">เวลามองเฉลี่ยต่อพื้นที่</div><div class="tiny">วินาที · เทียบกลุ่มตอบถูกกับตอบผิด</div>${dwell}</div>
        <div class="dcard glass" style="flex:1" data-name="Revisits"><div class="h3">การกลับมามองโจทย์ซ้ำ</div><div class="tiny">ค่าเฉลี่ยต่อคน</div>
          <div class="row gap16" style="margin-top:16px">
            <div class="grow" style="padding:14px 16px;border-radius:16px;background:rgba(0,113,227,.07)"><div class="tiny" style="color:#0B4F9C;font-weight:600">ตอบถูก</div><div class="num" style="font-size:30px;font-weight:600;letter-spacing:-.02em">${it.revisit[0]} <span class="small">ครั้ง</span></div></div>
            <div class="grow" style="padding:14px 16px;border-radius:16px;background:rgba(255,159,10,.10)"><div class="tiny" style="color:#B25000;font-weight:600">ตอบผิด</div><div class="num" style="font-size:30px;font-weight:600;letter-spacing:-.02em">${it.revisit[1]} <span class="small">ครั้ง</span></div></div>
          </div></div>
      </div>
      <div class="col gap16">
        ${answers}
        <div class="dcard glass" data-name="Scanpath"><div class="h3">ลำดับการมองที่พบบ่อย</div>
          <div class="tiny" style="margin-top:8px;color:#0B4F9C;font-weight:600">ตอบถูก (${it.paths.ok.n[0]} จาก ${it.paths.ok.n[1]} คน)</div><div class="path">${path(it.paths.ok.p)}</div>
          <div class="tiny" style="margin-top:12px;color:#B25000;font-weight:600">ตอบผิด (${it.paths.no.n[0]} จาก ${it.paths.no.n[1]} คน)</div><div class="path">${path(it.paths.no.p)}</div></div>
        <div class="note" style="flex:1" data-name="Observation"><div class="row gap8" style="margin-bottom:6px;color:#4338CA;font-weight:600">${ic('bulb', 18)}ข้อสังเกตเพื่อพิจารณา</div>${it.note}</div>
      </div>
    </div>`;
  }
  root.innerHTML = teacherShell('s8', `
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <div><button class="link row gap8" data-go="s7" style="font-size:14px">${ic('chevL', 16, 2.4)}ภาพรวมรายข้อ</button>
        <h1 class="h1" style="font-size:32px;margin-top:6px">ข้อ ${id} · ${q.topic}</h1>
        <div class="small" style="margin-top:2px">${sub}</div></div>
      <div class="col" style="align-items:flex-end;gap:12px"><div class="seg">${seg}</div>${it.flag === 'insufficient' ? '' : legend}</div>
    </div>
    ${body}`);
}

/* ------------------------------------------------------------------ S4 plot grid (as SVG so it exports cleanly) */
function plotGrid() {
  $$('.plot .grid').forEach(g => {
    const w = g.clientWidth, h = g.clientHeight; if (!w) return;
    let l = ''; for (let x = 48; x < w; x += 48) l += `<line x1="${x}" y1="0" x2="${x}" y2="${h}"/>`; for (let y = 48; y < h; y += 48) l += `<line x1="0" y1="${y}" x2="${w}" y2="${y}"/>`;
    g.style.backgroundImage = 'none';
    g.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g stroke="rgba(0,0,0,.05)" stroke-width="1">${l}</g></svg>`;
  });
}

/* ------------------------------------------------------------------ router */
function toast(icon, text) {
  const t = $('#toast'); t.innerHTML = `<span style="color:#0071E3">${icon}</span>${text}`; t.classList.add('on');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 2200);
}
const TEACHER = ['s9', 's7', 's8'], EXAMINEE = ['s1', 's2', 's3', 's4', 's5', 's6'];
// teacher screens need a teacher account; examinee screens need any account (teachers may preview them)
const allowed = id => TEACHER.includes(id) ? !!state.user && state.user.role === 'teacher' : EXAMINEE.includes(id) ? !!state.user : true;
const home = () => state.user ? (state.user.role === 'teacher' ? 's9' : 's1') : 's0';
function go(id) {
  if (!$$('.screen').some(s => s.id === id)) id = home();
  if (!allowed(id)) { if (state.user) toast(ic('lock', 18), 'หน้านี้สำหรับผู้สอนเท่านั้น'); id = home(); }
  if (id === 's0' && state.user) id = home();
  clearTimers();
  state.screen = id;
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  if (id === 's0') resetLogin();
  if (id === 's1') { syncConsent(); $('#nQ').textContent = `ทำข้อสอบ ${QUIZ.length} ข้อ`; $('#examName').textContent = META.title; $('#pCode').textContent = state.user.code || state.user.username; }
  if (id === 's2') { resetCamera(); state.timers.push(setTimeout(passCamera, 2600)); }
  if (id === 's3') { calIdx = 0; calPaused = false; $('#calPause').classList.remove('on'); runCal(); }
  if (id === 's4') requestAnimationFrame(plotGrid);
  if (id === 's5') { state.q = Math.min(state.q, QUIZ.length); renderQuiz(state.q, state.answers); }
  if (id === 's6') renderReview(state.answers);
  if (id === 's7') renderOverview();
  if (id === 's8') renderDetail(state.item);
  if (id === 's9') { if (!state.dirty || !state.draft) { state.draft = clone(QUIZ); state.meta = clone(META); state.adv = false; } renderEditor(); }
  renderDock();
  if (!EXPORT) history.replaceState(null, '', '#' + id);
}

function renderDock() {
  if (EXPORT) return;
  const u = state.user;
  if (!u) { $('#dock').innerHTML = '<button data-go="s0" class="on">S0 เข้าสู่ระบบ</button><span class="sep"></span><span class="dock-role">ผู้สอน teacher / teach2026 · ผู้สอบ P-07 / exam2026</span>'; return; }
  const ex = [['s1', 'S1 ยินยอม'], ['s2', 'S2 กล้อง'], ['s3', 'S3 สอบเทียบ'], ['s4', 'S4 ความแม่นยำ'], ['s5', 'S5 ข้อสอบ'], ['s6', 'S6 ตรวจทาน']];
  const te = [['s9', 'S9 ออกแบบข้อสอบ'], ['s7', 'S7 ภาพรวม'], ['s8', 'S8 รายข้อ']];
  const list = u.role === 'teacher' ? te.concat(EXAMINEE.includes(state.screen) ? [[state.screen, 'ตัวอย่างหน้าผู้สอบ']] : []) : ex;
  $('#dock').innerHTML = `<span class="dock-role">${ic(u.role === 'teacher' ? 'teacher' : 'student', 14)}${esc(u.name)}</span><span class="sep"></span>`
    + list.map(([k, t]) => `<button data-go="${k}">${t}</button>`).join('')
    + '<span class="sep"></span>'
    + (state.screen === 's5' ? `<button class="aoi-t ${state.aoi ? 'on' : ''}" data-action="aoi">AOI</button>` : '')
    + `<button data-action="logout">ออกจากระบบ</button>`;
  $$('#dock [data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === state.screen));
}

/* ------------------------------------------------------------------ S0 log in (demo accounts) */
function setPeek(on) {
  $('#lgPass').type = on ? 'text' : 'password';
  const p = $('#s0 .peek'); p.innerHTML = ic(on ? 'eyeoff' : 'eye', 18); p.setAttribute('aria-label', on ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
}
function loginError(msg, fields = []) {
  $('#lgErr').innerHTML = msg ? `${ic('alert', 16, 2.6)}${msg}` : '';
  ['#lgUser', '#lgPass'].forEach(s => $(s).classList.toggle('err', fields.includes(s)));
  if (msg) { const c = $('#loginForm'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
}
function resetLogin() {
  $('#lgPass').value = ''; setPeek(false); loginError('');
  const b = $('#lgBtn'); b.disabled = false; b.textContent = 'เข้าสู่ระบบ';
  if (!EXPORT) setTimeout(() => $('#lgUser').focus({ preventScroll: true }), 60);
}
function doLogin() {
  const u = $('#lgUser').value, p = $('#lgPass').value;
  if (!u.trim() || !p) return loginError('กรอกชื่อผู้ใช้และรหัสผ่าน', [!u.trim() && '#lgUser', !p && '#lgPass'].filter(Boolean));
  const user = findUser(u);
  if (!user || user.password !== p) return loginError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', ['#lgUser', '#lgPass']);
  loginError('');
  const b = $('#lgBtn'); b.disabled = true; b.textContent = 'กำลังเข้าสู่ระบบ…';
  setTimeout(() => {
    Object.assign(state, { user, answers: {}, q: 1, consent: [false, false], draft: null, meta: null, dirty: false, aoi: false });
    try { sessionStorage.setItem(SESSION, user.username); } catch (e) { /* ignore */ }
    go(home()); toast(ic('check', 18, 3), `ยินดีต้อนรับ ${user.name}`);
  }, 500);
}
function logout() {
  if (state.dirty && !confirm('มีการแก้ไขข้อสอบที่ยังไม่บันทึก ออกจากระบบเลยหรือไม่?')) return;
  Object.assign(state, { user: null, answers: {}, q: 1, consent: [false, false], draft: null, meta: null, dirty: false, aoi: false });
  try { sessionStorage.removeItem(SESSION); } catch (e) { /* ignore */ }
  $$('.overlay.on').forEach(o => o.classList.remove('on'));
  go('s0'); toast(ic('logout', 18), 'ออกจากระบบแล้ว');
}

function downloadCSV() {
  const head = ['item', 'correct', 'n', 'avg_time_s', 'key_area_coverage', 'usable_gaze', 'flag', 'observation'];
  const rows = REPORT.items.map(i => [i.id, i.correct, REPORT.n, i.time, i.cover ? `${i.cover[0]}/${i.cover[1]}` : '', `${i.usable}/${REPORT.n}`, i.flag || '', i.obs]);
  const csv = '\uFEFF' + [head, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'item_report_mock.csv'; a.click();
  toast(ic('download', 18), 'ดาวน์โหลด item_report_mock.csv แล้ว');
}

document.addEventListener('click', e => {
  const t = e.target.closest('button, [data-item], .tr.td, [data-eq]'); if (!t || t.disabled) return;
  if (t.matches('[data-demo]')) {
    const u = DEMO_USERS.find(x => x.role === t.dataset.demo);
    $('#lgUser').value = u.username; $('#lgPass').value = u.password; loginError('');
    ['#lgUser', '#lgPass'].forEach(s => { const f = $(s); f.classList.remove('filled'); void f.offsetWidth; f.classList.add('filled'); });
    $('#lgBtn').focus(); return;
  }
  if (t.matches('[data-check]')) { state.consent[+t.dataset.check] = !state.consent[+t.dataset.check]; syncConsent(); return; }
  if (t.hasAttribute('data-close')) { t.closest('.overlay').classList.remove('on'); if (t.closest('#calPause')) pauseCal(false); return; }
  if (t.matches('[data-eq]')) { state.eq = +t.dataset.eq; state.adv = false; renderEditor({ reveal: true }); return; }
  if (t.matches('[data-key]')) { curQ().key = t.dataset.key; markDirty(); renderEditor(); return; }
  if (t.matches('[data-kaoi]')) { const q = curQ(), k = t.dataset.kaoi; q.keyAoi = { ...(q.keyAoi || {}) }; q.keyAoi[k] = q.keyAoi[k] === false; markDirty(); renderEditor(); return; }
  if (t.matches('[data-q]')) { state.q = +t.dataset.q; go('s5'); return; }
  if (t.matches('[data-choice]')) { state.answers[state.q] = t.dataset.choice; renderQuiz(state.q, state.answers); return; }
  if (t.matches('[data-item]')) { state.item = +t.dataset.item; go('s8'); return; }
  if (t.dataset.go) { go(t.dataset.go); return; }
  const a = t.dataset.action;
  if (a === 'decline') $('#declineOverlay').classList.add('on');
  if (a === 'pause') $('#pauseOverlay').classList.add('on');
  if (a === 'prev' && state.q > 1) { state.q--; renderQuiz(state.q, state.answers); }
  if (a === 'next') { if (state.q < QUIZ.length) { state.q++; renderQuiz(state.q, state.answers); } else go('s6'); }
  if (a === 'back-quiz') { const m = QUIZ.find(q => !state.answers[q.id]); state.q = m ? m.id : QUIZ.length; go('s5'); }
  if (a === 'submit') $('#doneOverlay').classList.add('on');
  if (a === 'csv') downloadCSV();
  if (a === 'quality') toast(ic('info', 18), 'หน้าคุณภาพข้อมูลอยู่นอกขอบเขตต้นแบบ 0.1');
  if (a === 'aoi') { state.aoi = !state.aoi; t.classList.toggle('on', state.aoi); $('#s5').classList.toggle('show-aoi', state.aoi); toast(ic('eye', 18), state.aoi ? 'แสดงกรอบ AOI (มุมมองนักวิจัย — ผู้สอบไม่เห็น)' : 'ซ่อนกรอบ AOI'); }
  if (a === 'logout') logout();
  if (a === 'peek') setPeek($('#lgPass').type === 'password');
  // ---- S9 editor
  if (a === 'add-q') { state.draft.push({ id: state.draft.length + 1, topic: '', key: 'A', stem: '', choices: ['', '', '', ''], note: null }); state.eq = state.draft.length; state.adv = false; markDirty(); renderEditor({ reveal: true }); $('#s9 [data-f="stem"]').focus({ preventScroll: true }); }
  if (a === 'dup-q') { const c = clone(curQ()); state.draft.splice(state.eq, 0, c); renumber(); state.eq++; markDirty(); renderEditor({ reveal: true }); toast(ic('copy', 18), `ทำสำเนาเป็นข้อ ${state.eq} แล้ว`); }
  if (a === 'del-q' && state.draft.length > 1) { const n = state.eq; state.draft.splice(n - 1, 1); renumber(); state.eq = Math.min(n, state.draft.length); markDirty(); renderEditor({ reveal: true }); toast(ic('trash', 18), `ลบข้อ ${n} แล้ว · กดบันทึกเพื่อยืนยัน`); }
  if (a === 'pick-img') $('#imgInput').click();
  if (a === 'remove-img') { const q = curQ(); q.image = null; q.chart = null; markDirty(); renderEditor(); }
  if (a === 'add-note') { const q = curQ(); q.note = q.note || { title: '', text: '' }; markDirty(); renderEditor({ reveal: true }); $('#s9 [data-f="noteText"]').focus({ preventScroll: true }); }
  if (a === 'remove-note') { curQ().note = null; markDirty(); renderEditor(); }
  if (a === 'aoi-panel') { state.adv = !state.adv; renderEditor({ reveal: true }); }
  if (a === 'save') saveDraft();
  if (a === 'try-q') { if (state.dirty && !saveDraft()) return; state.q = state.eq; go('s5'); toast(ic('eye', 18), `ตัวอย่างในมุมมองผู้สอบ · ข้อ ${state.q}`); }
  if (a === 'restore' && confirm('คืนค่าข้อสอบตัวอย่าง 5 ข้อ? การแก้ไขทั้งหมดจะหายไป')) {
    try { localStorage.removeItem(STORE); localStorage.removeItem(STORE_META); } catch (e) { /* ignore */ }
    QUIZ.splice(0, QUIZ.length, ...clone(DEFAULT_QUIZ)); Object.assign(META, clone(DEFAULT_META));
    state.draft = clone(QUIZ); state.meta = clone(META); state.eq = 1; state.dirty = false; state.answers = {};
    renderEditor({ reveal: true }); toast(ic('check', 18, 3), 'คืนค่าข้อสอบตัวอย่างแล้ว');
  }
});
document.addEventListener('submit', e => { if (e.target.id === 'loginForm') { e.preventDefault(); doLogin(); } });
document.addEventListener('input', e => {
  if (e.target.id === 'lgUser' || e.target.id === 'lgPass') { e.target.classList.remove('err'); return; }
  const f = e.target.dataset && e.target.dataset.f; if (!f || state.screen !== 's9') return;
  const v = e.target.value;
  if (f === 'title' || f === 'desc') state.meta[f] = v;
  else {
    const q = curQ();
    if (f === 'topic') q.topic = v;
    if (f === 'stem') q.stem = v;
    if (f === 'noteTitle' || f === 'noteText') { q.note = q.note || { title: '', text: '' }; q.note[f === 'noteTitle' ? 'title' : 'text'] = v; }
    if (f === 'choice') q.choices[+e.target.dataset.i] = v;
  }
  if (e.target.tagName === 'TEXTAREA') autoGrow(e.target);
  e.target.classList.remove('invalid'); const row = e.target.closest('.opt-row'); if (row) row.classList.remove('invalid');
  markDirty(); updateSaveState();
});
// drag & drop an image anywhere on S9 → the selected question
document.addEventListener('dragover', e => { if (state.screen !== 's9') return; e.preventDefault(); $$('#s9 [data-drop]').forEach(z => z.classList.add('drag')); });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) $$('#s9 [data-drop]').forEach(z => z.classList.remove('drag')); });
document.addEventListener('drop', e => { if (state.screen !== 's9') return; e.preventDefault(); $$('#s9 [data-drop]').forEach(z => z.classList.remove('drag')); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) importImage(f); });
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-eq]')) { e.preventDefault(); e.target.click(); return; }
  if (e.target.matches && e.target.matches('input, textarea')) return;
  if (state.screen === 's3' && e.key === 'Escape') pauseCal(!calPaused);
  if (state.screen === 's5' && !$('#pauseOverlay.on')) {
    if (e.key === 'ArrowRight') $('[data-action="next"]').click();
    if (e.key === 'ArrowLeft' && state.q > 1) $('[data-action="prev"]').click();
    const k = e.key.toUpperCase(); if (LETTERS.includes(k)) { state.answers[state.q] = k; renderQuiz(state.q, state.answers); }
  }
});

/* ------------------------------------------------------------------ fit stage to window */
function fit() {
  if (EXPORT) return;
  const M = 20, DOCK = 72;                       // side/top margin, space reserved for the dock
  const availW = innerWidth - M * 2, availH = innerHeight - M - DOCK;
  const s = Math.max(0.3, Math.min(availW / 1440, availH / 900, 1.5));
  const st = $('#stage');
  st.style.transform = `scale(${s})`;
  st.style.left = Math.round((innerWidth - 1440 * s) / 2) + 'px';
  st.style.top = Math.round(M + (availH - 900 * s) / 2) + 'px';
}

/* ------------------------------------------------------------------ static frames (export / Figma) */
function staticFrames() {
  state.user = DEMO_USERS[0];
  $('#lgUser').value = 'teacher'; $('#lgPass').value = 'teach2026';
  state.consent = [true, true]; syncConsent();
  $('#nQ').textContent = `ทำข้อสอบ ${QUIZ.length} ข้อ`;
  drawCal(4, false);
  renderQuiz(+P.get('q') || 3, { 1: 'C', 2: 'A', 3: 'B' });
  renderReview({ 1: 'C', 2: 'A', 3: 'B', 4: 'D' });
  renderOverview();
  renderDetail(+P.get('item') || 3);
  $('#examName').textContent = META.title;
  state.screen = 's9'; state.draft = clone(QUIZ); state.meta = clone(META); state.eq = +P.get('eq') || 2; renderEditor();
}
// Figma capture can't read form-control values → swap inputs/textareas for look-alike divs
function mirrorFields() {
  $$('input.input, textarea.input').forEach(f => {
    const d = document.createElement('div');
    d.className = f.className + ' mirror' + (f.value ? '' : ' ph');
    d.setAttribute('style', f.getAttribute('style') || '');
    d.style.height = f.offsetHeight + 'px';              // keep the real box height (textarea rows)
    d.textContent = f.value ? (f.type === 'password' ? '•'.repeat(f.value.length) : f.value) : f.placeholder;
    f.replaceWith(d);
  });
}

/* ------------------------------------------------------------------ DOM → Figma capture */
function rgba(str) {
  const m = str && str.match(/rgba?\(([^)]+)\)/); if (!m) return null;
  const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
  return { r: p[0] / 255, g: p[1] / 255, b: p[2] / 255, a: p.length > 3 ? p[3] : 1 };
}
function splitTop(s) { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; }
function shadows(s) {
  if (!s || s === 'none') return [];
  return splitTop(s).map(x => {
    const c = rgba(x); const nums = x.replace(/rgba?\([^)]+\)/, '').replace('inset', '').trim().split(/\s+/).map(parseFloat);
    return { inset: x.includes('inset'), c, x: nums[0] || 0, y: nums[1] || 0, blur: nums[2] || 0, spread: nums[3] || 0 };
  }).filter(s => s.c && s.c.a > 0);
}
function gradient(bi) {
  if (!bi || !bi.startsWith('linear-gradient(')) return null;
  const parts = splitTop(bi.slice(16, -1)); let angle = 180;
  if (/deg$/.test(parts[0])) angle = parseFloat(parts.shift());
  else if (parts[0].startsWith('to ')) { const d = parts.shift(); angle = { 'to right': 90, 'to left': 270, 'to top': 0, 'to bottom': 180 }[d] ?? 180; }
  const stops = parts.map((p, i) => { const c = rgba(p); const pm = p.match(/\)\s*([\d.]+)%/); return { c, pos: pm ? +pm[1] / 100 : i / (parts.length - 1) }; }).filter(s => s.c);
  return stops.length >= 2 ? { angle, stops } : null;
}
function radius(v, w, h, sc = 1) { if (v.endsWith('%')) return parseFloat(v) / 100 * Math.min(w, h); return Math.min((parseFloat(v) || 0) * sc, w / 2, h / 2); }

function captureScreen(sec) {
  const base = sec.getBoundingClientRect(), nodes = [];
  const R = r => ({ x: +(r.left - base.left).toFixed(2), y: +(r.top - base.top).toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) });
  function textOf(tn, cs, parent, op, sc) {
    const s = tn.textContent; if (!s.trim()) return;
    const rg = document.createRange(); const segs = []; let cur = null;
    for (let i = 0; i < s.length; i++) {
      rg.setStart(tn, i); rg.setEnd(tn, i + 1);
      const rr = rg.getClientRects()[0];
      if (!rr || (rr.width === 0 && rr.height === 0)) { if (cur) cur.t += s[i]; continue; }
      if (!cur || rr.top > cur.top + rr.height * 0.5) { if (cur) segs.push(cur); cur = { t: s[i], top: rr.top, l: rr.left, r: rr.right, b: rr.bottom }; }
      else { cur.t += s[i]; cur.l = Math.min(cur.l, rr.left); cur.r = Math.max(cur.r, rr.right); cur.b = Math.max(cur.b, rr.bottom); }
    }
    if (cur) segs.push(cur);
    const col = rgba(cs.color);
    for (const g of segs) {
      const t = g.t.replace(/\s+/g, ' ').trimEnd(); if (!t.trim()) continue;  // keep a leading space: x already starts at it
      nodes.push({ t: 'text', p: parent, x: +(g.l - base.left).toFixed(2), y: +(g.top - base.top).toFixed(2), w: +(g.r - g.l).toFixed(2), h: +(g.b - g.top).toFixed(2),
        chars: t, fs: +(parseFloat(cs.fontSize) * sc).toFixed(2), fw: parseInt(cs.fontWeight, 10) || 400, ls: (parseFloat(cs.letterSpacing) || 0) * sc, c: col, o: op });
    }
  }
  function walk(el, parent, op, sc) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    op *= parseFloat(cs.opacity); if (op < 0.01) return;
    const r = el.getBoundingClientRect(); if (r.width === 0 && r.height === 0 && el.children.length === 0) return;
    if (cs.transform && cs.transform !== 'none' && el.offsetWidth) sc *= r.width / el.offsetWidth;   // scaled previews
    const name = el.dataset.name || (typeof el.className === 'string' && el.className.split(' ')[0]) || el.tagName.toLowerCase();
    if (el.tagName.toLowerCase() === 'svg') {
      const cl = el.cloneNode(true); cl.removeAttribute('style'); cl.removeAttribute('class');
      cl.setAttribute('width', r.width); cl.setAttribute('height', r.height); cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const svg = new XMLSerializer().serializeToString(cl).replace(/currentColor/g, cs.color);
      nodes.push({ t: 'svg', p: parent, ...R(r), svg, name: 'icon', o: op }); return;
    }
    const bg = rgba(cs.backgroundColor), grad = gradient(cs.backgroundImage);
    const sides = ['Top', 'Right', 'Bottom', 'Left'].map(s => ({ w: (parseFloat(cs['border' + s + 'Width']) || 0) * sc, c: rgba(cs['border' + s + 'Color']), st: cs['border' + s + 'Style'] }));
    const vis = sides.map(s => s.w > 0 && s.st !== 'none' && s.c && s.c.a > 0);
    const allB = vis.every(Boolean), onlyBottom = !vis[0] && !vis[1] && vis[2] && !vis[3];
    const sh = shadows(cs.boxShadow).map(s => ({ ...s, x: s.x * sc, y: s.y * sc, blur: s.blur * sc, spread: s.spread * sc }));
    const bf = (cs.backdropFilter && cs.backdropFilter !== 'none' ? parseFloat((cs.backdropFilter.match(/blur\(([\d.]+)px/) || [])[1]) || 0 : 0) * sc;
    const lb = (cs.filter && cs.filter !== 'none' ? parseFloat((cs.filter.match(/blur\(([\d.]+)px/) || [])[1]) || 0 : 0) * sc;
    const clip = cs.overflowX !== 'visible' || cs.overflowY !== 'visible';   // hidden / auto / scroll all clip
    let me = parent;
    if ((bg && bg.a > 0) || grad || allB || sh.length || bf || clip) {
      me = nodes.length;
      nodes.push({ t: 'box', p: parent, ...R(r), name, o: op, bg: bg && bg.a > 0 ? bg : null, grad, clip,
        rad: [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map(v => radius(v, r.width, r.height, sc)),
        stroke: allB ? { w: sides[0].w, c: sides[0].c, dash: sides[0].st === 'dashed' } : null, sh, bf, lb });
    }
    if (onlyBottom) nodes.push({ t: 'box', p: parent, x: R(r).x, y: +(r.bottom - base.top - sides[2].w).toFixed(2), w: R(r).w, h: sides[2].w, name: 'divider', o: op, bg: sides[2].c, rad: [0, 0, 0, 0], sh: [] });
    for (const ch of el.childNodes) {
      if (ch.nodeType === 3) textOf(ch, cs, me, op, sc);
      else if (ch.nodeType === 1) walk(ch, me, op, sc);
    }
  }
  for (const ch of sec.children) walk(ch, -1, 1, 1);
  return { id: sec.id, name: sec.dataset.name, w: 1440, h: 900, bg: rgba(getComputedStyle(sec).backgroundColor), nodes };
}
function runCapture() {
  const data = { generated: new Date().toISOString(), font: 'Anuphan', screens: $$('.screen').map(captureScreen) };
  const bytes = new TextEncoder().encode(JSON.stringify(data)); let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  const out = document.createElement('div'); out.id = 'capout'; out.setAttribute('data-b64', btoa(bin)); document.body.appendChild(out);
}

/* ------------------------------------------------------------------ boot */
function boot() {
  hydrate();
  $$('.stepper[data-step]').forEach(n => { n.innerHTML = stepper(+n.dataset.step); });
  if (EXPORT) document.documentElement.classList.add('export');
  if (ALL) document.documentElement.classList.add('allscreens');
  if (EXPORT) {
    staticFrames();
    const only = P.get('screen');
    $$('.screen').forEach(s => s.classList.toggle('active', ALL || s.id === only));
    $$('#s9 textarea.ta').forEach(autoGrow);                // textareas can only measure once visible
    if (P.has('scroll')) revealActive(false);
    requestAnimationFrame(() => { plotGrid(); if (CAPTURE) { mirrorFields(); document.fonts.ready.then(() => requestAnimationFrame(runCapture)); } });
    return;
  }
  loadSaved();
  try { const s = sessionStorage.getItem(SESSION); if (s) state.user = findUser(s) || null; } catch (e) { /* ignore */ }
  $('#imgInput').addEventListener('change', e => { importImage(e.target.files[0]); e.target.value = ''; });
  fit(); addEventListener('resize', fit);
  go((location.hash || '#s0').slice(1));
}
document.fonts.ready.then(boot);
})();
