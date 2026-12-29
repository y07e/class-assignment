/* ===== 화면 ===== */
const $=s=>document.querySelector(s),h=s=>xe(s).replace(/'/g,'&#39;');
const fresh=()=>({year:2027,school:'양산여자중학교',S:[],o:DEFAULT_OPTS(),done:false,sample:false,moved:0});
let ST=fresh(),step='list',tab='board',undo=[],dirty=false,find='',showTags=true,showNo=true,onlyMoved=false,bad=[],pend=null,seen=new Set(),only={school:'',kind:''};
const showAll=()=>{find='';only={school:'',kind:''};};
// 띄어 쓴 말을 모두 포함하는 학생을 찾는다 (예: 금오초 김서연)
const match=(s,q)=>q.normalize('NFC').trim().split(/\s+/).every(w=>[s.name,s.no,s.school].some(v=>String(v).includes(w)));
const assigned=()=>ST.S.length>0&&ST.S.every(s=>s.cls),inClass=c=>ST.S.filter(s=>s.cls===c).sort((a,b)=>a.num-b.num),classes=()=>Array.from({length:ST.o.classes},(_,i)=>i+1);
const touch=()=>{dirty=true;};
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2800);};
function dialog(html,on){const d=$('#dlg');tip(null);d.classList.remove('wide','edit');dlgAt=performance.now();d.innerHTML=`<form method="dialog" class="dlg">${html}</form>`;d.onclose=null;if(!d.open)d.showModal();on&&on(d);return d;}
const shut=()=>$('#dlg').close();
// 버튼을 두 번 누르면 두 번째 클릭이 방금 열리거나 닫힌 창 뒤의 다른 학생을 누르게 되므로 버린다
let dlgAt=-1e4;$('#dlg').addEventListener('close',()=>dlgAt=performance.now());
document.addEventListener('click',e=>{if(e.detail>1&&performance.now()-dlgAt<800){e.preventDefault();e.stopPropagation();}},true);
// 닫힘 이벤트는 늦게 오므로, 그사이 새 창이 열렸으면 무시한다
const closed=(d,f)=>{d.onclose=()=>{if(!d.open)f();};};
const ask=(title,body,yes)=>new Promise(r=>dialog(`<h2>${h(title)}</h2><p class="gap">${body}</p><div class="foot"><button class="btn" value="">취소</button><button class="btn main" value="y">${h(yes)}</button></div>`,d=>{d.returnValue='';closed(d,()=>r(d.returnValue==='y'));}));
const askPw=(title,body,yes,twice)=>new Promise(r=>dialog(`<h2>${h(title)}</h2><p class="gap">${body}</p><div class="fields gap"><label class="field">비밀번호<input type="password" id="p1" autocomplete="off"></label>${twice?'<label class="field">한 번 더<input type="password" id="p2" autocomplete="off"></label>':''}</div><p class="err" role="alert"></p><div class="foot"><button class="btn" type="button" id="no">취소</button><button class="btn main" type="submit">${h(yes)}</button></div>`,d=>{let ok=null;closed(d,()=>r(ok));$('#no').onclick=shut;$('#p1').focus();d.querySelector('form').onsubmit=e=>{const p=$('#p1').value;let m='';if(twice&&p.length<4)m='비밀번호를 4자 이상 입력하세요.';else if(twice&&p!==$('#p2').value)m='두 비밀번호가 다릅니다.';else if(!p)m='비밀번호를 입력하세요.';if(m){e.preventDefault();$('#dlg .err').textContent=m;}else ok=p;};}));
function download(data,name,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3e4);}
const XL='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',yn=b=>b?'O':'';

function head(){
  $('#title').textContent=`${ST.school} ${ST.year}학년도 1학년 반 편성`;document.title=$('#title').textContent;
  $('#save').disabled=!ST.S.length;$('#home').hidden=!ST.S.length;
  const t=[['list','1. 명단'],['rule','2. 기준'],['result','3. 편성 결과']].map(([k,t])=>`<button data-step="${k}" ${step===k?'aria-current="page"':''} ${k!=='list'&&!ST.S.length||k==='result'&&!assigned()?'disabled':''}>${t}</button>`).join('');
  if(head.t!==t)$('nav').innerHTML=head.t=t;
}
let shown='';
function render(){const at=step+(step==='result'?tab:''),b=$('main .hall'),pos=b&&shown===at?[b.scrollLeft,b.scrollTop]:null;bad=check(ST.S,ST.o);head();$('main').innerHTML={list:vList,rule:vRule,result:vResult}[step]();fit();
  if(pos){const n=$('main .hall');if(n)[n.scrollLeft,n.scrollTop]=pos;}shown=at;}
