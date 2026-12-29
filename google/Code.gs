/**
 * 신입생 반 배정 조회 서버 (구글 시트에 붙여 쓰는 Apps Script)
 * 이 시트 하나에만 접근합니다. 다른 구글 문서나 메일은 읽지 않습니다.
 * @OnlyCurrentDoc
 */
const ROSTER = '명단', CONFIG = '설정';
const HEAD = ['배정번호', '이름', '생년월일', '반', '번호', '출신 초등학교'];
const MAX_FAIL = 5, LOCK_MIN = 30, BUCKETS = 400, DAY = 24 * 60 * 60 * 1000;

/* ---------- 시트 메뉴 ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('반 배정 조회')
    .addItem('1. 처음 설정', 'setup').addItem('2. 가상 자료 넣기', 'putSample').addItem('3. 자료 점검', 'inspect')
    .addSeparator().addItem('조회 잠금 모두 풀기', 'unlockAll').addToUi();
}
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let r = ss.getSheetByName(ROSTER);
  if (!r) r = ss.insertSheet(ROSTER);
  r.getRange(1, 1, r.getMaxRows(), HEAD.length).setNumberFormat('@');
  r.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
  r.setFrozenRows(1);
  if (!ss.getSheetByName(CONFIG)) {
    const c = ss.insertSheet(CONFIG);
    c.getRange(1, 1, 4, 2).setNumberFormat('@').setValues([['학교', '양산여자중학교'], ['학년도', '2027'], ['조회 시작', ''], ['조회 마감', '']]);
    c.getRange(1, 3, 4, 1).setValues([[''], [''], ['예: 2027-02-10 10:00'], ['예: 2027-02-26 17:00']]);
    c.setColumnWidths(1, 3, 190);
  }
  SpreadsheetApp.getUi().alert('명단 시트와 설정 시트를 준비했습니다.');
}
function putSample() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), r = ss.getSheetByName(ROSTER), c = ss.getSheetByName(CONFIG), ui = SpreadsheetApp.getUi();
  if (!r || !c) return ui.alert('먼저 ‘1. 처음 설정’을 누르세요.');
  const rows = [['27205', '박하윤', '140512', '5', '9', '증산초'], ['27001', '김가상', '140305', '1', '3', '양주초'], ['27002', '이시험', '141120', '7', '18', '금오초']];
  // 가상 학생만 있을 때는 덮어쓰고, 다른 자료가 하나라도 있으면 건드리지 않는다
  if (readRoster().some(x => !rows.some(v => v[0] === x.no && v[1] === x.name))) return ui.alert('명단에 이미 자료가 있어 넣지 않았습니다.');
  r.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
  r.getRange(2, 1, rows.length, HEAD.length).setNumberFormat('@').setValues(rows);
  const f = d => Utilities.formatDate(d, 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
  c.getRange(3, 2, 2, 1).setNumberFormat('@').setValues([[f(new Date())], [f(new Date(Date.now() + 7 * DAY))]]);
  ui.alert('가상 학생 3명을 넣고 조회 기간을 오늘부터 7일로 정했습니다.');
}
function inspect() {
  const L = readRoster(), s = readConfig(), out = [], seen = {};
  L.forEach(x => {
    if (!x.no || !x.name || x.birth.length !== 6 || !/^\d+$/.test(x.cls) || !/^\d+$/.test(x.num)) out.push(x.row + '행: 빈칸이 있거나 형식이 다릅니다.');
    if (x.no && seen[x.no]) out.push(x.row + '행: 배정번호가 ' + seen[x.no] + '행과 같습니다.');
    seen[x.no] = x.row;
  });
  const state = { ready: '조회 기간이 비었거나 형식이 달라 조회가 막혀 있습니다.', before: '아직 조회 시작 전입니다.', open: '지금 조회할 수 있습니다.', closed: '조회 기간이 끝났습니다.' }[stateOf(s)];
  SpreadsheetApp.getUi().alert('학생 ' + L.length + '명\n' + state + '\n\n' + (out.length ? out.slice(0, 20).join('\n') : '명단에서 잘못된 곳을 찾지 못했습니다.'));
}
function unlockAll() {
  PropertiesService.getScriptProperties().deleteAllProperties();
  SpreadsheetApp.getUi().alert('조회 잠금을 모두 풀었습니다.');
}

/* ---------- 자료 읽기 ---------- */
const cleanNo = v => String(v).normalize('NFKC').toUpperCase().replace(/[^0-9A-Z가-힣]/g, '').replace(/^0+(?=.)/, '');
const cleanName = v => { const n = String(v).normalize('NFC').replace(/\s/g, ''); return n.replace(/[(\[]?[A-Za-z0-9]{1,2}[)\]]?$/, '') || n; };
const cleanBirth = v => { const d = String(v).normalize('NFKC').replace(/\D/g, ''); return d.length === 8 ? d.slice(2) : d; };
function readRoster() {
  const r = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ROSTER);
  if (!r || r.getLastRow() < 2) return [];
  return r.getRange(2, 1, r.getLastRow() - 1, HEAD.length).getDisplayValues()
    .map((v, i) => ({ row: i + 2, no: cleanNo(v[0]), rawNo: v[0].trim(), name: cleanName(v[1]), rawName: v[1].trim(), birth: cleanBirth(v[2]), cls: v[3].trim(), num: v[4].trim(), school: v[5].trim() }))
    .filter(x => x.no || x.name);
}
function readConfig() {
  const c = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG), m = {};
  if (c) c.getRange(1, 1, 4, 2).getDisplayValues().forEach(v => { m[v[0].trim()] = v[1].trim(); });
  return { school: m['학교'] || '', year: m['학년도'] || '', from: kst(m['조회 시작']), to: kst(m['조회 마감']) };
}
function kst(t) {
  const m = /^(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D+(\d{1,2}):(\d{2})/.exec(t || '');
  if (!m) return NaN;
  const p = n => String(n).padStart(2, '0');
  return Date.parse(m[1] + '-' + p(m[2]) + '-' + p(m[3]) + 'T' + p(m[4]) + ':' + m[5] + ':00+09:00');
}
/* 기간을 읽지 못하면 열지 않는다 */
function stateOf(s) {
  const now = Date.now();
  if (!(s.from < s.to)) return 'ready';
  return now < s.from ? 'before' : now > s.to ? 'closed' : 'open';
}

/* ---------- 잠금: 배정번호와 이름마다 틀린 횟수를 센다 ----------
   있는 학생인지 드러나지 않도록 없는 번호와 이름도 똑같이 센다. 저장량이 늘지 않게 400칸으로 나눈다. */
function bucket(kind, v) {
  const h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, kind + '|' + v, Utilities.Charset.UTF_8);
  return kind + (((h[0] & 255) * 65536 + (h[1] & 255) * 256 + (h[2] & 255)) % BUCKETS);
}
/* 확인하기 전에 먼저 한 번 틀린 것으로 적고, 맞으면 지운다. 동시에 여러 번 보내도 횟수를 넘길 수 없다 */
function takeTry(keys) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const P = PropertiesService.getScriptProperties(), now = Date.now();
    const st = keys.map(k => { const s = JSON.parse(P.getProperty(k) || '{"n":0,"lv":0,"until":0,"t":0}'); return now - s.t > DAY && now > s.until ? { n: 0, lv: 0, until: 0, t: 0 } : s; });
    const until = Math.max.apply(null, st.map(s => s.until));
    if (until > now) return Math.ceil((until - now) / 60000);
    const o = {};
    st.forEach((s, i) => {
      s.n++; s.t = now;
      if (s.n >= MAX_FAIL) { s.until = now + LOCK_MIN * 60000 * Math.pow(2, Math.min(s.lv, 5)); s.lv++; s.n = 0; } // 다시 틀리면 30분, 1시간, 2시간으로 늘어난다
      o[keys[i]] = JSON.stringify(s);
    });
    P.setProperties(o);
    return 0;
  } finally { lock.releaseLock(); }
}
function clearTry(keys) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { const P = PropertiesService.getScriptProperties(); keys.forEach(k => P.deleteProperty(k)); } finally { lock.releaseLock(); }
}

