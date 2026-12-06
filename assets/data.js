/* Mock data — ตัวเลขทั้งหมดเป็นข้อมูลจำลองเพื่อแสดงการจัดวาง ไม่ใช่ผลการทดลอง
   รูปแบบข้อสอบ (ผู้สอนแก้ไขได้ในหน้า S9 ออกแบบข้อสอบ):
     stem    โจทย์ — ใช้ **ข้อความ** เพื่อทำตัวหนา, ขึ้นบรรทัดใหม่ด้วย \n
     image   รูปที่ผู้สอนนำเข้า { src, name, w, h } (ไม่บังคับ)
     chart   กราฟตัวอย่างที่ระบบวาดให้ (ไม่บังคับ, ถูกแทนที่เมื่อนำเข้ารูป)
     note    ข้อความประกอบ / คำอธิบายเพิ่มเติม { title, text } (ไม่บังคับ)
     keyAoi  ส่วนสำคัญที่ใช้วัดความครอบคลุม { stem, fig, note, choices } — ค่าเริ่มต้นคือเปิดทุกส่วน */
window.QUIZ = [
  {
    id: 1, topic: 'การอ่านประกาศ', key: 'C',
    stem: 'Read the notice. What time does the library close on **Saturdays**?',
    note: { title: 'LIBRARY NOTICE', text: 'From 1 June, the library will open at 8:00 and close at 20:00 on weekdays. On Saturdays, it will close at 16:00. The library is closed on Sundays and public holidays.' },
    choices: ['8:00', '12:00', '16:00', '20:00']
  },
  {
    id: 2, topic: 'ความหมายของคำศัพท์', key: 'A',
    stem: '“The new students were asked to **submit** their assignments before the deadline.”\nThe word “submit” is closest in meaning to …',
    choices: ['hand in', 'write down', 'look up', 'give up']
  },
  {
    id: 3, topic: 'การอ่านค่าจากกราฟ', key: 'B',
    stem: 'The bar chart shows the number of visitors to a university library from January to June. In which month did the library have the **most** visitors?',
    chart: { title: 'Library visitors, January–June', type: 'v', max: 1400, ticks: [0, 400, 800, 1200],
      data: [['ม.ค.', 820], ['ก.พ.', 760], ['มี.ค.', 1220], ['เม.ย.', 1080], ['พ.ค.', 690], ['มิ.ย.', 530]] },
    note: { title: '', text: 'Note: The numbers are rounded to the nearest ten.' },
    choices: ['January', 'March', 'April', 'June']
  },
  {
    id: 4, topic: 'การอ่านอีเมล', key: 'D',
    stem: 'Read the email. Why does Mia want to change the meeting?',
    note: { title: 'From: Mia · To: Dan', text: 'Hi Dan, I’m sorry, but I can’t make it to our meeting on Tuesday morning. I have a dentist appointment that I booked weeks ago. Could we move it to Thursday afternoon? Thanks, Mia' },
    choices: ['She is on holiday.', 'She has a class.', 'The meeting room is busy.', 'She has an appointment.']
  },
  {
    id: 5, topic: 'การอ่านแผนภูมิ', key: 'A',
    stem: 'The graph shows how 200 students travel to campus. Which is the **second** most common way?',
    chart: { title: 'How students travel to campus (n = 200)', type: 'h', max: 100,
      data: [['Motorbike', 90], ['Bus', 50], ['Walking', 36], ['Bicycle', 24]] },
    choices: ['Bus', 'Walking', 'Motorbike', 'Bicycle']
  }
];

