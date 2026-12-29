/* ===== 편성 엔진 (화면과 무관한 계산) ===== */
const CATS=[['multi','다문화'],['korean','한국어 지원'],['special','특수교육'],['care','건강·생활 지원']];
const DEFAULT_OPTS=()=>({classes:9,seed:1,reduce:[],rules:{twin:true,name:true,multi:true,support:true,school:true,small:true},twinChoice:{}});
const ko=(a,b)=>String(a).localeCompare(String(b),'ko');
const byName=(a,b)=>ko(a.name,b.name)||ko(a.birth,b.birth)||String(a.no).localeCompare(String(b.no),'ko',{numeric:true});
const nameKey=n=>n.normalize('NFC').replace(/\s/g,'').replace(/[\(\[]?[A-Za-z0-9]+[\)\]]?$/,'')||n;
const splitCodes=s=>String(s||'').split(/[,\/;·\s]+/).filter(Boolean);
const YES=/^(o|ㅇ|○|◯|●|y|yes|v|✓|✔|1|예|네|해당|쌍둥이)$/i;
const reduceOf=(o,c)=>Number(o.reduce[c])||0;

function twinGroups(S){
  const m=new Map(),out=[];
  S.forEach((s,i)=>{const t=String(s.twin||'').trim();if(t&&!YES.test(t)){const k='기호:'+t;m.has(k)||m.set(k,[]);m.get(k).push(i);}});
  for(const[k,v]of m)if(v.length>1)out.push({key:k,members:v,sure:true});
  const inSure=new Set(out.flatMap(g=>g.members)),c=new Map();
  S.forEach((s,i)=>{if(inSure.has(i)||!s.birth||!s.school)return;const k=[s.name[0],s.birth,s.school].join('|');c.has(k)||c.set(k,[]);c.get(k).push(i);});
  for(const[k,v]of c)if(v.length>1)out.push({key:'후보:'+k,members:v,sure:v.every(i=>YES.test(String(S[i].twin||'').trim()))});
  return out;
}
/* 쌍둥이·분리는 명단 파일에서 기호로 적지만 화면에서는 학생을 고른다. 아래 함수들이 고른 학생을 기호로 바꾼다 */
const newCode=(S,f,abc)=>{const used=new Set(S.flatMap(s=>splitCodes(s[f])));for(let n=1;;n++)for(const c of abc){const k=c+(n>1?n:'');if(!used.has(k))return k;}};
const twinOf=(S,s)=>twinGroups(S).find(g=>g.members.some(i=>S[i]===s));
const twinWith=(S,o,s)=>{const g=twinOf(S,s);return g&&o.twinChoice[g.key]!=='no'?g.members.map(i=>S[i]).filter(x=>x!==s):[];};
function setTwin(S,o,s,P){
  const abc='가나다라마바사아자차카타파하',g=twinOf(S,s),old=g?g.members.map(i=>S[i]):[],rest=old.filter(x=>x!==s&&!P.includes(x)),coded=g&&g.key.startsWith('기호:'),was=new Set([s,...P].map(x=>x.twin).filter(t=>t&&!YES.test(t)));
  if(g&&!coded&&rest.length){o.twinChoice[g.key]='no';if(rest.length>1){const c=newCode(S,'twin',abc);rest.forEach(x=>x.twin=c);}}
  if(P.length){const c=coded&&!rest.length?s.twin:newCode(S,'twin',abc);[s,...P].forEach(x=>x.twin=c);if(o.twinChoice['기호:'+c]==='no'||!was.has(c))delete o.twinChoice['기호:'+c];}else s.twin='';
  was.forEach(c=>{const L=S.filter(x=>x.twin===c);if(L.length===1)L[0].twin='';});
}
const sepWith=(S,s)=>{const k=new Set(splitCodes(s.sep));return k.size?S.filter(x=>x!==s&&splitCodes(x.sep).some(c=>k.has(c))):[];};
/* s와 떨어뜨릴 학생을 P로 맞춘다. each가 true/false면 P끼리도 떨어뜨리거나 풀고, 없으면 P끼리는 그대로 둔다 */
function setSep(S,s,P,each){
  const N=S.map(()=>new Set()),at=new Map(S.map((x,i)=>[x,i])),G=new Map(),link=(a,b,v)=>{if(a!==b){N[a][v?'add':'delete'](b);N[b][v?'add':'delete'](a);}};
  S.forEach((x,i)=>splitCodes(x.sep).forEach(c=>{G.has(c)||G.set(c,new Set());G.get(c).add(i);}));
  for(const g of G.values())for(const a of g)for(const b of g)link(a,b,true);
  const me=at.get(s),p=P.map(x=>at.get(x));[...N[me]].forEach(b=>link(me,b,false));p.forEach(b=>link(me,b,true));
  if(each!==undefined)for(const a of p)for(const b of p)link(a,b,each);
  const code=(i,c,v)=>{const L=splitCodes(S[i].sep).filter(k=>k!==c);if(v)L.push(c);S[i].sep=L.join(', ');};
  for(const[c,g]of G)if([...g].some(a=>[...g].some(b=>a!==b&&!N[a].has(b)))){g.forEach(i=>code(i,c));G.delete(c);}
  const done=(a,b)=>[...G.values()].some(g=>g.has(a)&&g.has(b));
  [me,...S.keys()].forEach(a=>N[a].forEach(b=>{if(done(a,b))return;
    const q=new Set([a,b]);for(const v of N[a])if([...q].every(x=>x!==v&&N[x].has(v)))q.add(v);
    for(const[c,g]of G)if(g.size>1&&[...g].every(i=>q.has(i))){g.forEach(i=>code(i,c));G.delete(c);}
    const c=newCode(S,'sep','ABCDEFGHIJKLMNOPQRSTUVWXYZ');q.forEach(i=>code(i,c,true));G.set(c,q);}));
}
/* 떨어뜨릴 짝(sep)과 함께 둘 짝(tog) */
function buildPairs(S,o){
  const sep=[],tog=[],all=(v,f)=>{for(let x=0;x<v.length;x++)for(let y=x+1;y<v.length;y++)f(v[x],v[y]);};
  const g=new Map();
  S.forEach((s,i)=>new Set(splitCodes(s.sep)).forEach(k=>{g.has(k)||g.set(k,[]);g.get(k).push(i);}));
  for(const[k,v]of g)all(v,(a,b)=>sep.push({a,b,kind:'분리',label:'분리 '+k}));
  if(o.rules.twin)for(const t of twinGroups(S)){const ch=o.twinChoice[t.key]||'sep';if(ch==='no')continue;all(t.members,(a,b)=>(ch==='same'?tog:sep).push({a,b,kind:'쌍둥이',label:'쌍둥이'}));}
  if(o.rules.name){const m=new Map();S.forEach((s,i)=>{const k=nameKey(s.name);m.has(k)||m.set(k,[]);m.get(k).push(i);});for(const v of m.values())all(v,(a,b)=>sep.push({a,b,kind:'동명이인',label:'동명이인'}));}
  return{sep,tog};
}
function schoolGroups(S){const m=new Map();S.forEach((s,i)=>{if(!s.school)return;m.has(s.school)||m.set(s.school,[]);m.get(s.school).push(i);});return new Map([...m].sort((a,b)=>ko(a[0],b[0])));}
const isSmall=(n,o)=>o.rules.small&&n<2*o.classes;

