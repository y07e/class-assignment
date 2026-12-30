// 2학년 진급 반편성 시험 (모두 가상 학생)
import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';
const f=n=>readFileSync(new URL('../src/'+n,import.meta.url),'utf8');
const M=new Function(f('core.js')+f('io.js')+f('up-core.js')+'return{upSample,upSampleRows,upSheets,upRows,upCheck,upCandidates,upMove,upNumber,guessOut,hakbun,ko,upMoved,upKid,pairClash,outMemo}')();
const load=(rows,name='Sheet1')=>{const{L,byRoom}=M.upSheets([{name,rows}]);return M.upRows(byRoom||[L[0]],L[0].det);};
const str=R=>R.map(r=>r.map(String)),bad=w=>M.upCheck(w).filter(x=>x.level==='위반'),rosters=w=>w.S.map(s=>[s.name,s.cls,s.num,s.out].join()).sort();
test('표 형식 그대로 읽는다',()=>{const w=M.upSample(),r=load(str(M.upSampleRows(w)));assert.equal(r.S.length,236);assert.equal(r.classes,8);assert.equal(r.S.filter(s=>s.out).length,32);assert.deepEqual(r.notes,[]);
  assert.deepEqual(r.S.map(s=>[s.name,s.birth,s.cls,s.num1,s.pcls,s.pnum].join()),w.S.map(s=>[s.name,s.birth,s.cls,s.num1,s.pcls,s.pnum].join()));M.upNumber(r.S);assert.deepEqual(r.S.map(s=>s.num),r.S.map(s=>s.num1));});
test('제목 줄이 있거나 반별 시트로 나뉘어도 읽는다',()=>{const R=str(M.upSampleRows(M.upSample())),sheets=Array.from({length:8},(_,c)=>({name:`2-${c+1}`,rows:[['2학년 명단'],R[0].slice(1),...R.slice(1).filter(r=>+r[0]===c+1).map(r=>r.slice(1))]}));
  const{L,byRoom}=M.upSheets([...sheets,{name:'메모',rows:[['없음']]}]);assert.equal(byRoom.length,8);const r=M.upRows(byRoom,L[0].det);assert.equal(r.S.length,236);assert.equal(r.classes,8);assert.ok(r.S.every(s=>s.cls&&s.pcls));});
test('학번, 전출 칸, 분리 기호, 성적을 읽는다',()=>{const r=load([['학번','이름','생년월일','성적','반','전출','분리'],['10305','김가짜','2013-01-02','88.5','2반','O','A'],['1712','이가짜','130102-4000000','90','2','','A']]);
  assert.deepEqual(r.S.map(s=>[s.pcls,s.pnum,s.cls,s.out,s.score,s.birth]),[[3,5,2,true,88.5,'130102'],[7,12,2,false,90,'130102']]);assert.equal(r.pairs.length,1);assert.match(r.notes[0],/뒷자리/);});
test('전출 표시가 없으면 끝 번호로 짐작한다',()=>{const R=str(M.upSampleRows(M.upSample())).map((r,i)=>i?[...r.slice(0,7),'']:r),r=load(R),want=new Set(M.upSample().S.filter(s=>s.out).map(s=>s.name+s.birth)),g=M.guessOut(r.S);
  assert.ok(g.length>=24,String(g.length));assert.ok(g.every(s=>want.has(s.name+s.birth)));});
