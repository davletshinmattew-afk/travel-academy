// Run from the project root: node tools/rebuild.mjs
// The committed HTML is deployable as-is, with no server-side runtime.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const {template,meta,areas}=JSON.parse(fs.readFileSync('tools/site.json','utf8'));
const catalog=JSON.parse(fs.readFileSync('catalog.json','utf8'));
const slugs=new Set();
for(const offer of catalog.offers){
 const entry=meta[offer.id];
 assert(entry&&/^[a-z0-9-]+$/.test(entry.slug)&&!slugs.has(entry.slug),offer.id);
 slugs.add(entry.slug);
 assert(['maria','julia'].includes(offer.manager));
 assert(areas[offer.country]);
 for(const img of [offer.image,...offer.gallery.map(x=>x.src)])assert(/^assets\/[a-zA-Z0-9._-]+$/.test(img)&&fs.existsSync(img),img);
}
for(const [country,[slug]] of Object.entries(areas))assert(/^[a-z0-9-]+$/.test(slug)&&catalog.offers.some(x=>x.country===country));
function build(tmpl,catalog,meta,areas){
const out={},base='https://travel-academy.online',offers=catalog.offers
const e=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const info=o=>meta[o.id],path=o=>'/tours/'+info(o).slug+'/',area=c=>'/destinations/'+areas[c][0]+'/',desc=o=>info(o).summary||o.summary,loc=o=>[o.country,o.region].filter(Boolean).join(' · ')
const agent=m=>m==='julia'?['Юлии','Julya_supernova','+79268867041','Юлией']:['Марии','marymoshkova','+79211260064','Марией']
const actions=m=>{const [name,tel,phone]=agent(m);return `<div class="instant"><a class="btn-hero btn-fill" data-telegram href="https://t.me/${tel}" target="_blank" rel="noopener noreferrer">Написать ${name} ↗</a><a class="btn-hero btn-outline" data-call href="tel:${phone}">Позвонить</a></div>`}
function card(o){return `<article class="tour-card"><a class="card-link" href="${path(o)}" aria-label="Подробнее о поездке — ${e(o.name)}"><div class="tour-img"><img src="/${e(o.image)}" alt="${e(o.imageAlt||o.name)}" width="600" height="350" loading="lazy"><span class="image-label">${e(loc(o))}</span></div><div class="tour-body"><p class="tour-tag">${e(o.kind)}</p><h3 class="tour-name">${e(o.name)}</h3><p class="tour-desc">${e(desc(o))}</p><div class="tour-footer"><span>Расчёт на ваши даты</span><span class="tour-btn">Подробнее ↗</span></div></div></a></article>`}
const grid=list=>`<div class="tours-grid" id="tours-grid">${list.map(card).join('\n')}</div>`
const filters=c=>`<div class="places" aria-label="Выбор направления"><a href="/#tours"${c?'':' aria-current="page"'}>Все (${offers.length})</a>${Object.keys(areas).map(k=>`<a href="${area(k)}"${k===c?' aria-current="page"':''}>${e(k)} (${offers.filter(o=>o.country===k).length})</a>`).join('')}</div>`
const photoBlock=o=>{
const pics=[{src:o.image,alt:o.imageAlt},...o.gallery]
return `<div class="trip-gallery" aria-label="Фотографии отеля или маршрута"><div class="gallery-stage"><img id="gallery-main" src="/${e(o.image)}" alt="${e(o.imageAlt||o.name)}" width="1100" height="750" fetchpriority="high"><button class="gallery-arrow gallery-prev" data-step="-1" aria-label="Предыдущее фото" hidden>‹</button><button class="gallery-arrow gallery-next" data-step="1" aria-label="Следующее фото" hidden>›</button><span class="gallery-count" aria-live="polite">1 / ${pics.length}</span></div><div class="gallery-thumbs">${pics.map((p,i)=>`<a class="gallery-thumb" href="/${e(p.src)}" aria-label="Фото ${i+1} из ${pics.length}" aria-current="${!i}"><img src="/${e(p.src)}" alt="${e(p.alt||o.name)}" width="120" height="84"></a>`).join('')}</div></div>`}
function archive(o){
 const variants=o.variants.filter(v=>v.amount&&['person','twoAdults'].includes(v.priceBasis))
 const source=/^https:\/\/t\.me\/travellacademy\/\d+$/.test(o.sourceUrl)?`<a href="${e(o.sourceUrl)}" target="_blank" rel="noopener noreferrer">Публикация от ${e(o.publishedAt)} ↗</a>`:''
 const notes=[o.included?.length?'В примере учтены — '+o.included.join(', '):'',o.excluded?.length?'Отдельно — '+o.excluded.join(', '):'',o.room&&!/уточня|подбир|категория|вариант|не указ/i.test(o.room)?'Размещение — '+o.room:'',o.meal&&!/акции|не указано|вариант|зависит/.test(o.meal)?'Питание — '+o.meal:''].filter(Boolean).map(v=>'<p>'+e(v)+'</p>').join('')
 if(!variants.length)return notes?`<details class="archive-publication" data-nosnippet><summary>Пример комплектации из архива</summary><p>Прошлые условия. Актуальный состав поездки согласуем отдельно.</p>${notes}${source}</details>`:`<p class="fine-print">${source}</p>`
 return `<details class="archive-publication" data-nosnippet><summary>Примеры расчётов из архива</summary><p>Цены на момент публикации. Даты и наличие мест на сегодня не подтверждены. Выберите пример, если хотите запросить похожую поездку.</p>${notes}${variants.map(v=>`<label class="sample"><input type="radio" name="sample" value="${e(v.id)}"><span>${e(v.period.split(' · ')[0])} · ${e(v.duration.replace(' по посту','').replace(' по публикации',''))}<br><b>${v.priceKind==='from'?'от ':''}${Number(v.amount).toLocaleString('ru-RU')} ₽ ${v.priceBasis==='person'?'за человека':'за двоих'}</b></span></label>`).join('')}<label class="sample"><input type="radio" name="sample" value="" checked>Без привязки к примеру</label>${source}</details>`
}
const contact=`<section id="request"`;const prefix=tmpl.split('<main id="main-content">')[0]+'<main id="main-content">',tail=tmpl.slice(tmpl.indexOf('</main>')),request=tmpl.slice(tmpl.indexOf(contact),tmpl.indexOf('<section id="faq"'))
const inner=(content)=> (prefix+content+request+tail).replaceAll('href="#contacts"','href="/#contacts"').replaceAll('href="#destinations"','href="/#destinations"').replaceAll('href="#about"','href="/#about"').replaceAll('href="#tours"','href="/#tours"')
function save(url,title,description,html,o=null,c=''){
 const m=o?.manager||(['Вьетнам','Катар'].includes(c)?'julia':'maria')
 const tokens={TITLE:e(title+' | Travel Academy'),DESC:e(description),URL:base+url,IMG:base+'/'+(o?.image||offers.find(x=>x.country===c)?.image||offers.find(x=>x.country==='Мальдивы').image),CONTACT:`Свяжитесь с <span data-who>${agent(m)[3]}</span> напрямую или подготовьте подробное сообщение для Telegram.</p>${actions(m)}<p class="form-hint">Менеджер получит текст, когда вы отправите его в чате. Если у вас нет Telegram, позвоните нам.`}
 out[url.slice(1)+'index.html']=html.replace(/{{(\w+)}}/g,(_,k)=>tokens[k]).replace('id="trip-request"',`id="trip-request" data-id="${e(o?.id)}" data-name="${e(o?.name)}"`).replace('name="destination"',`name="destination" value="${e(o?.name||c)}"`).replace(`value="${m}"`,`value="${m}" selected`).replaceAll('href="/booking.html"','href="/booking"')
}
save('/','Подбор туров на Мальдивы, в Турцию и другие страны','Индивидуальные и семейные туры. Сравните отели, выберите направление и запросите расчёт с перелётом, питанием и трансфером.',tmpl.replace('{{CATALOG}}',`<p class="catalog-intro">Выберите отель или маршрут. Менеджер проверит наличие мест и стоимость на ваши даты.</p>${filters('')}${grid(offers)}`).replace(/href="#tours" data-country="([^"]+)"/g,(_,c)=>`href="${area(c)}"`))
for(const [c,[slug,title,intro]] of Object.entries(areas)){
const list=offers.filter(o=>o.country===c)
save(area(c),title,intro,inner(`<section class="country" id="tours"><a class="backlink" href="/#tours">← Все направления</a><h1 class="sec-title">${e(title)}</h1><p class="catalog-intro">${e(intro)}</p>${filters(c)}${grid(list)}</section>`),null,c)
}
for(const o of offers){
const c=o.country, others=offers.filter(x=>x.country===c&&x.id!==o.id).slice(0,3)
const content=`<section class="trip-page"><a class="backlink" href="${area(c)}">← ${e(areas[c][1])}</a><div class="trip-cols">${photoBlock(o)}<div class="trip-copy"><p class="sec-label">${e(loc(o))} · ${e(o.kind)}</p><h1 class="sec-title">${e(o.name)}</h1><p>${e(desc(o))}</p><p>${e(info(o).tip)}</p><h2>Стоимость на ваши даты</h2><p>Менеджер проверит наличие мест, уточнит состав поездки и рассчитает итоговую стоимость с учётом доплат.</p>${actions(o.manager)}<a class="prepare-link" href="#request">Указать даты и пожелания ↓</a><button class="text-button share" hidden>Скопировать ссылку</button><span role="status" id="shared"></span>${archive(o)}<a class="fine-print" href="/booking">Условия бронирования и оплаты</a></div></div></section>`
save(path(o),o.name+' — '+loc(o),desc(o)+' Запросите расчёт поездки в Travel Academy.',inner(content).replace('</main>',(others.length?`<section><h2 class="sec-title">Ещё по направлению «${e(c)}»</h2>${grid(others)}</section>`:'')+'</main>'),o,c)
}
out['sitemap.xml']='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+Object.keys(out).map(k=>'  <url><loc>'+base+'/'+k.replace(/index\.html$/,'')+'</loc></url>').join('\n')+'\n</urlset>\n'
out['robots.txt']='User-agent: *\nAllow: /\nSitemap: '+base+'/sitemap.xml\n'
return out
}
const files=build(template,catalog,meta,areas);
assert.equal(Object.keys(files).length,catalog.offers.length+Object.keys(areas).length+3);
for(const [name,content] of Object.entries(files)){
 assert(!content.includes('{{'),name);
 fs.mkdirSync(path.dirname(name),{recursive:true});
 fs.writeFileSync(name,content);
}
console.log('Updated',Object.keys(files).length,'files');