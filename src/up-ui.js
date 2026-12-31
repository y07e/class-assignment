/* ===== 2학년 진급 반편성 화면 ===== */
const SITE='https://y07e.github.io/class-assignment/grade2/lookup/';
const KIND='up'; // 작업 파일이 어느 프로그램 것인지 나타내는 표시
const fresh=()=>({kind:KIND,year:2027,school:'양산여자중학교',S:[],classes:8,pairs:[],tog:[],notTwin:[],done:false,sample:false,outToo:true,keep:false});
let ST=fresh(),step='list',tab='board',undo=[],dirty=false,find='',room=0,by='new',kind='',seen=new Set(),bad=[],onlyMoved=false,pend=null;
const tip=()=>{},touch=()=>{dirty=true;},rooms=()=>Array.from({length:ST.classes},(_,i)=>i+1),inRoom=c=>ST.S.filter(s=>s.cls===c).sort((a,b)=>a.num-b.num),byId=i=>ST.S.find(s=>s.id===i);
const now=s=>s.pcls&&s.pnum?`${s.pcls}-${s.pnum}`:'',nowLong=s=>s.pcls?`1학년 ${s.pcls}반${s.pnum?` ${s.pnum}번`:''}`:'현재 반 모름';
const match=(s,q)=>q.normalize('NFC').trim().split(/\s+/).every(w=>s.name.toUpperCase().includes(w.toUpperCase())||now(s)===w||w===s.pcls+'반'||s.memo.includes(w)),hit=s=>!!find.trim()&&match(s,find);
const linked=(s,k)=>ST[k].filter(p=>p.includes(s.id)).map(p=>byId(p[0]===s.id?p[1]:p[0])).filter(Boolean),apart=s=>linked(s,'pairs'),glued=s=>linked(s,'tog'),movedKids=()=>ST.S.filter(s=>s.cls&&upMoved(s)),outs=()=>ST.S.filter(s=>s.out).length,must=()=>bad.filter(x=>x.level==='위반').length;
const snap=()=>{undo.push(JSON.stringify([ST.S.map(s=>[s.id,s.cls,s.num,s.mate,s.why,s.slot]),ST.pairs,ST.notTwin,ST.tog]));if(undo.length>50)undo.shift();};
const reset=()=>{find='';room=0;kind='';seen.clear();onlyMoved=false;};
const clean=t=>String(t).replace(/[\t\r\n]/g,' ').replace(/^[=+\-@]+/,'');
async function copy(text,b,done){try{await navigator.clipboard.writeText(text);b.textContent=done;}catch{toast('복사하지 못했습니다. 화면의 내용을 직접 선택해 복사하세요');}}