function vList(){
  if(!ST.S.length){
    const row=(v,c)=>`<tr${c?` class="${c}"`:''}>${v.map(x=>`<td>${x}</td>`).join('')}</tr>`,E=['','','',''];
    return`<div class="start"><div class="intro"><h2>신입생 명단을 넣으면 반 편성이 시작됩니다</h2>
    <p class="sub">초등학교 배정 명단 파일을 고르세요. 명단은 이 컴퓨터 안에서만 처리되고 인터넷으로 전송되지 않습니다.</p>
    <button class="btn main big" data-act="pick">명단 파일 선택</button>
    <dl><div><dt>명단 파일이 아직 없다면</dt><dd><button class="btn text" data-act="template">빈 양식 받기</button></dd></div><div><dt>먼저 써 보고 싶다면</dt><dd><button class="btn text" data-act="sample">가상 명단으로 시험하기</button></dd></div></dl></div>
    <div class="sheet" id="drop"><table><caption>명단에 필요한 항목 (예시)</caption><thead><tr>${['배정번호','이름','생년월일','출신 초등학교'].map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${row(['27001','김가상','140305','양주초'])}${row(['27002','이시험','141120','금오초'])}${row(['27003','박예시','140512','증산초'])}</tbody><tbody aria-hidden="true">${row(E).repeat(5)}</tbody></table>
    <p class="here"><b>명단 파일을 여기에 놓아도 됩니다</b>엑셀(.xlsx), CSV</p><p class="warn">주민번호 뒷자리는 넣지 마세요.</p></div></div>`;
  }
  const S=ST.S,sg=[...schoolGroups(S)],tw=new Map(),cnt=new Map(),inf=new Map();
  twinGroups(S).filter(g=>ST.o.twinChoice[g.key]!=='no').forEach(g=>g.members.forEach(i=>tw.set(S[i],g.members.filter(j=>j!==i).map(j=>S[j].name).join(', '))));
  S.forEach(s=>s.no&&cnt.set(s.no,(cnt.get(s.no)||0)+1));
  // 비었거나 겹친 칸: 편성은 되지만 학생 조회에는 꼭 필요하므로 먼저 알린다
  S.forEach(s=>inf.set(s,{sep:sepWith(S,s).map(x=>x.name).join(', '),no:!s.no?'없음':cnt.get(s.no)>1?s.no+' 겹침':'',birth:/^\d{6}$/.test(s.birth)?'':s.birth||'없음',school:s.school?'':'없음',twin:!tw.has(s)&&s.twin?'확인 필요':''}));
  const lack=s=>{const x=inf.get(s);return x.no||x.birth||x.school||x.twin;};
  const K=[...CATS.map(([k,n])=>[k,n,s=>s[k]]),['twin','쌍둥이',s=>tw.has(s)],['sep','떨어뜨릴 학생',s=>inf.get(s).sep],['room','지정·제외 반',s=>s.fix||s.avoid.length],['lack','확인할 학생',lack]].map(x=>[...x,S.filter(x[2]).length]).filter(x=>x[3]);
  if(only.school&&!sg.some(x=>x[0]===only.school))only.school='';if(!K.some(x=>x[0]===only.kind))only.kind='';
  const kind=K.find(x=>x[0]===only.kind),L=S.filter(s=>(!only.school||s.school===only.school)&&(!kind||kind[2](s))&&(!find.trim()||hit(s))),nl=K.find(x=>x[0]==='lack')?.[3],narrowed=only.school||kind||find.trim();
  const cell=(v,w)=>`<td${w?' class="warn"':''}>${h(w||v)}</td>`,put=assigned(),sb=(n,v,t)=>`<button data-only="school" data-v="${h(v)}" aria-pressed="${only.school===v}"><span>${h(t)}</span><b>${n}</b></button>`;
  return`<div class="verdict"><div><h2>신입생 ${S.length}명</h2><p class="sub">${ST.sample?'가상 명단입니다. ':''}초등학교 ${sg.length}곳에서 왔습니다. ${nl?`<button class="btn text badc" data-only="kind" data-v="lack">빠지거나 겹친 내용이 있는 학생 ${nl}명 보기</button>`:'배정번호, 생년월일, 초등학교가 모두 있습니다.'}</p></div>
  <div class="bar"><button class="btn" data-act="pick">다른 명단 불러오기</button><button class="btn" data-act="add">${ST.done?'추가 배정 학생 넣기':'학생 추가'}</button><button class="btn main" data-step="rule">기준 정하기</button></div></div>
  <div class="roster"><aside><h3>출신 초등학교</h3><p class="sub">같은 학교가 다른 이름으로 나뉘어 있지 않은지 확인하세요.</p><div class="schools" role="group" aria-label="초등학교별로 보기">${sb(S.length,'','전체')}${sg.map(([n,g])=>sb(g.length,n,n)).join('')}</div></aside>
  <section><div class="bar tools"><input id="find" value="${h(find)}" placeholder="이름, 배정번호, 학교 찾기" aria-label="찾기"><div class="chips" role="group" aria-label="항목별로 보기">${K.map(([k,n,,c])=>`<button data-only="kind" data-v="${k}" aria-pressed="${only.kind===k}">${n} ${c}</button>`).join('')}</div></div>
  <div class="hint"><p>${narrowed?`<b role="status">${L.length}명</b>을 보고 있습니다. <button class="btn text" data-act="all">전체 보기</button>`:'<b>학생을 누르세요.</b> 지원 여부, 쌍둥이, 떨어뜨릴 학생, 지정 반을 정할 수 있습니다.'}</p></div>
  <div class="hall kids"><table><thead><tr>${['배정번호','이름','생년월일','출신 초등학교',...(put?['편성']:[]),'지원','쌍둥이','떨어뜨릴 학생','지정·제외 반','비고'].map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${L.map(s=>{const x=inf.get(s);return`<tr class="pick" tabindex="0" data-edit="${h(s.id)}">${cell(s.no,x.no)}<td class="name">${h(s.name)}</td>${cell(s.birth,x.birth)}${cell(s.school,x.school)}${put?`<td>${s.cls}반 ${s.num}번</td>`:''}<td class="wrap">${CATS.filter(([k])=>s[k]).map(([,n])=>`<span class="tag">${n}</span>`).join(' ')}</td>${cell(tw.get(s)||'',x.twin)}<td class="wrap">${h(x.sep)}</td><td class="wrap">${[s.fix?`<b>${s.fix}반 지정</b>`:'',s.avoid.length?s.avoid.map(c=>c+'반').join(', ')+' 제외':''].filter(Boolean).join(', ')}</td><td class="wrap">${h(s.memo)}</td></tr>`;}).join('')||`<tr><td colspan="10">찾는 학생이 없습니다. 찾는 말이나 고른 항목을 바꿔 보세요.</td></tr>`}</tbody></table></div></section></div>`;
}
// 줄이기로 한 인원을 더해 똑같이 나눈 뒤 다시 뺀 값이 반별 예상 인원이다
function guess(c){const o=ST.o,t=ST.S.length+classes().reduce((a,k)=>a+reduceOf(o,k-1),0),r=c?reduceOf(o,c-1):0,[a,b]=[Math.floor,Math.ceil].map(f=>Math.max(0,f(t/o.classes)-r));return a===b?`${a}명`:`${a}~${b}명`;}
const runText=()=>assigned()?'다시 편성하기':'반 편성하기',pairMax=()=>`${2*ST.o.classes-1}명`;
const vRooms=()=>classes().map(c=>`<div><b>${c}반</b><span data-guess="${c}">${guess(c)}</span><label><input type="number" min="0" max="10" data-reduce="${c-1}" value="${reduceOf(ST.o,c-1)}" aria-label="${c}반에서 줄일 인원" ${ST.done?'disabled':''}>명 적게</label></div>`).join('');
function vRule(){
  const o=ST.o,off=ST.done?'disabled':'',tw=twinGroups(ST.S),n=f=>ST.S.filter(f).length,must='<span class="must">항상 적용</span>';
  const chk=(k,t,d)=>`<label class="chk"><input type="checkbox" data-rule="${k}" ${o.rules[k]?'checked':''} ${off}><span><b>${t}</b>${d?`<span class="sub">${d}</span>`:''}</span></label>`;
  const set=n(x=>x.sep||x.fix||x.avoid.length),sp=n(x=>x.special&&!x.fix);
  const twins=tw.length?`<div class="twins"><p><b>쌍둥이 확인</b> <span class="sub">명단에 표시되었거나 성, 생년월일, 초등학교가 같은 학생입니다.</span></p>${tw.map(g=>`<div><b>${g.members.map(i=>h(ST.S[i].name)).join(', ')}</b><span class="sub">${h(ST.S[g.members[0]].school)}${g.sure?'':', 확인 필요'}</span><select data-twin="${h(g.key)}" aria-label="${g.members.map(i=>h(ST.S[i].name)).join(', ')} 배정 방법" ${off}>${[['sep','다른 반'],['same','같은 반 희망'],['no','쌍둥이 아님']].map(([v,t])=>`<option value="${v}" ${(o.twinChoice[g.key]||'sep')===v?'selected':''}>${t}</option>`).join('')}</select></div>`).join('')}</div>`:'<p class="sub">명단에서 쌍둥이로 보이는 학생을 찾지 못했습니다.</p>';
  const L=[
    ['따로 정한 학생',must,`<p class="sub">분리 대상, 지정 반, 제외 반입니다. ${set?`지금 ${set}명이 입력되어 있습니다.`:'아직 입력한 학생이 없습니다.'} <button class="btn text" data-step="list">명단에서 입력</button></p>${sp?`<p class="badc">특수교육 학생 ${sp}명의 지정 반이 비어 있습니다. 특수교사와 정했다면 명단에서 입력하세요.</p>`:''}`],
    ['쌍둥이와 동명이인','',chk('twin','쌍둥이는 다른 반')+chk('name','동명이인은 다른 반','김민지A, 김민지B처럼 표시된 이름도 같은 이름으로 봅니다.')+twins],
    ['학급 인원',must,'<p class="sub">모든 반의 인원을 고르게 맞춥니다. 특정 반을 적게 두려면 ‘학급과 인원’에서 정하세요.</p>'],
    ['다문화와 지원이 필요한 학생','',chk('multi','다문화 학생 고르게 배분',`${n(x=>x.multi)}명`)+chk('support','지원이 필요한 학생 고르게 배분',`한국어 지원 ${n(x=>x.korean)}명, 특수교육 ${n(x=>x.special)}명, 건강·생활 지원 ${n(x=>x.care)}명을 각각 나눕니다.`)],
    ['출신 초등학교','',chk('small','같은 초등학교 출신을 2명 이상 함께',`3명 이하는 한 반에, 4명부터 <span id="pm">${pairMax()}</span>까지는 2명씩(홀수면 한 반만 3명) 묶습니다.`)+chk('school','출신 초등학교 고르게 배분')],
    ['가나다순',must,'<p class="sub">가나다순으로 반을 나눈 뒤, 위 기준에 맞도록 학생을 옮깁니다.</p>']];
  return`<div class="plan"><section><h2>편성 기준</h2><p class="sub lead">기준이 서로 부딪치면 번호가 앞선 것을 먼저 지킵니다.</p>
  ${ST.done?'<p class="gap badc"><b>확정된 편성입니다. 기준을 바꾸려면 편성 결과에서 확정을 푸세요.</b></p>':''}
  <ol class="ladder">${L.map(([t,m,b])=>`<li><div class="rung"><h3>${t}</h3>${m}</div>${b}</li>`).join('')}</ol></section>
  <aside><h3>학급과 인원</h3><div class="basics"><label class="field">학교 이름<input data-meta="school" value="${h(ST.school)}"></label><label class="field">학년도<input data-meta="year" type="number" value="${ST.year}"></label><label class="field">학급 수<input data-meta="classes" type="number" min="2" max="20" value="${o.classes}" ${off}></label></div>
  <p class="total">신입생 <b>${ST.S.length}명</b>, 한 반에 <b data-guess="0">${guess(0)}</b></p><p class="sub">특수교육 학생이 있는 반처럼 적게 둘 반은 아래에서 줄이세요.</p>
  <div class="rooms" id="rooms">${vRooms()}</div><button class="btn main big" data-act="run" ${off}>${runText()}</button></aside></div>`;
}
function vResult(){
  const n=l=>bad.filter(x=>x.level===l).length,v=n('위반'),w=n('확인'),L=classes().map(c=>inClass(c).length),lo=Math.min(...L),hi=Math.max(...L),mk=movedKids().length;
  return`<div class="verdict"><div><h2 class="${v?'badc':''}">${v?`반드시 고칠 곳이 ${v}건 있습니다`:ST.done?'편성을 확정했습니다':'필수 기준을 모두 지켰습니다'}</h2>
  <p class="sub">${ST.done&&v?'이미 확정한 편성입니다. ':''}${ST.sample?'가상 명단 ':''}${ST.S.length}명을 ${ST.o.classes}개 반에 ${lo===hi?lo:lo+'~'+hi}명씩 나눴습니다.${v||w?` <button class="btn text" data-tab="check">${v?'고칠 곳 보기':`살펴볼 곳 ${w}건 보기`}</button>`:''}</p></div>
  <div class="bar"><button class="btn" data-act="print">명렬표 인쇄</button><button class="btn" data-act="excel">엑셀로 저장</button>${ST.done?'<button class="btn main" data-act="lookup">학생 조회 준비</button>':'<button class="btn main" data-act="confirm">편성 확정</button>'}</div></div>
  <div class="bar tools"><div class="seg" role="group" aria-label="보기">${[['board','반별 명단'],['stat','통계'],['check',`점검 ${bad.length}건`]].map(([k,t])=>`<button data-tab="${k}" aria-pressed="${tab===k}">${t}</button>`).join('')}</div>${tab==='board'?`<input id="find" value="${h(find)}" placeholder="이름, 배정번호, 학교 찾기" aria-label="찾기">${find.trim()?`<span role="status">${ST.S.filter(hit).length}명 찾음</span>`:''}<label class="bar"><input type="checkbox" id="nos" ${showNo?'checked':''}>배정번호</label><label class="bar"><input type="checkbox" id="tags" ${showTags?'checked':''}>학생 특성</label>${mk?`<label class="bar movedkey"><input type="checkbox" id="om" ${onlyMoved?'checked':''}>직접 옮긴 ${mk}명만 보기</label>`:''}`:''}<span class="push"></span>
  ${ST.done?'<button class="btn" data-act="add">추가 배정 학생 넣기</button><button class="btn" data-act="open">확정 풀기</button>':`<button class="btn" data-act="undo" ${undo.length?'':'disabled'}>되돌리기</button><button class="btn" data-act="again">다른 배치 보기</button>`}</div>
  ${{board:vBoard,stat:vStat,check:vCheck}[tab]()}`;
}
const hit=s=>!!find.trim()&&match(s,find);
function vBoard(){
  const ids=new Set(bad.filter(x=>x.level==='위반').flatMap(x=>x.ids));
  const{sep}=buildPairs(ST.S,ST.o),dup=new Set(sep.filter(p=>p.kind==='동명이인').flatMap(p=>[p.a,p.b]).map(i=>ST.S[i].id)),tw=new Set(twinGroups(ST.S).filter(g=>ST.o.twinChoice[g.key]!=='no').flatMap(g=>g.members).map(i=>ST.S[i].id));
  const T=[['다','다문화',s=>s.multi],['한','한국어 지원',s=>s.korean],['특','특수교육',s=>s.special],['건','건강·생활',s=>s.care],['쌍','쌍둥이',s=>tw.has(s.id)],['동','동명이인',s=>dup.has(s.id)],['분','분리',s=>s.sep]];
  const tags=s=>{const m=T.filter(x=>x[2](s)).map(x=>x[0]).join('');return(m?`<span class="tag">${m}</span>`:'')+(ids.has(s.id)?'<span class="tag vio">위반</span>':'')+(s.from?`<span class="tag mvt">${s.from}반에서</span>`:'');};
  const kid=s=>`<button class="kid ${ids.has(s.id)?'bad':''} ${hit(s)||seen.has(s.id)?'hit':''} ${s.from?'moved':''}" data-move="${h(s.id)}"><span class="no">${s.num}</span><span class="nm">${h(s.name)}</span>${showNo&&s.no?`<span class="an">${h(s.no)}</span>`:''}${showTags&&tags(s)?`<span class="tags">${tags(s)}</span>`:''}</button>`;
  const C=classes(),rows=Math.max(...C.map(c=>inClass(c).length));
  return`<div class="hint"><p>${ST.done?'이름을 누르면 학생 정보를 볼 수 있습니다.':'<b>바꾸고 싶은 학생의 이름을 누르세요.</b> 바꾸기 좋은 다른 반 학생을 추천합니다.'}</p>${showTags?`<ul class="key" aria-label="학생 특성 표시">${T.filter(x=>ST.S.some(x[2])).map(x=>`<li><span class="tag">${x[0]}</span>${x[1]}</li>`).join('')}</ul>`:''}</div>
  <div class="hall ${onlyMoved&&movedKids().length?'only':''}" style="--c:${C.length};--r:${rows}"><div class="signs">${C.map(c=>`<div class="sign"><span class="plate">1 - ${c}</span><small>${inClass(c).length}명</small></div>`).join('')}</div>
  <div class="board">${C.map(c=>`<section class="room" aria-label="${c}반">${inClass(c).map(kid).join('')}</section>`).join('')}</div></div>
  <p class="sub gap">편성 번호 ${ST.o.seed}. 가나다순으로 나눈 처음 배열에서 ${ST.moved}명을 조정했습니다.</p>`;
}
function statRows(){
  const C=classes(),row=(t,f,limit)=>({t,a:C.map(c=>ST.S.filter(s=>s.cls===c&&f(s)).length),limit});
  return[row('학급 인원',()=>true),...CATS.map(([k,t])=>row(t,s=>s[k],true)),...[...schoolGroups(ST.S)].map(([n,g])=>row(n,s=>s.school===n,!isSmall(g.length,ST.o)))];
}
function vStat(){
  const R=statRows(),k=1+CATS.length,sum=r=>r.a.reduce((a,b)=>a+b,0),n=ST.o.classes+2;
  const row=(r,shade)=>{const hi=Math.max(...r.a),lo=Math.min(...r.a),w=r.limit&&hi-lo>1;return`<tr><th scope="row">${h(r.t)}</th>${r.a.map(x=>`<td class="n ${w&&(x===hi||x===lo)?'warn':shade&&x?'s'+Math.min(x,4):''} ${x?'':'zero'}">${x}</td>`).join('')}<td class="n sum">${sum(r)}</td></tr>`;};
  const group=(t,L,shade)=>`<tbody><tr class="part"><th colspan="${n}" scope="rowgroup">${t}</th></tr>${L.map(r=>row(r,shade)).join('')}</tbody>`;
  return`<div class="hall stat"><table><thead><tr><th>구분</th>${classes().map(c=>`<th class="n"><span class="plate">1 - ${c}</span></th>`).join('')}<th class="n">합계</th></tr></thead>
  ${group('학급 인원과 지원 대상',R.slice(0,k))}${group('출신 초등학교 (신입생이 많은 순)',R.slice(k).sort((a,b)=>sum(b)-sum(a)),true)}</table></div>
  <p class="sub gap">파란색이 진할수록 같은 초등학교 학생이 많습니다. <span class="swatch">노란 칸</span>은 반별 차이가 2명 이상인 항목에서 가장 많거나 적은 반입니다. 소규모 학교는 함께 묶으므로 노란색으로 표시하지 않습니다.</p>`;
}
const LEVELS=[['위반','반드시 고칠 곳','필수 기준에 어긋납니다. 학생 이름을 눌러 다른 반 학생과 바꾸세요.'],['확인','살펴볼 곳','그대로 두어도 되지만 한 번 확인하세요.'],['참고','참고','고칠 필요가 없는 안내입니다.']];
function vCheck(){
  if(!bad.length)return'<p class="gap">어긋난 기준이 없습니다. 명렬표를 인쇄하거나 편성을 확정하세요.</p>';
  return LEVELS.map(([l,t,d])=>{const L=bad.filter(x=>x.level===l);return L.length?`<section class="issues ${l==='위반'?'must-fix':''}"><h3>${t} ${L.length}건</h3><p class="sub">${ST.done&&l==='위반'?'필수 기준에 어긋납니다. 바꾸려면 먼저 확정을 푸세요.':d}</p><ul>${L.map(x=>{const K=x.ids.map(i=>ST.S.find(s=>s.id===i)).filter(Boolean);return`<li><b>${h(x.rule)}</b><div><p>${h(x.text)}</p>${K.length?`<div class="who">${K.map(s=>`<button class="btn" data-move="${h(s.id)}">${s.cls}반 ${h(s.name)}</button>`).join('')}</div>`:''}</div>${K.length?`<button class="btn text" data-see="${bad.indexOf(x)}">명단에서 보기</button>`:''}</li>`;}).join('')}</ul></section>`:'';}).join('');
}
/* 반이 화면 폭에 다 들어가면 팻말을 위에 붙여 두고, 넘치면 가로로 밀어 본다 */
function fit(){const e=$('.hall');if(e){e.classList.add('fit');e.classList.toggle('fit',e.scrollWidth<=e.clientWidth+1);}}
addEventListener('resize',fit);

