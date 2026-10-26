// catalog
import { live, topbar } from '../app/render.js';
import { prodImg, prodImgs } from '../lib/art.js';
import { logAct, onNewLead } from '../lib/automationRules.js';
import { CATS } from '../lib/constants.js';
import { ST, canEdit, company } from '../lib/session.js';
import { D, by, put } from '../lib/store.js';
import { digits, esc, ico, money, toast, uid } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { closeM, fld, fv, inp, modal, opts } from '../ui/modal.js';

const shareText=p=>`*${p.name}* – ${company()}\n${p.category}${p.material?' · '+p.material:''}${p.dims?'\nSize: '+p.dims:''}\nPrice: ${money(p.price)}${p.mrp>p.price?' (MRP '+money(p.mrp)+')':''}\nCustomisation available. Message us to book a showroom visit.`;
VIEWS.catalog=()=>{
  let ps=D.products.slice().sort((a,b)=>(a.name||'').localeCompare(b.name||''));
  if(ST.cat)ps=ps.filter(p=>p.category===ST.cat);
  if(ST.q)ps=ps.filter(p=>(p.name+p.material+p.category+(p.colors||'')).toLowerCase().includes(ST.q.toLowerCase()));
  const sf=ST.store;
  return topbar(sf?'Online store preview':'Product catalog',sf?'This is how customers see your range':ps.length+' products',
   `<button class="btn ${sf?'dark':''}" data-act="toggleStore">${ico('share')}${sf?'Back to team view':'Customer view'}</button><button class="btn" data-act="shareCatalog">${ico('link')}Share list</button>${canEdit('catalog')?`<button class="btn pri" data-act="newProduct">${ico('plus')}Product</button>`:''}`)+
  `<div class="row" style="margin-bottom:12px">${live('q','Search sofas, teak, grey…')}</div>
  <div class="tabs" style="margin-bottom:14px"><button class="tab ${!ST.cat?'on':''}" data-act="cat" data-v="">All</button>${CATS.map(c=>`<button class="tab ${ST.cat===c?'on':''}" data-act="cat" data-v="${c}">${c}</button>`).join('')}</div>
  ${ps.length?`<div class="pgrid">${ps.map(p=>`<div class="prod" data-act="product" data-id="${p.id}"><img src="${prodImg(p)}" alt="${esc(p.name)}" loading="lazy"><div><b>${esc(p.name)}</b><small style="color:var(--muted)">${esc(p.category)}${p.material?' · '+esc(p.material):''}</small><span class="pr">${money(p.price)}${p.mrp>p.price?` <s style="font:500 12px var(--fb);color:var(--muted)">${money(p.mrp)}</s>`:''}</span>${sf?`<span class="pill teal" style="align-self:flex-start">Customisable</span>`:`<span class="pill ${p.stock>3?'teal':p.stock>0?'amber':'red'}" style="align-self:flex-start">${p.stock>0?p.stock+' in stock':'Made to order'}</span>`}</div></div>`).join('')}</div>`:`<div class="card empty"><b>No products here yet</b>${canEdit('catalog')?'Add a product with photos, price and sizes.':'Ask your manager to add products.'}</div>`}`};
function openProduct(id){
  const p=by('products',id);if(!p)return;const imgs=prodImgs(p);
  modal(`<h2>${esc(p.name)}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="grid g2" style="align-items:start"><div><img class="hero-img" id="heroimg" src="${imgs[0]}" alt="${esc(p.name)}"><div class="thumbs">${imgs.map((s,i)=>`<img src="${s}" class="${i?'':'on'}" data-act="thumb" alt="Photo ${i+1}">`).join('')}</div></div>
  <div><div style="font:800 28px var(--fd)">${money(p.price)} ${p.mrp>p.price?`<s style="font:500 14px var(--fb);color:var(--muted)">${money(p.mrp)}</s>`:''}</div>
  <p style="color:var(--muted)">${esc(p.desc||'')}</p>
  <table><tbody>${[['Category',p.category],['Material',p.material],['Size',p.dims],['Finishes / colours',p.colors],['Availability',p.stock>0?p.stock+' in stock':'Made to order'],['Delivery',p.lead||'2–3 weeks']].map(r=>r[1]?`<tr><td style="color:var(--muted);width:42%">${r[0]}</td><td><b>${esc(r[1])}</b></td></tr>`:'').join('')}</tbody></table>
  <div class="row" style="margin-top:12px">${ST.store?`<button class="btn pri" data-act="enquire" data-id="${id}">Enquire about this</button>`:`<a class="btn wa" href="https://wa.me/?text=${encodeURIComponent(shareText(p))}" target="_blank" rel="noopener">${ico('msg')}Share on WhatsApp</a><button class="btn" data-act="copyText" data-id="${id}">${ico('link')}Copy details</button>`}
  ${canEdit('catalog')&&!ST.store?`<button class="btn" data-act="editProduct" data-id="${id}">${ico('edit')}Edit</button><button class="btn red" data-act="delProduct" data-id="${id}">${ico('trash')}</button>`:''}</div></div></div>`,true)}