let shown='',hold=null; // hold: 전출 표시를 이어서 고치는 동안 줄 순서를 그대로 둔다
function render(){
  const at=step+tab,b=$('main .hall'),pos=b&&shown===at?[b.scrollLeft,b.scrollTop]:null;bad=upCheck(ST);
  $('#title').textContent=`${ST.school} ${ST.year}학년도 2학년 반편성`;document.title=$('#title').textContent;$('#save').disabled=!ST.S.length;$('#home').hidden=!ST.S.length;
  $('nav').innerHTML=[['list','1. 학생 확인'],['work','2. 분리·조정'],['post','3. 확정·게시']].map(([k,t])=>`<button data-step="${k}" ${step===k?'aria-current="page"':''} ${k!=='list'&&!ST.S.length?'disabled':''}>${t}</button>`).join('');
  $('main').innerHTML={list:ST.S.length?vList:vStart,work:vWork,post:vPost}[step]();fit();if(pos){const n=$('main .hall');if(n)[n.scrollLeft,n.scrollTop]=pos;}shown=at;
}
function fit(){const e=$('.hall');if(e){e.classList.add('fit');e.classList.toggle('fit',e.scrollWidth<=e.clientWidth+1);}}
addEventListener('resize',fit);
function vStart(){
  const row=v=>`<tr>${v.map(x=>`<td>${x}</td>`).join('')}</tr>`;
  return`<div class="start"><div class="intro"><h2>1차 편성 파일을 넣으면 이어서 마무리합니다</h2>
  <p class="sub">1차 편성 결과는 그대로 두고, 떨어뜨릴 학생만 찾아 옮긴 뒤 번호를 매깁니다. 파일은 이 컴퓨터 안에서만 처리되고 인터넷으로 전송되지 않습니다.</p>
  <button class="btn main big" data-act="pick">1차 편성 파일 선택</button>
  <dl><div><dt>칸을 맞춰 새로 적으려면</dt><dd><button class="btn text" data-act="template">빈 양식 받기</button></dd></div><div><dt>먼저 써 보고 싶다면</dt><dd><button class="btn text" data-act="sample">가상 명단으로 시험하기</button></dd></div></dl></div>
  <div class="sheet" id="drop"><table><caption>파일에 필요한 칸 (예시)</caption><thead><tr>${['반','번호','성명','생년월일','1학년 현재 반','1학년 현재 번호','비고'].map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${row(['1','1','김가짜','130101','3','5',''])}${row(['1','2','이가짜','130202','7','12',''])}${row(['1','30','박가짜','130303','5','20','전출'])}</tbody><tbody aria-hidden="true">${row(Array(7).fill('')).repeat(5)}</tbody></table>
  <p class="here"><b>파일을 여기에 놓아도 됩니다</b>엑셀(.xlsx), CSV</p><p class="warn">나이스 ‘반편성내역’ 파일과 반별로 시트가 나뉜 파일도 됩니다. 주민번호 뒷자리는 넣지 마세요.</p></div></div>`;
}
function vList(){
  const S=ST.S,lack=s=>!s.cls||!s.pcls||!s.pnum||!!s.birth&&!/^\d{6}$/.test(s.birth),nb=S.filter(s=>!s.birth).length,sc=S.some(s=>s.score!=null);
  const K=[['out','전출 예정',s=>s.out],['apart','떨어뜨릴 학생',s=>apart(s).length],['glued','붙일 학생',s=>glued(s).length],['moved','옮긴 학생',s=>s.cls&&upMoved(s)],['lack','빠진 내용 있음',lack],['nobirth','생년월일 없음',s=>!s.birth]].map(x=>[...x,S.filter(x[2]).length]).filter(x=>x[3]);
  if(!K.some(x=>x[0]===kind))kind='';const k=K.find(x=>x[0]===kind),old=by==='old',home=s=>old?s.pcls:s.cls,L=hold?hold.map(byId).filter(Boolean):S.filter(s=>(!room||home(s)===room)&&(!k||k[2](s))&&(!find.trim()||hit(s))).sort((a,b)=>(home(a)||99)-(home(b)||99)||(old?a.pnum-b.pnum:a.num-b.num)),nl=S.filter(lack).length;
  const side=(n,v,t)=>`<button data-room="${v}" aria-pressed="${room===v}"><span>${t}</span><b>${n}</b></button>`,cell=(v,w)=>`<td${w?' class="warn"':''}>${h(v||(w?'없음':''))}</td>`,next=s=>cell(s.cls?'2 - '+s.cls:'',!s.cls)+cell(s.num),was=s=>cell(s.pcls?'1 - '+s.pcls:'',!s.pcls)+cell(s.pnum,!s.pnum);
  return`<div class="verdict"><div><h2>학생 ${S.length}명, 전출 예정 ${outs()}명</h2><p class="sub">${ST.sample?'가상 명단입니다. ':''}${ST.classes}개 반으로 1차 편성된 명단입니다. ${nl?`<button class="btn text badc" data-kind="lack">빠진 내용이 있는 학생 ${nl}명 보기</button>`:`2학년 진급반, 1학년 현재 반과 번호${nb?'가':', 생년월일이'} 모두 있습니다.`}${nb?` 생년월일이 없는 학생은 ${nb}명입니다. 조회용 표를 만들기 전까지 채우세요.`:''}</p></div>
  <div class="bar">${nb?'<button class="btn" data-act="births">생년월일 채우기</button>':''}<button class="btn" data-act="pick">다른 파일 불러오기</button><button class="btn main" data-step="work">분리·조정하기</button></div></div>
  <div class="roster"><aside><div class="seg by" role="group" aria-label="늘어놓는 순서">${[['new','2학년 진급반'],['old','1학년 현재 반별']].map(([k,t])=>`<button data-by="${k}" aria-pressed="${by===k}">${t}</button>`).join('')}</div><div class="schools" role="group" aria-label="${old?'1학년 현재 반':'2학년 진급반'} 고르기">${side(S.length,0,'전체')}${(old?[...new Set(S.map(s=>s.pcls).filter(Boolean))].sort((a,b)=>a-b):rooms()).map(c=>side(S.filter(s=>home(s)===c).length,c,(old?'1 - ':'2 - ')+c)).join('')}</div></aside>
  <section><div class="bar tools"><input id="find" value="${h(find)}" placeholder="이름 또는 1학년 현재 반-번호" aria-label="찾기"><div class="chips" role="group" aria-label="항목별로 보기">${K.map(([a,n,,c])=>`<button data-kind="${a}" aria-pressed="${kind===a}">${n} ${c}</button>`).join('')}</div></div>
  <div class="hint"><p><b>전출 예정 표시가 맞는지 확인하세요.</b> ${ST.done?'편성을 확정해 고칠 수 없습니다.':'떨어뜨리거나 붙일 학생은 이름을 눌러 정합니다.'}${room||k||find.trim()?` <b role="status">${L.length}명</b>을 보고 있습니다. <button class="btn text" data-act="all">전체 보기</button>`:''}</p></div>
  <div class="hall kids"><table><thead><tr>${(old?['1학년 현재 반','1학년 현재 번호','성명','생년월일','2학년 진급반','2학년 번호']:['2학년 진급반','2학년 번호','성명','생년월일','1학년 현재 반','1학년 현재 번호']).map(x=>`<th scope="col">${x}</th>`).join('')}<th scope="col" class="mid">전출 예정</th><th scope="col">떨어뜨릴 학생</th><th scope="col">붙일 학생</th>${sc?'<th scope="col" class="n">성적</th>':''}<th scope="col">비고</th></tr></thead>
  <tbody>${L.map(s=>`<tr class="pick" tabindex="0" data-edit="${s.id}">${old?was(s):next(s)}<td class="name">${h(s.name)}</td>${s.birth?cell(s.birth,!/^\d{6}$/.test(s.birth)):'<td></td>'}${old?next(s):was(s)}<td class="mid"><label><input type="checkbox" data-out="${s.id}" ${s.out?'checked':''} ${ST.done?'disabled':''} aria-label="${h(s.name)} 전출 예정"></label></td><td class="wrap">${h(apart(s).map(x=>x.name).join(', '))}</td><td class="wrap">${h(glued(s).map(x=>x.name).join(', '))}</td>${sc?`<td class="n">${s.score??''}</td>`:''}<td class="wrap">${h(s.memo)}</td></tr>`).join('')||'<tr><td colspan="11">찾는 학생이 없습니다. 찾는 말이나 고른 항목을 바꿔 보세요.</td></tr>'}</tbody></table></div></section></div>`;
}
function vWork(){
  const v=must(),w=bad.length-v,mk=movedKids().length;
  return`<div class="verdict"><div><h2 class="${v?'badc':''}">${v?`고칠 곳이 ${v}건 있습니다`:'고칠 곳이 없습니다'}</h2><p class="sub">${ST.done?'편성을 확정했습니다. 학생을 옮기려면 3단계에서 확정을 푸세요.':`1차 편성에서 ${mk?`지금까지 ${mk}명을 옮겼습니다.`:'아직 아무도 옮기지 않았습니다.'}`}${v||w?` <button class="btn text" data-tab="check">${v?'고칠 곳 보기':`살펴볼 곳 ${w}건 보기`}</button>`:''}</p></div>
  <div class="bar">${ST.done?'':`<button class="btn" data-act="pair">떨어뜨릴 학생 정하기</button><button class="btn" data-act="undo" ${undo.length?'':'disabled'}>되돌리기</button>`}<button class="btn main" data-step="post">확정·게시로</button></div></div>
  <div class="bar tools"><div class="seg" role="group" aria-label="보기">${[['board','반별 명단'],['check',`점검 ${bad.length}건`],['stat','통계'],['log',`옮긴 학생 ${mk}명`]].map(([k,t])=>`<button data-tab="${k}" aria-pressed="${tab===k}">${t}</button>`).join('')}</div>${tab==='board'?`<input id="find" value="${h(find)}" placeholder="이름 또는 1학년 현재 반-번호" aria-label="찾기">${find.trim()?`<span role="status">${ST.S.filter(hit).length}명 찾음</span>`:''}${mk?`<label class="bar movedkey"><input type="checkbox" id="om" ${onlyMoved?'checked':''}>옮긴 ${mk}명만 보기</label>`:''}`:''}</div>
  ${{board:vBoard,check:vCheck,stat:vStat,log:vLog}[tab]()}`;
}
function vBoard(){
  const V=bad.filter(x=>x.level==='위반'),ids=new Set(V.flatMap(x=>x.ids)),apartIds=new Set(V.filter(x=>x.rule!=='붙일 학생').flatMap(x=>x.ids)),soft=new Set(bad.filter(x=>x.level==='확인').flatMap(x=>x.ids)),C=rooms(),no=ST.S.filter(s=>!s.cls);
  const tags=s=>(s.out?'<span class="tag ot">전출</span>':'')+(ids.has(s.id)?`<span class="tag vio">${apartIds.has(s.id)?'분리':'붙이기'}</span>`:soft.has(s.id)?'<span class="tag">확인</span>':'')+(upMoved(s)&&s.cls1?`<span class="tag mvt">${s.cls1}반에서</span>`:'');
  const kid=(s,i,L)=>`<button class="kid ${ids.has(s.id)?'bad':''} ${hit(s)||seen.has(s.id)?'hit':''} ${upMoved(s)?'moved':''} ${s.out?'out':''} ${s.out&&i&&!L[i-1].out?'firstout':''}" data-move="${s.id}" title="${h(s.name)}, 지금 ${nowLong(s)}${s.mate?`, ${h(s.mate)} 학생과 맞바꿈`:''}"><span class="no">${s.num}</span><span class="nm">${h(s.name)}</span><span class="an">${now(s)}</span>${tags(s)?`<span class="tags">${tags(s)}</span>`:''}</button>`;
  return`${no.length?`<div class="none"><b>반이 없는 학생 ${no.length}명</b><div class="chips">${no.map(s=>`<button data-move="${s.id}">${h(s.name)}</button>`).join('')}</div></div>`:''}
  <div class="hint"><p>${ST.done?'번호가 고정되어 있습니다.':'<b>옮길 학생의 이름을 누르세요.</b> 바꾸기 좋은 다른 반 학생을 추천합니다.'}</p><p class="sub">이름 옆 숫자는 1학년 현재 반-번호입니다. 굵은 선 아래는 전출 예정 학생입니다.</p></div>
  <div class="hall ${onlyMoved&&movedKids().length?'only':''}" style="--c:${C.length};--r:${Math.max(1,...C.map(c=>inRoom(c).length))}"><div class="signs">${C.map(c=>{const L=inRoom(c),o=L.filter(s=>s.out).length;return`<div class="sign"><span class="plate">2 - ${c}</span><small>${L.length}명${o?`, 전출 뒤 ${L.length-o}명`:''}</small></div>`;}).join('')}</div>
  <div class="board">${C.map(c=>`<section class="room" aria-label="${c}반">${inRoom(c).map(kid).join('')}</section>`).join('')}</div></div>`;
}
function vCheck(){
  if(!bad.length)return'<p class="gap">떨어뜨릴 학생, 붙일 학생, 동명이인 모두 문제가 없습니다.</p>';
  return[['위반','고칠 곳','학생 이름을 누르면 바꿀 학생을 추천합니다.'],['확인','살펴볼 곳','그대로 두어도 되지만 한 번 확인하세요.']].map(([l,t,d])=>{const L=bad.filter(x=>x.level===l);return L.length?`<section class="issues ${l==='위반'?'must-fix':''}"><h3>${t} ${L.length}건</h3><p class="sub">${d}</p><ul>${L.map(x=>{const i=bad.indexOf(x);return`<li><b>${x.rule}</b><div><p>${h(x.text)}</p>${x.ids.length?`<div class="who">${x.ids.map(byId).map(s=>`<button class="btn" data-move="${s.id}">${s.cls?s.cls+'반 ':''}${h(s.name)} <span class="sub">${now(s)}</span></button>`).join('')}${x.twin&&!ST.done?`<button class="btn text" data-twin="${i}" data-v="yes">떨어뜨리기로 정함</button><button class="btn text" data-twin="${i}" data-v="no">그대로 둠</button>`:''}</div>`:''}</div>${x.ids.length?`<button class="btn text" data-see="${i}">명단에서 보기</button>`:''}</li>`;}).join('')}</ul></section>`:'';}).join('');
}
function statRows(){
  const C=rooms(),row=(t,f)=>({t,a:C.map(c=>ST.S.filter(s=>s.cls===c&&f(s)).length)}),P=[...new Set(ST.S.map(s=>s.pcls).filter(Boolean))].sort((a,b)=>a-b);
  const avg=(t,k)=>({t,avg:true,a:C.map(c=>{const L=ST.S.filter(s=>s[k]===c&&s.score!=null);return L.length?Math.round(L.reduce((a,s)=>a+s.score,0)/L.length*10)/10:'';})});
  return{size:[row('전체 인원',()=>true),row('전출 예정',s=>s.out),row('전출 뒤 인원',s=>!s.out)],score:ST.S.some(s=>s.score!=null)?[avg('1차 편성 평균','cls1'),avg('지금 평균','cls')]:[],prev:P.map(p=>row(`지금 1학년 ${p}반`,s=>s.pcls===p))};
}
const total=r=>r.avg?'':r.a.reduce((a,b)=>a+b,0);
function vStat(){
  const R=statRows(),row=(r,shade)=>`<tr><th scope="row">${r.t}</th>${r.a.map(x=>`<td class="n ${shade&&x?'s'+Math.min(4,Math.ceil(x/2)):''} ${x?'':'zero'}">${x}</td>`).join('')}<td class="n sum">${total(r)}</td></tr>`,part=(t,L,s)=>L.length?`<tbody><tr class="part"><th colspan="${ST.classes+2}" scope="rowgroup">${t}</th></tr>${L.map(r=>row(r,s)).join('')}</tbody>`:'';
  return`<div class="hall stat"><table><thead><tr><th>구분</th>${rooms().map(c=>`<th class="n"><span class="plate">2 - ${c}</span></th>`).join('')}<th class="n">합계</th></tr></thead>${part('인원',R.size)}${part('성적',R.score)}${part('현재 학급에서 온 인원',R.prev,true)}</table></div><p class="sub gap">파란색이 진할수록 같은 현재 학급에서 온 학생이 많습니다.</p>`;
}
const logRows=()=>movedKids().sort((a,b)=>a.cls1-b.cls1||ko(a.name,b.name)).map(s=>[s.name,nowLong(s),s.cls1?s.cls1+'반':'없음',s.cls+'반',s.mate,s.why]),LOGHEAD=['성명','1학년 현재 반 번호','1차 편성','최종','맞바꾼 학생','옮긴 뒤 풀린 문제'];
function vLog(){const L=logRows();return L.length?`<div class="hall log"><table><thead><tr>${LOGHEAD.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${L.map(r=>`<tr>${r.map((v,i)=>`<td${i===2||i===3?' class="fromto"':''}>${h(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p class="gap">1차 편성에서 옮긴 학생이 없습니다.</p>';}
const notice=()=>`${ST.year}학년도 2학년 반 배정 조회 안내\n\n현재 1학년 학생의 ${ST.year}학년도 2학년 반을 아래 주소에서 확인할 수 있습니다.\n\n조회 주소: ${SITE}\n조회 기간: ○월 ○일 ○시 ~ ○월 ○일 ○시\n입력 내용: 1학년 현재 반과 번호, 이름, 생년월일 6자리\n\n5번 틀리면 30분 동안 조회할 수 없습니다. 조회가 되지 않으면 학교로 문의해 주세요.`;
function numberBox(){
  if(!ST.S.some(s=>s.num1))return'';const n=upShift(ST.S,[],false);
  return`<div class="ways" role="radiogroup" aria-label="번호 매기는 방법">${[[true,'1차 편성 번호 그대로','맞바꾼 학생은 서로의 번호를 이어받습니다. 다른 학생의 번호는 바뀌지 않습니다.'],[false,'가나다순으로 다시 매기기',`반마다 이름순으로 1번부터 다시 매깁니다. 지금 ${n}명의 번호가 1차 편성과 달라집니다.`]].map(([v,t,d])=>`<label class="chk"><input type="radio" name="keep" value="${v?1:''}" ${!!ST.keep===v?'checked':''}><span><b>${t}</b><span class="sub">${d}</span></span></label>`).join('')}</div>`;
}
function vPost(){
  const v=must(),off=ST.done?'':'disabled',li=(t,b,o)=>`<li class="${o&&!ST.done?'off':''}"><div class="rung"><h3>${t}</h3></div>${b}</li>`;
  return`<div class="post"><h2>${ST.done?'편성을 확정했습니다':'편성을 확정하고 게시를 준비하세요'}</h2><p class="sub lead">위에서부터 차례로 하면 됩니다.</p><ol class="ladder">
  ${li('편성 확정',`<p class="sub">${ST.done?'반과 번호가 고정되었습니다. 여기서 작업을 저장해 두세요.':'번호를 매기는 방법을 고른 뒤 확정하세요. 전출 예정 학생은 언제나 마지막 번호입니다.'}</p>${ST.done?'':numberBox()}${v?`<p class="badc"><b>아직 고칠 곳이 ${v}건 있습니다.</b> <button class="btn text" data-act="fix">고칠 곳 보기</button></p>`:''}<div class="bar">${ST.done?'<button class="btn main" data-act="save">작업 저장</button><button class="btn" data-act="open">확정 풀기</button>':'<button class="btn main" data-act="confirm">편성 확정</button>'}</div>`)}
  ${li('명렬표와 결과 파일',`<p class="sub">엑셀에는 전체 명단, 반별 명렬표, 옮긴 학생, 통계가 들어 있습니다. 교사용이니 홈페이지에 올리지 마세요.</p><div class="bar"><button class="btn" data-act="print" ${off}>명렬표 인쇄</button><button class="btn" data-act="excel" ${off}>엑셀로 저장</button></div>`,1)}
  ${li('조회용 표를 구글 시트에 넣기',`<p class="sub">학번, 이름, 생년월일, 2학년 진급반과 번호만 담은 표입니다. <b>2학년용으로 새로 만든 구글 시트</b>의 ‘명단’ A1 칸에 붙여 넣습니다. 학교의 개인정보 처리 승인을 먼저 받으세요.</p>${ST.S.some(s=>!s.birth)?`<p><b>생년월일이 없는 학생이 ${ST.S.filter(s=>!s.birth).length}명 있습니다.</b> <button class="btn text" data-act="births">생년월일 채우기</button></p>`:''}<label class="chk"><input type="checkbox" id="ot" ${ST.outToo?'checked':''} ${off}><span><b>전출 예정 학생도 조회되게 하기</b><span class="sub">전출 예정이라는 표시는 나오지 않습니다.</span></span></label><div class="bar"><button class="btn" data-act="table" ${off}>조회용 표 복사</button></div>`,1)}
  ${li('홈페이지에 올릴 글',`<p class="sub">○ 자리에 조회 기간을 채워 올리세요. 학생 이름은 들어 있지 않습니다.</p><pre>${h(notice())}</pre><div class="bar"><button class="btn" data-act="notice">안내 글 복사</button></div>`,1)}</ol></div>`;
}

/* --- 파일 불러오기 --- */
const fail=(t,m)=>dialog(`<h2>${t}</h2><p class="gap">${h(m)}</p><div class="foot"><button class="btn main">확인</button></div>`);
async function openFile(file){
  try{const all=(await readTable(file)).filter(s=>s.rows.some(r=>r.length));if(!all.length)throw Error('파일에 내용이 없습니다.');
    if(/\.xlsx$/i.test(file.name)){const P=await readPaint(file).catch(()=>({}));all.forEach(s=>s.paint=P[s.name]);}
    const{L,byRoom}=upSheets(all);pend={all:L.length?L:all.map(s=>({...s,det:upHeader(s.rows)})),byRoom,k:byRoom?-1:0};pickSheet();importDlg();
  }catch(e){fail('파일을 불러오지 못했습니다',e.message);}
}
function pickSheet(){pend.list=pend.k<0?pend.byRoom:[pend.all[pend.k]];pend.det={...pend.list[0].det,map:{...pend.list[0].det.map}};pend.useGuess=true;}
function importDlg(){
  const{all,byRoom,k,det,list}=pend,rows=list[0].rows,H=Array.from(det.label),r=det.map.name>=0?upRows(list,det):{S:[],notes:['성명 열을 골라 주세요.'],pairs:[],classes:0,painted:[]},o=r.S.filter(s=>s.out).length,paint=r.painted.length>0,g=paint?r.painted:o?[]:guessOut(r.S),keep=r.S.some(s=>s.num1),shift=keep?upShift(r.S,pend.useGuess?g:[],true):0;
  const top=$('#dlg').scrollTop;
  dialog(`<h2>열 이름 확인</h2><p class="sub">파일의 열을 알맞게 연결했는지 확인하세요. 없는 항목은 비워 두면 됩니다.</p>
  <div class="fields gap">${all.length>1?`<label class="field">시트<select id="sh">${byRoom?`<option value="-1" ${k<0?'selected':''}>반별 시트 ${byRoom.length}개 모두</option>`:''}${all.map((s,i)=>`<option value="${i}" ${i===k?'selected':''}>${h(s.name)}</option>`).join('')}</select></label>`:''}</div>
  <div class="grid2 gap">${UPF.map(([f,t])=>`<label class="field">${t}<select data-map="${f}"><option value="-1">없음</option>${H.map((c,i)=>`<option value="${i}" ${det.map[f]===i?'selected':''}>${h(colName(i)+'열 '+(c||''))}</option>`).join('')}</select></label>`).join('')}</div>
  <p class="gap"><b>학생 ${r.S.length}명, ${r.classes}개 반</b>을 찾았습니다. ${o?`비고나 전출 칸을 보고 전출 예정 ${o}명을 표시합니다.`:''}</p>
  ${g.length?`<label class="chk"><input type="checkbox" id="gs" ${pend.useGuess?'checked':''}><span><b>${paint?`색칠된 학생 ${g.length}명${o?'도':'을'}`:`각 반 끝 번호의 ${g.length}명을`} 전출 예정으로 표시</b><span class="sub">${paint?`파일에서 색칠된 학생은 모두 ${r.paintedAll}명입니다. 특이사항에 적힌 내용은 그대로 둡니다.`:'전출 표시는 없지만 가나다순이 끝에서 다시 시작합니다.'} 가져온 뒤 명단에서 확인하고 고칠 수 있습니다.</span></span></label>`:!o&&r.S.length?'<p class="sub">전출 예정 학생을 찾지 못했습니다. 가져온 뒤 명단에서 표시하세요.</p>':''}
  ${shift?`<p class="gap">전출 예정 학생을 뒤로 보내거나 빈 번호를 채우느라 <b>${shift}명의 번호가 1차 편성과 달라집니다.</b></p>`:keep?'<p class="sub">2학년 진급반과 번호는 1차 편성 그대로 가져옵니다.</p>':''}${r.noBirth&&r.S.length?'<p class="gap"><b>이 파일에는 생년월일이 없습니다.</b> 비워 둔 채 가져와 분리·조정을 먼저 하고, 나중에 ‘생년월일 채우기’에서 명렬표 파일로 한꺼번에 넣으면 됩니다.</p>':''}
  ${r.notes.length?`<ul class="notes">${r.notes.map(n=>`<li>${h(n)}</li>`).join('')}</ul>`:''}
  <div class="foot"><button class="btn" value="">취소</button><button class="btn main" type="button" id="imp" ${r.S.length&&r.classes<=20?'':'disabled'}>가져오기</button></div>`,d=>{
    d.scrollTop=top;closed(d,()=>{pend=null;});if($('#sh'))$('#sh').onchange=e=>{pend.k=+e.target.value;pickSheet();importDlg();};
    if($('#gs'))$('#gs').onchange=e=>{pend.useGuess=e.target.checked;importDlg();$('#gs').focus({preventScroll:true});};
    d.querySelectorAll('[data-map]').forEach(s=>s.onchange=()=>{det.map[s.dataset.map]=+s.value;importDlg();});
    $('#imp').onclick=()=>{if(pend.useGuess)upMark(g);ST=Object.assign(fresh(),{S:r.S,classes:r.classes,pairs:r.pairs,keep});upNumber(ST.S,ST.keep);undo=[];reset();step='list';tab='board';touch();shut();render();toast(`${r.S.length}명을 가져왔습니다`);};});
}

/* --- 명렬표로 생년월일 채우기 --- */
const birthsAsk=()=>dialog(`<h2>생년월일 채우기</h2><p class="gap">1학년 명렬표 파일을 고르면 <b>1학년 현재 반, 번호, 이름</b>이 모두 맞는 학생에게 생년월일을 넣습니다. 반과 번호, 전출 표시, 옮긴 내용은 바뀌지 않습니다.</p>
  <ul class="notes"><li>반, 번호, 성명, 생년월일 칸이 있는 파일이 좋습니다. 반별로 시트가 나뉘어도 됩니다.</li><li>반이나 번호 칸이 없으면 이름으로 한 명만 찾아지는 학생에게만 넣습니다.</li><li>주민번호 뒷자리는 지운 파일을 쓰세요. 들어 있으면 읽는 즉시 버립니다.</li><li>파일은 이 컴퓨터 안에서만 처리합니다.</li></ul>
  <div class="foot"><button class="btn" type="button" id="no">취소</button><button class="btn main" type="button" id="go">명렬표 파일 선택</button></div>`,d=>{$('#no').onclick=shut;$('#go').onclick=()=>{shut();$('#births').click();};$('#go').focus();});
async function openBirths(f){
  try{const r=birthRows(await readTable(f));if(!r.named)throw Error('이름 칸을 찾지 못했습니다. 첫 줄에 ‘반, 번호, 성명, 생년월일’ 제목이 있는지 확인하세요.');if(!r.seen)throw Error('생년월일 칸을 찾지 못했습니다. 열 제목을 ‘생년월일’로 고친 뒤 다시 불러오세요.');if(!r.R.length)throw Error('파일에서 학생을 찾지 못했습니다.');birthsDlg(r,birthMatch(ST.S,r.R));}
  catch(e){fail('생년월일을 불러오지 못했습니다',e.message);}
}
function birthsDlg(r,m){
  const who=s=>`${h(s.name)}(${now(s)||'현재 반 모름'})`,part=(t,L,f=who)=>L.length?`<details><summary>${t} <b>${L.length}명</b></summary><p>${L.map(f).join(', ')}</p></details>`:'',opt=(id,L,t,s,f)=>L.length?`<label class="chk"><input type="checkbox" id="${id}"><span><b>${t}</b><span class="sub">${s}</span></span></label><p class="kin">${L.map(f).join(', ')}</p>`:'';
  dialog(`<h2>생년월일 채우기</h2><p class="gap">파일에서 ${r.R.length}명을 읽어 <b>${m.fill.length}명의 생년월일을 찾았습니다.</b>${m.same?` ${m.same}명은 이미 같은 생년월일이 들어 있습니다.`:''}</p>
  ${opt('bw',m.weak,`반이나 번호가 다른 ${m.weak.length}명도 채우기`,'이름은 한 명뿐이지만 파일의 반이나 번호가 다릅니다. 같은 학생이 맞을 때만 고르세요.',([s,,x])=>`${who(s)} 파일에는 ${x.c||'?'}-${x.n||'?'}`)}
  ${opt('bd',m.diff,`이미 넣은 ${m.diff.length}명의 생년월일도 파일 내용으로 바꾸기`,'지금 들어 있는 생년월일과 파일이 다릅니다.',([s,b])=>`${who(s)} ${s.birth} → ${b}`)}
  <div class="rest">${part('파일에 없어 비어 있는 학생',m.left)}${part('파일의 생년월일이 없거나 잘못된 학생',m.blank)}${part('생년월일을 하나로 정할 수 없는 학생',m.clash)}${part('명단에서 찾지 못한 파일 속 학생',m.extra,x=>`${h(x.name)}(${x.c||'?'}-${x.n||'?'})`)}</div>
  ${r.notes.length||r.cut?`<ul class="notes">${r.cut?`<li>주민번호 뒷자리가 있는 ${r.cut}명은 앞 6자리만 남기고 바로 버렸습니다. 원본 파일에서도 뒷자리를 지워 주세요.</li>`:''}${r.notes.map(n=>`<li>${h(n)}</li>`).join('')}</ul>`:''}
  <div class="foot"><button class="btn" type="button" id="no">취소</button><button class="btn main" type="submit" id="put"></button></div>`,d=>{
    const list=()=>[...m.fill,...($('#bw')?.checked?m.weak:[]),...($('#bd')?.checked?m.diff:[])],show=()=>{const n=list().length;$('#put').textContent=n?`${n}명 채우기`:'채울 학생 없음';$('#put').disabled=!n;};show();d.querySelectorAll('.chk input').forEach(x=>x.onchange=show);$('#no').onclick=shut;
    // 번호는 다시 매기지 않는다. 확정한 뒤에 채워도 반과 번호가 그대로다
    d.querySelector('form').onsubmit=e=>{e.preventDefault();const L=list(),old=new Set(bad.map(x=>x.key));L.forEach(([s,b])=>s.birth=b);touch();shut();render();const tw=bad.filter(x=>x.twin&&!old.has(x.key)).length,nb=ST.S.filter(s=>!s.birth).length;
      dialog(`<h2>${L.length}명의 생년월일을 채웠습니다</h2><p class="gap">${nb?`아직 없는 학생은 ${nb}명입니다. ${ST.done?'확정을 푼 뒤 ':''}학생 확인의 ‘생년월일 없음’에서 이름을 눌러 넣으세요.`:'모든 학생의 생년월일이 들어 있습니다.'} 작업을 저장해 두세요.</p>${tw?`<p class="gap"><b>같은 반에 성과 생년월일이 같은 학생이 ${tw}쌍 있습니다.</b> 쌍둥이인지 분리·조정의 살펴볼 곳에서 확인하세요.</p>`:''}<div class="foot"><button class="btn main">확인</button></div>`);};});
}

/* --- 학생 찾아 고르기 --- */
/* 1학년 반을 누르면 그 반 학생이 번호순으로 펼쳐지고, 눌러서 고르거나 뺀다. mem은 창을 다시 그려도 펼친 반을 기억한다 */
function finder(box,{has,blocked,add,drop},mem={}){
  const P=[...new Set(ST.S.map(s=>s.pcls).filter(Boolean))].sort((a,b)=>a-b);
  box.innerHTML=`<div class="chips pcs" role="group" aria-label="1학년 현재 반 고르기">${P.map(c=>`<button type="button" data-pc="${c}">${c}반</button>`).join('')}<button type="button" data-pc="name">이름 찾기</button></div><div class="picks"></div>`;
  const list=box.querySelector('.picks'),kid=(s,long)=>`<button type="button" data-pick="${s.id}" aria-pressed="${has(s)}" ${!has(s)&&blocked(s)?'disabled':''}>${long?`<b>${h(s.name)}</b> ${nowLong(s)}`:`<span>${s.pnum||'?'}</span><b>${h(s.name)}</b>`}</button>`;
  const found=()=>mem.q?.trim()?ST.S.filter(s=>match(s,mem.q)):[];
  const names=()=>{const L=found(),e=list.querySelector('.names');e.innerHTML=L.slice(0,8).map(s=>kid(s,true)).join('')+(mem.q?.trim()?L.length>8?`<p class="sub">외 ${L.length-8}명. 이름을 더 입력하세요.</p>`:L.length?'':'<p class="sub">찾는 학생이 없습니다.</p>':'');};
  const show=()=>{const top=list.querySelector('.nums')?.scrollTop??mem.top??0;box.querySelectorAll('[data-pc]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pc===String(mem.at)));
    if(mem.at==='name'){list.innerHTML=`<input placeholder="이름 또는 1학년 현재 반-번호" aria-label="학생 이름 찾기" autocomplete="off" value="${h(mem.q||'')}"><div class="names" aria-live="polite"></div>`;const q=list.querySelector('input');q.oninput=()=>{mem.q=q.value;names();};q.onkeydown=e=>{if(e.key==='Enter')e.preventDefault();};names();}
    else{list.innerHTML=mem.at?`<div class="nums" role="group" aria-label="1학년 ${mem.at}반 학생">${ST.S.filter(s=>s.pcls===+mem.at).sort((a,b)=>a.pnum-b.pnum).map(s=>kid(s)).join('')}</div>`:'';if(mem.at)list.firstChild.scrollTop=top;}};
  box.onclick=e=>{const c=e.target.closest('[data-pc]'),b=e.target.closest('[data-pick]');
    if(c){mem.at=String(mem.at)===c.dataset.pc?'':c.dataset.pc;mem.top=0;mem.q='';list.innerHTML='';show();if(mem.at==='name')list.querySelector('input').focus();}
    else if(b){const s=byId(b.dataset.pick);mem.top=list.querySelector('.nums')?.scrollTop||0;mem.last=s.id;(has(s)?drop:add)(s);}};
  show();return{show};
}
const got=s=>`<button type="button" class="got" data-drop="${s.id}" aria-label="${h(s.name)} 빼기"><b>${h(s.name)}</b> ${now(s)}${s.cls?`, 진급 ${s.cls}반`:''} <span aria-hidden="true">×</span></button>`;
/* 여러 명을 한꺼번에 골라 서로 다른 반으로 */
function pairDlg(){
  let L=[];
  dialog(`<h2>떨어뜨릴 학생 정하기</h2><p class="sub">서로 다른 반이 되어야 하는 학생을 2명 이상 고르세요. 쌍둥이도 여기서 정합니다. 사유는 적지 않습니다.</p><div class="gap"><div class="chosen"></div><div id="fd"></div></div><p class="err" role="alert"></p><div id="old"></div><div class="foot"><button class="btn" type="button" id="no">닫기</button><button class="btn main" type="submit">서로 떨어뜨리기</button></div>`,d=>{
    const show=()=>{d.querySelector('.chosen').innerHTML=L.map(got).join('');$('#old').innerHTML=ST.pairs.length?`<h3>이미 정한 학생</h3><div class="chosen gap">${ST.pairs.map((p,i)=>{const[a,b]=p.map(byId);return a&&b?`<button type="button" class="got" data-cut="${i}" aria-label="${h(a.name)}, ${h(b.name)} 풀기"><b>${h(a.name)}, ${h(b.name)}</b> <span aria-hidden="true">×</span></button>`:'';}).join('')}</div>`:'';};
    const F=finder($('#fd'),{has:s=>L.includes(s),blocked:()=>false,add:s=>{L.push(s);d.querySelector('.err').textContent='';show();F.show();},drop:s=>{L=L.filter(x=>x!==s);show();F.show();}});show();$('#fd button').focus();$('#no').onclick=shut;
    d.querySelector('form').onclick=e=>{const b=e.target.closest('[data-drop],[data-cut]');if(!b)return;if(b.dataset.cut){snap();ST.pairs=ST.pairs.filter((_,i)=>i!==+b.dataset.cut);touch();render();}else L=L.filter(s=>s.id!==b.dataset.drop);show();F.show();};
    d.querySelector('form').onsubmit=e=>{e.preventDefault();if(L.length<2){d.querySelector('.err').textContent='학생을 2명 이상 고르세요.';return;}
      const old=[...ST.pairs];snap();L.forEach((a,i)=>L.slice(i+1).forEach(b=>addPair(a.id,b.id)));const c=pairClash(ST.pairs,ST.tog);if(c){d.querySelector('.err').textContent=clashText(c);ST.pairs=old;undo.pop();return;}touch();shut();render();const same=L.some((a,i)=>L.slice(i+1).some(b=>a.cls===b.cls));toast(same?'같은 반인 학생이 있습니다. 점검에서 옮기세요':'저장했습니다. 지금 모두 다른 반입니다');};});
}
const addPair=(a,b,k='pairs')=>{if(!ST[k].some(p=>pairKey(...p)===pairKey(a,b)))ST[k].push([a,b]);};
const clashText=p=>`${byId(p[0]).name}, ${byId(p[1]).name} 학생은 떨어뜨리기로 했는데, 붙일 학생을 따라가면 같은 반이 됩니다. 둘 중 하나를 빼세요.`;
/* 한 학생의 떨어뜨릴 학생(pairs)·붙일 학생(tog) 칸. now에 고른 학생을 담고 바뀔 때마다 알린다 */
const LINK=[['pairs','떨어뜨릴 학생','같은 반이 되면 안 되는 학생'],['tog','붙일 학생','꼭 같은 반이 되어야 하는 학생']];
const linkBoxes=()=>LINK.map(([k,t,d])=>`<div class="opt" data-link="${k}"><div><b>${t}</b><span class="sub">${d}</span></div><div><div class="chosen"></div><div class="fd"></div></div></div>`).join('');
function linkers(d,s,now,on=()=>{},mem={}){
  const all=LINK.map(([k])=>{const box=d.querySelector(`[data-link=${k}]`),c=box.querySelector('.chosen');
    const add=x=>{now[k].push(x);redo();on(k);},drop=x=>{now[k]=now[k].filter(y=>y!==x);redo();on(k);};
    const F=finder(box.querySelector('.fd'),{has:x=>now[k].includes(x),blocked:x=>x===s||now.pairs.includes(x)||now.tog.includes(x),add,drop},mem[k]??={});
    c.onclick=e=>{const b=e.target.closest('[data-drop]');if(b)drop(byId(b.dataset.drop));};return()=>{c.innerHTML=now[k].map(got).join('');F.show();};});
  const redo=()=>all.forEach(f=>f());redo();
}
const setLinks=(s,now)=>{for(const[k]of LINK){ST[k]=ST[k].filter(p=>!p.includes(s.id));now[k].forEach(x=>addPair(s.id,x.id,k));}};
// 미리 넣어 보고 서로 어긋나면 원래대로 돌린다
function tryLinks(s,now){const old=[ST.pairs,ST.tog];setLinks(s,now);const c=pairClash(ST.pairs,ST.tog);if(!c)return'';const m=clashText(c);[ST.pairs,ST.tog]=old;return m;}
function editDlg(s){
  const now2={pairs:apart(s),tog:glued(s)};
  dialog(`<h2>${h(s.name)} 학생 정보</h2><p class="sub">1차 편성 ${s.cls1?s.cls1+'반':'없음'}${s.cls&&upMoved(s)?`, 지금은 ${s.cls}반`:''}</p><div class="who4 gap">${[['name','성명'],['birth','생년월일 6자리'],['pcls','1학년 현재 반'],['pnum','1학년 현재 번호']].map(([k,t])=>`<label class="field">${t}<input data-f="${k}" value="${h(s[k]||'')}" autocomplete="off"></label>`).join('')}</div>
  <div class="opts gap"><div class="opt"><div><b>전출 예정</b><span class="sub">반의 마지막 번호로 갑니다.</span></div><div><label class="chk"><input type="checkbox" id="fo" ${s.out?'checked':''}><span>전출할 예정입니다</span></label></div></div>
  ${linkBoxes()}
  <div class="opt"><div><b>비고</b></div><div><input data-f="memo" value="${h(s.memo)}" aria-label="비고" autocomplete="off"></div></div></div><p class="err" role="alert"></p>
  <div class="foot"><button class="btn" type="button" id="no">취소</button><button class="btn main" type="submit">저장</button></div>`,d=>{
    d.classList.add('edit');$('#no').onclick=shut;linkers(d,s,now2);const mm=d.querySelector('[data-f=memo]');$('#fo').onchange=e=>{mm.value=outMemo(mm.value,e.target.checked);};
    d.querySelector('form').onsubmit=e=>{e.preventDefault();const g=k=>d.querySelector(`[data-f="${k}"]`).value.normalize('NFC').trim(),b=cleanBirth(g('birth')),name=tidyName(g('name')),pcls=intOf(g('pcls')),pnum=intOf(g('pnum')),twice=pcls&&pnum&&ST.S.find(x=>x!==s&&x.pcls===pcls&&x.pnum===pnum);
      const m=!name?'성명을 입력하세요.':b.bad?'생년월일을 6자리로 입력하세요. 예: 130305':twice?`현재 ${pcls}반 ${pnum}번은 ${twice.name} 학생입니다.`:tryLinks(s,now2);if(m){d.querySelector('.err').textContent=m;return;}
      undo=[];Object.assign(s,{name,birth:b.v,pcls,pnum,memo:g('memo'),out:$('#fo').checked});upNumber(ST.S,ST.keep);touch();shut();render();toast(`${s.name} 학생 정보를 저장했습니다`);
      const r=document.querySelector(`tr[data-edit="${s.id}"]`);if(r){r.classList.add('saved');r.scrollIntoView({block:'nearest'});r.focus({preventScroll:true});}};});
}
function moveDlg(s,mem={}){
  const all=upCandidates(ST,s),kid=(x,l='')=>`<div class="who"><b>${h(x.name)}</b><span>${nowLong(x)}</span>${x.score!=null?`<span class="sub">성적 ${x.score}</span>`:''}${x.out?'<span class="tag ot">전출 예정</span>':''}${l}</div>`,now2={pairs:apart(s),tog:glued(s)};
  dialog(`<div class="mv"><div class="me"><p class="sub">옮길 학생</p><span class="plate">${s.cls?'2 - '+s.cls:'반 없음'}</span>${kid(s)}${s.cls&&upMoved(s)?`<p class="movedline">1차 편성 ${s.cls1?s.cls1+'반':'없음'}${s.mate?`, ${h(s.mate)} 학생과 맞바꿈`:''}</p>`:''}<div class="links">${linkBoxes()}<p class="err" role="alert"></p></div><button class="btn text" type="button" id="info">학생 정보 수정</button></div>
  <div class="to"><h2>${s.cls?'누구와 바꿀까요?':'어느 반에 넣을까요?'}</h2><div class="chips gap" role="group" aria-label="반 고르기"><button type="button" data-c="0">추천</button>${rooms().filter(c=>c!==s.cls).map(c=>`<button type="button" data-c="${c}">${c}반${s.cls1===c?' (1차)':''}</button>`).join('')}</div><ul class="cands" id="cands"></ul></div></div><div class="foot"><button class="btn" type="button" id="no">닫기</button></div>`,d=>{
    d.classList.add('wide');$('#no').onclick=shut;$('#info').onclick=()=>editDlg(s);
    // 고르는 즉시 저장하고 추천을 새로 계산한다
    linkers(d,s,now2,k=>{snap();const m=tryLinks(s,now2);if(m)undo.pop();else touch();render();moveDlg(s,mem);$('#dlg .err').textContent=m;($(`#dlg [data-link=${k}] [data-pick="${mem[k].last}"]`)||$(`#dlg [data-link=${k}] [data-pc]`)).focus({preventScroll:true});},mem);
    const show=c=>{d.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.c===c));
      const L=c?all.filter(x=>x.c===c).sort((a,b)=>!!a.t-!!b.t||a.score-b.score):rooms().map(k=>all.find(x=>x.c===k&&(x.t||!s.cls))).filter(Boolean).sort((a,b)=>a.score-b.score||a.c-b.c);
      $('#cands').innerHTML=L.map(x=>{const good=[...(x.solved.length?[`${[...new Set([...x.solved].sort((a,b)=>b.ids.includes(s.id)-a.ids.includes(s.id)).map(m=>m.rule))].join(', ')} 문제 해결`]:[]),...(x.made.length?[]:['새로 생기는 문제 없음']),...(x.diff!=null?[`성적 차이 ${Math.round(x.diff*10)/10}`]:[]),...(x.t&&x.t.pcls===s.pcls?['같은 현재 학급']:[])];
        return`<li><span class="plate">2 - ${x.c}</span>${x.t?kid(x.t,upMoved(x.t)?'<span class="tag mvt">이미 옮긴 학생</span>':''):`<div class="who"><b>${s.cls?'혼자 옮기기':'이 반에 넣기'}</b></div>`}<button class="btn ${x.v?'':'main'}" type="button" data-k="${all.indexOf(x)}">${x.t?'맞바꾸기':'옮기기'}</button><p>${good.length?`<span class="good">${good.join(', ')}</span>`:''}${x.t&&x.t.out!==s.out?'<span>전출 여부가 달라 전출 뒤 인원이 바뀝니다.</span>':''}${x.made.map(m=>`<span class="${m.level==='위반'?'badc':''}">${m.level==='위반'?'고칠 곳 생김':'확인'}: ${h(m.text)}</span>`).join('')}</p></li>`;}).join('');$('#cands').scrollTop=0;};
    d.querySelector('.to .chips').onclick=e=>{const b=e.target.closest('[data-c]');if(b)show(+b.dataset.c);};
    $('#cands').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const{c,t,solved}=all[+b.dataset.k],from=s.cls;snap();upMove(ST,s,c,t,[...new Set(solved.map(x=>x.rule))].join(', '));touch();seen=new Set([s.id,...(t?[t.id]:[])]);shut();render();toast(t?`${s.name}(${c}반)과 ${t.name}(${from}반) 학생을 맞바꿨습니다`:`${s.name} 학생을 ${c}반에 넣었습니다`);};
    show(0);});
}

