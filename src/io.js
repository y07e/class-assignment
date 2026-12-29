/* ===== 엑셀(.xlsx)·CSV 읽기/쓰기, 암호화 저장. 외부 라이브러리 없음 ===== */
const crcT=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0;});
const crc32=b=>{let c=~0;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return~c>>>0;};
const xe=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function zipStore(files){
  const te=new TextEncoder(),parts=[],cd=[];let off=0,cdLen=0;
  for(const[name,text]of files){
    const n=te.encode(name),d=te.encode(text),h=new DataView(new ArrayBuffer(30)),c=new DataView(new ArrayBuffer(46)),crc=crc32(d);
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(12,33,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,n.length,true);
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(14,33,true);c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);c.setUint16(28,n.length,true);c.setUint32(42,off,true);
    parts.push(new Uint8Array(h.buffer),n,d);cd.push(new Uint8Array(c.buffer),n);off+=30+n.length+d.length;cdLen+=46+n.length;
  }
  const e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cdLen,true);e.setUint32(16,off,true);
  const all=[...parts,...cd,new Uint8Array(e.buffer)],out=new Uint8Array(all.reduce((a,b)=>a+b.length,0));let p=0;for(const a of all){out.set(a,p);p+=a.length;}return out;
}
const colName=n=>{let s='';for(n++;n;n=(n-1)/26|0)s=String.fromCharCode(65+(n-1)%26)+s;return s;};
/* sheets: [{name, rows, widths, title?}] — 제목 행이 있으면 title:true */
function writeXlsx(sheets){
  const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',M='http://schemas.openxmlformats.org/spreadsheetml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',PR='http://schemas.openxmlformats.org/package/2006/relationships',CT='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const ws=sheets.map(s=>{const hd=s.title?1:0;
    const rows=s.rows.map((r,y)=>`<row r="${y+1}">`+r.map((v,x)=>{if(v===''||v==null)return'';const st=s.title&&y===0?2:y===hd?1:3,ref=colName(x)+(y+1);return typeof v==='number'?`<c r="${ref}" s="${st}"><v>${v}</v></c>`:`<c r="${ref}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`;}).join('')+'</row>').join('');
    return H+`<worksheet xmlns="${M}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${hd+1}" topLeftCell="A${hd+2}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${(s.widths||[]).map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')||'<col min="1" max="1" width="12" customWidth="1"/>'}</cols><sheetData>${rows}</sheetData></worksheet>`;});
  return zipStore([
    ['[Content_Types].xml',H+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}styles+xml"/>${ws.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${CT}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels',H+`<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml',H+`<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${sheets.map((s,i)=>`<sheet name="${xe(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels',H+`<Relationships xmlns="${PR}">${ws.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${R}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${ws.length+1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',H+`<styleSheet xmlns="${M}"><fonts count="3"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="15"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE8F5"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/><xf fontId="2" applyFont="1"/><xf fontId="0" borderId="1" applyBorder="1"/></cellXfs></styleSheet>`],
    ...ws.map((x,i)=>[`xl/worksheets/sheet${i+1}.xml`,x])]);
}
async function unzip(buf){
  const b=new Uint8Array(buf),d=new DataView(buf);let e=b.length-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('엑셀 파일이 손상되어 열 수 없습니다. 엑셀에서 다시 저장해 주세요.');
  const m=new Map();let p=d.getUint32(e+16,true);
  for(let k=d.getUint16(e+10,true);k--;){const nl=d.getUint16(p+28,true),o=d.getUint32(p+42,true);m.set(new TextDecoder().decode(b.subarray(p+46,p+46+nl)),{method:d.getUint16(p+10,true),size:d.getUint32(p+20,true),o});p+=46+nl+d.getUint16(p+30,true)+d.getUint16(p+32,true);}
  return async name=>{const f=m.get(name);if(!f)return null;const s=f.o+30+d.getUint16(f.o+26,true)+d.getUint16(f.o+28,true),raw=b.subarray(s,s+f.size);
    return f.method===0?new TextDecoder().decode(raw):new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();};
}
async function readTable(file){
  if(file.size>10*1024*1024)throw Error('파일이 10MB를 넘습니다. 명단 시트만 남겨 다시 저장해 주세요.');
  const buf=await file.arrayBuffer(),b=new Uint8Array(buf);
  if(b[0]===0xD0&&b[1]===0xCF)throw Error('암호가 걸렸거나 옛 형식(.xls)인 파일입니다. 엑셀에서 암호를 풀고 “Excel 통합 문서(.xlsx)”로 저장한 뒤 다시 불러오세요.');
  if(b[0]!==0x50||b[1]!==0x4B){
    let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(buf);}catch{t=new TextDecoder('euc-kr').decode(buf);}
    return[{name:file.name,rows:parseCsv(t.replace(/^\uFEFF/,''))}];
  }
  const get=await unzip(buf),xml=async n=>{const t=await get(n);return t&&new DOMParser().parseFromString(t,'application/xml');},all=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
  const wb=await xml('xl/workbook.xml'),rel=await xml('xl/_rels/workbook.xml.rels');if(!wb||!rel)throw Error('엑셀 명단을 찾지 못했습니다. .xlsx 또는 .csv 파일인지 확인해 주세요.');
  const txt=n=>all(n,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('');
  const ssx=await xml('xl/sharedStrings.xml'),ss=ssx?all(ssx,'si').map(txt):[],target=new Map(all(rel,'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')])),out=[];
  for(const s of all(wb,'sheet')){
    const rid=[...s.attributes].find(a=>a.localName==='id'&&a.name!=='sheetId'),t=rid&&target.get(rid.value);if(!t)continue;
    const doc=await xml(t[0]==='/'?t.slice(1):'xl/'+t);if(!doc)continue;const rows=[];
    all(doc,'c').forEach(c=>{const m=/^([A-Z]+)(\d+)$/.exec(c.getAttribute('r')||'');if(!m)return;let x=0;for(const q of m[1])x=x*26+q.charCodeAt(0)-64;
      const v=all(c,'v')[0],ty=c.getAttribute('t');let val=ty==='inlineStr'?txt(c):v?v.textContent:'';if(ty==='s')val=ss[+val]??'';
      if(val!=='')(rows[m[2]-1]??=[])[x-1]=val;});
    out.push({name:s.getAttribute('name'),rows:Array.from(rows,r=>Array.from(r||[],v=>v??''))});
  }
  return out;
}
function parseCsv(t){const rows=[[]];let v='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){v+='"';i++;}else q=false;}else v+=c;}else if(c==='"')q=true;else if(c===','||c==='\t'){rows.at(-1).push(v);v='';}else if(c==='\n'){rows.at(-1).push(v.replace(/\r$/,''));v='';rows.push([]);}else v+=c;}rows.at(-1).push(v);return rows;}

/* 생년월일: 6자리만 남긴다. 주민번호 뒷자리가 들어 있으면 즉시 버린다 */
function cleanBirth(v){
  const raw=String(v??'').trim();if(!raw)return{v:''};
  const ok=s=>/^\d{6}$/.test(s)&&+s.slice(2,4)>=1&&+s.slice(2,4)<=12&&+s.slice(4)>=1&&+s.slice(4)<=31;
  if(/^\d{5}(\.0+)?$/.test(raw)&&+raw>=40000&&+raw<=43500)return{v:new Date(Math.round((+raw-25569)*864e5)).toISOString().slice(2,10).replace(/-/g,'')};
  let m=/^(\d{6})\s*-?\s*([\d*]{1,7})$/.exec(raw);if(m&&!/^(19|20)\d{6}$/.test(raw))return{v:m[1],cut:true,bad:!ok(m[1])};
  m=/^(?:19|20)?(\d{2})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*[일.]?$/.exec(raw);
  const d=m?m[1]+m[2].padStart(2,'0')+m[3].padStart(2,'0'):raw.replace(/\D/g,'').replace(/^(19|20)(\d{6})$/,'$2');
  return ok(d)?{v:d}:{v:d.slice(0,6),bad:true};
}
const FIELDS=[['no','배정번호',['배정번호','접수번호','수험번호','관리번호','번호']],['name','이름',['이름','성명','학생명','학생이름']],['birth','생년월일',['생년월일','주민등록번호','주민번호','생일','주민']],['school','출신 초등학교',['출신초등학교','출신초','출신학교','출신교','초등학교','학교명','학교']],['multi','다문화',['다문화']],['korean','한국어 지원',['한국어']],['special','특수교육',['특수']],['care','건강·생활 지원',['건강','생활지원','요보호']],['twin','쌍둥이',['쌍둥이','쌍생']],['sep','분리',['분리']],['fix','지정 반',['지정반','고정반']],['avoid','제외 반',['제외반','피할반']],['memo','비고',['비고','메모','특이사항']]];
const hkey=s=>String(s??'').normalize('NFC').replace(/[\s·_()\[\]]/g,'');
function detectHeader(rows){
  let y=rows.slice(0,15).findIndex(r=>r.some(c=>/^(이름|성명|학생명|학생이름)$/.test(hkey(c))));const found=y>=0;if(!found)y=0;
  const h=(rows[y]||[]).map(hkey),used=new Set(),map={};
  for(const exact of[true,false])for(const[k,,syn]of FIELDS){if(map[k]!=null)continue;for(const s of syn){const x=h.findIndex((c,i)=>!used.has(i)&&(exact?c===s:c.includes(s)));if(x>=0){map[k]=x;used.add(x);break;}}}
  return{y,map,found};
}
const schoolName=s=>String(s||'').normalize('NFC').replace(/\s/g,'').replace(/초등학교$/,'초');
const flag=v=>{const s=String(v??'').trim();return!!s&&!/^(x|×|n|no|0|-|아니오|아니요|없음|해당없음|비해당|부|false)$/i.test(s);};
function rowsToStudents(rows,y,map){
  const S=[],notes=[],at=(r,k)=>map[k]==null||map[k]<0?'':String(r[map[k]]??'').normalize('NFC').trim();let cut=0;
  rows.slice(y+1).forEach((r,i)=>{if(!r.some(c=>String(c).trim()))return;const line=y+2+i,name=at(r,'name').replace(/\s+/g,'');
    if(!name){notes.push(`${line}행: 이름이 없어 가져오지 않았습니다.`);return;}
    const b=cleanBirth(at(r,'birth'));if(b.cut)cut++;if(b.bad)notes.push(`${line}행 ${name}: 생년월일을 확인해 주세요.`);else if(!b.v)notes.push(`${line}행 ${name}: 생년월일이 없습니다.`);
    const school=schoolName(at(r,'school'));if(!school)notes.push(`${line}행 ${name}: 출신 초등학교가 없습니다.`);
    const off=v=>flag(v)?v:'';
    S.push(makeStudent({no:at(r,'no'),name,birth:b.v,school,multi:flag(at(r,'multi')),korean:flag(at(r,'korean')),special:flag(at(r,'special')),care:flag(at(r,'care')),twin:off(at(r,'twin')),sep:off(at(r,'sep')).replace(/^분리\s*/,''),fix:parseInt(at(r,'fix'))||0,avoid:splitCodes(at(r,'avoid')).map(v=>parseInt(v)).filter(Boolean),memo:at(r,'memo')}));});
  const seen=new Map(),who=new Map();S.forEach(s=>{if(s.no){if(seen.has(s.no))notes.push(`배정번호 ${s.no}: ${seen.get(s.no)}, ${s.name} 학생이 같은 번호입니다.`);seen.set(s.no,s.name);}
    const k=[s.name,s.birth,s.school].join('|');if(who.has(k))notes.push(`${s.name}(${s.school}): 같은 학생이 두 번 들어 있는지 확인해 주세요.`);who.set(k,1);});
  const noNo=S.filter(s=>!s.no).length;if(noNo)notes.unshift(`배정번호가 없는 학생이 ${noNo}명입니다. 명단에서 학생을 눌러 넣을 수 있습니다.`);
  if(cut)notes.unshift(`주민번호 뒷자리가 있는 ${cut}명은 앞 6자리만 남기고 바로 버렸습니다. 원본 파일에서도 뒷자리를 지워 주세요.`);
  return{S,notes};
}
/* 작업 저장: 비밀번호로 AES-256 암호화 */
const b64=u=>{let s='';for(const x of u)s+=String.fromCharCode(x);return btoa(s);},ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function keyOf(pw,salt,iter){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.normalize('NFC')),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function encryptWork(obj,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),iter=600000,d=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyOf(pw,salt,iter),new TextEncoder().encode(JSON.stringify(obj)));return JSON.stringify({type:'ban-work',v:1,iter,salt:b64(salt),iv:b64(iv),data:b64(new Uint8Array(d))});}
async function decryptWork(text,pw){let f;try{f=JSON.parse(text);}catch{}if(!f||f.type!=='ban-work'||!(f.iter<=2e6))throw Error('이 프로그램에서 저장한 작업 파일이 아닙니다.');
  try{return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(f.iv)},await keyOf(pw,ub64(f.salt),f.iter),ub64(f.data))));}catch{throw Error('비밀번호가 맞지 않거나 파일이 손상되었습니다.');}}