/* --- 명단 불러오기 --- */
async function openRoster(file){
  try{const sheets=(await readTable(file)).filter(s=>s.rows.some(r=>r.length));if(!sheets.length)throw Error('파일에 내용이 없습니다.');
    let k=sheets.findIndex(s=>detectHeader(s.rows).found);pend={sheets,k:Math.max(0,k)};pend.det=detectHeader(sheets[pend.k].rows);importDlg();
  }catch(e){dialog(`<h2>명단을 불러오지 못했습니다</h2><p class="gap">${h(e.message)}</p><div class="foot"><button class="btn main">확인</button></div>`);}
}
function importDlg(){
  const{sheets,k,det}=pend,rows=sheets[k].rows,head=Array.from(rows[det.y]||[]),r=det.map.name>=0?rowsToStudents(rows,det.y,det.map):{S:[],notes:['이름 열을 골라 주세요.']};pend.r=r;
  dialog(`<h2>열 이름 확인</h2><p class="sub">명단의 열을 알맞게 연결했는지 확인하세요. 없는 항목은 비워 두면 됩니다.</p>
  <div class="fields gap">${sheets.length>1?`<label class="field">시트<select id="sh">${sheets.map((s,i)=>`<option value="${i}" ${i===k?'selected':''}>${h(s.name)}</option>`).join('')}</select></label>`:''}<label class="field">제목이 있는 행<input id="hy" type="number" min="1" max="${rows.length}" value="${det.y+1}" style="width:90px"></label></div>
  <div class="grid2 gap">${FIELDS.map(([f,t])=>`<label class="field">${t}<select data-map="${f}"><option value="-1">없음</option>${head.map((c,i)=>`<option value="${i}" ${det.map[f]===i?'selected':''}>${h(colName(i)+'열 '+(c||''))}</option>`).join('')}</select></label>`).join('')}</div>
  <p class="gap"><b>학생 ${r.S.length}명</b>을 찾았습니다.${r.notes.length?` 확인할 내용 ${r.notes.length}건`:''}</p>${r.notes.length?`<ul class="notes">${r.notes.map(n=>`<li>${h(n)}</li>`).join('')}</ul>`:''}
  <div class="foot"><button class="btn" value="">취소</button><button class="btn main" type="button" id="imp" ${r.S.length?'':'disabled'}>명단 가져오기</button></div>`,d=>{
    closed(d,()=>{pend=null;});
    if($('#sh'))$('#sh').onchange=e=>{pend.k=+e.target.value;pend.det=detectHeader(sheets[pend.k].rows);importDlg();};
    $('#hy').onchange=e=>{const y=Math.max(0,Math.min(rows.length-1,(+e.target.value||1)-1));pend.det={y,map:detectHeader([rows[y]]).map};importDlg();};
    d.querySelectorAll('[data-map]').forEach(s=>s.onchange=()=>{det.map[s.dataset.map]=+s.value;importDlg();});
    $('#imp').onclick=()=>{const S=pend.r.S,keep={year:ST.year,school:ST.school};ST=Object.assign(fresh(),keep,{S});undo=[];showAll();step='list';touch();shut();render();toast(`${S.length}명을 가져왔습니다`);};});
}
const HEAD=['배정번호','이름','생년월일','출신 초등학교','다문화','한국어 지원','특수교육','건강·생활 지원','쌍둥이','분리','지정 반','제외 반','비고'];
const rosterRow=s=>[s.no,s.name,s.birth,s.school,yn(s.multi),yn(s.korean),yn(s.special),yn(s.care),s.twin,s.sep,s.fix||'',s.avoid.join(', '),s.memo];
const rosterBook=S=>writeXlsx([{name:'명단',rows:[HEAD,...S.map(rosterRow)],widths:[11,11,11,16,9,12,10,15,9,8,9,9,18]},{name:'작성 방법',rows:[['항목','적는 방법'],['생년월일','6자리(예: 140305). 주민번호 뒷자리는 적지 않습니다.'],['다문화·한국어 지원·특수교육·건강·생활 지원','해당하면 O'],['쌍둥이','형제끼리 같은 기호(예: 가). 비워 두면 후보를 자동으로 찾습니다.'],['분리','떨어뜨릴 학생끼리 같은 기호(예: A). 사유는 적지 않습니다.'],['지정 반·제외 반','반 번호만(예: 3)']],widths:[44,64]}]);