/* --- 내보내기 --- */
const file=n=>`${ST.sample?'가상_':''}${ST.year}_2학년_${n}`,ALLHEAD=['반','번호','성명','생년월일','1학년 현재 반','1학년 현재 번호','1차 반','1차 번호','전출 예정','떨어뜨릴 학생','붙일 학생','성적','비고'];
const allRows=()=>rooms().flatMap(inRoom).map(s=>[s.cls,s.num,s.name,s.birth,s.pcls||'',s.pnum||'',s.cls1||'',s.num1||'',yn(s.out),apart(s).map(x=>x.name).join(', '),glued(s).map(x=>x.name).join(', '),s.score??'',s.memo]);
const roomRows=c=>inRoom(c).map(s=>[s.num,s.name,s.pcls||'',s.pnum||'',s.out?'전출 예정':'']);
function resultBook(){const R=statRows();return writeXlsx([{name:'전체',rows:[ALLHEAD,...allRows()],widths:[6,6,11,11,15,16,8,9,10,20,20,9,20]},...rooms().map(c=>({name:c+'반',title:true,rows:[[`${ST.year}학년도 2학년 ${c}반 명렬표`],['번호','성명','1학년 현재 반','1학년 현재 번호','비고'],...roomRows(c).map(r=>r.map(v=>v===''?' ':v))],widths:[7,13,15,16,16]})),
  {name:'옮긴 학생',rows:[LOGHEAD,...logRows()],widths:[11,18,10,8,13,34]},{name:'통계',rows:[['구분',...rooms().map(c=>c+'반'),'합계'],...[...R.size,...R.score,...R.prev].map(r=>[r.t,...r.a,total(r)])],widths:[20]}]);}
