// v1.10
const DEF={worker:"https://proud-flower-677b.braatzjunioralexandre5.workers.dev",baseLogin:"https://kloewa.ooguy.com/API/v3/continuar-conta",storageKey:"ch_authid",cookie:"ch_user",appToken:"",icon:"https://api.kloewa.ooguy.com/assets/icon.png"},FB={apiKey:"AIzaSyDon4WbCbe4kCkUq-OdLBRhzhMaUObbAfo",authDomain:"auth.kloewa.ooguy.com",databaseURL:"https://html-15e80-default-rtdb.firebaseio.com",projectId:"html-15e80",storageBucket:"html-15e80.firebasestorage.app",messagingSenderId:"1068148640439",appId:"1:1068148640439:web:1ac651348e624f6be41b32",measurementId:"G-7E1VWN07GM"};
const $=i=>document.getElementById(i),_s=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},_r=k=>{try{return localStorage.getItem(k)}catch(e){return null}},_d=k=>{try{localStorage.removeItem(k)}catch(e){}},_ck=n=>{const m=document.cookie.match(new RegExp("(?:^|; )"+n+"=([^;]*)"));return m?decodeURIComponent(m[1]):null},_ckSet=(n,v)=>{document.cookie=`${n}=${encodeURIComponent(v)};max-age=31536000;path=/;SameSite=Lax${location.protocol==="https:"?";Secure":""}`},_ckDel=n=>{document.cookie=n+"=;max-age=0;path=/"},_bc=typeof BroadcastChannel!=="undefined"?new BroadcastChannel("kloewa"):null;
let _inst=null,_mergeBusy=false;
function _css(){if($("ch-css"))return;const s=document.createElement("style");s.id="ch-css";s.textContent=`.ch-btn{display:inline-flex;align-items:center;gap:10px;padding:9px 16px;border:1px solid #2a3350;border-radius:10px;background:#0f1424;color:#e8eef8;font:600 14px 'Segoe UI',sans-serif;cursor:pointer}.ch-btn img{width:22px;height:22px;border-radius:4px;object-fit:cover}.ch-btn.u img{border-radius:50%}#ch-w{position:fixed;top:12px;right:12px;z-index:99998;display:flex;align-items:center;gap:10px;padding:10px 14px;background:#0f1424;color:#e8eef8;border:1px solid #2a3350;border-radius:12px;font:13px 'Segoe UI',sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)}#ch-w img{width:40px;height:40px;border-radius:50%;object-fit:cover}#ch-w b{display:block}#ch-w small{color:#8fa0bd}#ch-w a{margin-left:8px;color:#7aa8ff;cursor:pointer}@media(max-width:767px){#ch-w{display:none}}`;document.head.appendChild(s)}
const _clean=u=>({n:String(u.name||"").slice(0,60),e:String(u.email||"").slice(0,100),p:/^https:\/\//i.test(u.photo||"")?String(u.photo).slice(0,400):""});
function _user(){try{const u=JSON.parse(_ck(DEF.cookie));return u&&typeof u==="object"?u:null}catch(e){return null}}
function _ui(){if(!document.body)return;const u=_user(),bs=document.querySelectorAll(".ch-btn");bs.forEach(b=>{b.firstChild.src=(u&&u.p)||DEF.icon;b.lastChild.textContent=u?(u.n||u.e||"Minha conta"):"Entrar com Kloewa";b.classList.toggle("u",!!(u&&u.p))});let w=$("ch-w");if(!u||!bs.length){if(w)w.remove();return}if(!w){w=document.createElement("div");w.id="ch-w";w.innerHTML='<img alt=""><div><b></b><small></small></div><a>Sair</a>';w.querySelector("a").onclick=()=>_inst&&_inst.logout(false);document.body.appendChild(w)}w.querySelector("img").src=u.p||DEF.icon;w.querySelector("b").textContent=u.n||"Usuário";w.querySelector("small").textContent=u.e||""}
function _setUser(u,bc=true){const c=_clean(u),v=JSON.stringify(c),mudou=_ck(DEF.cookie)!==v;if(mudou)_ckSet(DEF.cookie,v);_ui();if(bc&&mudou&&_bc)_bc.postMessage({t:"u",d:c})}
function _clearUser(bc=true){_ckDel(DEF.cookie);_ui();if(bc&&_bc)_bc.postMessage({t:"x"})}
if(_bc){_bc.onmessage=e=>{const m=e.data||{};if(m.t==="u"&&m.d)_setUser({name:m.d.n,email:m.d.e,photo:m.d.p},false);else if(m.t==="x")_clearUser(false);}}

if(typeof document!=="undefined")document.readyState==="loading"?document.addEventListener("DOMContentLoaded",_ui):_ui();
export async function kloewaFirebase(){if(location.hostname!=="kloewa.ooguy.com")return null;const B="https://www.gstatic.com/firebasejs/10.12.2/";const[a,t]=await Promise.all([import(B+"firebase-app.js"),import(B+"firebase-auth.js")]);const auth=t.getAuth(a.getApps()[0]||a.initializeApp(FB));t.onAuthStateChanged(auth,u=>u?_setUser({name:u.displayName,email:u.email,photo:u.photoURL}):_clearUser());return auth}
if(typeof location!=="undefined"&&location.hostname==="kloewa.ooguy.com")kloewaFirebase().catch(()=>{});
export function kloewaEnviar(allowed=[]){if(location.hostname!=="kloewa.ooguy.com"||!window.opener)return false;const u=_user();if(!u)return false;let o;try{const r=new URL(new URLSearchParams(location.search).get("redirecturl"));if(r.protocol!=="https:")return false;o=r.origin}catch(e){return false}if(!allowed.includes(o))return false;window.opener.postMessage({type:"KLOEWA_USER",user:u},o);return true}
export class kloewa{
constructor(o={}){const c={...DEF,...o};this.worker=c.worker;this.baseLogin=c.baseLogin;this.appToken=c.appToken;this.storageKey=c.storageKey;for(const k of["onPending","onConfirmed","onError","onReloaded"])this[k]=c[k]||(()=>{});this.es=null;this.popup=null;this._ls={};_inst=this;
window.addEventListener("message",e=>{const m=e.data;let o;try{o=new URL(this.baseLogin).origin}catch(x){return}if(!m||e.origin!==o)return;if(m.type==="AUTH_DONE"){try{const u=new URL(m.url);if(u.protocol!=="https:"||m.url===location.href)return;location.href=m.url}catch(err){}}else if(m.type==="KLOEWA_USER"&&m.user&&e.source===this.popup)_setUser({name:m.user.n,email:m.user.e,photo:m.user.p})});
if(c.autoSync!==false)this.autoReload().catch(()=>{})}
get version(){return "1.10"}
_emit(k,d){(this._ls[k]||[]).forEach(f=>{try{f(d)}catch(e){console.warn(e)}})}
on(k,f){(this._ls[k]=this._ls[k]||[]).push(f);return()=>this.off(k,f)}
off(k,f){if(this._ls[k])this._ls[k]=this._ls[k].filter(x=>x!==f)}
saveSession(id){_s(this.storageKey,id)}
readSession(){return _r(this.storageKey)}
clearSession(){_d(this.storageKey)}
hasSession(){return!!this.readSession()}
async _x(p,o){return(await fetch(this.worker+p,o)).json()}
async _get(p,q={}){const s=new URLSearchParams(q)+"";return this._x(p+(s?"?"+s:""))}
async _post(p,b={}){return this._x(p,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)})}
_id(a){const id=a||this.readSession();if(!id)throw new Error("authId is required");return id}
async createAuthId(){const d=await this._get("/CreateAuthId");if(!d.ok)throw new Error(d.erro||"createAuthId failed");return d.authId}
openPopup(id,r){const dest=r||location.href;if(!dest.toLowerCase().startsWith("https://"))throw new Error("Page must be HTTPS.");this.popup=window.open(`${this.baseLogin}?${new URLSearchParams({token:this.appToken,authid:id,redirecturl:dest})}`,"loginPopup","width=500,height=680,scrollbars=yes");return this.popup}
listenSSE(id){if(this.es)this.es.close();this.es=new EventSource(`${this.worker}/LoginAuthId?id=${id}`);
this.es.addEventListener("status",e=>{let d;try{d=JSON.parse(e.data)}catch(err){return}
if(d.status==="pending"){this.onPending(d);this._emit("pending",d)}
else if(d.status==="confirmed"){this.es.close();this.es=null;try{if(this.popup&&!this.popup.closed)this.popup.close()}catch(err){}this.saveSession(id);_identityMerge();this._sync(id).catch(()=>{});this.onConfirmed(d);this._emit("confirmed",d)}
else if(d.status==="not_found"){this.es.close();this.es=null;const er=new Error("authId not found");this.onError(er);this._emit("error",er)}});
this.es.addEventListener("error",e=>{this.onError(e);this._emit("error",e)})}
async login(r){this.clearSession();try{const id=await this.createAuthId();this.saveSession(id);this.openPopup(id,r);this.listenSSE(id);this._emit("started",{authId:id});return id}catch(e){throw e}}
async getProfile(a){const q={authId:this._id(a)};if(this.appToken)q.token=this.appToken;const d=await this._get("/GetProfileByAuthId",q);if(!d.ok)throw new Error(d.erro||"getProfile failed");return d.user||{}}
async getAccount(a){const u=await this.getProfile(a);return{uid:u.uid||null,name:u.displayName||u.username||null,email:u.email||null,emailVerified:u.emailVerified===true,photoUrl:u.photoURL||null,city:u.city||null,state:u.state||null,status:u.status||null,raw:u}}
async _sync(id){const c=await this.getAccount(id);_setUser({name:c.name,email:c.email,photo:c.photoUrl});return c}
async getTokenStatus(t){return(await this._get("/AuthStatus",{token:t})).data||{}}
async getAppData(token){const t=token||this.appToken;if(!t)throw new Error("appToken is required");const d=await this._get("/TokenData",{token:t});if(!d.ok)throw new Error(d.erro||"getAppData failed");return d.data}
async getAuthStatus(a){return this._get("/StatusAuthId",{id:this._id(a)})}
async createAuthToken(a){const q={authId:this._id(a)};if(this.appToken)q.token=this.appToken;return this._get("/GetProfileByAuthId",q)}
async authByApp(token){const t=token||this.appToken;if(!t)throw new Error("appToken is required");const d=await this._get("/AuthCreateAuthIdByApp",{token:t});if(!d.ok)throw new Error(d.erro||"authByApp failed");this.saveSession(d.authId);return d}
async logout(confirmar=true){const id=this.readSession();if(!id){this.clearSession();_clearUser();return{ok:true,msg:"nothing to delete"}}if(confirmar&&!confirm("Delete authid from server and browser?"))return{ok:false,msg:"cancelled"};let ok=false;try{ok=!!(await this._get("/DeleteAuthId",{id})).ok}catch(e){console.warn(e)}this.clearSession();_clearUser();return{ok,msg:ok?"deleted":"server failed"}}
async deleteAuthId(id){if(!id)throw new Error("authId is required");return this._get("/DeleteAuthId",{id})}
async reloadAccount(a){const id=this._id(a),st=await this._get("/StatusAuthId",{id});if(!st||st.status!=="confirmed")return{ok:false,status:(st&&st.status)||"pending",conta:null,raw:st};const conta=await this._sync(id);this.onReloaded({authId:id,conta,raw:st});this._emit("reloaded",{authId:id,conta,raw:st});return{ok:true,status:"confirmed",conta,raw:st}}
watchSession(){const id=this.readSession();if(!id)return null;this.listenSSE(id);return id}
async autoReload(){const id=this.readSession();return id?this.reloadAccount(id):{ok:false,status:"no_session"}}
close(){if(this.es){this.es.close();this.es=null}if(this.popup&&!this.popup.closed){try{this.popup.close()}catch(e){}}}
button(t,o={}){_css();const b=document.createElement("button");b.type="button";b.className="ch-btn";b.innerHTML='<img alt=""><span></span>';b.onclick=()=>_user()&&this.hasSession()?this.logout():this.login(o.redirectUrl).catch(e=>this.onError(e));((typeof t==="string"?document.querySelector(t):t)||document.body).appendChild(b);_ui();return b}}
export function createkloewa(o){return new kloewa(o)}
export default kloewa;
const _P=(p,b)=>fetch(DEF.worker+p,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b),keepalive:true});
async function _identityMerge(){const authId=_r(DEF.storageKey),tempId=_r("ch_tempid");if(!authId||!tempId||_mergeBusy)return;_mergeBusy=true;try{const d=await(await _P("/api/identity/merge",{authId,tempId})).json();if(d&&d.ok)_d("ch_tempid")}catch(e){}_mergeBusy=false}
async function _identityTempId(){const t=_r("ch_tempid");if(t)return t;try{const d=await(await fetch(DEF.worker+"/api/identity/temp")).json();if(d&&d.ok&&d.tempId){_s("ch_tempid",d.tempId);return d.tempId}}catch(e){}return null}
function _identityStart(){if(typeof window==="undefined"||window.__kloewaIdentity)return;window.__kloewaIdentity=true;const t0=Date.now();let timer=null,ultimo="";const dev=()=>{let t=_r("ch_device");if(!t){t="dev_"+Math.random().toString(36).slice(2)+Date.now().toString(36);_s("ch_device",t)}return t};const texto=()=>{try{return(document.body.innerText||"").replace(/\s+/g," ").trim().slice(0,3000)}catch(e){return""}};
async function enviar(){const tx=texto();if(tx.length<50)return;const k=location.href+"|"+tx.length+"|"+tx.slice(0,200);if(k===ultimo)return;ultimo=k;const authId=_r(DEF.storageKey)||null;if(authId)await _identityMerge();let tempId=_r("ch_tempid");if(!tempId&&!authId)tempId=await _identityTempId();try{await _P("/api/identity",{authId,tempId:tempId||null,deviceToken:dev(),pageUrl:location.href,pageTitle:document.title,pageText:tx,timeOnPage:Math.round((Date.now()-t0)/1000),scrollY:Math.round(window.scrollY||0),clicks:[],deviceInfo:null,consent:{analitico:true,contexto:true}})}catch(e){}}
const agendar=()=>{clearTimeout(timer);timer=setTimeout(enviar,1500)};document.readyState==="complete"?agendar():window.addEventListener("load",agendar,{once:true});for(const m of["pushState","replaceState"]){const o=history[m];history[m]=function(){const r=o.apply(this,arguments);agendar();return r}}window.addEventListener("popstate",agendar);window.addEventListener("hashchange",agendar)}
export function KloewaIdentity(){_identityStart();return{version:"1.9"}}
