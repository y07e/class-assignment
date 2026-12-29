const $=s=>document.querySelector(s);let api='',timer;
const DEMO=[{no:'27205',name:'박하윤',birth:'140512',cls:'5',num:'9',school:'증산초'}]; // 구글에 연결하기 전 화면 시험용 가상 학생
const birth6=s=>{const d=String(s).normalize('NFKC').replace(/\D/g,'');return d.length===8?d.slice(2):d;};
async function call(body){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),30000);
  try{const r=await fetch(api,body?{method:'POST',body:JSON.stringify(body),signal:c.signal,credentials:'omit'}:{signal:c.signal,credentials:'omit'});if(!r.ok)throw 0;return await r.json();}finally{clearTimeout(t);}
}
function reset(){clearTimeout(timer);$('#form').reset();$('#err').textContent='';$('#who').textContent='';$('#no2').textContent=$('#school2').textContent='';$('#room').textContent='?';$('#plate').classList.remove('on');$('#result').hidden=true;$('#form').hidden=false;}
async function start(){
  const n=$('#notice');
  try{const c=await(await fetch('config.json',{cache:'no-store'})).json();
    if(!c.api){$('#school').textContent='양산여자중학교 2027학년도';n.textContent=`화면 시험용입니다. 배정번호 ${DEMO[0].no}, 이름 ${DEMO[0].name}, 생년월일 ${DEMO[0].birth}을 입력해 보세요.`;$('#form').hidden=false;return;}
    if(!/^https:\/\/script\.google\.com\/(a\/)?macros\/([\w.-]+\/)?s\/[\w-]+\/exec$/.test(c.api))throw 0;
    api=c.api;const s=await call();$('#school').textContent=`${s.school} ${s.year}학년도`;
    if(s.state==='open'){n.textContent='';$('#form').hidden=false;}
    else n.textContent=s.state==='before'?`${s.from}부터 조회할 수 있습니다.`:s.state==='closed'?'조회 기간이 끝났습니다. 반 배정은 학교로 문의해 주세요.':'조회를 준비하고 있습니다.';
  }catch{n.textContent='지금은 조회할 수 없습니다. 잠시 뒤 다시 열어 주세요.';}
}
const WHY={input:'세 항목을 빠짐없이 입력하세요.',none:'일치하는 학생이 없습니다. 배정번호, 이름, 생년월일을 확인하세요. 5번 틀리면 30분 동안 조회할 수 없습니다.',before:'아직 조회 시작 전입니다.',closed:'조회 기간이 끝났습니다.',ready:'조회를 준비하고 있습니다.'};
$('#form').onsubmit=async e=>{
  e.preventDefault();const err=$('#err'),b=$('#go'),q={no:$('#no').value.trim(),name:$('#name').value.replace(/\s/g,''),birth:birth6($('#birth').value)};err.textContent='';
  if(!q.no||!q.name){err.textContent=WHY.input;return;}
  if(q.birth.length!==6){err.textContent='생년월일을 6자리 숫자로 입력하세요. 예: 140305';return;}
  b.disabled=true;b.textContent='확인하고 있습니다';
  try{const f=DEMO.find(x=>x.no===q.no&&x.name===q.name&&x.birth===q.birth),s=api?await call(q):f?{ok:true,...f}:{ok:false,why:'none'};
    if(!s.ok)err.textContent=s.why==='locked'?`여러 번 틀려 조회를 잠시 막았습니다. ${s.minutes}분 뒤 다시 조회하세요. 급하면 학교로 문의해 주세요.`:WHY[s.why]||'확인하지 못했습니다. 잠시 뒤 다시 조회하세요.';
    else{$('#form').reset();$('#form').hidden=true;$('#notice').textContent='';$('#room').textContent=s.cls;$('#who').textContent=`${s.name} 학생은 1학년 ${s.cls}반 ${s.num}번입니다`;$('#no2').textContent=s.no;$('#school2').textContent=s.school||'';$('#sc').hidden=!s.school;
      $('#result').hidden=false;$('#plate').classList.add('on');scrollTo(0,0);$('#result').focus({preventScroll:true});timer=setTimeout(reset,180000);} // 함께 쓰는 컴퓨터를 위해 3분 뒤 지운다
  }catch{err.textContent='연결하지 못했습니다. 인터넷 상태를 확인하고 다시 조회하세요.';}
  b.disabled=false;b.textContent='우리 반 확인하기';
};
$('#again').onclick=()=>{reset();$('#no').focus();};
addEventListener('pageshow',e=>{if(e.persisted)location.reload();});start();