/* 최초 배열: 소규모 학교 묶음 → 큰 학교 가나다순 순환 배정 */
function initialDeal(S,o){
  const C=o.classes,cls=new Array(S.length).fill(-1),v=Array.from({length:C},(_,c)=>reduceOf(o,c));
  const rot=Array.from({length:C},(_,k)=>(k+o.seed-1)%C),put=(i,c)=>{cls[i]=c;v[c]++;};
  let ptr=0;
  const least=()=>{let b=-1,bk=0;for(let k=0;k<C;k++){const p=(ptr+k)%C,c=rot[p];if(b<0||v[c]<v[b]){b=c;bk=p;}}ptr=(bk+1)%C;return b;};
  const fixed=i=>S[i].fix>=1&&S[i].fix<=C;
  S.forEach((s,i)=>{if(fixed(i))put(i,s.fix-1);});
  const groups=[...schoolGroups(S).values()].map(g=>g.slice().sort((a,b)=>byName(S[a],S[b])));
  const none=S.map((s,i)=>i).filter(i=>!S[i].school);if(none.length)groups.push(none);
  for(const g of groups)if(isSmall(g.length,o)){
    const units=[];
    if(g.length<=3)units.push(g);else{let p=0;while(p<g.length){const k=g.length-p===3?3:2;units.push(g.slice(p,p+k));p+=k;}}
    for(const u of units){const f=u.find(fixed),c=f!=null?S[f].fix-1:least();u.forEach(i=>{if(cls[i]<0)put(i,c);});}
  }
  for(const g of groups)if(!isSmall(g.length,o)){
    const q=g.filter(i=>cls[i]<0);
    for(let p=0;p<q.length;p+=C){
      const part=q.slice(p,p+C);
      const use=part.length===C?rot:rot.slice().sort((a,b)=>v[a]-v[b]||rot.indexOf(a)-rot.indexOf(b)).slice(0,part.length).sort((a,b)=>rot.indexOf(a)-rot.indexOf(b));
      part.forEach((i,k)=>put(i,use[k]));
    }
  }
  return cls;
}
function rng(seed){let a=(seed*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}

/* 기준에 어긋난 부분을 맞바꾸며 조정. 가중치 크기가 곧 우선순위 */
function solve(S,o,attempt=0){
  const n=S.length,C=o.classes,R=o.rules,init=initialDeal(S,o),cls=init.slice(),rand=rng(o.seed+attempt*1000);
  const W={hard:1e9,twin:1e7,size:1e5,cat:3e3,school:100};
  const{sep,tog}=buildPairs(S,o),adj=S.map(()=>[]);
  sep.forEach(p=>{const w=p.kind==='분리'?W.hard:W.twin;adj[p.a].push([p.b,w]);adj[p.b].push([p.a,w]);});
  tog.forEach(p=>{adj[p.a].push([p.b,-W.twin]);adj[p.b].push([p.a,-W.twin]);});
  const v=Array.from({length:C},(_,c)=>reduceOf(o,c));
  const cats=CATS.map(([k])=>({k,on:k==='multi'?R.multi:R.support,n:new Array(C).fill(0)})).filter(x=>x.on);
  const sg=[...schoolGroups(S).values()],sOf=new Array(n).fill(-1);
  const sch=sg.map((g,x)=>{g.forEach(i=>sOf[i]=x);const N=g.length,mean=N/C;let f;
    if(isSmall(N,o))f=N===1?()=>0:N<=3?k=>k===0||k===N?0:6:k=>k===0||k===2?0:k===1?6:k===3?1:(k-2)*4;
    else f=R.school?k=>(k-mean)*(k-mean):()=>0;
    return{f,n:new Array(C).fill(0)};});
  cls.forEach((c,i)=>{v[c]++;cats.forEach(q=>{if(S[i][q.k])q.n[c]++;});if(sOf[i]>=0)sch[sOf[i]].n[c]++;});
  const place=(i,c)=>((S[i].fix&&S[i].fix-1!==c)?W.hard:0)+((S[i].avoid||[]).includes(c+1)?W.hard:0);
  const delta=(i,d)=>{const c=cls[i];if(c===d)return 0;let x=place(i,d)-place(i,c);
    for(const[j,w]of adj[i]){if(cls[j]===c)x-=w;else if(cls[j]===d)x+=w;}
    x+=2*W.size*(v[d]-v[c]+1);
    for(const q of cats)if(S[i][q.k])x+=2*W.cat*(q.n[d]-q.n[c]+1);
    if(sOf[i]>=0){const{f,n:k}=sch[sOf[i]];x+=W.school*(f(k[c]-1)-f(k[c])+f(k[d]+1)-f(k[d]));}
    return x+(d!==init[i])-(c!==init[i]);};
  const apply=(i,d)=>{const c=cls[i];v[c]--;v[d]++;for(const q of cats)if(S[i][q.k]){q.n[c]--;q.n[d]++;}if(sOf[i]>=0){const k=sch[sOf[i]].n;k[c]--;k[d]++;}cls[i]=d;};
  const trySwap=(i,j,lim)=>{const c=cls[i],d=cls[j];if(c===d)return null;let x=delta(i,d);apply(i,d);x+=delta(j,c);if(lim(x)){apply(j,c);return x;}apply(i,c);return null;};
  let cur=0,best=0,bestCls=cls.slice();
  const keep=()=>{if(cur<best-1e-3){best=cur;bestCls=cls.slice();}};
  const descend=()=>{let go=true;while(go){go=false;for(let i=0;i<n;i++){
    for(let d=0;d<C;d++){const x=delta(i,d);if(x<-1e-3){apply(i,d);cur+=x;go=true;}}
    for(let j=i+1;j<n;j++){const x=trySwap(i,j,x=>x<-1e-3);if(x!=null){cur+=x;go=true;}}}}keep();};
  if(n){descend();
    const N=300000,T0=400,T1=.3;
    for(let round=0;round<2;round++){for(let t=0;t<N;t++){const T=T0*Math.pow(T1/T0,t/N),i=rand()*n|0,ok=x=>x<=0||rand()<Math.exp(-x/T);
      if(rand()<.15){const d=rand()*C|0,x=delta(i,d);if(d!==cls[i]&&ok(x)){apply(i,d);cur+=x;keep();}}
      else{const x=trySwap(i,rand()*n|0,ok);if(x!=null){cur+=x;keep();}}}
    descend();}}
  return{cls:bestCls,cost:best,moved:bestCls.filter((c,i)=>c!==init[i]).length};
}
function numberAll(S,C){for(let c=1;c<=C;c++)S.filter(s=>s.cls===c).sort(byName).forEach((s,k)=>s.num=k+1);}
/* 출발점을 달리해 여러 번 찾고 가장 좋은 결과를 쓴다 */
function assign(S,o){let r=null;for(let a=0;a<8;a++){const x=solve(S,o,a);if(!r||x.cost<r.cost)r=x;}S.forEach((s,i)=>{s.cls=r.cls[i]+1;s.from=0;s.mate='';});numberAll(S,o.classes);return r;}

/* 점검: 엔진과 별개로 결과만 보고 다시 셈 */
function check(S,o){
  const out=[],C=o.classes,add=(level,rule,text,key,ids=[])=>out.push({level,rule,text,key:rule+'|'+key,ids});
  if(!S.length||S.some(s=>!s.cls))return out;
  const nm=s=>`${s.name}(${s.school||'출신교 없음'})`,{sep,tog}=buildPairs(S,o);
  sep.forEach(p=>{const a=S[p.a],b=S[p.b];if(a.cls===b.cls)add('위반',p.kind==='분리'?'분리 배정':p.kind,`${nm(a)}·${nm(b)} 학생이 같은 ${a.cls}반입니다.`,a.id+'-'+b.id,[a.id,b.id]);});
  tog.forEach(p=>{const a=S[p.a],b=S[p.b];if(a.cls!==b.cls)add('위반','쌍둥이 같은 반 희망',`${nm(a)}·${nm(b)} 학생이 다른 반입니다.`,a.id+'-'+b.id,[a.id,b.id]);});
  S.forEach(s=>{if(s.fix&&s.cls!==s.fix)add('위반','지정 반',`${nm(s)} 학생은 ${s.fix}반 지정인데 ${s.cls}반입니다.`,s.id,[s.id]);
    if((s.avoid||[]).includes(s.cls))add('위반','제외 반',`${nm(s)} 학생이 피해야 할 ${s.cls}반에 있습니다.`,s.id,[s.id]);});
  const cnt=f=>Array.from({length:C},(_,c)=>S.filter(s=>s.cls===c+1&&f(s)).length),gap=a=>Math.max(...a)-Math.min(...a);
  const sz=cnt(()=>true).map((k,c)=>k+reduceOf(o,c));
  if(gap(sz)>1)add('위반','학급 인원',`반별 인원 차이가 ${gap(sz)}명입니다(인원 감축 반영 기준).`,'gap'+gap(sz));
  CATS.forEach(([k,label])=>{if(!(k==='multi'?o.rules.multi:o.rules.support))return;const g=gap(cnt(s=>s[k]));if(g>1)add('확인',label+' 배분',`반별 ${label} 학생 수 차이가 ${g}명입니다.`,'gap'+g);});
  // 같은 학교 학생 g가 왜 나뉘었는지. one을 주면 그 학생과 관련된 이유만 찾는다
  const why=(g,one)=>{const on=i=>one===undefined||i===one,L=[],n=i=>S[i].name;
    for(const[k,t]of[['쌍둥이','쌍둥이인'],['분리','떨어뜨리기로 한'],['동명이인','이름이 같은']]){const m=new Set(sep.filter(p=>p.kind===k&&g.includes(p.a)&&g.includes(p.b)&&(on(p.a)||on(p.b))&&S[p.a].cls!==S[p.b].cls).flatMap(p=>[p.a,p.b]));if(m.size)L.push(`${t} ${[...m].map(n).join(', ')} 학생을 서로 다른 반에 두었기 때문입니다.`);}
    g.filter(on).forEach(i=>{const s=S[i];if(s.fix===s.cls&&s.fix)L.push(`${s.name} 학생이 ${s.fix}반으로 지정되었기 때문입니다.`);else if(s.from)L.push(`${s.name} 학생을 ${s.from}반에서 ${s.cls}반으로 직접 옮겼기 때문입니다.`);
      const x=[...new Set(g.map(j=>S[j].cls))].filter(c=>c!==s.cls&&(s.avoid||[]).includes(c));if(x.length)L.push(`${s.name} 학생은 ${x.join(', ')}반에 넣지 않기로 했기 때문입니다.`);});
    return' '+(L.join(' ')||'앞선 기준을 먼저 맞추다 나뉜 것으로 보입니다.');};
  for(const[name,g]of schoolGroups(S)){const a=cnt(s=>s.school===name);
    if(isSmall(g.length,o)){
      if(g.length===1){add('참고','소규모 학교',`${name} 신입생은 1명뿐이라 같은 학교 출신 없이 배정됩니다.`,name+'one');continue;}
      if(g.length<=3&&a.filter(Boolean).length>1)add('확인','소규모 학교',`${name} ${g.length}명이 한 반에 모이지 못했습니다.${why(g)}`,name+'split',g.map(i=>S[i].id));
      else g.forEach(i=>{if(a[S[i].cls-1]===1)add('확인','소규모 학교',`${nm(S[i])} 학생이 ${S[i].cls}반에 혼자입니다.${why(g,i)}`,name+S[i].id,[S[i].id]);});
      if(g.length>3&&Math.max(...a)>3)add('확인','소규모 학교',`${name} 학생이 한 반에 ${Math.max(...a)}명 모여 있습니다.`,name+'many'+Math.max(...a));
    }else if(o.rules.school&&gap(a)>1)add('확인','출신교 배분',`${name}의 반별 인원 차이가 ${gap(a)}명입니다.`,name+gap(a));}
  const lv={위반:0,확인:1,참고:2};return out.sort((a,b)=>lv[a.level]-lv[b.level]);
}
/* 확정 뒤 추가 배정: 기존 반·번호는 그대로, 끝번호 부여 */
function addLate(S,o,s){
  let best=null;const T=S.concat(s),before=new Set(check(S,o).map(x=>x.key));
  for(let c=1;c<=o.classes;c++){s.cls=c;const bad=check(T,o).filter(x=>x.level==='위반'&&x.rule!=='학급 인원'&&!before.has(x.key)).length;
    const m=S.filter(x=>x.cls===c),k=[bad,m.length+reduceOf(o,c-1),CATS.reduce((a,[q])=>a+(s[q]?m.filter(x=>x[q]).length:0),0),-Math.min(2,m.filter(x=>x.school===s.school).length),c];
    if(!best||k.reduce((r,v,i)=>r||v-best.k[i],0)<0)best={k,c};}
  s.cls=best.c;s.num=Math.max(0,...S.filter(x=>x.cls===best.c).map(x=>x.num))+1;s.added=true;S.push(s);return best.k[0];
}

/* ===== 가상 명단 ===== */
function makeStudent(o){return Object.assign({id:'s'+Math.random().toString(36).slice(2,10),no:'',name:'',birth:'',school:'',multi:false,korean:false,special:false,care:false,twin:'',sep:'',fix:0,avoid:[],memo:'',from:0,mate:'',cls:0,num:0},o);}
function sampleStudents(){
  const r=rng(2028),pick=a=>a[r()*a.length|0],sur='김김김김이이이박박최최정정강조윤장임한오서신권황안송류홍전고문양손배백허남심노하곽성차주우구민진지엄채원천방공'.split('');
  const g1='서지민하예수유채다은가윤나소시아도연주현세보혜정'.split(''),g2='윤은아린연서현진원영빈나율경희인주안솔비'.split('');
  const schools=[['증산초',36],['양주초',36],['금오초',27],['동산초',18],['신주초',18],['중부초',18],['황산초',18],['물금초',17],['석산초',14],['서남초',13],['신기초',12],['삽량초',11],['백동초',4],['소토초',3],['태종대초',1]];
  const used=new Set(),S=[],birth=()=>'14'+String(1+(r()*12|0)).padStart(2,'0')+String(1+(r()*28|0)).padStart(2,'0');
  for(const[school,n]of schools)for(let k=0;k<n;k++){let name;do{const a=pick(g1),b=pick(g2);name=a===b?'':pick(sur)+a+b;}while(!name||used.has(name));used.add(name);S.push(makeStudent({name,school,birth:birth()}));}
  const at=(sc,k)=>S.filter(s=>s.school===sc)[k],set=(s,o)=>Object.assign(s,o);
  set(at('증산초',3),{name:'김서연'});set(at('양주초',5),{name:'김서연'});set(at('금오초',9),{name:'김서연'});
  set(at('동산초',2),{name:'이지은'});set(at('동산초',8),{name:'이지은'});
  set(at('증산초',10),{name:'박하윤',birth:'140512',twin:'가'});set(at('증산초',11),{name:'박하은',birth:'140512',twin:'가'});
  set(at('신주초',4),{name:'최유나',birth:'140923'});set(at('신주초',5),{name:'최유진',birth:'140923'});
  set(at('소토초',0),{name:'정다은',birth:'140307',twin:'나'});set(at('소토초',1),{name:'정다인',birth:'140307',twin:'나'});
  const plain=S.filter(s=>!s.twin&&!['김서연','이지은','최유나','최유진'].includes(s.name)&&s.school!=='소토초'&&s.school!=='태종대초');
  for(let k=plain.length-1;k>0;k--){const j=r()*(k+1)|0;[plain[k],plain[j]]=[plain[j],plain[k]];}
  let p=0;for(let k=0;k<14;k++)set(plain[p++],{multi:true,korean:k<5});
  set(plain[p++],{special:true,fix:2});set(plain[p++],{special:true,fix:5});set(plain[p++],{special:true,fix:8});
  for(let k=0;k<6;k++)set(plain[p++],{care:true});
  for(let k=0;k<2;k++)set(plain[p++],{sep:'A'});for(let k=0;k<3;k++)set(plain[p++],{sep:'B'});
  set(plain[p++],{avoid:[3],memo:'교직원 자녀'});
  S.sort((a,b)=>ko(a.school,b.school)||byName(a,b));S.forEach((s,i)=>s.no=String(27001+i));return S;
}