function printHtml(){
  const tr=(r,t='td')=>`<tr>${r.map(v=>`<${t}>${h(v)}</${t}>`).join('')}</tr>`;
  return rooms().map(c=>{const L=inRoom(c),P=[...new Set(L.map(s=>s.pcls))].sort((a,b)=>a-b);return`<section><h2>${ST.year}학년도 2학년 ${c}반 명렬표</h2><div class="pair"><table class="names"><thead>${tr(['번호','성명','1학년 현재 반','1학년 현재 번호','비고'],'th')}</thead><tbody>${roomRows(c).map(r=>tr(r)).join('')}</tbody></table><table class="sums"><thead>${tr(['현재 학급','인원수'],'th')}</thead><tbody>${P.map(p=>tr([p?`1학년 ${p}반`:'모름',L.filter(s=>s.pcls===p).length])).join('')}${tr(['합계',L.length])}${tr(['전출 예정',L.filter(s=>s.out).length])}</tbody></table></div></section>`;}).join('');
}
const LOOKHEAD=['학번','이름','생년월일','반','번호','현재 반 번호'];
const lookupRows=()=>[LOOKHEAD,...rooms().flatMap(inRoom).filter(s=>ST.outToo||!s.out).map(s=>[hakbun(s),s.name,s.birth,s.cls,s.num,nowLong(s)])];
const lookupWhy=()=>{const L=ST.S.filter(s=>ST.outToo||!s.out),seen=new Map(),out=[];L.forEach(s=>{if(!s.pcls||!s.pnum)out.push(`${s.name}: 현재 반이나 번호가 없습니다.`);else{const k=hakbun(s);if(seen.has(k))out.push(`${seen.get(k)}, ${s.name}: 현재 반과 번호가 같습니다.`);seen.set(k,s.name);}if(s.birth&&!/^\d{6}$/.test(s.birth))out.push(`${s.name}: 생년월일 6자리가 필요합니다.`);});const n=L.filter(s=>!s.birth);if(n.length)out.unshift(n.length>10?`생년월일이 없는 학생이 ${n.length}명입니다.`:`생년월일이 없습니다: ${n.map(s=>s.name).join(', ')}`);return out;};

