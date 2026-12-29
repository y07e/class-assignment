// 구글 서비스를 흉내 내어 google/Code.gs 를 그대로 시험한다
import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';
const src=readFileSync(new URL('../google/Code.gs',import.meta.url),'utf8');
function server({rows=[['27205','박하윤','140512','5','9','증산초'],['027001','김민지A','2014-03-05','1','3','양주초'],['27002','이시험','141120','7','18','']],from='2027-02-10 10:00',to='2027-02-26 17:00',now='2027-02-12T09:00:00+09:00'}={}){
  const props={},clock={t:Date.parse(now)},alerts=[];class D extends Date{constructor(...a){a.length?super(...a):super(clock.t);}static now(){return clock.t;}}
  const sheet=v=>({getLastRow:()=>v.length,getRange:(r,c,n,m)=>({getDisplayValues:()=>v.slice(r-1,r-1+n).map(x=>Array.from({length:m},(_,i)=>String(x[c-1+i]??'')))})});
  const S={명단:sheet([['h'],...rows]),설정:sheet([['학교','양산여자중학교'],['학년도','2027'],['조회 시작',from],['조회 마감',to]])};
  const g={SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:n=>S[n]}),getUi:()=>({alert:m=>alerts.push(m)})},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperties:o=>Object.assign(props,o),deleteProperty:k=>delete props[k],deleteAllProperties:()=>Object.keys(props).forEach(k=>delete props[k])})},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
    Utilities:{DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(_,s)=>[...createHash('sha256').update(s).digest()].map(x=>x>127?x-256:x),formatDate:x=>x.toISOString()},
    ContentService:{MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>t})},Date:D};
  const M=new Function(...Object.keys(g),src+'\nreturn{doGet,doPost,inspect,unlockAll}')(...Object.values(g));
  return{ask:(no,name,birth)=>JSON.parse(M.doPost({postData:{contents:JSON.stringify({no,name,birth})}})),raw:t=>JSON.parse(M.doPost({postData:{contents:t}})),get:()=>JSON.parse(M.doGet()),M,clock,props,alerts};
}
test('세 가지가 맞으면 본인 결과만 보낸다',()=>{assert.deepEqual(server().ask('27205','박하윤','140512'),{ok:true,no:'27205',name:'박하윤',cls:'5',num:'9',school:'증산초'});});
test('하나라도 틀리면 같은 답을 한다',()=>{const s=server();for(const q of[['27205','박하윤','140513'],['27002','박하윤','140512'],['27205','이시험','140512'],['99999','없는이','140101']])assert.deepEqual(s.ask(...q),{ok:false,why:'none'});});
test('앞자리 0, 띄어쓰기, 8자리, 이름 뒤 구분 글자를 받아 준다',()=>{const s=server();assert.ok(s.ask('27001',' 김 민지','20140305').ok);assert.ok(s.ask('027001','김민지A','140305').ok);});
test('5번 틀리면 맞는 정보도 30분 잠기고 풀린다',()=>{const s=server();for(let i=0;i<5;i++)assert.equal(s.ask('27205','박하윤','14010'+(i+1)).why,'none');const r=s.ask('27205','박하윤','140512');assert.equal(r.why,'locked');assert.equal(r.minutes,30);s.clock.t+=31*6e4;assert.ok(s.ask('27205','박하윤','140512').ok);});
test('번호를 바꿔 가며 찔러도 이름으로 잠긴다',()=>{const s=server();let n=0;for(let i=0;i<250;i++)if(s.ask(String(27100+i),'박하윤','140512').why==='none')n++;assert.ok(n<=5);});
test('하루 종일 시도해도 30번을 넘지 못한다',()=>{const s=server();let n=0;for(let i=0;i<24*60;i++){s.clock.t+=6e4;if(s.ask(String(30000+i),'박하윤','140512').why==='none')n++;}assert.ok(n<=30,String(n));});
test('없는 학생도 똑같이 잠긴다',()=>{const s=server();for(let i=0;i<5;i++)s.ask('88888','없는이','140101');assert.equal(s.ask('88888','없는이','140101').why,'locked');});
test('맞게 조회하면 틀린 횟수가 지워진다',()=>{const s=server();for(let k=0;k<4;k++){for(let i=0;i<4;i++)s.ask('27205','박하윤','140101');assert.ok(s.ask('27205','박하윤','140512').ok);}});
test('기간 밖이거나 기간이 비면 열리지 않는다',()=>{for(const[o,w]of[[{now:'2027-02-10T09:59:00+09:00'},'before'],[{now:'2027-02-26T17:01:00+09:00'},'closed'],[{from:''},'ready'],[{to:'미정'},'ready'],[{from:'2027-03-01 10:00'},'ready']]){const s=server(o);assert.equal(s.ask('27205','박하윤','140512').why,w);assert.equal(s.get().state,w);}});
test('이상한 요청에 정보를 흘리지 않는다',()=>{const s=server();for(const t of['','null','{','[]','x'.repeat(600),'{"no":{"a":1},"name":["박하윤"],"birth":true}'])assert.equal(s.raw(t).ok,false);assert.ok(!JSON.stringify(s.get()).includes('박하윤'));assert.ok(!JSON.stringify(s.props).includes('박하윤'));});
test('자료 점검이 중복과 빈칸을 찾는다',()=>{const s=server({rows:[['1','가','140101','1','1',''],['1','나','','1','2','']]});s.M.inspect();assert.match(s.alerts[0],/3행: 빈칸/);assert.match(s.alerts[0],/배정번호가 2행과/);});
test('출신 초등학교 열이 없는 예전 시트도 조회된다',()=>{const s=server({rows:[['27205','박하윤','140512','5','9']]});assert.deepEqual(s.ask('27205','박하윤','140512'),{ok:true,no:'27205',name:'박하윤',cls:'5',num:'9',school:''});});
