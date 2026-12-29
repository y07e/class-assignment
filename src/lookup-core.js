/* ===== 조회 자료 암호화. 편성 프로그램과 조회 웹사이트가 함께 쓴다 =====
   이름·생년월일·조회번호로 만든 열쇠가 있어야만 그 학생의 기록 한 건을 찾고 풀 수 있다.
   조회번호(28글자 중 10자, 약 48비트)가 무작위라서 파일을 통째로 받아도 대입으로 풀기 어렵다. */
const b64=u=>{let s='';for(const x of u)s+=String.fromCharCode(x);return btoa(s);},ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const CODE_CHARS='23456789BCDFGHJKMNPQRSTVWXYZ',CODE_LEN=10;
function newCode(){let s='';while(s.length<CODE_LEN)for(const x of crypto.getRandomValues(new Uint8Array(16)))if(x<252&&s.length<CODE_LEN)s+=CODE_CHARS[x%28];return s;}
const showCode=c=>c.slice(0,5)+'-'+c.slice(5);
const normCode=s=>String(s).normalize('NFKC').toUpperCase().replace(/[^0-9A-Z]/g,'');
const normName=s=>String(s).normalize('NFC').replace(/\s/g,'');
const normBirth=s=>{const d=String(s).normalize('NFKC').replace(/\D/g,'');return d.length===8?d.slice(2):d;};
async function lookupKeys(name,birth,code,salt,iter){
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(JSON.stringify([normName(name),normBirth(birth),normCode(code)])),'PBKDF2',false,['deriveBits']);
  const b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},k,384));
  return{id:b64(b.slice(0,16)),key:await crypto.subtle.importKey('raw',b.slice(16),'AES-GCM',false,['encrypt','decrypt'])};
}
/* list: [{name,birth,code,data}] */
async function sealLookup(list,meta,iter=200000,progress=()=>{}){
  const salt=crypto.getRandomValues(new Uint8Array(16)),out=[];
  for(let p=0;p<list.length;p+=8){
    out.push(...await Promise.all(list.slice(p,p+8).map(async s=>{const{id,key}=await lookupKeys(s.name,s.birth,s.code,salt,iter),iv=crypto.getRandomValues(new Uint8Array(12)),raw=new TextEncoder().encode(JSON.stringify(s.data)),pad=new Uint8Array(320).fill(32);
      if(raw.length>pad.length)throw Error('학생 정보가 너무 깁니다: '+s.name);pad.set(raw); // 길이로 내용을 짐작하지 못하게 맞춘다
      const c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,pad)),u=new Uint8Array(12+c.length);u.set(iv);u.set(c,12);return[id,b64(u)];})));
    progress(Math.min(p+8,list.length));
  }
  return{type:'ban-lookup',v:1,...meta,iter,salt:b64(salt),records:Object.fromEntries(out.sort((a,b)=>a[0]<b[0]?-1:1))};
}
async function openLookup(file,name,birth,code){
  const{id,key}=await lookupKeys(name,birth,code,ub64(file.salt),file.iter);if(!Object.hasOwn(file.records,id))return null;
  const u=ub64(file.records[id]);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},key,u.slice(12))));
}
const lookupList=(S,meta)=>S.map(s=>({name:s.name,birth:s.birth,code:s.code,data:{name:s.name,cls:s.cls,num:s.num,no:s.no,school:s.school,year:meta.year}}));
