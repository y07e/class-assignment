/* ===== 2학년 진급 반편성: 1차 편성을 이어받아 분리·조정하고 번호를 매기는 계산 ===== */
const upKid=o=>Object.assign({id:'u'+Math.random().toString(36).slice(2,10),name:'',birth:'',pcls:0,pnum:0,cls:0,num:0,cls1:0,num1:0,slot:0,out:false,score:null,memo:'',mate:'',why:''},o);
/* 전출 예정을 켜면 비고에 문구를 넣고, 끄면 전출 문구만 지운다. 비고의 다른 내용은 남긴다 */
const OUT_MEMO='삼산중 전출 예정';
function outMemo(memo,on){
  if(on)return/전출|삼산|(?<!전입\s*)예정/.test(memo)&&!/취소|안\s*함/.test(memo)?memo:[outMemo(memo,false),OUT_MEMO].filter(Boolean).join(', ');
  return memo.split(/\s*[,;\/]\s*/).map(t=>/전출|삼산/.test(t)?t.replace(/\S*삼산중?(학교)?(으로|로)?/g,'').replace(/전출\s*(예정자|예정|취소|안\s*함)?/g,'').replace(/\(\s*\)|^\s*\*\s*(?=$|\S+\s*$)/g,'').replace(/\s+/g,' ').trim():t.trim()).filter(Boolean).join(', ');
}
const setOut=(s,on)=>{s.out=on;s.memo=outMemo(s.memo,on);};
const upMoved=s=>s.cls1!==s.cls;
const pairKey=(a,b)=>[a,b].sort().join('|');
// 계속 다닐 학생을 먼저, 전출 예정 학생을 그 뒤에 두고 각각 가나다순
const upOrder=(a,b)=>a.out-b.out||ko(a.name,b.name)||ko(a.birth,b.birth)||a.pcls-b.pcls||a.pnum-b.pnum;
/* keep이면 1차 편성의 번호 순서(slot)를 지킨다. 맞바꾼 학생은 상대의 자리를 이어받고, 혼자 옮긴 학생은 끝에 선다 */
const slotOrder=(a,b)=>a.out-b.out||(a.slot||999)-(b.slot||999)||upOrder(a,b);
function upNumber(S,keep){const m=new Map();S.forEach(s=>{m.has(s.cls)||m.set(s.cls,[]);m.get(s.cls).push(s);});for(const[c,L]of m)L.sort(keep?slotOrder:upOrder).forEach((s,i)=>s.num=c?i+1:0);}
const gapOf=a=>Math.max(...a)-Math.min(...a);
/* 붙이기로 한 학생끼리 이어 보면 떨어뜨릴 학생과 한 묶음이 되는 경우: 둘 다 지킬 수 없다 */
function pairClash(pairs,tog){
  const up=new Map(),top=x=>{while(up.has(x))x=up.get(x);return x;};tog.forEach(([a,b])=>{a=top(a);b=top(b);if(a!==b)up.set(a,b);});
  return pairs.find(([a,b])=>top(a)===top(b))||null;
}
/* w={S,classes,pairs:떨어뜨릴 [[id,id]],tog:붙일 [[id,id]],notTwin:[key]} */
function upCheck(w){
  const{S,classes:C}=w,out=[],at=new Map(S.map(s=>[s.id,s])),nm=s=>`${s.name}(${s.pcls?`1학년 ${s.pcls}반${s.pnum?` ${s.pnum}번`:''}`:'현재 반 모름'})`;
  const add=(level,rule,text,key,ids=[],x={})=>out.push({level,rule,text,key:rule+'|'+key,ids,...x});
  const together=(a,b,rule)=>{if(!a||!b||!a.cls||a.cls!==b.cls)return;const o=[a,b].filter(s=>s.out);
    add(o.length?'확인':'위반',rule,`${nm(a)}, ${nm(b)} 학생이 같은 ${a.cls}반입니다.${o.length?` ${o.map(s=>s.name+nm(s).slice(s.name.length)).join(', ')} 학생이 전출하면 해결됩니다.`:''}`,pairKey(a.id,b.id),[a.id,b.id]);};
  S.filter(s=>!s.cls).forEach(s=>add('위반','반 없음',`${nm(s)} 학생의 반이 아직 정해지지 않았습니다.`,s.id,[s.id]));
  w.pairs.forEach(([a,b])=>together(at.get(a),at.get(b),'떨어뜨릴 학생'));
  const tog=w.tog||[],glued=new Set(tog.map(p=>pairKey(...p)));
  tog.forEach(([x,y])=>{const a=at.get(x),b=at.get(y);if(!a||!b||!a.cls||!b.cls||a.cls===b.cls)return;add(a.out!==b.out?'확인':'위반','붙일 학생',`${nm(a)} 학생은 ${a.cls}반, ${nm(b)} 학생은 ${b.cls}반으로 떨어져 있습니다.${a.out!==b.out?' 둘 중 한 명은 전출 예정입니다.':''}`,pairKey(x,y),[x,y]);});
  const group=f=>{const m=new Map();S.forEach(s=>{const k=f(s);if(k){m.has(k)||m.set(k,[]);m.get(k).push(s);}});return[...m.values()].filter(g=>g.length>1);},each=(g,f)=>g.forEach((a,i)=>g.slice(i+1).forEach(b=>f(a,b)));
  group(s=>nameKey(s.name)).forEach(g=>each(g,(a,b)=>{if(!glued.has(pairKey(a.id,b.id)))together(a,b,'동명이인');}));
  // 성과 생년월일이 같으면 쌍둥이일 수 있다. 우연히 같은 경우도 있어 확인만 부탁한다
  const known=new Set([...glued,...w.pairs.map(p=>pairKey(...p)),...w.notTwin]);
  group(s=>s.birth&&s.name?s.name[0]+s.birth:'').forEach(g=>each(g,(a,b)=>{const k=pairKey(a.id,b.id);if(a.cls&&a.cls===b.cls&&!known.has(k)&&nameKey(a.name)!==nameKey(b.name))add('확인','쌍둥이인지 확인',`${nm(a)}, ${nm(b)} 학생은 성과 생년월일이 같고 둘 다 ${a.cls}반입니다.`,k,[a.id,b.id],{twin:[a.id,b.id]});}));
  const cnt=f=>Array.from({length:C},(_,c)=>S.filter(s=>s.cls===c+1&&f(s)).length);
  const stay=cnt(s=>!s.out),all=cnt(()=>true),room=(a,v)=>a.flatMap((x,i)=>x===v?[i+1]:[]).join(', ')+'반';
  const size=(a,t)=>{if(gapOf(a)>1){const hi=Math.max(...a),lo=Math.min(...a);add('확인','학급 인원',`${t} 인원이 ${room(a,hi)} ${hi}명, ${room(a,lo)} ${lo}명으로 ${hi-lo}명 차이 납니다.`,t+hi+'-'+lo,[],{kin:'인원'+t,n:hi-lo});}};
  if(S.length){size(all,'전체');if(S.some(s=>s.out))size(stay,'전출생을 뺀');}
  for(const p of new Set(S.map(s=>s.pcls).filter(Boolean))){const a=cnt(s=>s.pcls===p),lim=Math.ceil(a.reduce((x,y)=>x+y,0)/C)+2;a.forEach((n,c)=>{if(n>lim)add('확인','현재 학급 몰림',`지금 1학년 ${p}반 학생이 ${c+1}반에 ${n}명 모여 있습니다. 고르게 나누면 반마다 ${lim-2}명 안팎입니다.`,p+'-'+c+'-'+n,[],{kin:`몰림${p}-${c}`,n});});}
  const lv={위반:0,확인:1};return out.sort((a,b)=>lv[a.level]-lv[b.level]);
}
/* s를 다른 반 학생과 바꾸거나 혼자 옮겼을 때 생기고 풀리는 문제를 세어 좋은 순서로 늘어놓는다 */
function upCandidates(w,s){
  const base=new Map(upCheck(w).map(x=>[x.key,x])),from=s.cls,sc=w.S.map(x=>x.score).filter(x=>x!=null),mean=sc.reduce((a,b)=>a+b,0)/sc.length,sd=Math.sqrt(sc.reduce((a,b)=>a+(b-mean)**2,0)/sc.length)||1;
  const run=(c,t)=>{s.cls=c;if(t)t.cls=from;const now=upCheck(w),keys=new Set(now.map(x=>x.key));s.cls=from;if(t)t.cls=c;
    // 인원과 몰림은 숫자만 달라져도 다른 문제로 보인다. 같은 종류가 앞뒤에 다 있으면 나빠졌을 때만 새 문제로 센다
    const was=new Map([...base.values()].filter(x=>x.kin).map(x=>[x.kin,x.n])),left=new Set(now.map(x=>x.kin).filter(Boolean));
    const made=now.filter(x=>x.kin?!(was.get(x.kin)>=x.n):!base.has(x.key)),solved=[...base.values()].filter(x=>x.kin?!left.has(x.kin):!keys.has(x.key)),n=(L,l)=>L.filter(x=>x.level===l).length;
    const diff=t&&s.score!=null&&t.score!=null?Math.abs(s.score-t.score):null;
    return{c,t,made,solved,diff,v:n(made,'위반'),score:(n(made,'위반')-n(solved,'위반'))*1000+(n(made,'확인')-n(solved,'확인'))*100-solved.filter(x=>x.ids.includes(s.id)).length*2500+(t&&t.out!==s.out?60:0)+(diff==null?0:Math.min(50,diff/sd*20))-(t&&t.pcls===s.pcls?4:0)+(t&&upMoved(t)?6:0)};};
  const L=[];for(let c=1;c<=w.classes;c++)if(c!==from){L.push(run(c));if(from)w.S.filter(x=>x.cls===c).sort(upOrder).forEach(t=>L.push(run(c,t)));}
  return L.sort((a,b)=>a.score-b.score||a.c-b.c);
}
function upMove(w,s,c,t,why){
  const from=s.cls,go=(x,to,m)=>{x.cls=to;if(upMoved(x)){x.mate=m?m.name:'';x.why=why||x.why;}else x.mate=x.why='';};
  go(s,c,t);if(t){go(t,from,s);[s.slot,t.slot]=[t.slot,s.slot];}else s.slot=c===s.cls1?s.num1:0;upNumber(w.S,w.keep);
}
/* 비고에 표시가 없을 때: 가나다순이 번호 끝에서 한 번 다시 시작하면 그 뒤를 전출 예정으로 본다 */
function guessOut(S){
  const out=[];for(const c of new Set(S.map(s=>s.cls).filter(Boolean))){const L=S.filter(s=>s.cls===c&&s.num1).sort((a,b)=>a.num1-b.num1),d=L.flatMap((s,i)=>i&&ko(L[i-1].name,s.name)>0?[i]:[]);if(d.length===1&&L.length-d[0]<=L.length/2)out.push(...L.slice(d[0]));}
  return out;
}

