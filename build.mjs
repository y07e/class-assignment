// src/ 를 합쳐 더블클릭으로 여는 단일 파일을 만든다: node build.mjs
import{readFileSync as r,writeFileSync as w}from'node:fs';import{createHash}from'node:crypto';
const d=new URL('./',import.meta.url),f=n=>r(new URL('src/'+n,d),'utf8');
const js='\n"use strict";\n'+['core.js','io.js','ui.js'].map(f).join('\n'),hash=createHash('sha256').update(js).digest('base64');
if(js.includes('</script'))throw Error('스크립트 안에 닫는 태그가 있습니다');
const page=f('index.html').replace('%HASH%',()=>hash).replace('%CSS%',()=>f('style.css')).replace('%JS%',()=>js);
for(const n of['반편성.html','index.html'])w(new URL(n,d),page); // index.html은 웹 주소로 열 때 쓰는 같은 파일
const m=new Function(f('core.js')+f('io.js')+f('ui.js').match(/const XL=.*\n/)[0]+f('ui.js').match(/const HEAD=[\s\S]*?\n\n/)[0]+'return rosterBook(sampleStudents())');
w(new URL('가상명단.xlsx',d),m());console.log('반편성.html, 가상명단.xlsx 생성');