/* --- 학생 수정, 이동 --- */
function editDlg(s,isNew){
  const all=isNew?[...ST.S,s]:ST.S,C=classes(),o=ST.o,same=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
  const was={twin:twinWith(all,o,s),sep:sepWith(all,s)},now={twin:[...was.twin],sep:[...was.sep]};
  const linked=L=>L.every((x,i)=>L.slice(i+1).every(y=>sepWith(all,x).includes(y)));
  let fix=C.includes(s.fix)?s.fix:0,avoid=s.avoid.filter(c=>C.includes(c)),each=was.sep.length>1&&linked(was.sep),each0=each,way=was.twin.length?o.twinChoice[twinOf(all,s).key]||'sep':'sep';
  const row=(t,d,b)=>`<div class="opt"><div><b>${t}</b>${d?`<span class="sub">${d}</span>`:''}</div><div>${b}</div></div>`;
  const picker=(k,t)=>`<div data-pick="${k}"><div class="chosen"></div><input data-seek="${k}" placeholder="이름, 배정번호, 초등학교" aria-label="${t} 찾기" autocomplete="off"><div class="found" aria-live="polite"></div></div>`;
  dialog(`<h2>${isNew?(ST.done?'추가 배정 학생':'학생 추가'):h(s.name)+' 학생 정보'}</h2>${isNew&&ST.done?'<p class="sub">이미 확정된 반과 번호는 그대로 두고, 인원이 적은 반의 끝번호로 넣습니다.</p>':''}
  <div class="who4 gap">${[['no','배정번호'],['name','이름'],['birth','생년월일 6자리'],['school','출신 초등학교']].map(([k,t])=>`<label class="field">${t}<input data-f="${k}" value="${h(s[k])}" autocomplete="off"></label>`).join('')}</div>
  <div class="opts gap">${row('지원','',`<div class="checks">${CATS.map(([k,t])=>`<label><input type="checkbox" data-f="${k}" ${s[k]?'checked':''}>${t}</label>`).join('')}</div>`)}
  ${row('쌍둥이','쌍둥이인 학생을 고르세요.',picker('twin','쌍둥이'))}
  ${row('떨어뜨릴 학생','같은 반이 되면 안 되는 학생을 고르세요.',picker('sep','떨어뜨릴 학생'))}
  ${row('지정 반','반드시 이 반에 넣습니다.','<div class="chips" id="fix" role="group" aria-label="지정 반"></div>')}
  ${row('제외 반','이 반에는 넣지 않습니다. 여러 반을 골라도 됩니다.','<div class="chips" id="avoid" role="group" aria-label="제외 반"></div>')}
  ${row('비고','',`<input data-f="memo" value="${h(s.memo)}" aria-label="비고" autocomplete="off">`)}</div><p class="err" role="alert"></p>
  <div class="foot">${isNew||ST.done?'':'<button class="btn text badc" type="button" id="del" style="margin-right:auto">명단에서 빼기</button>'}<button class="btn" value="" type="button" id="no">취소</button><button class="btn main" type="submit">${isNew?'추가':'저장'}</button></div>`,d=>{
    d.classList.add('edit');$('#no').onclick=shut;
    const rooms=()=>{$('#fix').innerHTML=[0,...C].map(c=>`<button type="button" data-c="${c}" aria-pressed="${fix===c}">${c?c+'반':'없음'}</button>`).join('');$('#avoid').innerHTML=C.map(c=>`<button type="button" data-c="${c}" aria-pressed="${avoid.includes(c)}" ${fix===c?'disabled':''}>${c}반</button>`).join('');};
    const press=(id,f)=>$(id).onclick=e=>{const b=e.target.closest('[data-c]');if(!b||b.disabled)return;f(+b.dataset.c);rooms();$(`${id} [data-c="${b.dataset.c}"]`).focus();};
    press('#fix',c=>{fix=c;avoid=avoid.filter(x=>x!==c);});press('#avoid',c=>{avoid=avoid.includes(c)?avoid.filter(x=>x!==c):[...avoid,c].sort((a,b)=>a-b);});rooms();
    const box=k=>d.querySelector(`[data-pick="${k}"]`),seek=k=>d.querySelector(`[data-seek="${k}"]`);
    const found=k=>{const q=seek(k).value.normalize('NFC').trim();return q?all.filter(x=>x!==s&&!now[k].includes(x)&&match(x,q)):[];};
    const list=k=>{const q=seek(k).value.trim(),L=found(k);box(k).querySelector('.found').innerHTML=q?L.slice(0,6).map(x=>`<button type="button" data-add="${h(x.id)}"><b>${h(x.name)}</b> ${h(x.school)} <span class="sub">${h(x.no)}</span></button>`).join('')+(L.length?L.length>6?`<p class="sub">외 ${L.length-6}명. 이름을 더 입력하세요.</p>`:'':'<p class="sub">찾는 학생이 없습니다.</p>'):'';};
    const chosen=k=>{const L=now[k];box(k).querySelector('.chosen').innerHTML=L.map(x=>`<button type="button" class="got" data-drop="${h(x.id)}" aria-label="${h(x.name)} 빼기"><b>${h(x.name)}</b> ${h(x.school)} <span aria-hidden="true">×</span></button>`).join('')
      +(k==='twin'&&L.length?`<select id="way" aria-label="쌍둥이 배정 방법">${[['sep','서로 다른 반'],['same','같은 반 희망']].map(([v,t])=>`<option value="${v}" ${way===v?'selected':''}>${t}</option>`).join('')}</select>`:'')
      +(k==='sep'&&L.length>1?`<label class="chk"><input type="checkbox" id="each" ${each?'checked':''}><span>고른 학생들끼리도 서로 다른 반</span></label>`:'');};
    const add=(k,x)=>{for(const y of k==='twin'?[x,...twinWith(all,o,x)]:[x])if(y!==s&&!now[k].includes(y))now[k].push(y);seek(k).value='';d.querySelector('.err').textContent='';chosen(k);list(k);seek(k).focus();};
    for(const k of['twin','sep']){chosen(k);
      box(k).onclick=e=>{const b=e.target.closest('[data-add],[data-drop]');if(!b)return;const x=all.find(y=>y.id===(b.dataset.add||b.dataset.drop));if(b.dataset.add)add(k,x);else{now[k]=now[k].filter(y=>y!==x);chosen(k);list(k);seek(k).focus();}};
      box(k).onchange=e=>{if(e.target.id==='way')way=e.target.value;if(e.target.id==='each')each=e.target.checked;};
      seek(k).oninput=()=>list(k);
      seek(k).onkeydown=e=>{if(e.key!=='Enter')return;e.preventDefault();if(e.isComposing)return;const L=found(k);if(L.length===1)add(k,L[0]);};}
    if($('#del'))$('#del').onclick=async()=>{shut();if(await ask('명단에서 뺄까요?',`${h(s.name)} 학생을 명단에서 뺍니다. 원본 파일은 바뀌지 않습니다.`,'빼기')){ST.S=ST.S.filter(x=>x!==s);undo=[];if(assigned())numberAll(ST.S,ST.o.classes);touch();if(step==='result'&&!assigned())step='list';render();}};
    d.querySelector('form').onsubmit=e=>{e.preventDefault();const g=k=>{const x=d.querySelector(`[data-f="${k}"]`);return x.type==='checkbox'?x.checked:x.value.normalize('NFC').trim();},b=cleanBirth(g('birth')),no=g('no'),left=['twin','sep'].find(k=>seek(k).value.trim());
      const m=!g('name')?'이름을 입력하세요.':b.bad?'생년월일을 6자리로 입력하세요. 예: 140305':no&&ST.S.some(x=>x!==s&&x.no===no)?'이미 있는 배정번호입니다.':left?`${left==='twin'?'쌍둥이':'떨어뜨릴 학생'} 칸에 적은 이름을 아래 목록에서 눌러 고르거나 지우세요.`:'';
      if(m){d.querySelector('.err').textContent=m;if(left)seek(left).focus();return;}
      const nameChanged=s.name!==g('name').replace(/\s+/g,'');
      if(!same(was.twin,now.twin))setTwin(all,o,s,now.twin);
      const pairAll=now.sep.length>1?(each!==each0||each?each:undefined):undefined;
      if(!same(was.sep,now.sep)||each!==each0)setSep(all,s,now.sep,pairAll);
      Object.assign(s,{no,name:g('name').replace(/\s+/g,''),birth:b.v,school:schoolName(g('school')),fix,avoid,memo:g('memo')});CATS.forEach(([k])=>s[k]=g(k));
      const tg=now.twin.length&&twinOf(all,s);if(tg)o.twinChoice[tg.key]=way;
      if(isNew){if(ST.done){showAll();const n=addLate(ST.S,ST.o,s);toast(`${s.name} 학생을 ${s.cls}반 ${s.num}번에 넣었습니다${n?'. 점검 내용을 확인하세요':''}`);}
        else{const was=assigned();showAll();ST.S.push(s);if(was){ST.S.pop();addLate(ST.S,ST.o,s);numberAll(ST.S,ST.o.classes);}toast(`${s.name} 학생을 추가했습니다`);}}
      else{if(nameChanged&&assigned()&&!ST.done)numberAll(ST.S,ST.o.classes);toast(`${s.name} 학생 정보를 저장했습니다`);}
      undo=[];touch();shut();render();
      const r=document.querySelector(`tr[data-edit="${s.id}"]`);if(r){r.classList.add('saved');r.scrollIntoView({block:'nearest'});r.focus({preventScroll:true});}};});
}
const snap=()=>{undo.push(ST.S.map(s=>[s.cls,s.num,s.from,s.mate]));if(undo.length>50)undo.shift();};
const movedKids=()=>ST.S.filter(s=>s.from&&s.from!==s.cls);
function relocate(s,to,mate){if(!s.from)s.from=s.cls;s.cls=to;s.mate=mate?mate.name:'';if(s.from===to){s.from=0;s.mate='';}}
const movedText=s=>s.from?`${s.from}반에서 ${s.cls}반으로 직접 옮김${s.mate?`, ${s.mate} 학생과 맞바꿈`:''}`:'';
/* 다른 반 학생 전부와 바꿔 보고, 생기는 문제와 풀리는 문제를 센다 */
function candidates(s){
  const warn=r=>r.filter(x=>x.level!=='참고'),base=new Map(warn(bad).map(x=>[x.key,x])),from=s.cls;
  const run=(c,t)=>{s.cls=c;if(t)t.cls=from;const now=warn(check(ST.S,ST.o)),keys=new Set(now.map(x=>x.key));s.cls=from;if(t)t.cls=c;
    const made=now.filter(x=>!base.has(x.key)),solved=[...base.values()].filter(x=>!keys.has(x.key)),v=made.filter(x=>x.level==='위반').length,sv=solved.filter(x=>x.level==='위반').length;
    return{c,t,made,solved,v,score:(v-sv)*1000+(made.length-v-solved.length+sv)*100-(t&&t.school===s.school?20:0)-(t&&CATS.every(([k])=>t[k]===s[k])?5:0)+(t&&t.from?3:0)};};
  return classes().filter(c=>c!==from).flatMap(c=>[run(c),...inClass(c).map(t=>run(c,t))]).sort((a,b)=>a.score-b.score||a.c-b.c);
}
function traitTags(s){return CATS.filter(([k])=>s[k]).map(([,t])=>`<span class="tag">${t}</span>`).join('')+(sepWith(ST.S,s).length?`<span class="tag">분리: ${sepWith(ST.S,s).map(x=>h(x.name)).join(', ')}</span>`:'');}
function moveDlg(s){
  const all=candidates(s),kid=(x,l)=>`<div class="who"><b>${h(x.name)}</b><span>${h(x.school)}</span>${x.no?`<span class="sub">${h(x.no)}</span>`:''}${traitTags(x)}${l||''}</div>`;
  dialog(`<div class="mv"><div class="me"><p class="sub">옮길 학생</p><span class="plate">1 - ${s.cls}</span>${kid(s)}<p class="sub">지금 ${s.cls}반 ${s.num}번</p>${s.from?`<p class="movedline">${h(movedText(s))}</p>`:''}<button class="btn text" type="button" id="info">학생 정보 수정</button></div>
  <div class="to"><h2>누구와 바꿀까요?</h2><div class="chips gap" role="group" aria-label="반 고르기"><button type="button" data-c="0">추천</button>${classes().filter(c=>c!==s.cls).map(c=>`<button type="button" data-c="${c}">${c}반${s.from===c?' (원래 반)':''}</button>`).join('')}</div><ul class="cands" id="cands"></ul></div></div>
  <div class="foot"><button class="btn" type="button" id="no">닫기</button></div>`,d=>{
    d.classList.add('wide');$('#no').onclick=shut;$('#info').onclick=()=>editDlg(s);
    const show=c=>{d.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.c===c));
      const L=c?all.filter(x=>x.c===c).sort((a,b)=>!!a.t-!!b.t||a.score-b.score):classes().map(k=>all.find(x=>x.c===k&&x.t)).filter(Boolean).sort((a,b)=>a.score-b.score||a.c-b.c); // 추천: 반마다 가장 알맞은 한 명
      $('#cands').innerHTML=L.map(x=>{const good=[...(x.made.length?[]:['기준에 어긋나지 않음']),...(x.solved.length?[`문제 ${x.solved.length}건 해결`]:[]),...(x.t&&x.t.school===s.school?['같은 초등학교']:[])];
        return`<li><span class="plate">1 - ${x.c}</span>${x.t?kid(x.t,x.t.from?'<span class="tag mvt">직접 옮긴 학생</span>':''):'<div class="who"><b>혼자 옮기기</b><span class="sub">바꾸는 학생 없음</span></div>'}<button class="btn ${x.v?'':'main'}" type="button" data-k="${all.indexOf(x)}">${x.t?'맞바꾸기':'옮기기'}</button><p>${good.length?`<span class="good">${good.join(', ')}</span>`:''}${x.made.map(m=>`<span class="${m.level==='위반'?'badc':''}">${m.level}: ${h(m.text)}</span>`).join('')}</p></li>`;}).join('');
      $('#cands').scrollTop=0;};
    d.querySelector('.chips').onclick=e=>{const b=e.target.closest('[data-c]');if(b)show(+b.dataset.c);};
    $('#cands').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const{c,t}=all[+b.dataset.k],from=s.cls;snap();relocate(s,c,t);if(t)relocate(t,from,s);numberAll(ST.S,ST.o.classes);touch();shut();render();
      toast(t?`${s.name}(${c}반)과 ${t.name}(${from}반) 학생을 맞바꿨습니다`:`${s.name} 학생을 ${c}반으로 옮겼습니다`);};
    show(0);});
}
/* 이름 위에 마우스를 올리거나 초점을 두면 정보를 바로 보여 준다 */
function tip(k){
  const t=$('#tip'),s=k&&ST.S.find(x=>x.id===k.dataset.move);document.querySelectorAll('.kid.mate').forEach(x=>x.classList.remove('mate'));if(!s){t.hidden=true;return;}
  const same=s.mate&&ST.S.find(x=>x.name===s.mate&&x.mate===s.name&&x.cls===s.from);if(same)document.querySelector(`[data-move="${same.id}"]`)?.classList.add('mate');
  const why=bad.filter(x=>x.level!=='참고'&&x.ids.includes(s.id));
  t.innerHTML=`<b>${h(s.name)}</b> ${h(s.school)}${s.no?`, 배정번호 ${h(s.no)}`:''}${s.from?`<br><b class="tm">${h(movedText(s))}</b>`:''}${CATS.some(([c])=>s[c])||s.sep?`<br>${CATS.filter(([c])=>s[c]).map(x=>x[1]).concat(s.sep?['분리: '+sepWith(ST.S,s).map(x=>h(x.name)).join(', ')]:[]).join(', ')}`:''}${why.map(x=>`<br>${x.level}: ${h(x.text)}`).join('')}`;
  t.hidden=false;const r=k.getBoundingClientRect(),w=t.offsetWidth,hh=t.offsetHeight;t.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+10))+'px';t.style.top=(r.bottom+hh+8>innerHeight?r.top-hh-4:r.bottom+4)+'px';
}
for(const e of['mouseover','focusin'])document.addEventListener(e,x=>tip(x.target.closest?.('.kid')));
addEventListener('scroll',()=>tip(null),true);