/* ---------- 웹에서 부르는 곳 ---------- */
const reply = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
function doGet() {
  const s = readConfig(), f = t => isNaN(t) ? '' : Utilities.formatDate(new Date(t), 'Asia/Seoul', 'M월 d일 H시 mm분');
  return reply({ ok: true, school: s.school, year: s.year, state: stateOf(s), from: f(s.from), to: f(s.to) });
}
function doPost(e) {
  try {
    const text = e && e.postData && e.postData.contents || '';
    if (text.length > 500) return reply({ ok: false, why: 'input' });
    const q = JSON.parse(text), no = cleanNo(q.no || ''), name = cleanName(q.name || ''), birth = cleanBirth(q.birth || '');
    if (!no || !name || birth.length !== 6) return reply({ ok: false, why: 'input' });
    const state = stateOf(readConfig());
    if (state !== 'open') return reply({ ok: false, why: state });
    const keys = [bucket('b', no), bucket('n', name)], wait = takeTry(keys);
    if (wait) return reply({ ok: false, why: 'locked', minutes: wait });
    const hit = readRoster().filter(x => x.no === no && x.name === name && x.birth === birth);
    if (hit.length !== 1) return reply({ ok: false, why: 'none' });
    clearTry(keys);
    return reply({ ok: true, no: hit[0].rawNo, name: hit[0].rawName, cls: hit[0].cls, num: hit[0].num, school: hit[0].school });
  } catch (err) {
    return reply({ ok: false, why: 'error' }); // 오류 내용에 학생 정보가 섞이지 않도록 자세히 알리지 않는다
  }
}