test('심어 둔 문제를 모두 찾는다',()=>{const L=M.upCheck(M.upSample()),n=(l,r)=>L.filter(x=>x.level===l&&x.rule===r).length;assert.equal(n('위반','동명이인'),1);assert.equal(n('위반','떨어뜨릴 학생'),1);assert.equal(n('확인','동명이인'),1);assert.equal(n('확인','쌍둥이인지 확인')>=1,true);assert.equal(L.filter(x=>x.kin).length,0);});
test('몰림이 30명에서 29명으로 줄어든 것은 해결로 세지 않는다',()=>{const w=M.upSample();w.S.forEach(s=>s.pcls=s.cls);const c=M.upCandidates(w,w.S.find(s=>!s.out)).find(x=>x.t);assert.ok(!c.solved.some(x=>x.kin));assert.ok(!c.made.some(x=>x.kin));});
test('추천대로 맞바꾸면 문제가 풀리고 인원과 번호 규칙이 지켜진다',()=>{const w=M.upSample(),size=()=>Array.from({length:8},(_,c)=>['전체','남음'].map(k=>w.S.filter(s=>s.cls===c+1&&(k==='전체'||!s.out)).length)).join(),a=size();
  for(let k=0;k<10&&bad(w).length;k++){const s=w.S.find(s=>s.id===bad(w)[0].ids[0]),c=M.upCandidates(w,s).find(x=>x.t);assert.equal(c.v,0);M.upMove(w,s,c.c,c.t,'x');}
  assert.equal(bad(w).length,0);assert.equal(size(),a);
  for(let c=1;c<=8;c++){const L=w.S.filter(s=>s.cls===c).sort((x,y)=>x.num-y.num);assert.deepEqual(L.map(s=>s.num),L.map((_,i)=>i+1));L.slice(1).forEach((s,i)=>{assert.ok(L[i].out<=s.out);if(L[i].out===s.out)assert.ok(M.ko(L[i].name,s.name)<=0);});}
  assert.ok(w.S.filter(M.upMoved).length<=4);});
test('후보를 살펴보는 것만으로는 명단이 바뀌지 않고, 되돌아오면 기록이 지워진다',()=>{const w=M.upSample(),a=rosters(w),s=w.S[10],from=s.cls,c=M.upCandidates(w,s).find(x=>x.t);assert.deepEqual(rosters(w),a);M.upMove(w,s,c.c,c.t,'이유');assert.equal(s.why,'이유');M.upMove(w,s,from,c.t);assert.deepEqual(rosters(w),a);assert.equal(s.why+s.mate+c.t.why,'');});
test('성적이 있으면 비슷한 학생을 먼저 추천한다',()=>{const w=M.upSample();w.S.forEach((s,i)=>s.score=50+i*7%50);const s=w.S.find(x=>!x.out),L=M.upCandidates(w,s).filter(x=>x.t&&!x.solved.length);assert.ok(L[0].diff<=3,String(L[0].diff));});
test('반 없는 학생은 넣을 반만 추천한다',()=>{const w=M.upSample(),s=w.S[0];s.cls=s.cls1=0;M.upNumber(w.S);assert.equal(s.num,0);const L=M.upCandidates(w,s);assert.equal(L.length,8);assert.equal(L[0].c,1);});
test('현재 학번',()=>{assert.equal(M.hakbun({pcls:3,pnum:5}),'10305');});
test('구글 안내서의 코드에 신입생용 문구가 없고 문법이 맞다',()=>{const t=readFileSync(new URL('../grade2/guide/index.html',import.meta.url),'utf8'),c=JSON.parse(/const CODE=(".*");\n/.exec(t)[1]);assert.ok(!/배정번호|초등학교|신입생/.test(c));new Function(c);assert.ok(!/배정번호|초등학교/.test(t.replace(c,'')));});
test('조회 화면에 신입생용 문구가 없다',()=>{const t=readFileSync(new URL('../grade2/lookup/index.html',import.meta.url),'utf8');assert.ok(!/배정번호|초등학교|신입생|1학년 \$\{s/.test(t));});

test('2학년용 구글 코드가 학번으로 조회되고 틀리면 막힌다',async()=>{const t=readFileSync(new URL('../grade2/guide/index.html',import.meta.url),'utf8'),src=JSON.parse(/const CODE=(".*");\n/.exec(t)[1]),{createHash}=await import('node:crypto'),props={};
  const sheet=v=>({getLastRow:()=>v.length,getRange:(r,c,n,m)=>({getDisplayValues:()=>v.slice(r-1,r-1+n).map(x=>Array.from({length:m},(_,i)=>String(x[c-1+i]??'')))})}),day=k=>new Date(Date.now()+k*864e5).toISOString().slice(0,10)+' 10:00';
  const S={명단:sheet([['h'],['10305','박하윤','130512','5','9','1학년 3반 5번']]),설정:sheet([['학교','양산여자중학교'],['학년도','2027'],['조회 시작',day(-2)],['조회 마감',day(2)]])};
  const g={SpreadsheetApp:{getActiveSpreadsheet:()=>({getSheetByName:n=>S[n]})},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperties:o=>Object.assign(props,o),deleteProperty:k=>delete props[k]})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},Utilities:{DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(_,s)=>[...createHash('sha256').update(s).digest()]},ContentService:{MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>t})}};
  const G=new Function(...Object.keys(g),src+'\nreturn{doPost}')(...Object.values(g)),ask=b=>JSON.parse(G.doPost({postData:{contents:JSON.stringify({no:'10305',name:'박하윤',birth:b})}}));
  assert.deepEqual(ask('130512'),{ok:true,no:'10305',name:'박하윤',cls:'5',num:'9',school:'1학년 3반 5번'});for(let i=0;i<5;i++)assert.equal(ask('130101').why,'none');assert.equal(ask('130512').why,'locked');});