/* --- 내보내기 --- */
function excelDlg(){
  dialog(`<h2>엑셀로 저장</h2><p class="sub">엑셀 파일에는 암호가 걸리지 않습니다. 학교 업무용 컴퓨터에만 보관하세요.</p>
  <div class="rules gap"><label><span><b>교사용 편성 결과</b><span class="sub">전체 명단, 반별 명렬표, 통계, 점검 내용. 다문화 등 민감한 정보가 들어 있습니다.</span></span></label></div>
  <div class="foot"><button class="btn" type="button" id="no">취소</button><button class="btn main" type="button" id="go">엑셀로 저장</button></div>`,()=>{$('#no').onclick=shut;$('#go').onclick=()=>{download(resultBook(),`${ST.sample?'가상_':''}${ST.year}_1학년_반편성결과.xlsx`,XL);shut();};});
}
/* 한 반의 출신 초등학교별 인원과 명단 */
const bySchool=c=>[...schoolGroups(inClass(c))].map(([n,g])=>[n,g.length,g.map(i=>inClass(c)[i].name).join(', ')]);
const SPARE=3;
function classSheet(c){
  const L=[...inClass(c).map(s=>[s.num,s.name,s.no||' ',s.school||' ',' ']),...Array(SPARE).fill([' ',' ',' ',' ',' '])],R=[...bySchool(c),['합계',inClass(c).length,' ']];
  return[[`${ST.year}학년도 1학년 ${c}반 명렬표`],['학번','성명','배정번호','초등학교','비고','','초등학교','인원수','명단'],...Array.from({length:Math.max(L.length,R.length)},(_,i)=>[...(L[i]||['','','','','']),'',...(R[i]||[])])];
}
const ordered=()=>classes().flatMap(inClass);
function resultBook(){
  const st=statRows();return writeXlsx([{name:'전체',rows:[['반','번호',...HEAD,'직접 옮김'],...ordered().map(s=>[s.cls,s.num,...rosterRow(s),s.from?`${s.from}반에서`:''])],widths:[6,6,11,11,11,16,9,12,10,15,9,8,9,9,18,11]},
  ...classes().map(c=>({name:c+'반',title:true,rows:classSheet(c),widths:[7,13,12,14,12,4,14,9,44]})),
  {name:'통계',rows:[['구분',...classes().map(c=>c+'반'),'합계'],...st.map(r=>[r.t,...r.a,r.a.reduce((a,b)=>a+b,0)])],widths:[18]},{name:'점검',rows:[['수준','기준','내용'],...bad.map(x=>[x.level,x.rule,x.text])],widths:[8,20,80]}]);
}
/* --- 학생 조회 준비: 구글 시트에 붙여 넣을 표 --- */
const lookupRows=()=>[['배정번호','이름','생년월일','반','번호','출신 초등학교'],...ordered().map(s=>[s.no,s.name,s.birth,s.cls,s.num,s.school])];
function lookupDlg(){
  const seen=new Map(),why=[];ST.S.forEach(s=>{if(!s.no)why.push(`${s.name}: 배정번호가 없습니다.`);else if(seen.has(s.no))why.push(`${seen.get(s.no)}, ${s.name}: 배정번호 ${s.no}가 같습니다.`);seen.set(s.no,s.name);if(!/^\d{6}$/.test(s.birth))why.push(`${s.name}: 생년월일 6자리가 필요합니다.`);});
  if(why.length){dialog(`<h2>조회 자료를 만들 수 없습니다</h2><p class="gap">명단에서 다음 내용을 고친 뒤 다시 누르세요.</p><ul class="notes">${why.map(w=>`<li>${h(w)}</li>`).join('')}</ul><div class="foot"><button class="btn main">확인</button></div>`);return;}
  dialog(`<h2>학생 조회 준비</h2><p class="gap">배정번호, 이름, 생년월일, 반, 번호, 출신 초등학교만 담은 표입니다. 표를 복사해 구글 시트 ‘명단’의 A1 칸에 붙여 넣으세요.</p>
  <p class="sub gap">붙여 넣기 전에 ‘명단’의 이전 내용을 지우세요. 반이 바뀌거나 학생이 추가되면 구글 시트도 함께 고쳐야 합니다. 학교의 개인정보 처리 승인을 먼저 받으세요.</p>
  <p class="err" role="alert"></p><div class="foot"><button class="btn" type="button" id="no">닫기</button><button class="btn" type="button" id="xl">엑셀로 저장</button><button class="btn main" type="button" id="cp">표 복사</button></div>`,()=>{
    $('#no').onclick=shut;$('#xl').onclick=()=>download(writeXlsx([{name:'명단',rows:lookupRows(),widths:[12,12,12,7,7,16]}]),`${ST.sample?'가상_':''}${ST.year}_조회용_명단.xlsx`,XL);
    $('#cp').onclick=async()=>{const t=lookupRows().map(r=>r.map(v=>String(v).replace(/[\t\r\n]/g,' ').replace(/^[=+\-@]+/,'')).join('\t')).join('\n');
      try{await navigator.clipboard.writeText(t);$('#cp').textContent=`${ST.S.length}명 복사됨`;}catch{$('#dlg .err').textContent='복사하지 못했습니다. ‘엑셀로 저장’한 파일에서 표를 복사하세요.';}};});
}
function printHtml(){
  const tr=(r,t='td')=>`<tr>${r.map(v=>`<${t}>${h(v)}</${t}>`).join('')}</tr>`;
  return classes().map(c=>{const L=inClass(c);return`<section><h2>${ST.year}학년도 1학년 ${c}반 명렬표</h2><div class="pair"><table class="names"><thead>${tr(['학번','성명','배정번호','초등학교','비고'],'th')}</thead><tbody>${L.map(s=>tr([s.num,s.name,s.no,s.school,''])).join('')}${tr(['','','','','']).repeat(SPARE)}</tbody></table><table class="sums"><thead>${tr(['초등학교','인원수','명단'],'th')}</thead><tbody>${bySchool(c).map(r=>tr(r)).join('')}${tr(['합계',L.length,''])}</tbody></table></div></section>`;}).join('');
}
function printLists(){$('#print').innerHTML=printHtml();window.print();}

