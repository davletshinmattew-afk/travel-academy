import {todayMoscow,validateRequest,composeRequest} from './domain.mjs';
const $=id=>document.getElementById(id);
const form=$('trip-request'),f=form.elements;
const managers={
 maria:{name:'Марии',with:'Марией',telegram:'marymoshkova',phone:'+79211260064'},
 julia:{name:'Юлии',with:'Юлией',telegram:'Julya_supernova',phone:'+79268867041'}
};
function updateManager(){
 const m=managers[f.manager.value]||managers.maria;
 for (const a of document.querySelectorAll('[data-telegram]')){
  a.href='https://t.me/'+m.telegram;a.textContent='Написать '+m.name+' ↗';
 }
 document.querySelectorAll('[data-call]').forEach(a=>a.href='tel:'+m.phone);
 document.querySelector('[data-who]').textContent=m.with;
 $('recipient').textContent='@'+m.telegram;
 $('send-telegram').href='https://t.me/'+m.telegram;
}
$('menu-toggle').onclick=()=>{const open=$('menu-toggle').getAttribute('aria-expanded')!=='true';$('menu-toggle').setAttribute('aria-expanded',open);$('site-menu').classList.toggle('open',open);};
document.querySelectorAll('#site-menu a').forEach(a=>a.addEventListener('click',()=>{$('menu-toggle').setAttribute('aria-expanded','false');$('site-menu').classList.remove('open');}));

document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&$('site-menu').classList.contains('open')){$('menu-toggle').click();$('menu-toggle').focus()}
});
function updateContactType(){const input=form.elements.contact,method=form.elements.method.value;input.type=method==='email'?'email':method==='phone'?'tel':'text';input.placeholder=method==='email'?'name@example.ru':method==='phone'?'+7 900 000-00-00':'@username';input.autocomplete=method==='email'?'email':method==='phone'?'tel':'off';}
form.elements.method.addEventListener('change',updateContactType);

function updateChildren(){
 const withKids=Number(f.children.value)>0;
 f.childAges.closest('label').hidden=!withKids;
 f.childAges.disabled=!withKids;
 if(!withKids)f.childAges.value='';
}
function clearDraft(){
 $('request-result').hidden=true;
 $('request-status').textContent='';
 $('request-text').value='';
}
function updateDates(){f.dateFrom.min=todayMoscow();f.dateTo.min=f.dateFrom.value||f.dateFrom.min}
form.addEventListener('input',clearDraft);
form.addEventListener('invalid',ev=>{if(ev.target.closest('details'))ev.target.closest('details').open=true},true);
f.children.addEventListener('input',updateChildren);
f.manager.addEventListener('change',updateManager);
f.dateFrom.addEventListener('change',updateDates);
for(const el of document.querySelectorAll('[name=sample]'))el.addEventListener('change',clearDraft);
form.addEventListener('submit',ev=>{
 ev.preventDefault();
 const d=Object.fromEntries(new FormData(form));
 d.flexible=f.flexible.checked;
 const error=validateRequest(d,todayMoscow(),false);
 if(error){form.querySelector('details').open=true;$('request-status').textContent=error;return}
 if(!d.destination.trim()&&!d.wishes.trim()&&!d.dateFrom&&!d.budget){$('request-status').textContent='Укажите направление или пожелания к поездке.';f.destination.focus();return}
 if(form.dataset.id&&d.destination.trim()===form.dataset.name){
  d.offerId=form.dataset.id;
  d.offerName=form.dataset.name;
  d.destination='';
  const sample=document.querySelector('[name=sample]:checked');
  if(sample?.value){
   d.variantId=sample.value;
   d.variantLabel='архивный пример — '+sample.parentElement.querySelector('span').innerText.replace(/\s+/g,' ')+'. Прошу пересчитать на мои даты.';
  }
 }
 updateManager();
 $('request-text').value=composeRequest(d);
 $('request-result').hidden=false;
 $('request-status').textContent='Текст готов. Проверьте его и отправьте менеджеру в Telegram.';
 $('request-result').scrollIntoView({block:'nearest'});
});
$('copy-request').onclick=async()=>{try{await navigator.clipboard.writeText($('request-text').value);$('request-status').textContent='Текст скопирован. Откройте Telegram, вставьте и отправьте его менеджеру.';}catch{$('request-text').focus();$('request-text').select();$('request-status').textContent='Выделен текст — скопируйте его вручную.';}};

