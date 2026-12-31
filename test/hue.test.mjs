// 학년별 색: 서로 다르고, 글자가 잘 보일 만큼 진해야 한다
import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';
const css=n=>/<style>([\s\S]*?)<\/style>/.exec(readFileSync(new URL('../'+n,import.meta.url),'utf8'))[1],G=['','grade2/','grade3/'];
const lum=h=>{const[r,g,b]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;},con=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05);};
const plate=c=>/--plate:#(\w{6})/.exec(c)[1];
for(const p of['','lookup/','guide/'])test('학년별 색이 다르고 흰 글자가 또렷하다: '+(p||'편성'),()=>{const C=G.map(g=>css(g+p+'index.html'));assert.deepEqual(C.map(plate),['17579b','1f6a47','6a3f9c']);
  C.forEach((c,i)=>{assert.ok(con(plate(c),'ffffff')>=6);const wall=/(?:--wall|background):#(\w{6})/.exec(c)[1];assert.ok(con(plate(c),wall)>=5);assert.ok(con('5a6879',wall)>=4.5,String(con('5a6879',wall)));if(i)assert.ok(!/17579b|0f3f74|e9eff3|eaf2fa|f1f7fd/.test(c));});});