const ACT={
  pick:()=>$('#file').click(),template:()=>download(rosterBook([]),'신입생_명단_양식.xlsx',XL),
  sample:()=>{ST=Object.assign(fresh(),{S:sampleStudents(),sample:true});undo=[];showAll();render();},
  add:()=>editDlg(makeStudent({}),true),all:()=>{showAll();render();},
  run:async()=>{const o=ST.o,x=ST.S.find(s=>s.fix>o.classes);if(x){toast(`${x.name} 학생의 지정 반이 학급 수보다 큽니다`);return;}
    if(assigned()&&!await ask('다시 편성할까요?','직접 옮긴 내용이 사라집니다. 편성 뒤 ‘되돌리기’로 복구할 수 있습니다.','다시 편성하기'))return;doRun();},
  again:()=>{const o=ST.o;o.seed=o.seed%999+1;doRun();},
  undo:()=>{const u=undo.pop();if(u)ST.S.forEach((s,i)=>[s.cls,s.num,s.from,s.mate]=u[i]);touch();render();},
  confirm:async()=>{const v=bad.filter(x=>x.level==='위반').length;if(await ask('편성을 확정할까요?',`${v?`<b class="badc">아직 고칠 곳이 ${v}건 있습니다.</b> `:''}확정하면 반과 번호가 고정되고, 이후 학생은 끝번호로 추가됩니다. 확정한 뒤 학생 조회를 준비할 수 있습니다.`,'편성 확정')){ST.done=true;touch();render();toast('편성을 확정했습니다');}},
  open:async()=>{if(await ask('확정을 풀까요?','학생을 옮기면 번호가 가나다순으로 다시 매겨져 이미 발표한 번호와 달라질 수 있습니다.','확정 풀기')){ST.done=false;undo=[];touch();render();}},
  excel:excelDlg,lookup:lookupDlg,print:printLists,
  save:async()=>{const pw=await askPw('작업 저장','명단과 편성 내용을 비밀번호로 암호화해 저장합니다. 비밀번호는 4자 이상으로 정하고, 잊으면 열 수 없으니 기억해 두세요. 저장한 파일은 학교 업무용 컴퓨터에만 보관하세요.','작업 저장',true);if(!pw)return false;download(await encryptWork(ST,pw),`${ST.year}_반편성_작업.ban`,'application/octet-stream');dirty=false;toast('작업을 저장했습니다');return true;},
  home:async()=>{
    if(dirty){const v=await new Promise(r=>dialog(`<h2>처음 화면으로 돌아갈까요?</h2><p class="gap">${ST.sample?'가상 명단과 편성 내용이':`불러온 명단 ${ST.S.length}명과 편성 내용이`} 이 화면에서 지워집니다. 이어서 하려면 먼저 저장하세요.</p><div class="foot"><button class="btn" value="">취소</button><button class="btn" value="drop">저장하지 않고 처음으로</button><button class="btn main" value="save">저장하고 처음으로</button></div>`,d=>{d.returnValue='';closed(d,()=>r(d.returnValue));}));
      if(!v||v==='save'&&!await ACT.save())return;}
    ST=Object.assign(fresh(),{school:ST.school,year:ST.year});undo=[];dirty=false;showAll();seen.clear();onlyMoved=false;pend=null;step='list';tab='board';$('#print').innerHTML=$('#dlg').innerHTML='';render();scrollTo(0,0);},
  load:()=>$('#work').click()
};
function doRun(){if(assigned())snap();toast('편성하고 있습니다');setTimeout(()=>{ST.moved=assign(ST.S,ST.o).moved;touch();step='result';tab='board';seen.clear();render();scrollTo(0,0);toast('편성을 마쳤습니다');},40);}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act],[data-step],[data-tab],[data-see],[data-only],[data-edit],[data-move]');if(!b||b.disabled)return;const d=b.dataset;
  if(d.act)ACT[d.act]();else if(d.step){step=d.step;showAll();seen.clear();render();scrollTo(0,0);}else if(d.tab){tab=d.tab;seen.clear();render();}else if(d.see){seen=new Set(bad[+d.see].ids);find='';onlyMoved=false;tab='board';render();$('.kid.hit')?.scrollIntoView({block:'center'});}else if(d.only){const c=d.only;only[c]=only[c]===d.v?'':d.v;render();const t=$('.tools');if(t.getBoundingClientRect().top<0)$('.roster').scrollIntoView();[...document.querySelectorAll(`[data-only=${c}]`)].find(x=>x.dataset.v===d.v&&x.hasAttribute('aria-pressed'))?.focus({preventScroll:true});}else if(d.edit)editDlg(ST.S.find(s=>s.id===d.edit));else{const s=ST.S.find(s=>s.id===d.move);ST.done?editDlg(s):moveDlg(s);}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.edit)e.target.click();});
