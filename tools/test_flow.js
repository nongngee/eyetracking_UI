// End-to-end click-through of the interactive prototype via Chrome DevTools Protocol (Node ≥ 22, Edge).
// Usage: node tools/test_flow.js
const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const UI = path.resolve(__dirname, '..').replace(/\\/g, '/');
const prof = path.join(__dirname, '.edge-cdp');
const proc = spawn(EDGE, ['--headless', '--disable-gpu', '--remote-debugging-port=9333', `--user-data-dir=${prof}`, '--window-size=1600,1000', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let ws; for (let i = 0; i < 40; i++) { try { const l = await (await fetch('http://127.0.0.1:9333/json/list')).json(); const p = l.find(x => x.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(250); }
  await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  const click = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); return true; })()`);
  const screen = () => ev(`document.querySelector('.screen.active').id`);
  const results = []; const check = (name, ok) => { results.push([ok ? 'PASS' : 'FAIL', name]); };

  await send('Page.enable');
  await send('Page.navigate', { url: `file:///${UI}/index.html` }); await sleep(1500);
  check('starts on S1', await screen() === 's1');
  check('consent button disabled before ticking', await ev(`document.querySelector('#consentGo').disabled`));
  await click('[data-check="0"]'); await click('[data-check="1"]');
  check('consent button enabled after ticking both', !(await ev(`document.querySelector('#consentGo').disabled`)));
  await click('#consentGo'); await sleep(300);
  check('S2 shown, start-calibration disabled', await screen() === 's2' && await ev(`document.querySelector('#calGo').disabled`));
  await sleep(2900);
  check('S2 distance check passes → button enabled', !(await ev(`document.querySelector('#calGo').disabled`)));
  await click('#calGo'); await sleep(300);
  check('S3 calibration running', await screen() === 's3');
  await sleep(1250 * 9 + 1200);
  check('S3 auto-advances to S4 after 9 points', await screen() === 's4');
  await click('#s4 [data-go="s5"]'); await sleep(300);
  check('S5 opens at question 1', await ev(`document.querySelector('.qcount').textContent`) === 'ข้อ 1 จาก 5');
  for (const [q, L] of [[1, 'C'], [2, 'A'], [3, 'C'], [4, 'D']]) { await click(`[data-choice="${L}"]`); await click('[data-action="next"]'); }
  check('S5 Next walks to question 5', await ev(`document.querySelector('.qcount').textContent`) === 'ข้อ 5 จาก 5');
  await click('[data-q="3"]'); await click('[data-choice="B"]');
  check('Answer on Q3 changed to B (selected card)', await ev(`document.querySelector('.choice.sel .letter').textContent`) === 'B');
  await click('[data-q="5"]'); await click('[data-action="next"]'); await sleep(300);
  check('Last Next goes to S6 review', await screen() === 's6');
  check('S6 flags question 5 as unanswered', await ev(`document.querySelectorAll('.rv.miss').length`) === 1 && await ev(`document.querySelector('.rv.miss .q').textContent`) === 'ข้อ 5');
  await click('.rv.miss'); await click('[data-choice="A"]'); await click('[data-action="next"]'); await sleep(300);
  check('After answering Q5, review shows 0 missing', await ev(`document.querySelectorAll('.rv.miss').length`) === 0);
  await click('[data-action="submit"]');
  check('Submit opens done dialog', await ev(`document.querySelector('#doneOverlay').classList.contains('on')`));
  await click('#doneOverlay [data-go="s7"]'); await sleep(300);
  check('Teacher overview S7 with 5 rows', await screen() === 's7' && await ev(`document.querySelectorAll('.tr.td').length`) === 5);
  await click('.tr.td[data-item="4"]'); await sleep(300);
  check('S8 item 4 shows insufficient-data state (no gaze metrics)', await screen() === 's8' && await ev(`document.body.innerText.includes('ข้อมูลการมองไม่เพียงพอ') && !document.querySelector('.aoimap')`));
  await click('.seg [data-item="3"]'); await sleep(200);
  check('Segmented control switches to item 3 detail', await ev(`document.querySelector('#s8 .h1').textContent.startsWith('ข้อ 3')`) && await ev(`!!document.querySelector('.aoimap')`));
  const errs = await ev(`window.__errs || 0`);
  results.forEach(r => console.log(r.join('  ')));
  const fails = results.filter(r => r[0] === 'FAIL').length;
  console.log(`\n${results.length - fails}/${results.length} passed`);
  ws.close(); proc.kill(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); proc.kill(); process.exit(2); });