/* รายงานผู้สอน: ผู้เข้าร่วม 24 คน */
window.REPORT = {
  exam: 'English Reading ชุดที่ 1', n: 24,
  items: [
    { id: 1, correct: 20, time: 38, cover: [20, 22], usable: 22, flag: null, obs: '—',
      split: [19, 3], aoi: { stem: 100, fig: 95, choices: 100 }, figLabel: 'ข้อความประกาศ',
      dwell: { stem: [8, 10], fig: [18, 21], choices: [9, 12] },
      answers: { A: 1, B: 2, C: 20, D: 1 },
      paths: { ok: { n: [15, 19], p: ['โจทย์', 'ประกาศ', 'ตัวเลือก'] }, no: { n: [2, 3], p: ['โจทย์', 'ตัวเลือก', 'ประกาศ', 'ตัวเลือก'] } },
      revisit: [0.8, 1.7], excluded: { face: 1, head: 1 },
      note: 'ผู้สอบส่วนใหญ่ตอบถูกและมองส่วนสำคัญครบ ยังไม่พบรูปแบบที่ควรทบทวนเป็นพิเศษ' },
    { id: 2, correct: 17, time: 52, cover: [18, 21], usable: 21, flag: null, obs: '—',
      split: [15, 6], aoi: { stem: 100, choices: 100 },
      dwell: { stem: [14, 19], choices: [16, 24] },
      answers: { A: 17, B: 3, C: 2, D: 2 },
      paths: { ok: { n: [12, 15], p: ['โจทย์', 'ตัวเลือก'] }, no: { n: [4, 6], p: ['โจทย์', 'ตัวเลือก', 'โจทย์', 'ตัวเลือก'] } },
      revisit: [1.1, 2.4], excluded: { face: 2, head: 1 },
      note: 'ผู้ตอบผิดส่วนหนึ่งเลือก B (write down) <b>อาจ</b>ทบทวนบริบทการใช้คำว่า “submit”' },
    { id: 3, correct: 9, time: 74, cover: [19, 21], usable: 21, flag: 'review', obs: 'มองส่วนสำคัญครบแต่ตอบผิด 11 จาก 13 คน',
      split: [8, 13], aoi: { stem: 100, fig: 90, choices: 100 }, figLabel: 'กราฟ',
      dwell: { stem: [21, 24], fig: [12, 18], choices: [15, 27] },
      answers: { A: 1, B: 9, C: 11, D: 3 },
      paths: { ok: { n: [6, 8], p: ['โจทย์', 'กราฟ', 'ตัวเลือก'] }, no: { n: [7, 13], p: ['โจทย์', 'ตัวเลือก', 'กราฟ', 'ตัวเลือก'] } },
      revisit: [1.6, 3.1], excluded: { face: 2, head: 1 },
      note: 'ผู้ตอบผิดส่วนใหญ่มองกราฟครบ แต่เลือก C ซึ่งเป็นเดือนที่มีผู้ใช้สูงเป็นอันดับสอง <b>อาจ</b>ทบทวนการอ่านค่าจากกราฟ หรือตรวจความชัดของแกนกราฟ' },
    { id: 4, correct: 16, time: 47, cover: null, usable: 14, flag: 'insufficient', obs: 'ข้อมูลการมองไม่เพียงพอสำหรับการวิเคราะห์',
      answers: { A: 2, B: 3, C: 3, D: 16 }, excluded: { face: 6, head: 4 } },
    { id: 5, correct: 13, time: 61, cover: [13, 20], usable: 20, flag: 'review', obs: 'พื้นที่กราฟถูกมองข้าม',
      split: [11, 9], aoi: { stem: 100, fig: 65, choices: 100 }, figLabel: 'กราฟ',
      dwell: { stem: [16, 18], fig: [14, 6], choices: [14, 22] },
      answers: { A: 13, B: 6, C: 3, D: 2 },
      paths: { ok: { n: [8, 11], p: ['โจทย์', 'กราฟ', 'ตัวเลือก'] }, no: { n: [6, 9], p: ['โจทย์', 'ตัวเลือก'] } },
      revisit: [1.4, 1.2], excluded: { face: 3, head: 1 },
      note: 'ผู้ตอบผิด 6 จาก 9 คนไม่พบการมองพื้นที่กราฟ <b>อาจ</b>ตรวจว่าตำแหน่งหรือขนาดของกราฟชัดเจนพอหรือไม่' }
  ]
};