document.addEventListener('input',e=>{if(e.target.id==='find'&&!e.isComposing)refind(e.target);});
document.addEventListener('compositionend',e=>{if(e.target.id==='find')refind(e.target);});
function refind(t){find=t.value;seen.clear();const p=t.selectionStart;render();const f=$('#find');f.focus();f.setSelectionRange(p,p);}
document.addEventListener('change',e=>{const t=e.target,d=t.dataset,o=ST.o;if(t.id==='nos'){showNo=t.checked;render();return;}if(t.id==='om'){onlyMoved=t.checked;render();return;}if(t.id==='tags'){showTags=t.checked;render();return;}
  if(d.rule)o.rules[d.rule]=t.checked;else if(d.twin)o.twinChoice[d.twin]=t.value;else if(d.reduce)o.reduce[d.reduce]=Math.max(0,Math.min(10,parseInt(t.value)||0));
  else if(d.meta==='school')ST.school=t.value.trim()||ST.school;else if(d.meta==='year')ST.year=parseInt(t.value)||ST.year;
  else if(d.meta==='classes'){const n=Math.max(2,Math.min(20,parseInt(t.value)||9));if(n!==o.classes){o.classes=n;o.reduce=[];ST.S.forEach(s=>s.cls=s.num=0);undo=[];}}else return;touch();
  // 화면 전체를 다시 그리면 바로 누른 버튼이 사라지므로 바뀐 곳만 고친다
  head();if(d.meta==='classes'){$('#rooms').innerHTML=vRooms();$('#pm').textContent=pairMax();$('[data-act=run]').textContent=runText();}
  if(d.reduce)t.value=o.reduce[d.reduce];else if(d.meta)t.value={school:ST.school,year:ST.year,classes:o.classes}[d.meta];
  document.querySelectorAll('[data-guess]').forEach(e=>e.textContent=guess(+e.dataset.guess));});
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)openRoster(f);};
async function openWork(f){const pw=await askPw('작업 불러오기','저장할 때 정한 비밀번호를 입력하세요.','불러오기');if(!pw)return;try{const w=await decryptWork(await f.text(),pw);w.S=w.S.map(makeStudent);ST=Object.assign(fresh(),w);undo=[];dirty=false;showAll();step=assigned()?'result':'list';render();toast('작업을 불러왔습니다');}catch(x){dialog(`<h2>작업을 불러오지 못했습니다</h2><p class="gap">${h(x.message)}</p><div class="foot"><button class="btn main">확인</button></div>`);}}
$('#work').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openWork(f);};
addEventListener('dragover',e=>{e.preventDefault();$('#drop')?.classList.add('over');});addEventListener('dragleave',()=>$('#drop')?.classList.remove('over'));
addEventListener('drop',e=>{e.preventDefault();$('#drop')?.classList.remove('over');const f=e.dataTransfer.files[0];if(f&&!ST.S.length)openRoster(f);});
addEventListener('beforeunload',e=>{if(dirty)e.preventDefault();});
render();
