// src/ 를 합쳐 더블클릭으로 여는 단일 파일을 만든다: node build.mjs
import{readFileSync as r,writeFileSync as w,existsSync,mkdirSync}from'node:fs';import{createHash}from'node:crypto';
const d=new URL('./',import.meta.url),f=n=>r(new URL('src/'+n,d),'utf8');
const js='\n"use strict";\n'+['core.js','lookup-core.js','io.js','ui.js'].map(f).join('\n'),hash=createHash('sha256').update(js).digest('base64');
if(js.includes('</script'))throw Error('스크립트 안에 닫는 태그가 있습니다');
const page=f('index.html').replace('%HASH%',()=>hash).replace('%CSS%',()=>f('style.css')).replace('%JS%',()=>js);
for(const n of['반편성.html','index.html'])w(new URL(n,d),page); // index.html은 웹 주소로 열 때 쓰는 같은 파일
const m=new Function(f('core.js')+f('lookup-core.js')+f('io.js')+f('ui.js').match(/const XL=.*\n/)[0]+f('ui.js').match(/const HEAD=[\s\S]*?\n\n/)[0]+'return rosterBook(sampleStudents())');
w(new URL('가상명단.xlsx',d),m());console.log('반편성.html, 가상명단.xlsx 생성');

// 조회 웹사이트
const lj='\n"use strict";\n'+f('lookup-core.js')+f('lookup-ui.js');mkdirSync(new URL('lookup/',d),{recursive:true});
w(new URL('lookup/index.html',d),f('lookup.html').replace('%HASH%',()=>createHash('sha256').update(lj).digest('base64')).replace('%CSS%',()=>f('lookup.css')).replace('%JS%',()=>lj));
// 시험용 가상 자료는 없을 때만 만든다(실제 자료를 덮어쓰지 않도록)
const dj=new URL('lookup/data.json',d);
if(!existsSync(dj)){const C=new Function(f('core.js')+f('lookup-core.js')+'return{sampleStudents,DEFAULT_OPTS,assign,newCode,sealLookup,lookupList}')(),S=C.sampleStudents(),m={school:'양산여자중학교',year:2027};C.assign(S,C.DEFAULT_OPTS());S.forEach(s=>s.code=C.newCode());const x=S.find(s=>s.name==='박하윤');
  w(dj,JSON.stringify(await C.sealLookup(C.lookupList(S,m),{...m,until:'',demo:{name:x.name,birth:x.birth,code:x.code}})));console.log('가상 조회 자료 생성');}