/* ===== 1차 편성 파일 읽기 ===== */
/* 엑셀에서 색칠된 칸을 찾는다. 시트마다 [줄][열]=true. 흰색과 색 없음은 뺀다 */
async function readPaint(file){
  const get=await unzip(await file.arrayBuffer()),xml=async n=>{const t=await get(n);return t&&new DOMParser().parseFromString(t,'application/xml');},all=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
  const st=await xml('xl/styles.xml'),wb=await xml('xl/workbook.xml'),rel=await xml('xl/_rels/workbook.xml.rels'),out={};if(!st||!wb||!rel)return out;
  const fills=all(all(st,'fills')[0]||st,'fill').map(f=>{const p=all(f,'patternFill')[0],c=p&&all(p,'fgColor')[0];if(!c||!/^solid$/.test(p.getAttribute('patternType')))return false;const rgb=c.getAttribute('rgb');return rgb?!/FFFFFF$/i.test(rgb):c.getAttribute('theme')?!(c.getAttribute('theme')==='0'&&!+c.getAttribute('tint')):!/^(1|9|64)$/.test(c.getAttribute('indexed'));});
  const xf=all(all(st,'cellXfs')[0]||st,'xf').map(x=>fills[+x.getAttribute('fillId')]),target=new Map(all(rel,'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
  for(const s of all(wb,'sheet')){const id=[...s.attributes].find(a=>a.localName==='id'&&a.name!=='sheetId'),t=id&&target.get(id.value),doc=t&&await xml(t[0]==='/'?t.slice(1):'xl/'+t);if(!doc)continue;const P=out[s.getAttribute('name')]={};
    all(doc,'c').forEach(c=>{const m=/^([A-Z]+)(\d+)$/.exec(c.getAttribute('r')||'');if(!m||!xf[+c.getAttribute('s')])return;let x=0;for(const q of m[1])x=x*26+q.charCodeAt(0)-64;(P[m[2]-1]??={})[x-1]=true;});}
  return out;
}
const UPF=[['cls','2학년 진급반 (1차 편성)',['반','2학년진급반','2학년반','새반','배정반','진급반','편성반','학반']],['num','2학년 번호',['번호','2학년번호','새번호','배정번호','진급번호']],['name','성명',['성명','이름','학생명','학생이름']],['birth','생년월일',['생년월일','주민등록번호','주민번호','생일']],['pcls','1학년 현재 반',['현재반','1학년반','이전반','현반','전반','기존반','이전학반','원반']],['pnum','1학년 현재 번호',['현재번호','1학년번호','이전번호','현번호','기존번호']],['hak','1학년 현재 학번',['학번','현재학번','이전학번']],['score','성적',['성적','총점','평균','점수','석차']],['out','전출',['전출','전출예정']],['sep','분리',['분리','떨어뜨릴학생']],['memo','비고',['비고','메모','특이사항']]];
// 한글 이름은 붙여 쓰고, 영문 이름은 띄어쓰기를 한 칸만 남긴다
const tidyName=v=>{const n=String(v??'').normalize('NFC').trim();return/[A-Za-z]{3}/.test(n)?n.replace(/\s+/g,' '):n.replace(/\s+/g,'');};
const SUMROW=/^(이름|성명|합계|계|총계|평균|[남여계]?\(?\d+\)?명)$/;
function upHeader(rows){
  const isName=c=>/^(이름|성명|학생명|학생이름)$/.test(hkey(c));let y=rows.slice(0,15).findIndex(r=>r.some(isName));const found=y>=0;if(!found)y=0;
  /* 나이스 ‘반편성내역’처럼 머리글이 두 줄이면 (진급학적 아래 학년, 반, 번호) 위아래를 합쳐 한 줄로 만든다 */
  const top=Array.from(rows[y]||[],v=>v??''),low=Array.from(rows[y+1]||[],v=>v??''),nx=top.findIndex(isName),two=found&&!low[nx]&&low.filter(c=>/^(반|번호)$/.test(hkey(c))).length>1;
  const label=top.slice(),H=top.map(hkey);
  if(two){let g='';const G=[];for(let x=0;x<Math.max(top.length,low.length);x++){if(hkey(top[x]))g=hkey(top[x]);G[x]=hkey(low[x])?g:'';label[x]=[G[x]?g:top[x],low[x]].filter(Boolean).join(' ');}
    const old=G.some(t=>/이전|현재|기존|종전/.test(t)),fresh=G.some(t=>/진급|배정|편성|새/.test(t)); // 묶음 이름이 없는 쪽의 반과 번호는 나머지 하나로 본다
    label.forEach((_,x)=>{const c=hkey(low[x])||hkey(top[x]),was=G[x]?/이전|현재|기존|종전/.test(G[x]):fresh||!old;H[x]=/^(반|번호)$/.test(c)?(was?'현재':'진급')+c:c==='학년'?'':G[x]&&!/반|번호/.test(c)?c:hkey(label[x]);});}
  const used=new Set(),map={};
  for(const exact of[true,false])for(const[k,,syn]of UPF){if(map[k]!=null)continue;for(const s of syn){if(!exact&&s.length<2)continue;const x=H.findIndex((c,i)=>!used.has(i)&&c&&(exact?c===s:c.includes(s)));if(x>=0){map[k]=x;used.add(x);break;}}}
  return{y,end:y+(two?2:1),label,map,found,H,names:H.filter(isName).length};
}
const roomOf=t=>{const m=/(\d{1,2})\s*반/.exec(t)||/^\s*(?:2\s*[-_.]\s*)?(\d{1,2})\s*$/.exec(t);return m?+m[1]:0;};
const intOf=v=>{const m=/(\d+)(?:\.0+)?\s*(?:반|번)?\s*$/.exec(String(v).trim());return m?+m[1]:0;};
/* 이름 열이 있는 시트가 반별로 나뉘어 있으면 모두 모은다 */
function upSheets(sheets){
  const L=sheets.map(s=>({...s,det:upHeader(s.rows),room:roomOf(s.name)})).filter(s=>s.det.found),R=L.filter(s=>s.room);
  return{L,byRoom:R.length>1&&new Set(R.map(s=>s.room)).size===R.length?R:null};
}
function upRows(list,det){ // det: 첫 시트에서 정한 열 연결
  const S=[],notes=[],pairs=[],code=new Map(),painted=[],noBirth=!(det.map.birth>=0);let cut=0;
  list.forEach((sh,k)=>{const d=k?sh.det:det,m=k?{...sh.det.map}:det.map;
    if(k)for(const f in det.map){const x=det.map[f]<0?-1:sh.det.H.indexOf(det.H[det.map[f]]);m[f]=x;}
    const where=list.length>1?sh.name+' ':'';
    sh.rows.slice(d.end).forEach((r,i)=>{const at=f=>m[f]==null||m[f]<0?'':String(r[m[f]]??'').normalize('NFC').trim(),name=tidyName(at('name')),line=where+(d.end+1+i)+'행';
      if(!name||SUMROW.test(name.replace(/\s/g,''))){if(!name&&at('num')&&at('birth'))notes.push(`${line}: 이름이 없어 가져오지 않았습니다.`);return;}
      const b=cleanBirth(at('birth'));if(b.cut)cut++;if(b.bad)notes.push(`${line} ${name}: 생년월일을 확인해 주세요.`);else if(!b.v&&!noBirth)notes.push(`${line} ${name}: 생년월일이 없습니다.`);
      let pcls=intOf(at('pcls')),pnum=intOf(at('pnum'));const hk=at('hak').replace(/\D/g,'');if(!pcls&&/^\d{4,5}$/.test(hk)){pcls=+hk.slice(1,-2);pnum=+hk.slice(-2);}
      if(!pcls||!pnum)notes.push(`${line} ${name}: 현재 반이나 번호가 없습니다.`);
      const cls=intOf(at('cls'))||(list.length>1?sh.room:0),num=intOf(at('num')),memo=at('memo'),sc=at('score').replace(/,/g,'');if(!cls)notes.push(`${line} ${name}: 1차 편성 반이 없습니다.`);
      const s=upKid({name,birth:b.v,pcls,pnum,cls,cls1:cls,num1:num,slot:num,memo,score:sc!==''&&isFinite(sc)?+sc:null,out:flag(at('out'))||/전출|삼산/.test(memo)&&!/취소|안\s*함/.test(memo)});if(s.out)setOut(s,true);S.push(s);if(sh.paint?.[d.end+i]?.[m.name])painted.push(s);
      if(flag(at('sep')))splitCodes(at('sep')).forEach(c=>{code.has(c)||code.set(c,[]);code.get(c).push(s.id);});});});
  for(const g of code.values())g.forEach((a,i)=>g.slice(i+1).forEach(b=>pairs.push([a,b])));
  const seen=new Map();S.forEach(s=>{if(!s.pcls||!s.pnum)return;const k=s.pcls+'-'+s.pnum;if(seen.has(k))notes.push(`${seen.get(k)}, ${s.name}: 현재 반과 번호가 똑같이 ${s.pcls}반 ${s.pnum}번입니다.`);seen.set(k,s.name);});
  if(cut)notes.unshift(`주민번호 뒷자리가 있는 ${cut}명은 앞 6자리만 남기고 바로 버렸습니다. 원본 파일에서도 뒷자리를 지워 주세요.`);
  if(list[0].det.names>1)notes.unshift('한 시트에 이름 열이 여러 개입니다. 반이 옆으로 나란히 있으면 첫 반만 읽히니, 한 줄에 한 학생씩 아래로 이어 붙여 주세요.');
  const classes=Math.max(2,...S.map(s=>s.cls));if(classes>20)notes.unshift('2학년 진급반 번호가 20보다 큽니다. 열을 바르게 골랐는지 확인하세요.');
  // 줄마다 번갈아 칠한 꾸밈색과 헷갈리지 않게, 색칠된 학생이 3분의 1을 넘으면 표시로 보지 않는다
  return{S,notes,pairs,classes,noBirth,painted:painted.length<=S.length/3?painted.filter(s=>!s.out):[],paintedAll:painted.length<=S.length/3?painted.length:0};
}
/* 색칠이나 끝 번호로 찾은 학생: 비고에 다른 사유가 적혀 있으면 그대로 둔다 */
const upMark=L=>L.forEach(s=>setOut(s,true));
/* 1차 편성과 번호가 달라지는 학생 수. mark는 전출로 표시할 학생 */
function upShift(S,mark,keep){const o=new Set(mark),T=S.map(s=>({...s,out:s.out||o.has(s)}));upNumber(T,keep);return T.filter(s=>s.num1&&s.num!==s.num1).length;}

/* ===== 명렬표로 생년월일 채우기 ===== */
const sameName=n=>/[가-힣]/.test(n)?nameKey(n):n.normalize('NFC').replace(/\s/g,'').toUpperCase();
/* 명렬표의 반과 번호는 1학년 현재 반과 번호로 본다. 반 칸이 없으면 ‘1학년 3반’ 같은 제목 줄이나 시트 이름에서 찾는다 */
function birthRows(sheets){
  const R=[],notes=[],titled=t=>{const m=/1\s*(?:학년|[-_.])\s*(\d{1,2})\s*반?/.exec(t);return m?+m[1]:0;};let cut=0,seen=false,named=false;
  for(const sh of sheets){const d=upHeader(sh.rows),m=d.map;if(!d.found)continue;named=true;if(!(m.birth>=0))continue;seen=true;
    if(d.names>1)notes.push(`${sh.name}: 이름 열이 여러 개여서 첫 번째만 읽었습니다. 한 줄에 한 학생씩 이어 붙인 파일로 다시 해 보세요.`);
    const next=x=>x>=0&&/진급|배정|편성|새|2학년/.test(d.H[x]),use=(a,b)=>m[a]>=0?m[a]:m[b]>=0&&!next(m[b])&&!(m.pcls>=0&&m.cls>=0)?m[b]:-1;
    let C=use('pcls','cls');const N=use('pnum','num');if(C<0&&!next(m.cls))C=d.H.findIndex(h=>/^(학급|학년반)$/.test(h));
    let room=C<0?titled(sh.name)||(/^\s*\d{1,2}\s*반\s*$/.test(sh.name)?parseInt(sh.name):0):0;
    sh.rows.forEach((r,y)=>{const at=x=>x>=0?String(r[x]??'').normalize('NFC').trim():'',name=y<d.end?'':tidyName(at(m.name)),b=cleanBirth(at(m.birth));
      if(!name||SUMROW.test(name.replace(/\s/g,''))||!b.v&&titled(name)){if(C<0)room=titled(r.join(' '))||room;return;}
      if(b.cut)cut++;let c=intOf(at(C))||room,n=intOf(at(N));const hk=at(m.hak).replace(/\D/g,'');if((!c||!n)&&/^\d{4,5}$/.test(hk)){c=+hk.slice(1,-2);n=+hk.slice(-2);}
      R.push({name,c,n,b:b.bad?'':b.v,bad:!!b.bad});});}
  return{R,notes,cut,seen,named};
}
/* fill: 채울 학생, weak: 이름은 하나뿐이지만 반이나 번호가 다른 학생, diff: 이미 다른 생년월일이 있는 학생, clash: 파일에 서로 다른 생년월일이 있는 학생 */
function birthMatch(S,R){
  const by=new Map(),hits=new Map(),out={fill:[],weak:[],diff:[],clash:[],blank:[],same:0,extra:[]},push=(m,k,v)=>{m.has(k)||m.set(k,[]);m.get(k).push(v);};S.forEach(s=>push(by,sameName(s.name),s));
  const loose=[];for(const r of R){const L=by.get(sameName(r.name))||[],T=L.filter(s=>(!r.c||s.pcls===r.c)&&(!r.n||s.pnum===r.n));if(T.length===1)push(hits,T[0],r);else if(!T.length&&L.length===1)loose.push([L[0],r]);else out.extra.push(r);}
  const far=new Map();loose.forEach(([s,r])=>hits.has(s)?out.extra.push(r):push(far,s,r));
  const sort=(m,to)=>m.forEach((L,s)=>{const B=[...new Set(L.map(r=>r.b).filter(Boolean))];if(!B.length)out.blank.push(s);else if(B.length>1)out.clash.push(s);else if(s.birth===B[0])out.same++;else if(s.birth)(to==='fill'?out.diff:out.clash).push(to==='fill'?[s,B[0]]:s);else out[to].push([s,B[0],L[0]]);});
  sort(hits,'fill');sort(far,'weak');out.left=S.filter(s=>!s.birth&&!hits.has(s)&&!far.has(s));return out;
}

/* 조회에 쓰는 현재 학번: 1학년 3반 5번 → 10305 */
const hakbun=s=>'1'+String(s.pcls).padStart(2,'0')+String(s.pnum).padStart(2,'0');

/* ===== 가상 1차 편성 ===== */
const UPHEAD=['반','번호','성명','성별','생년월일','현재 반','현재 번호','비고'];
function upSample(){
  const r=rng(2027),pick=a=>a[r()*a.length|0],sur='김김김김이이이박박최최정정강조윤장임한오서신권황안송류홍전고문양손배백허남심노하곽성차주우구민진지엄채원천방공'.split(''),g1='서지민하예수유채다은가윤나소시아도연주현세보혜정'.split(''),g2='윤은아린연서현진원영빈나율경희인주안솔비'.split('');
  const S=[],used=new Set();for(let i=0;i<236;i++){let name;do{const a=pick(g1),b=pick(g2);name=a===b?'':pick(sur)+a+b;}while(!name||used.has(name));used.add(name);
    S.push(upKid({name,birth:'13'+String(1+(r()*12|0)).padStart(2,'0')+String(1+(r()*28|0)).padStart(2,'0'),cls:i%8+1,pcls:((i/8|0)+i%8)%9+1,out:i>=204}));}
  const at=(c,k)=>S.filter(s=>s.cls===c&&!s.out)[k];
  at(3,4).name=at(3,15).name='김서연';at(6,2).name=at(1,9).name='이지은';
  Object.assign(at(5,6),{name:'박하윤',birth:'130512'});Object.assign(at(5,7),{name:'박하은',birth:'130512'});
  S.filter(s=>s.cls===7&&s.out)[0].name='최유나';at(7,3).name='최유나';
  for(let p=1;p<=9;p++)S.filter(s=>s.pcls===p).sort((a,b)=>ko(a.name,b.name)).forEach((s,i)=>s.pnum=i+1);
  upNumber(S);S.forEach(s=>{s.cls1=s.cls;s.slot=s.num1=s.num;s.memo=s.out?OUT_MEMO:'';});S.sort((a,b)=>a.cls-b.cls||a.num-b.num);
  return{S,classes:8,pairs:[[at(2,5).id,at(2,11).id]],notTwin:[]};
}
const upSampleRows=w=>[UPHEAD,...w.S.map(s=>[s.cls1,s.num1,s.name,'여',s.birth,s.pcls,s.pnum,s.memo])];