const save=async()=>{const pw=await askPw('작업 저장','명단과 편성 내용을 비밀번호로 암호화해 저장합니다. 비밀번호는 4자 이상으로 정하고, 잊으면 열 수 없으니 기억해 두세요. 저장한 파일은 학교 업무용 컴퓨터에만 보관하세요.','작업 저장',true);if(!pw)return false;download(await encryptWork(ST,pw),`${ST.year}_2학년_반편성_작업.ban`,'application/octet-stream');dirty=false;toast('작업을 저장했습니다');return true;};
const leave=async t=>{if(!dirty)return true;const v=await new Promise(r=>dialog(`<h2>${t}</h2><p class="gap">학생 ${ST.S.length}명과 지금까지 옮긴 내용이 이 화면에서 지워집니다. 이어서 하려면 먼저 저장하세요.</p><div class="foot"><button class="btn" value="">취소</button><button class="btn" value="drop">저장하지 않고 계속</button><button class="btn main" value="save">저장하고 계속</button></div>`,d=>{d.returnValue='';closed(d,()=>r(d.returnValue));}));return v==='drop'||v==='save'&&await save();};
const ACT={
  pick:async()=>{if(await leave('다른 파일을 불러올까요?'))$('#file').click();},template:()=>download(writeXlsx([{name:'1차 편성',rows:[[...UPHEAD.filter(x=>x!=='성별'),'성적']],widths:[6,7,12,12,9,10,18,9]}]),'2학년_1차편성_양식.xlsx',XL),
  sample:()=>{ST=Object.assign(fresh(),upSample(),{sample:true,keep:true});undo=[];reset();render();},all:()=>{reset();render();},pair:pairDlg,births:birthsAsk,fix:()=>{step='work';tab='check';render();scrollTo(0,0);},
  undo:()=>{const u=undo.pop();if(!u)return;const[S,p,n,g]=JSON.parse(u);S.forEach(([i,cls,num,mate,why,slot])=>{const s=byId(i);if(s)Object.assign(s,{cls,num,mate,why,slot});});upNumber(ST.S,ST.keep);ST.pairs=p;ST.notTwin=n;ST.tog=g;seen.clear();touch();render();},
  confirm:async()=>{const v=must();if(ST.S.some(s=>!s.cls)){toast('반이 없는 학생을 먼저 넣으세요');ACT.fix();return;}if(await ask('편성을 확정할까요?',`${v?`<b class="badc">아직 고칠 곳이 ${v}건 있습니다.</b> `:''}반과 번호가 고정됩니다. 발표하기 전이라면 확정을 풀고 다시 고칠 수 있습니다.`,'편성 확정')){upNumber(ST.S,ST.keep);ST.done=true;undo=[];touch();render();toast('편성을 확정했습니다');}},
  open:async()=>{if(await ask('확정을 풀까요?','학생을 옮기거나 전출 표시를 바꾸면 번호가 다시 매겨져, 이미 발표한 번호와 달라질 수 있습니다.','확정 풀기')){ST.done=false;touch();render();}},
  print:()=>{$('#print').innerHTML=printHtml();window.print();},
  excel:async()=>{if(await ask('엑셀로 저장할까요?','엑셀 파일에는 암호가 걸리지 않습니다. 학교 업무용 컴퓨터에만 보관하세요.','엑셀로 저장'))download(resultBook(),file('반편성결과.xlsx'),XL);},
  table:b=>{const w=lookupWhy();if(w.length){dialog(`<h2>조회용 표를 만들 수 없습니다</h2><p class="gap">${ST.S.some(s=>!s.birth)?'생년월일은 확정한 채로 명렬표 파일에서 채울 수 있습니다. 다른 내용은 확정을 풀고 학생 확인에서 고치세요.':'확정을 풀고 학생 확인에서 고친 뒤 다시 누르세요.'}</p><ul class="notes">${w.map(x=>`<li>${h(x)}</li>`).join('')}</ul><div class="foot">${ST.S.some(s=>!s.birth)?'<button class="btn" type="button" id="bb">생년월일 채우기</button>':''}<button class="btn main">확인</button></div>`,()=>{if($('#bb'))$('#bb').onclick=birthsAsk;});return;}const R=lookupRows();copy(R.map(r=>r.map(clean).join('\t')).join('\n'),b,`${R.length-1}명 복사됨`);},
  notice:b=>copy(notice(),b,'복사됨'),save,load:async()=>{if(await leave('저장한 작업을 불러올까요?'))$('#work').click();},
  home:async()=>{if(!await leave('처음 화면으로 돌아갈까요?'))return;ST=fresh();undo=[];dirty=false;reset();by='new';step='list';tab='board';$('#print').innerHTML=$('#dlg').innerHTML='';render();scrollTo(0,0);}
};
document.addEventListener('click',e=>{if(e.target.closest('td label'))return;const b=e.target.closest('main [data-act],header [data-act],[data-step],[data-tab],[data-see],[data-room],[data-by],[data-kind],[data-edit],[data-move],[data-twin]');if(!b||b.disabled)return;const d=b.dataset;hold=null;
  if(d.act)ACT[d.act](b);else if(d.step){step=d.step;reset();render();scrollTo(0,0);}else if(d.tab){tab=d.tab;seen.clear();render();}
  else if(d.see){seen=new Set(bad[+d.see].ids);find='';onlyMoved=false;tab='board';render();$('.kid.hit')?.scrollIntoView({block:'center'});}
  else if(d.by){if(by!==d.by){by=d.by;room=0;shown='';render();}$(`[data-by=${by}]`).focus();}else if(d.room){room=+d.room;render();}else if(d.kind){kind=kind===d.kind?'':d.kind;render();}
  else if(d.twin){const x=bad[+d.twin];snap();if(d.v==='yes')addPair(...x.twin);else ST.notTwin.push(pairKey(...x.twin));touch();render();}
  else if(d.edit){if(ST.done)toast('확정한 편성입니다. 고치려면 3단계에서 확정을 푸세요');else editDlg(byId(d.edit));}
  else if(ST.done)toast('확정한 편성입니다. 옮기려면 3단계에서 확정을 푸세요');else moveDlg(byId(d.move));});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.edit)e.target.click();});