function openProductForm(id){
  const p=id?by('products',id):{id:uid(),category:CATS[0],stock:0};const imgs=D.photos.filter(x=>x.ref==='p'+p.id);
  modal(`<h2>${id?'Edit product':'New product'}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="row">${fld('Product name',inp('name',p.name,'text','L-shape sofa, 6 seater','required'))}${fld('Category',`<select name="category">${opts(CATS,p.category)}</select>`)}</div>
  <div class="row">${fld('Selling price (₹)',inp('price',p.price,'number'))}${fld('MRP (₹)',inp('mrp',p.mrp,'number'))}${fld('Stock',inp('stock',p.stock,'number'))}</div>
  <div class="row">${fld('Material',inp('material',p.material,'text','Sheesham wood, fabric'))}${fld('Size',inp('dims',p.dims,'text','210 × 90 × 85 cm'))}</div>
  <div class="row">${fld('Finishes / colours',inp('colors',p.colors,'text','Walnut, Grey, Beige'))}${fld('Delivery time',inp('lead',p.lead,'text','2–3 weeks'))}</div>
  ${fld('Description',`<textarea name="desc" rows="3">${esc(p.desc||'')}</textarea>`)}
  ${fld('Photos (add several)',`<input type="file" id="pfiles" accept="image/*" multiple>`)}
  ${imgs.length?`<div class="ph" style="margin-bottom:10px">${imgs.map(x=>`<div style="position:relative"><img src="${x.data}" alt=""><button class="btn sm red" style="position:absolute;top:4px;right:4px" data-act="delPhoto" data-id="${x.id}" data-back="p${p.id}">${ico('x')}</button></div>`).join('')}</div>`:''}
  <div class="row"><button class="btn pri" data-act="saveProduct" data-pid="${p.id}" data-new="${id?'':'1'}">Save product</button><button class="btn" data-act="closeM">Cancel</button></div>`)}
function openEnquire(id){
  const p=by('products',id);
  modal(`<h2>Enquire<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2><p style="color:var(--muted)">${esc(p.name)} · ${money(p.price)}</p>
  ${fld('Your name',inp('name','','text','','required'))}${fld('Mobile / WhatsApp',inp('phone','','tel','','inputmode="numeric"'))}${fld('Message',`<textarea name="msg" rows="2" placeholder="Size, colour, delivery city"></textarea>`)}
  <button class="btn pri" data-act="sendEnquiry" data-id="${id}">Send enquiry</button> <small style="color:var(--muted)">Creates a Website lead and assigns it automatically.</small>`)}
async function sendEnquiry(id){
  const p=by('products',id),v=fv();if(!v.name.trim()||digits(v.phone).length<10){toast('Add your name and a 10-digit mobile number','err');return}
  const reps=D.team.filter(t=>t.active!==false&&t.role!=='admin');const pool=reps.length?reps:D.team;
  const load=t=>D.leads.filter(l=>l.owner===t.id&&!['Won','Lost'].includes(l.stage)).length;
  const owner=pool.slice().sort((a,b)=>load(a)-load(b))[0];
  const l={name:v.name.trim(),phone:digits(v.phone).slice(-10),source:'Website',interest:p.category,budget:p.price,stage:'New',owner:owner&&owner.id,created:Date.now(),log:[]};
  logAct(l,'Enquiry from online store: '+p.name,'create');l.id=uid();
  if(v.msg.trim())await put('notes',{lead:l.id,kind:'followup',text:v.msg.trim(),t:Date.now(),by:ST.me});
  await put('leads',l);await onNewLead(l);closeM();toast('Enquiry sent. Lead assigned to '+(owner?owner.name:'the team'))}

export { shareText, openProduct, openProductForm, openEnquire, sendEnquiry };