test('제목이 1학년 현재 반, 1학년 현재 번호여도 읽는다',()=>{const r=load([['반','번호','성명','생년월일','1학년 현재 반','1학년 현재 번호'],['2','1','김가짜','130102','3','5']]);assert.deepEqual(r.S.map(s=>[s.cls,s.num1,s.pcls,s.pnum]),[[2,1,3,5]]);});
test('붙일 학생이 다른 반이면 알리고, 옮기면 풀린다',()=>{const w=M.upSample(),a=w.S.find(s=>s.cls===1&&!s.out),b=w.S.find(s=>s.cls===4&&!s.out);w.pairs=[];w.tog=[[a.id,b.id]];const f=()=>M.upCheck(w).filter(x=>x.rule==='붙일 학생');assert.equal(f()[0].level,'위반');
  const c=M.upCandidates(w,a).find(x=>x.t);assert.equal(c.c,4);assert.notEqual(c.t,b);M.upMove(w,a,c.c,c.t,'');assert.equal(f().length,0);b.out=true;b.cls=2;assert.equal(f()[0].level,'확인');});
test('붙이기로 한 동명이인은 문제로 세지 않는다',()=>{const w=M.upSample(),L=w.S.filter(s=>s.name==='김서연');w.tog=[[L[0].id,L[1].id]];assert.ok(!M.upCheck(w).some(x=>x.rule==='동명이인'&&x.level==='위반'));});
test('이어 보면 어긋나는 약속을 찾는다',()=>{assert.equal(M.pairClash([['a','c']],[['a','b']]),null);assert.deepEqual(M.pairClash([['a','c']],[['a','b'],['c','b']]),['a','c']);});
test('누른 학생 본인의 문제가 풀리는 반을 먼저 추천한다',()=>{const w=M.upSample(),a=w.S.find(s=>s.cls===1&&!s.out),b=w.S.find(s=>s.cls===4&&!s.out);w.tog=[[a.id,b.id]];const c=M.upCandidates(w,a).find(x=>x.t);assert.equal(c.c,4);assert.equal(c.v,0);});
test('전출 예정을 켜고 끄면 비고의 전출 문구만 바뀐다',()=>{for(const[m,on,off]of[['','삼산중 전출 예정',''],['쌍둥이','쌍둥이, 삼산중 전출 예정','쌍둥이'],['삼산중 전출','삼산중 전출',''],['건강 유의, 양산삼산중학교 전출 예정','건강 유의, 양산삼산중학교 전출 예정','건강 유의'],['전출 취소','삼산중 전출 예정',''],['쌍둥이 삼산중으로 전출','쌍둥이 삼산중으로 전출','쌍둥이'],['3월 전입','3월 전입, 삼산중 전출 예정','3월 전입']]){assert.equal(M.outMemo(m,true),on);assert.equal(M.outMemo(m,false),off);assert.equal(M.outMemo(M.outMemo(m,true),false),off);}});
