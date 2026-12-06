// End-to-end click-through of the interactive prototype via Chrome DevTools Protocol (Node ≥ 22, Edge).
// Usage: node tools/test_flow.js
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const UI = path.resolve(__dirname, '..').replace(/\\/g, '/');
const prof = path.join(__dirname, '.edge-cdp');
fs.rmSync(prof, { recursive: true, force: true });
const proc = spawn(EDGE, ['--headless', '--disable-gpu', '--remote-debugging-port=9333', `--user-data-dir=${prof}`, '--window-size=1600,1000', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let ws; for (let i = 0; i < 40; i++) { try { const l = await (await fetch('http://127.0.0.1:9333/json/list')).json(); const p = l.find(x => x.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(250); }
  await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errors = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') { const x = d.params.exceptionDetails; errors.push(x.text + ' ' + ((x.exception || {}).description || '')); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  const click = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error(${JSON.stringify('missing ' + sel)}); e.click(); return true; })()`);
  const type = (sel, v) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  const screen = () => ev(`document.querySelector('.screen.active').id`);
  const submit = async () => { await ev(`document.querySelector('#loginForm').requestSubmit()`); await sleep(800); };
  const login = async (u, p) => { await type('#lgUser', u); await type('#lgPass', p); await submit(); };
  const reloadAt = async hash => { await ev(`history.replaceState(null, '', '${hash}')`); await send('Page.reload', {}); await sleep(1500); };
  const results = []; const check = (name, ok) => { results.push([ok ? 'PASS' : 'FAIL', name]); };
  await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable');
  await send('Page.navigate', { url: `file:///${UI}/index.html` }); await sleep(1500);

  // ---------------- S0 role select
  check('starts on S0 log in (username + masked password)', await screen() === 's0' && await ev(`!!document.querySelector('#lgUser') && document.querySelector('#lgPass').type === 'password'`));
  await submit();
  check('empty submit → "กรอกชื่อผู้ใช้และรหัสผ่าน", stays on S0', await ev(`document.querySelector('#lgErr').innerText.includes('กรอกชื่อผู้ใช้และรหัสผ่าน')`) && await screen() === 's0');
  await login('teacher', 'wrong-pass');
  check('wrong password → "ไม่ถูกต้อง", stays on S0', await ev(`document.querySelector('#lgErr').innerText.includes('ไม่ถูกต้อง')`) && await screen() === 's0');
  await login('P-07', 'teach2026');
  check("another account's password is rejected", await screen() === 's0');
  await click('[data-action="peek"]');
  check('eye button reveals password', await ev(`document.querySelector('#lgPass').type`) === 'text');
  await reloadAt('#s9');
  check('logged out + open #s9 directly → redirected to log in', await screen() === 's0');

  // ---------------- examinee flow
  await click('[data-demo="examinee"]');
  check('demo row fills P-07 credentials', await ev(`document.querySelector('#lgUser').value`) === 'P-07' && await ev(`document.querySelector('#lgPass').value`) === 'exam2026');
  await submit();
  check('examinee login → S1 with participant code P-07', await screen() === 's1' && await ev(`document.querySelector('#pCode').textContent`) === 'P-07');
  await reloadAt('#s9');
  check('examinee cannot open teacher page (#s9 → S1), session kept after reload', await screen() === 's1');
  check('examinee → S1, dock shows only examinee screens', await screen() === 's1' && await ev(`!!document.querySelector('#dock [data-go="s5"]') && !document.querySelector('#dock [data-go="s9"]')`));
  check('consent button disabled before ticking', await ev(`document.querySelector('#consentGo').disabled`));
  await click('[data-check="0"]'); await click('[data-check="1"]');
  await click('#consentGo'); await sleep(300);
  check('S2 shown, start-calibration disabled', await screen() === 's2' && await ev(`document.querySelector('#calGo').disabled`));
  await sleep(2900);
  check('S2 distance check passes → button enabled', !(await ev(`document.querySelector('#calGo').disabled`)));
  await click('#calGo'); await sleep(1250 * 9 + 1300);
  check('S3 auto-advances to S4 after 9 points', await screen() === 's4');
  await click('#s4 [data-go="s5"]'); await sleep(300);
  check('S5 Q1 shows the notice as a TEXT block', await ev(`document.querySelector('.qcount').textContent`) === 'ข้อ 1 จาก 5' && await ev(`document.querySelector('#s5 .info').innerText.includes('LIBRARY NOTICE')`));
  for (const L of ['C', 'A', 'B', 'D']) { await click(`[data-choice="${L}"]`); await click('[data-action="next"]'); }
  await click('[data-action="next"]'); await sleep(300);
  check('S6 flags question 5 as unanswered', await screen() === 's6' && await ev(`document.querySelectorAll('.rv.miss').length`) === 1);
  await click('[data-action="submit"]');
  check('submit dialog offers "ออกจากระบบ"', await ev(`!!document.querySelector('#doneOverlay.on [data-action="logout"]')`));
  await click('#doneOverlay [data-action="logout"]'); await sleep(200);
  check('logout → S0, session cleared, password field empty', await screen() === 's0' && await ev(`sessionStorage.getItem('examgaze.user')`) === null && await ev(`document.querySelector('#lgPass').value`) === '');

  // ---------------- teacher: exam editor
  await login('TEACHER', 'teach2026');
  check('teacher login (username not case-sensitive) → S9 with name in top bar', await screen() === 's9' && await ev(`document.querySelector('#s9 .topbar').innerText.includes('อาจารย์ผู้สอน')`));
  const cards = `document.querySelectorAll('#s9 .fcard.qmini, #s9 .fcard.active').length`;
  check('teacher → S9 form editor: title card + 5 question cards, 1 expanded', await screen() === 's9' && await ev(cards) === 5
    && await ev(`document.querySelectorAll('#s9 .fcard.active').length`) === 1 && await ev(`!!document.querySelector('#s9 [data-f="title"]')`));
  check('dock shows only teacher screens', await ev(`!!document.querySelector('#dock [data-go="s9"]') && !document.querySelector('#dock [data-go="s5"]')`));
  await click('#s9 .qmini[data-eq="2"]'); await sleep(200);
  check('click collapsed card 2 → it expands (ข้อ 2 active)', await ev(`document.querySelector('#activeQ .qno').textContent`) === '2');
  check('Q2 has no image/text → shows "เพิ่มรูปประกอบ" + "เพิ่มข้อความประกอบ"', await ev(`document.querySelector('#activeQ .addrow').innerText.includes('เพิ่มรูปประกอบ') && document.querySelector('#activeQ .addrow').innerText.includes('เพิ่มข้อความประกอบ')`));
  await click('#activeQ [data-action="add-note"]');
  check('"เพิ่มข้อความประกอบ" adds text block + focuses it', await ev(`!!document.querySelector('#activeQ .att-text') && document.activeElement.dataset.f === 'noteText'`));
  await type('#s9 [data-f="noteText"]', 'Hint: “submit” is a formal verb.');
  check('typing → unsaved chip', await ev(`document.querySelector('#saveState').innerText.includes('ยังไม่บันทึก')`));
  const doc = await send('DOM.getDocument', {}); const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '#imgInput' });
  await send('DOM.setFileInputFiles', { nodeId: q.result.nodeId, files: [path.join(UI, 'screens', 'S3.png')] }); await sleep(1500);
  check('imported image appears as image block with file name', await ev(`!!document.querySelector('#activeQ .att-img img') && document.querySelector('#activeQ .att-img').innerText.includes('S3.png')`));
  check('add-row disappears once image + text exist', await ev(`!document.querySelector('#activeQ .addrow')`));
  await click('#activeQ [data-action="aoi-panel"]');
  check('"ส่วนสำคัญ" opens key-area chips incl. รูป + ข้อความ', await ev(`document.querySelectorAll('#activeQ .kchip').length`) === 4);
  await click('#s9 [data-kaoi="note"]');
  check('key-area chip toggles off', await ev(`!document.querySelector('[data-kaoi="note"]').classList.contains('on')`));
  await click('#s9 [data-key="B"]');
  check('answer key set to B (radio + เฉลย tag)', await ev(`document.querySelector('#s9 .opt-row.on [data-key]').dataset.key`) === 'B' && await ev(`!!document.querySelector('#s9 .opt-row.on .keytag')`));
  await type('#s9 [data-f="title"]', 'English Reading — Pilot');
  await click('[data-action="save"]'); await sleep(200);
  check('save → "บันทึกแล้ว" + quiz & title stored', await ev(`document.querySelector('#saveState').innerText.includes('บันทึกแล้ว')`)
    && await ev(`JSON.parse(localStorage.getItem('examgaze.quiz.v1'))[1].image.name`) === 'S3.png' && await ev(`JSON.parse(localStorage.getItem('examgaze.meta.v1')).title`) === 'English Reading — Pilot');
  await click('#activeQ [data-action="dup-q"]');
  check('ทำสำเนา → 6 questions, copy is active ข้อ 3', await ev(cards) === 6 && await ev(`document.querySelector('#activeQ .qno').textContent`) === '3');
  await click('#activeQ [data-action="del-q"]');
  await click('.ftools [data-action="add-q"]');
  check('toolbar "เพิ่มข้อ" → 6 cards, new blank one active', await ev(cards) === 6 && await ev(`document.querySelector('#activeQ .qno').textContent`) === '6');
  await click('[data-action="save"]'); await sleep(200);
  check('blank question blocks save + highlights 5 fields', await ev(`document.querySelectorAll('#s9 .invalid').length`) === 5 && await ev(`document.querySelector('#saveState').innerText.includes('ยังไม่บันทึก')`));
  check('collapsed cards show "ยังกรอกไม่ครบ" only for incomplete ones', await ev(`[...document.querySelectorAll('#s9 .qmini')].filter(c => c.innerText.includes('ยังกรอกไม่ครบ')).length`) === 0);
  await click('#activeQ [data-action="del-q"]'); await click('[data-action="save"]'); await sleep(200);
  check('delete blank question → 5, saved', await ev(cards) === 5 && await ev(`document.querySelector('#saveState').innerText.includes('บันทึกแล้ว')`));
  await click('#s9 .qmini[data-eq="2"]'); await click('[data-action="try-q"]'); await sleep(300);
  check('"ดูตัวอย่าง" → S5 Q2 with imported image + note', await screen() === 's5' && await ev(`document.querySelector('.qcount').textContent`) === 'ข้อ 2 จาก 5'
    && await ev(`!!document.querySelector('#s5 .imgbox img') && document.querySelector('#s5 .info').innerText.includes('formal verb')`));
  await send('Page.reload', {}); await sleep(1500);
  check('teacher preview page survives reload (teachers may view S5)', await screen() === 's5');
  await click('#dock [data-go="s9"]'); await sleep(200); await click('#s9 .qmini[data-eq="2"]');
  check('edits + title persist after reload', await ev(`!!document.querySelector('#activeQ .att-img img')`) && await ev(`document.querySelector('#s9 [data-f="title"]').value`) === 'English Reading — Pilot');
  await click('.side [data-action="logout"]'); await sleep(200); await login('P-07', 'exam2026');
  check('examinee S1 shows the new exam title', await ev(`document.querySelector('#examName').textContent`) === 'English Reading — Pilot');
  await click('#dock [data-action="logout"]'); await sleep(200); await login('teacher', 'teach2026');
  await click('.side [data-go="s7"]'); await sleep(200);
  check('S7 overview with 5 rows', await screen() === 's7' && await ev(`document.querySelectorAll('.tr.td').length`) === 5);
  await click('.tr.td[data-item="4"]'); await sleep(200);
  check('S8 item 4 insufficient-data state', await screen() === 's8' && await ev(`document.body.innerText.includes('ข้อมูลการมองไม่เพียงพอ') && !document.querySelector('.aoimap')`));
  await click('.seg [data-item="3"]'); await sleep(200);
  check('S8 segmented control → item 3 detail', await ev(`document.querySelector('#s8 .h1').textContent.startsWith('ข้อ 3')`) && await ev(`!!document.querySelector('.aoimap')`));
  await click('.side [data-action="logout"]'); await sleep(200);
  check('sidebar "ออกจากระบบ" → S0, session cleared', await screen() === 's0' && await ev(`sessionStorage.getItem('examgaze.user')`) === null);
  check('no JS exceptions', errors.length === 0);
  if (errors.length) console.log(errors.join('\n'));

  results.forEach(r => console.log(r.join('  ')));
  const fails = results.filter(r => r[0] === 'FAIL').length;
  console.log(`\n${results.length - fails}/${results.length} passed`);
  ws.close(); proc.kill(); await sleep(600); try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); proc.kill(); process.exit(2); });
