const $=s=>document.querySelector(s);let file=null,timer;
const today=()=>new Date(Date.now()+9*36e5).toISOString().slice(0,10); // 한국 날짜
function reset(){clearTimeout(timer);$('#form').reset();$('#err').textContent='';$('#who').textContent='';$('#info').replaceChildren();$('#room').textContent='?';$('#plate').classList.remove('on');$('#result').hidden=true;$('#form').hidden=!file;}
async function start(){
  const n=$('#notice');
  try{const r=await fetch('data.json',{cache:'no-store'});if(!r.ok)throw 0;const f=await r.json();if(f.type!=='ban-lookup')throw 0;
    $('#school').textContent=`${f.school} ${f.year}학년도`;
    if(f.until&&today()>f.until){n.textContent='조회 기간이 끝났습니다. 반 배정은 학교로 문의해 주세요.';return;}
    file=f;n.textContent=f.demo?`시험용 가상 자료입니다. ${f.demo.name}, ${f.demo.birth}, ${showCode(f.demo.code)}을 입력해 보세요.`:'';$('#form').hidden=false;
  }catch{n.textContent='지금은 조회할 수 없습니다. 조회 기간인지 확인하고 잠시 뒤 다시 열어 주세요.';}
}
$('#form').onsubmit=async e=>{
  e.preventDefault();const err=$('#err'),b=$('#go'),name=$('#name').value,birth=normBirth($('#birth').value),code=normCode($('#code').value);err.textContent='';
  if(!normName(name)){err.textContent='이름을 입력하세요.';return;}
  if(birth.length!==6){err.textContent='생년월일을 6자리 숫자로 입력하세요. 예: 140305';return;}
  if(code.length!==CODE_LEN){err.textContent=`조회번호는 ${CODE_LEN}자리입니다. 안내표를 다시 확인하세요.`;return;}
  b.disabled=true;b.textContent='확인하고 있습니다';
  try{const s=await openLookup(file,name,birth,code);
    if(!s)err.textContent='일치하는 학생이 없습니다. 이름, 생년월일, 조회번호가 안내표와 같은지 확인하세요.';
    else{$('#form').reset();$('#form').hidden=true;$('#notice').textContent='';$('#room').textContent=s.cls;$('#who').textContent=`${s.name} 학생은 1학년 ${s.cls}반 ${s.num}번입니다`;
      $('#info').replaceChildren(...[['배정번호',s.no],['출신 초등학교',s.school]].filter(x=>x[1]).map(([t,v])=>{const d=document.createElement('div'),a=document.createElement('dt'),c=document.createElement('dd');a.textContent=t;c.textContent=v;d.append(a,c);return d;}));
      $('#result').hidden=false;$('#plate').classList.add('on');scrollTo(0,0);$('#result').focus({preventScroll:true});timer=setTimeout(reset,180000);} // 함께 쓰는 컴퓨터를 위해 3분 뒤 지운다
  }catch{err.textContent='이 브라우저에서는 조회할 수 없습니다. 최신 크롬이나 사파리로 열어 주세요.';}
  b.disabled=false;b.textContent='우리 반 확인하기';
};
$('#again').onclick=()=>{reset();$('#name').focus();};
addEventListener('pageshow',e=>{if(e.persisted)reset();});start();