updateChildren();updateContactType();updateManager();updateDates();
if(typeof navigator.share==='function'){
 $('native-share').hidden=false;
 $('share-request').onclick=async()=>{
  try{
   await navigator.share({text:$('request-text').value});
   $('request-status').textContent='Проверьте отправку в выбранном приложении.';
  }catch(err){
   $('request-status').textContent=err.name==='AbortError'?'Выбор отменён. Текст сохранён на странице.':'Не удалось открыть меню. Скопируйте текст и откройте чат.';
  }
 };
}
form.hidden=false;
if('IntersectionObserver' in window){
 const obs=new IntersectionObserver(rows=>document.body.classList.toggle('form-visible',rows.some(row=>row.isIntersecting)));
 obs.observe($('request'));
}
const thumbs=Array.from(document.querySelectorAll('.gallery-thumb'));
if(thumbs.length){
 let index=0;
 function show(i){
  index=(i+thumbs.length)%thumbs.length;
  const active=thumbs[index];
  $('gallery-main').src=active.href;
  $('gallery-main').alt=active.querySelector('img').alt;
  thumbs.forEach(t=>t.setAttribute('aria-current',String(t===active)));
  document.querySelector('.gallery-count').textContent=(index+1)+' / '+thumbs.length;
 }
 thumbs.forEach((a,i)=>a.onclick=ev=>{if(!ev.metaKey&&!ev.ctrlKey){ev.preventDefault();show(i)}});
 document.querySelectorAll('[data-step]').forEach(b=>{b.hidden=false;b.onclick=()=>show(index+Number(b.dataset.step))});
 document.querySelector('.trip-gallery').addEventListener('keydown',ev=>{
  if(['ArrowLeft','ArrowRight'].includes(ev.key)){ev.preventDefault();show(index+(ev.key==='ArrowLeft'?-1:1))}
 });
 const share=document.querySelector('.share');
 share.hidden=false;
 share.onclick=async()=>{
  const url=document.querySelector('link[rel=canonical]').href;
  try{await navigator.clipboard.writeText(url);$('shared').textContent='Ссылка скопирована.'}
  catch{$('shared').textContent=url}
 };
}
const access=$('access-panel');let accessOpener=$('access-toggle');
const accessButtons=[$('access-toggle'),$('access-top')].filter(Boolean);
function closeAccess(){access.hidden=true;accessButtons.forEach(b=>b.setAttribute('aria-expanded','false'));accessOpener.focus();}
for(const button of accessButtons)button.onclick=()=>{accessOpener=button;access.hidden=!access.hidden;accessButtons.forEach(b=>b.setAttribute('aria-expanded',String(!access.hidden)));if(!access.hidden)$('access-size').focus();};
$('access-close').onclick=closeAccess;
function accessibility(){document.body.dataset.font=$('access-size').value;document.body.classList.remove('vi-white','vi-black');const v=$('access-contrast').value;if(v!=='normal')document.body.classList.add('vi-'+v);document.body.classList.toggle('vi-noimg',$('access-images').checked);try{localStorage.setItem('ta-accessibility-v2',JSON.stringify({size:$('access-size').value,contrast:v,images:$('access-images').checked}));}catch{}}
for(const id of ['access-size','access-contrast','access-images'])$(id).addEventListener('change',accessibility);
try{const saved=JSON.parse(localStorage.getItem('ta-accessibility-v2'));if(saved){if(['normal','large','xlarge'].includes(saved.size))$('access-size').value=saved.size;if(['normal','white','black'].includes(saved.contrast))$('access-contrast').value=saved.contrast;$('access-images').checked=!!saved.images;accessibility();}}catch{}
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!access.hidden)closeAccess();});

