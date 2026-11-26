(() => {
"use strict";
const $ = id => document.getElementById(id);
const BANKS = [
 ["بانک ملی ایران","ملی","#b3212d"],["بانک ملت","ملت"," #d9272e"],["بانک صادرات ایران","صادرات"," #164c9a"],
 ["بانک تجارت","تجارت","#174c87"],["بانک سپه","سپه","#d8a72c"],["بانک رفاه کارگران","رفاه","#176d83"],
 ["بانک کشاورزی","کشاورزی","#2b7c48"],["بانک مسکن","مسکن","#245b9b"],["بانک پاسارگاد","پاسارگاد","#273c65"],
 ["بانک پارسیان","پارسیان","#e5a52f"],["بانک سامان","سامان","#1a6f9b"],["بانک اقتصاد نوین","اقتصاد نوین","#bd2635"],
 ["بانک شهر","شهر","#d52f39"],["بانک آینده","آینده","#7a4a9c"],["بانک دی","دی","#1684a5"],
 ["بانک گردشگری","گردشگری","#7b5130"],["بانک کارآفرین","کارآفرین","#3e6d8d"],["بانک قرض‌الحسنه رسالت","رسالت","#357b75"],
 ["بانک قرض‌الحسنه مهر ایران","مهر ایران","#2c8b63"],["بانک سینا","سینا","#24548c"],["پست بانک ایران","پست بانک","#267c54"],
 ["بانک توسعه تعاون","توسعه تعاون","#176c91"]
].map(([name,short,color])=>({name,short,color:color.trim()}));
const DB_KEY="cardbank_records_v1", CLOUD_KEY="cardbank_cloud_config_v1";
let cards=loadCards(), selectedId=null, sb=null, session=null, deferredInstall=null;

function loadCards(){try{return JSON.parse(localStorage.getItem(DB_KEY)||"[]")}catch{return []}}
function persist(){localStorage.setItem(DB_KEY,JSON.stringify(cards));render()}
function digits(s){return String(s||"").replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\D/g,"")}
function fa(s){return String(s).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[+d])}
function normalizeCard(n){return digits(n).slice(0,16)}
function fmtCard(n){return (n||"").replace(/(.{4})/g,"$1 ").trim()}
function bank(name){return BANKS.find(b=>b.name===name)||{name:name||"بانک",short:"بانک",color:"#315b73"}}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function logo(b){return `<div class="bank-logo"><div class="bank-mark">${escapeHtml(b.short.slice(0,7))}</div><span class="bank-name">${escapeHtml(b.name)}</span></div>`}
function cardHTML(c,preview=false){const b=bank(c.bank);return `<div class="bank-card" style="--bank:${b.color}"><div class="bank-card-top">${logo(b)}<span class="card-tag">${preview?"بانکداری شخصی":"کارت بانکی"}</span></div><div class="card-number">${escapeHtml(fmtCard(c.number||"•••• •••• •••• ••••"))}</div><div class="bank-card-bottom"><div><div class="card-holder">${escapeHtml(c.holder||"نام صاحب کارت")}</div><div class="card-title-mini">${escapeHtml(c.title||"عنوان کارت")}</div></div>${c.isDefault&&!preview?'<span class="default-pill">پیش‌فرض</span>':""}</div></div>`}
function render(){
 const q=$("searchInput").value.trim().toLocaleLowerCase("fa"), f=$("bankFilter").value;
 const filtered=cards.filter(c=>(!f||c.bank===f)&&(!q||[c.bank,c.holder,c.title,c.number,c.account,c.iban].join(" ").toLocaleLowerCase("fa").includes(q)));
 $("cardsGrid").innerHTML=filtered.map(c=>`<article class="card-item" data-id="${c.id}">${cardHTML(c)}<div class="card-meta"><strong>${escapeHtml(c.title)}</strong><span>${escapeHtml(c.bank)}</span></div></article>`).join("");
 $("emptyState").style.display=cards.length?"none":"block";
 $("cardsGrid").style.display=filtered.length?"grid":"none";
 if(cards.length && !filtered.length){$("cardsGrid").style.display="block";$("cardsGrid").innerHTML='<p class="empty-state">موردی با این مشخصات پیدا نشد.</p>'}
 $("totalCards").textContent=fa(cards.length);
 $("totalBanks").textContent=fa(new Set(cards.map(c=>c.bank)).size);
 $("storageStatus").textContent=session?"محلی + ابری":"محلی";
 document.querySelectorAll(".card-item").forEach(el=>el.addEventListener("click",()=>showDetails(el.dataset.id)));
}
function fillBanks(){
 $("bankName").innerHTML=BANKS.map(b=>`<option value="${escapeHtml(b.name)}">${escapeHtml(b.name)}</option>`).join("");
 $("bankFilter").innerHTML='<option value="">همه بانک‌ها</option>'+BANKS.map(b=>`<option>${escapeHtml(b.name)}</option>`).join("");
}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove("show"),2600)}
function openForm(c=null){
 $("cardForm").reset();$("cardId").value=c?.id||"";$("formTitle").textContent=c?"ویرایش کارت":"افزودن کارت بانکی";
 if(c){$("bankName").value=c.bank;$("cardTitle").value=c.title;$("holderName").value=c.holder;$("cardNumber").value=c.number;$("accountNumber").value=c.account||"";$("iban").value=c.iban||"";$("isDefault").checked=!!c.isDefault}
 updatePreview();$("cardDialog").showModal();
}
function updatePreview(){const c={bank:$("bankName").value,title:$("cardTitle").value,holder:$("holderName").value,number:normalizeCard($("cardNumber").value)};$("formPreview").innerHTML=cardHTML(c,true)}
function validIBAN(v){const x=v.replace(/\s/g,"").toUpperCase();return !x||(/^IR\d{24}$/.test(x))}
function saveCard(e){
 e.preventDefault();const number=normalizeCard($("cardNumber").value);
 if(number.length!==16){toast("شماره کارت باید ۱۶ رقم باشد.");return}
 const iban=$("iban").value.replace(/\s/g,"").toUpperCase();
 if(!validIBAN(iban)){toast("شماره شبا باید با IR و ۲۴ رقم وارد شود.");return}
 const id=$("cardId").value||crypto.randomUUID();
 let isDefault=$("isDefault").checked;
 if(isDefault)cards=cards.map(c=>({...c,isDefault:false}));
 const old=cards.find(c=>c.id===id);
 const c={id,bank:$("bankName").value,title:$("cardTitle").value.trim(),holder:$("holderName").value.trim(),number,account:digits($("accountNumber").value),iban,isDefault:isDefault||(!old&&!cards.length),updatedAt:new Date().toISOString()};
 cards=old?cards.map(x=>x.id===id?c:x):[c,...cards];
 persist();$("cardDialog").close();toast("اطلاعات کارت ذخیره شد.");if(session)syncCloud(false);
}
function detailRows(c){const rows=[["بانک",c.bank],["عنوان کارت",c.title],["نام صاحب کارت",c.holder],["شماره کارت",fmtCard(c.number)],["شماره حساب",c.account||"ثبت نشده"],["شماره شبا",c.iban||"ثبت نشده"]];return rows.map(([k,v],i)=>`<div class="detail-row"><span>${k}</span><strong>${escapeHtml(v)}</strong>${i>=3&&v!=="ثبت نشده"?`<button data-copy="${i}">کپی</button>`:""}</div>`).join("")}
function shareText(c){return `اطلاعات حساب بانکی\nبانک: ${c.bank}\nعنوان: ${c.title}\nنام صاحب کارت: ${c.holder}\nشماره کارت: ${fmtCard(c.number)}\nشماره حساب: ${c.account||"-"}\nشماره شبا: ${c.iban||"-"}`}
function showDetails(id){
 const c=cards.find(x=>x.id===id);if(!c)return;selectedId=id;
 $("detailContent").innerHTML=`<div class="detail-card">${cardHTML(c)}</div>${detailRows(c)}`;
 $("detailContent").querySelectorAll("[data-copy]").forEach(btn=>btn.addEventListener("click",()=>{const vals=[c.bank,c.title,c.holder,fmtCard(c.number),c.account,c.iban];copy(vals[+btn.dataset.copy]);}));
 $("detailDialog").showModal();
}
async function copy(s){try{await navigator.clipboard.writeText(s);toast("کپی شد.")}catch{const x=document.createElement("textarea");x.value=s;document.body.append(x);x.select();document.execCommand("copy");x.remove();toast("کپی شد.")}}
function deleteSelected(){if(!selectedId)return;if(!confirm("این کارت حذف شود؟"))return;cards=cards.filter(c=>c.id!==selectedId);if(!cards.some(c=>c.isDefault)&&cards.length)cards[0].isDefault=true;persist();$("detailDialog").close();toast("کارت حذف شد.");if(session)syncCloud(false)}
function editSelected(){const c=cards.find(x=>x.id===selectedId);$("detailDialog").close();openForm(c)}
function configRead(){try{return JSON.parse(localStorage.getItem(CLOUD_KEY)||"{}")}catch{return {}}}
function configSave(){const cfg={url:$("supabaseUrl").value.trim(),key:$("supabaseKey").value.trim()};localStorage.setItem(CLOUD_KEY,JSON.stringify(cfg));setupSupabase();toast("تنظیمات اتصال ذخیره شد.")}
function setCloudStatus(s){$("cloudStatus").textContent=s}
function setupSupabase(){
 const cfg=configRead(), fallback=window.CARDBANK_CONFIG||{};
 const url=cfg.url||fallback.supabaseUrl||"",key=cfg.key||fallback.supabaseAnonKey||"";
 $("supabaseUrl").value=url;$("supabaseKey").value=key;
 if(url&&key&&window.supabase?.createClient){sb=window.supabase.createClient(url,key);sb.auth.getSession().then(({data})=>{session=data.session;setCloudStatus(session?"به حساب آنلاین وارد شده‌اید.":"اتصال آماده است؛ برای همگام‌سازی وارد شوید.");render()})}
 else {sb=null;setCloudStatus("برای فعال‌سازی، URL و anon key پروژه Supabase را وارد کنید.")}
}
async function loadSupabaseLibrary(){
 if(window.supabase?.createClient)return true;
 return new Promise(resolve=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";s.onload=()=>resolve(true);s.onerror=()=>resolve(false);document.head.append(s)});
}
async function loginCloud(){
 if(!sb){toast("ابتدا تنظیمات Supabase را وارد کنید.");return}
 const email=prompt("آدرس ایمیل خود را وارد کنید تا لینک ورود ارسال شود:");if(!email)return;
 const {error}=await sb.auth.signInWithOtp({email,options:{emailRedirectTo:location.href}});
 if(error){toast("خطا: "+error.message);return}toast("لینک ورود به ایمیل شما ارسال شد.");setCloudStatus("ایمیل ورود ارسال شد؛ پس از ورود دوباره برنامه را باز کنید.");
}
async function syncCloud(show=true){
 if(!sb){toast("ابتدا Supabase را تنظیم کنید.");return}
 const {data:{session:s}}=await sb.auth.getSession();session=s;
 if(!session){toast("ابتدا وارد حساب آنلاین شوید.");return}
 try{
  const {data:remote,error}=await sb.from("bank_cards").select("*");
  if(error)throw error;
  const map=new Map(cards.map(c=>[c.id,c]));
  (remote||[]).forEach(r=>{const c=r.card_data;if(c&&!map.has(c.id))map.set(c.id,c);else if(c&&map.has(c.id)&&new Date(c.updatedAt||0)>new Date(map.get(c.id).updatedAt||0))map.set(c.id,c)});
  cards=[...map.values()];
  const payload=cards.map(c=>({id:c.id,user_id:session.user.id,card_data:c,updated_at:c.updatedAt||new Date().toISOString()}));
  if(payload.length){const {error:upErr}=await sb.from("bank_cards").upsert(payload,{onConflict:"id"});if(upErr)throw upErr}
  persist();setCloudStatus("همگام‌سازی انجام شد. تعداد کارت‌ها: "+cards.length);if(show)toast("همگام‌سازی با موفقیت انجام شد.");
 }catch(e){setCloudStatus("خطای همگام‌سازی: "+e.message);if(show)toast("خطا در همگام‌سازی؛ تنظیمات جدول و RLS را بررسی کنید.")}
}
async function logoutCloud(){if(sb)await sb.auth.signOut();session=null;render();setCloudStatus("از حساب آنلاین خارج شدید.");toast("خروج انجام شد.")}
function bind(){
 $("addBtn").onclick=$("emptyAddBtn").onclick=()=>openForm();
 $("cardForm").addEventListener("submit",saveCard);
 ["bankName","cardTitle","holderName","cardNumber"].forEach(id=>$(id).addEventListener("input",updatePreview));
 $("bankName").addEventListener("change",updatePreview);
 document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$(b.dataset.close).close());
 $("searchInput").oninput=render;$("bankFilter").onchange=render;
 $("settingsBtn").onclick=()=>{$("settingsDialog").showModal()};
 $("saveCloudBtn").onclick=configSave;$("loginCloudBtn").onclick=loginCloud;$("syncCloudBtn").onclick=()=>syncCloud(true);$("logoutCloudBtn").onclick=logoutCloud;
 $("copyAllBtn").onclick=()=>{const c=cards.find(x=>x.id===selectedId);if(c)copy(shareText(c))};
 $("shareBtn").onclick=async()=>{const c=cards.find(x=>x.id===selectedId);if(!c)return;const data={title:"اطلاعات حساب بانکی",text:shareText(c)};if(navigator.share){try{await navigator.share(data)}catch{}}else copy(data.text)};
 $("editBtn").onclick=editSelected;$("deleteBtn").onclick=deleteSelected;
 $("cardNumber").addEventListener("input",e=>{const v=digits(e.target.value).slice(0,16);e.target.value=v.replace(/(\d{4})(?=\d)/g,"$1 ");updatePreview()});
 $("iban").addEventListener("input",e=>{let v=e.target.value.replace(/\s/g,"").toUpperCase();if(v&&!v.startsWith("IR"))v="IR"+v.replace(/^IR/,"");e.target.value=v.slice(0,26)});
 window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installBtn").hidden=false});
 $("installBtn").onclick=async()=>{if(!deferredInstall){toast("از منوی مرورگر گزینه Add to Home Screen را انتخاب کنید.");return}deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("installBtn").hidden=true};
}
async function init(){fillBanks();bind();render();await loadSupabaseLibrary();setupSupabase();if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});updatePreview()}
init();
})();