document.addEventListener('input',e=>{if(e.target.id==='find'&&!e.isComposing)refind(e.target);});document.addEventListener('compositionend',e=>{if(e.target.id==='find')refind(e.target);});
function refind(t){hold=null;find=t.value;seen.clear();const p=t.selectionStart;render();const f=$('#find');f.focus();f.setSelectionRange(p,p);}
document.addEventListener('change',e=>{const t=e.target;if(t.id==='om'){onlyMoved=t.checked;render();}else if(t.name==='keep'){ST.keep=!!t.value;upNumber(ST.S,ST.keep);touch();render();$('[name=keep]:checked').focus();}else if(t.id==='ot'){ST.outToo=t.checked;touch();render();}
  else if(t.dataset.out){const s=byId(t.dataset.out);hold=[...document.querySelectorAll('.kids tr[data-edit]')].map(x=>x.dataset.edit);setOut(s,t.checked);undo=[];upNumber(ST.S,ST.keep);touch();render();document.querySelector(`[data-out="${s.id}"]`)?.focus({preventScroll:true});toast(`${s.name} 학생을 ${s.out?`전출 예정으로 표시했습니다. 2학년 번호 ${s.num}번`:`계속 다니는 학생으로 바꿨습니다. 2학년 번호 ${s.num}번`}`);}});
