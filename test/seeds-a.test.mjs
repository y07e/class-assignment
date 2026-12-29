import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';
const f=n=>readFileSync(new URL('../src/'+n,import.meta.url),'utf8');
const M=new Function(f('core.js')+f('io.js')+'return{DEFAULT_OPTS,sampleStudents,assign,check,addLate,makeStudent,rng,cleanBirth,encryptWork,decryptWork,detectHeader,rowsToStudents}')();
const viol=(S,o)=>M.check(S,o).filter(x=>x.level==='위반');
test('가상 명단: 편성 번호 1~4에서 필수 기준 위반 없음',()=>{const S=M.sampleStudents();for(let seed=1;seed<=4;seed++){const o=M.DEFAULT_OPTS();o.seed=seed;M.assign(S,o);assert.deepEqual(viol(S,o),[]);}});
