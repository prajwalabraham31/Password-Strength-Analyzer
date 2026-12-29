const $=id=>document.getElementById(id), pw=$("pw");
const names=["12 or more characters","Upper and lower case","A number","A symbol","Not a common word","No repeats or runs"];
$("rules").innerHTML=names.map(n=>`<li>${n}</li>`).join("");
const common="password passw0rd qwerty admin welcome letmein iloveyou monkey dragon football cricket india sunshine princess abc master login secret".split(" ");
let cid="";try{cid=localStorage.getItem("client-id")||""}catch(e){}
if(!cid){cid=Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(36)).join("-");try{localStorage.setItem("client-id",cid)}catch(e){}}
async function api(path,method,body){
 const r=await fetch(path,{method,headers:{"Content-Type":"application/json","X-Client-Id":cid},body:body&&JSON.stringify(body)});
 if(!r.ok)throw new Error(r.status);
 return r.json();
}
async function reused(p){
 await new Promise(done=>setTimeout(done,400));
 if(p!==pw.value)return false;
 try{return(await api("api/check","POST",{password:p})).reused}catch(e){return false}
}
let turn=0;
async function check(){
 const p=pw.value,id=++turn;
 const low=p.toLowerCase(),plain=low.replace(/@/g,"a").replace(/0/g,"o").replace(/1/g,"i").replace(/\$/g,"s").replace(/3/g,"e");
 const weakWord=common.some(w=>low.includes(w)||plain.includes(w));
 const run=/(.)\1\1/.test(p)||/012|123|234|345|456|567|678|789|abc|bcd|cde|qwe|wer|asd|zxc/.test(low)||(p.length>0&&new Set(p).size<p.length/2);
 const ok=[p.length>=12,/[a-z]/.test(p)&&/[A-Z]/.test(p),/\d/.test(p),/[^A-Za-z0-9]/.test(p),p.length>0&&!weakWord,p.length>0&&!run];
 const pool=(/[a-z]/.test(p)?26:0)+(/[A-Z]/.test(p)?26:0)+(/\d/.test(p)?10:0)+(/[^A-Za-z0-9]/.test(p)?33:0);
 let bits=p?p.length*Math.log2(pool):0;
 if(run)bits*=.7;if(weakWord)bits=Math.min(bits*.4,28);
 const old=p?await reused(p):false;
 if(id!==turn)return;
 [...$("rules").children].forEach((e,i)=>e.classList.toggle("on",ok[i]));
 const strong=!old&&!weakWord&&bits>=70&&p.length>=12;
 const v=$("verdict");
 const level=strong?"Strong":old||weakWord||bits<40?"Weak":"Medium";
 v.textContent=!p?"Weak, medium or strong?":level+" password"+(old?" (used before)":"");
 v.style.color=!p?"":level==="Strong"?"light-dark(#1f6b3a,#7ddc9a)":level==="Medium"?"light-dark(#805b00,#e8bd45)":"var(--red)";
 $("info").textContent=p?`About ${Math.round(bits)} bits.`:"Start typing to check your password.";
}
function rand(n){const a=new Uint32Array(1),max=Math.floor(2**32/n)*n;do crypto.getRandomValues(a);while(a[0]>=max);return a[0]%n}
const pick=s=>s[rand(s.length)];
function alts(){
 const c="bcdfghjklmnprstvwz",syl=()=>pick(c)+pick("aeiou")+pick(c);
 const say=Array.from({length:5},syl);say[0]=say[0][0].toUpperCase()+say[0].slice(1);
 const list=[say.join("-")+pick("!#%&*?")+(10+rand(90)),Array.from({length:16},()=>pick("abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*?")).join("")];
 $("alts").innerHTML="";
 for(const t of list){
  const d=document.createElement("div");d.className="alt";
  const code=document.createElement("code");code.textContent=t;
  const b=document.createElement("button");b.textContent="Try it";
  b.onclick=()=>{pw.value=t;pw.type="text";$("show").textContent="Hide password";check()};
  d.append(code,b);$("alts").append(d);
 }
}
pw.oninput=check;
$("show").onclick=e=>{const h=pw.type==="password";pw.type=h?"text":"password";e.target.textContent=h?"Hide password":"Show password"};
const offline=()=>$("info").textContent="Server not reachable. Start app.py to use password history.";
$("save").onclick=async()=>{const p=pw.value;if(!p)return;try{await api("api/save","POST",{password:p});check()}catch(e){offline()}};
$("wipe").onclick=async()=>{try{await api("api/history","DELETE");check()}catch(e){offline()}};
$("more").onclick=alts;
alts();
