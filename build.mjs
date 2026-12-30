// src/ 를 합쳐 더블클릭으로 여는 단일 파일을 만든다: node build.mjs
import{readFileSync as r,writeFileSync as w,existsSync,mkdirSync}from'node:fs';import{createHash}from'node:crypto';
const d=new URL('./',import.meta.url),f=n=>r(new URL('src/'+n,d),'utf8');
const js='\n"use strict";\n'+['core.js','io.js','ui.js'].map(f).join('\n'),hash=createHash('sha256').update(js).digest('base64');
if(js.includes('</script'))throw Error('스크립트 안에 닫는 태그가 있습니다');
const mark=r(new URL('src/school-mark.png',d)).toString('base64');
const page=f('index.html').replace('%MARK%',()=>mark).replace('%HASH%',()=>hash).replace('%CSS%',()=>f('style.css')).replace('%JS%',()=>js);
for(const n of['반편성.html','index.html'])w(new URL(n,d),page); // index.html은 웹 주소로 열 때 쓰는 같은 파일
const m=new Function(f('core.js')+f('io.js')+f('ui.js').match(/const XL=.*\n/)[0]+f('ui.js').match(/const HEAD=[\s\S]*?\n\n/)[0]+'return rosterBook(sampleStudents())');
w(new URL('가상명단.xlsx',d),m());console.log('반편성.html, 가상명단.xlsx 생성');

// 조회 웹사이트와 구글 연결 안내서
const page2=(dir,html,css,js)=>{mkdirSync(new URL(dir+'/',d),{recursive:true});js='\n"use strict";\n'+js;w(new URL(dir+'/index.html',d),html.replace('%HASH%',()=>createHash('sha256').update(js).digest('base64')).replace('%CSS%',()=>css).replace('%JS%',()=>js).replace('%MARK%',()=>mark));};
const sub=(dir,html,css,js)=>page2(dir,f(html),css,js);
sub('lookup','lookup.html',f('lookup.css'),f('lookup-ui.js'));
const gs=r(new URL('google/Code.gs',d),'utf8');
sub('guide','guide.html',f('guide.css'),'const CODE='+JSON.stringify(gs)+';\n'+f('guide.js'));
const cj=new URL('lookup/config.json',d);if(!existsSync(cj))w(cj,'{"api":""}\n'); // 구글 웹 앱 주소를 적는 곳

// ===== 2학년 진급용: grade2/ (신입생용과 같은 부품을 쓰되 따로 만든다) =====
const swap=(t,L)=>L.reduce((a,[x,y])=>{if(!a.includes(x))throw Error('바꿀 문구를 찾지 못했습니다: '+x);return a.split(x).join(y);},t);
const ui=f('ui.js').split('\n'),line=p=>{const L=ui.filter(x=>x.startsWith(p));if(L.length!==1)throw Error('함께 쓰는 줄을 찾지 못했습니다: '+p);return L[0];};
const shared=['const $=','const toast=','function dialog(','const shut=','let dlgAt=',"document.addEventListener('click',e=>{if(e.detail>1",'const closed=','const ask=','const askPw=','function download(','const XL='].map(line).join('\n');
sub('grade2','up.html',f('style.css')+f('up.css'),[f('core.js'),f('io.js'),f('up-core.js'),shared,f('up-ui.js')].join('\n'));
page2('grade2/lookup',swap(f('lookup.html'),[['신입생 반 배정 조회','2학년 반 배정 조회'],['>1 - <span','>2 - <span'],
  ['<label for="no">배정번호</label><input id="no" required maxlength="20" placeholder="예: 27001" autocomplete="off">','<div class="two"><div><label for="pc">1학년 현재 반</label><input id="pc" required inputmode="numeric" maxlength="2" placeholder="예: 3" autocomplete="off"></div><div><label for="pn">1학년 현재 번호</label><input id="pn" required inputmode="numeric" maxlength="2" placeholder="예: 5" autocomplete="off"></div></div>'],
  ['예: 140305','예: 130305'],['<div><dt>배정번호</dt><dd id="no2"></dd></div>','<div hidden><dt>학번</dt><dd id="no2"></dd></div>'],['출신 초등학교','현재 반 번호']]),
  f('lookup.css')+'.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}.two label{display:block}\n',
  "const hak=()=>{const c=$('#pc').value.normalize('NFKC').replace(/\\D/g,''),n=$('#pn').value.normalize('NFKC').replace(/\\D/g,'');return+c&&+n?'1'+c.padStart(2,'0')+n.padStart(2,'0'):'';}; // 현재 1학년 3반 5번이면 10305\n"+
  swap(f('lookup-ui.js'),[["{no:'27205',name:'박하윤',birth:'140512',cls:'5',num:'9',school:'증산초'}","{no:'10305',name:'박하윤',birth:'130512',cls:'5',num:'9',school:'1학년 3반 5번'}"],['배정번호 ${DEMO[0].no}','현재 반 3, 번호 5'],["$('#no').value.trim()",'hak()'],["$('#no').focus()","$('#pc').focus()"],['학생은 1학년','학생은 2학년'],['배정번호, 이름, 생년월일을','현재 반, 번호, 이름, 생년월일을'],['세 항목을','모든 항목을'],['예: 140305','예: 130305']]));
const gs2=swap(gs,[['신입생 반 배정','2학년 반 배정'],["['27205', '박하윤', '140512', '5', '9', '증산초'], ['27001', '김가상', '140305', '1', '3', '양주초'], ['27002', '이시험', '141120', '7', '18', '금오초']","['10305', '박하윤', '130512', '5', '9', '1학년 3반 5번'], ['10102', '김가상', '130305', '1', '3', '1학년 1반 2번'], ['10918', '이시험', '131120', '7', '18', '1학년 9반 18번']"],['배정번호가 ','학번이 '],['배정번호와','학번과'],['배정번호','학번'],['출신 초등학교','현재 반 번호'],
  // 영문 이름은 대소문자를 가리지 않고, 이름 끝 A, B 표시는 한글 이름에서만 뗀다
  ["return n.replace(/[(\\[]?[A-Za-z0-9]{1,2}[)\\]]?$/, '') || n; };","return n.replace(/([가-힣])[(\\[]?[A-Za-z0-9]{1,2}[)\\]]?$/, '$1').toUpperCase(); };"]]);
page2('grade2/guide',swap(f('guide.html'),[['배정번호, 이름, 생년월일로 반을','현재 반과 번호, 이름, 생년월일로 2학년 반을'],['구글 연결 따라 하기','2학년 반 조회, 구글 연결 따라 하기'],['바꾸세요.</p><p class="sub">','‘2학년 반 배정 조회’로 바꾸세요. <b>신입생 조회에 쓰는 시트와 다른 새 시트</b>여야 합니다.</p><p class="sub">'],['‘반 배정 조회’로 ‘2학년','‘2학년'],['편성을 확정하고 <b>학생 조회 준비</b>, <b>표 복사</b>를','편성을 확정하고 <b>조회용 표 복사</b>를']]),f('guide.css'),'const CODE='+JSON.stringify(gs2)+';\n'+f('guide.js'));
const cj2=new URL('grade2/lookup/config.json',d);if(!existsSync(cj2))w(cj2,'{"api":""}\n');
const up=new Function(f('core.js')+f('io.js')+f('up-core.js')+'return writeXlsx([{name:"1차 편성",rows:upSampleRows(upSample()),widths:[6,7,12,7,12,9,10,16]}])')();
w(new URL('가상_1차편성.xlsx',d),up);console.log('grade2/, 가상_1차편성.xlsx 생성');