$('#file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openFile(f);};
// 다른 학년의 작업 파일과 섞이지 않게 표시를 다르게 둔다
async function openWork(f){const pw=await askPw('작업 불러오기','저장할 때 정한 비밀번호를 입력하세요.','불러오기');if(!pw)return;try{const w=await decryptWork(await f.text(),pw);if(w.kind!==KIND){/* 빌드가 학년을 올려 쓰므로 이 두 문구는 나눠 적는다 */const p={up:'진급하는 2'+'학년',up3:'진급하는 3'+'학년'}[w.kind]||'신입생';throw Error(`${p} 반 편성에서 저장한 파일입니다. ${p}용 프로그램에서 여세요.`);}w.S=w.S.map(upKid);ST=Object.assign(fresh(),w);undo=[];dirty=false;reset();step='work';tab='board';render();toast('작업을 불러왔습니다');}catch(x){fail('작업을 불러오지 못했습니다',x.message);}}
$('#births').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openBirths(f);};
$('#work').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openWork(f);};
addEventListener('dragover',e=>{e.preventDefault();$('#drop')?.classList.add('over');});addEventListener('dragleave',()=>$('#drop')?.classList.remove('over'));
addEventListener('drop',e=>{e.preventDefault();$('#drop')?.classList.remove('over');const f=e.dataTransfer.files[0];if(f&&!ST.S.length)openFile(f);});
addEventListener('beforeunload',e=>{if(dirty)e.preventDefault();});
render();
