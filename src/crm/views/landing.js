// Public landing page for Olo Homes (what visitors see before staff log in).
// Effects come from Jazzy's "Website effects library": dot grid hero, typewriter headline, eye-follow button,
// liquid glass category carousel, motion gallery, depth carousel and ambient background.
// The enquiry form at the bottom saves a lead through the same crm-enquiry flow as #enquiry.
import { CATS } from '../lib/constants.js';
import { company } from '../lib/session.js';
import { esc } from '../lib/utils.js';

const PHONE='+91 81389 40405',WA='918138940405',IG='olo_homes';
// From linktr.ee/hello.olohomes
const SOCIAL=[['Instagram','https://www.instagram.com/olo_homes/'],['Facebook','https://www.facebook.com/olohomes'],['YouTube','https://youtube.com/@olohomes'],
  ['Threads','https://www.threads.com/@olo_homes'],['WhatsApp channel','https://whatsapp.com/channel/0029VbDjVQZ4NVijMcwQCf44']];
const REVIEW='https://g.page/r/CfuFP_4wG0F5EAE/review';
const ADDR='Kakkanchery Road, Kodikuthiparamb, Pallikal, Malappuram 673637';
const MAP='https://www.google.com/maps/place/?q=place_id:ChIJg77FZ3NPpjsR-4U__jAbQXk';
const WA_LINK='https://wa.me/'+WA+'?text='+encodeURIComponent('Hello Olo Homes, I would like to know more about your bedroom furniture.');

const COLLECTIONS=[['Bedroom sets','Cot, wardrobe and dressing unit that match','#b8963e'],['Cots','King, queen and single, made to your size','#8a6a52'],
  ['Mattresses','Firm, medium and soft, for every sleeper','#7fa38a'],['Dressing units','Mirror units with storage','#c9a27e'],['Wardrobes','2, 3 and 4 door, with loft options','#5f7d6e']];
const STEPS=[['1','Visit or WhatsApp','See the showroom or send us your room size'],['2','Choose','Pick the design, wood finish and size'],
  ['3','Confirm','Get a clear quote and confirm the order'],['4','Made & checked','Built and quality-checked before it leaves'],
  ['5','Delivered','Delivered and fitted at your home'],['6','After care','Call us any time after the sale']];
// Product photos: put files in public/photos/ with these names (JPG, about 1200px wide).
// A missing photo falls back to the wood-tone colour, so the page never shows a broken image.
const PHOTO=slug=>`/photos/${slug}.jpg`;
const bg=(slug,grad)=>`background-image:url('${PHOTO(slug)}'),${grad};background-size:cover;background-position:center`;
const slug=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
// Offer banner: edit the text here when the offer changes (set OFFER to null to hide the section).
const OFFER={tag:'Wedding season',title:'Setting up a new home this season?',
  text:'Book your bedroom set early so it is ready before the big day. Ask us about this season\'s offers on WhatsApp.',
  wa:'Hello Olo Homes, I would like to know about the wedding season offers.'};
// Customer reviews: copy real reviews from Google here, e.g. {name:'Customer name',text:'What they wrote',stars:5}.
// Only real reviews go here. While the list is empty the section links to Google reviews instead.
const REVIEWS=[];
const TILES=['#c9a27e','#7fa38a','#d7c2a4','#8a6a52','#b8963e','#e0b07a','#5f7d6e','#a3864f'];
const TILE_NAMES=['Bedroom set','Queen cot','Mattress','Dressing unit','Wardrobe','King cot','Side table','Loft wardrobe'];

const eyeBtn=(label,href)=>`<a class="ol-eyebtn" href="${href}">${label}<span class="ol-eyes"><span class="ol-eye"><i></i></span><span class="ol-eye"><i></i></span></span></a>`;
const tileRow=r=>`<div class="ol-row${r?' r':''}">${[...TILES,...TILES].map((c,i)=>{const n=TILE_NAMES[(i+r*3)%8];return `<div style="${bg(slug(n),`linear-gradient(140deg,${c},${TILES[(i+3)%8]})`)}"><span>${n}</span></div>`}).join('')}</div>`;

function landingView(done){
  const co=esc(company());
  return `<div class="ol-land">
  <header class="ol-nav"><a class="ol-brand" href="#"><img src="/logo.png" alt="Olo Homes logo"><b>${co}</b></a>
   <nav><a href="#ol-collections" data-scroll>Collections</a><a href="#ol-offer" data-scroll>Offers</a><a href="#ol-reviews" data-scroll>Reviews</a><a href="#ol-visit" data-scroll>Visit</a></nav>
   <a class="ol-staff" href="#login">Staff login</a></header>

  <section class="ol-hero"><canvas class="ol-dots" aria-hidden="true"></canvas>
   <div class="ol-hero-in">
    <p class="ol-kicker">The art of comfort · Pallikal</p>
    <h1>Bedrooms made for<br><span class="ol-tw" aria-live="polite"></span><span class="ol-caret" aria-hidden="true"></span></h1>
    <p class="ol-lead">Bedroom sets, cots, mattresses and dressing units. Come and see them, choose your size and finish, and we deliver and fit them at home.</p>
    <div class="ol-cta">${eyeBtn('Book a showroom visit','#ol-enquire')}<a class="ol-btn ghost" href="${WA_LINK}" target="_blank" rel="noopener">WhatsApp us</a></div>
    <ul class="ol-facts"><li>Showroom in Pallikal</li><li>Made to your size</li><li>Delivery and fitting</li></ul>
   </div><div class="ol-fan" title="Tap to see the next one"></div></section>

  <section class="ol-sec ol-collections" id="ol-collections"><div class="ol-sec-head"><h2>Collections</h2><p>Swipe to see what we make.</p></div>
   <div class="ol-liq-bg"><div class="ol-liq">${COLLECTIONS.map(([n,d,c])=>`<a class="ol-glass" href="#ol-enquire" data-interest="${esc(n)}" style="--c:${c}"><span class="ph" style="${bg(slug(n),`linear-gradient(150deg,${c},#2c3516)`)}"></span><b>${n}</b><small>${d}</small><span>Ask about this →</span></a>`).join('')}</div></div></section>

  ${OFFER?`<section class="ol-sec ol-offer-wrap" id="ol-offer"><div class="ol-offer"><span class="ol-tag">${OFFER.tag}</span><h2>${OFFER.title}</h2><p>${OFFER.text}</p>
   <div class="ol-cta"><a class="ol-btn" href="https://wa.me/${WA}?text=${encodeURIComponent(OFFER.wa)}" target="_blank" rel="noopener">Ask about the offer</a><a class="ol-btn ghost" href="#ol-enquire">Book a showroom visit</a></div></div></section>`:''}

  <section class="ol-gallery" aria-hidden="true"><div class="ol-mq">${tileRow(0)+tileRow(1)+tileRow(0)}</div></section>

  <section class="ol-sec ol-how" id="ol-how"><div class="ol-sec-head"><h2>How we work</h2><p>Six simple steps from your first message to a finished bedroom.</p></div>
   <div class="ol-dep"><div class="ol-ring">${STEPS.map(([n,t,d],i)=>`<div style="transform:rotateY(${i*60}deg) translateZ(var(--rz))"><em>${n}</em><b>${t}</b><small>${d}</small></div>`).join('')}</div></div>
   <div class="ol-navs"><button type="button" data-ring="1" aria-label="Previous step">‹</button><button type="button" data-ring="-1" aria-label="Next step">›</button></div></section>

  <section class="ol-sec ol-reviews" id="ol-reviews"><div class="ol-sec-head"><h2>What our customers say</h2><p>Real reviews from Olo Homes customers on Google.</p></div>
   <div class="ol-rev-grid">${REVIEWS.length?REVIEWS.map(r=>`<figure class="ol-rev"><div class="st">${'★'.repeat(r.stars||5)}</div><blockquote>${esc(r.text)}</blockquote><figcaption>${esc(r.name)}</figcaption></figure>`).join(''):
    `<a class="ol-rev cta" href="${MAP}" target="_blank" rel="noopener"><div class="st">★★★★★</div><b>Read our Google reviews</b><span>See what customers say about Olo Homes on Google Maps →</span></a>`}
    <a class="ol-rev cta alt" href="${REVIEW}" target="_blank" rel="noopener"><div class="st">✍</div><b>Bought from us?</b><span>Leave a review on Google. It helps other families find us →</span></a></div></section>

  <section class="ol-sec ol-enq" id="ol-enquire"><span class="ol-orb a"></span><span class="ol-orb b"></span><span class="ol-orb c"></span>
   <div class="ol-enq-in"><div class="ol-enq-copy" id="ol-visit"><h2>Visit the showroom</h2><p>${ADDR}</p>
     <p><a href="tel:${PHONE.replace(/\s/g,'')}">${PHONE}</a> · <a href="https://instagram.com/${IG}" target="_blank" rel="noopener">@${IG}</a></p>
     <div class="ol-cta"><a class="ol-btn" href="${MAP}" target="_blank" rel="noopener">Open in Google Maps</a><a class="ol-btn ghost" href="${WA_LINK}" target="_blank" rel="noopener">WhatsApp</a></div>
     <div class="ol-social">${SOCIAL.map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</div></div>
    <div class="ol-card">${done?`<h3>Thank you!</h3><p>We received your enquiry. Our team will call you shortly.</p><a class="ol-btn" href="#" data-act="enqAgain">Send another enquiry</a>`:
     `<h3>Send an enquiry</h3><p>Tell us what you need and our team will call you back.</p>
     <form id="enqf"><label>Your name<input name="name" required autocomplete="name"></label>
      <label>Mobile / WhatsApp<input name="phone" type="tel" inputmode="numeric" required autocomplete="tel" placeholder="10-digit mobile"></label>
      <div class="ol-two"><label>Looking for<select name="interest"><option value="">Select</option>${CATS.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label>
      <label>City / area<input name="city"></label></div>
      <label>Budget (₹, optional)<input name="budget" type="number" inputmode="numeric"></label>
      <label>Message<textarea name="msg" rows="2" placeholder="Room size, when you need it"></textarea></label>
      <p id="enqerr" class="ol-err"></p><button class="ol-btn wide" type="submit">Send enquiry</button></form>`}</div></div></section>

  <footer class="ol-foot"><div><b>${co}</b><span>${ADDR}</span></div><div><a href="tel:${PHONE.replace(/\s/g,'')}">${PHONE}</a>${SOCIAL.slice(0,3).map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}<a href="${REVIEW}" target="_blank" rel="noopener">Review us</a><a href="#login">Staff login</a></div></footer>
  </div>`}

// Animations stop by themselves once the landing page is no longer on screen.
function initLanding(root){
  if(!root)return;
  const alive=()=>document.body.contains(root);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P={x:-999,y:-999};
  const onMove=e=>{P.x=e.clientX;P.y=e.clientY};addEventListener('pointermove',onMove,{passive:true});

  // dot grid hero
  const cv=root.querySelector('.ol-dots'),cx=cv.getContext('2d');
  const size=()=>{cv.width=cv.clientWidth*devicePixelRatio;cv.height=cv.clientHeight*devicePixelRatio};size();
  const ro=new ResizeObserver(size);ro.observe(cv);
  (function draw(){if(!alive()){ro.disconnect();removeEventListener('pointermove',onMove);return}
    const r=cv.getBoundingClientRect(),d=devicePixelRatio,g=24*d,mx=(P.x-r.left)*d,my=(P.y-r.top)*d;cx.clearRect(0,0,cv.width,cv.height);
    for(let x=g/2;x<cv.width;x+=g)for(let y=g/2;y<cv.height;y+=g){const k=Math.max(0,1-Math.hypot(x-mx,y-my)/(150*d));
      cx.fillStyle=k>0?`rgba(184,150,62,${.3+k*.7})`:'rgba(92,107,31,.16)';cx.beginPath();cx.arc(x,y,(1.3+k*3.2)*d,0,7);cx.fill()}
    requestAnimationFrame(draw)})();

  // typewriter
  const tw=root.querySelector('.ol-tw'),words=['restful nights.','new beginnings.','wedding season.','the whole family.'];
  if(reduce)tw.textContent=words[0];else{let wi=0,ci=0,del=false;
    (function type(){if(!alive())return;const w=words[wi];tw.textContent=w.slice(0,ci);
      if(!del&&ci<w.length){ci++;setTimeout(type,85)}else if(!del){del=true;setTimeout(type,1500)}else if(ci>0){ci--;setTimeout(type,40)}else{del=false;wi=(wi+1)%words.length;setTimeout(type,300)}})()}

  // eyes that follow the pointer
  const pupils=[...root.querySelectorAll('.ol-eye i')];
  (function look(){if(!alive())return;pupils.forEach(p=>{const r=p.parentNode.getBoundingClientRect();if(P.x<-900)return;
    const a=Math.atan2(P.y-r.top-r.height/2,P.x-r.left-r.width/2);p.style.transform=`translate(${Math.cos(a)*4.5}px,${Math.sin(a)*4.5}px)`});requestAnimationFrame(look)})();

  // fan cards in the hero (desktop): tap to deal the next one
  const fan=root.querySelector('.ol-fan');let off=0;
  const lay=()=>{fan.innerHTML=COLLECTIONS.map((_,i)=>{const [n,d,c]=COLLECTIONS[(i+off)%COLLECTIONS.length],k=i-2;
    return `<div style="${bg(slug(n),`linear-gradient(160deg,${c},#1f2412)`)};transform:rotate(${k*11}deg) translateY(${Math.abs(k)*10}px);z-index:${5-Math.abs(k)}"><b>${n}</b><small>${d}</small></div>`}).join('')};
  lay();fan.onclick=()=>{off=(off+1)%COLLECTIONS.length;lay()};
  if(!reduce){const ft=setInterval(()=>{if(!alive())return clearInterval(ft);if(!fan.matches(':hover')){off=(off+1)%COLLECTIONS.length;lay()}},3000)}

  // depth carousel
  const ring=root.querySelector('.ol-ring');let ang=0;
  const turn=dir=>{ang+=dir*60;ring.style.transform=`translateZ(calc(var(--rz) * -1)) rotateY(${ang}deg)`};turn(0);
  root.querySelectorAll('[data-ring]').forEach(b=>b.onclick=()=>turn(+b.dataset.ring));
  if(!reduce){const t=setInterval(()=>{if(!alive())return clearInterval(t);if(!root.matches(':hover'))turn(-1)},4200)}

  // smooth scroll for in-page links (the CRM uses the URL hash for routing, so don't change it)
  root.addEventListener('click',e=>{const a=e.target.closest('a[href^="#ol-"]');if(!a)return;e.preventDefault();
    const sel=root.querySelector('select[name=interest]');if(a.dataset.interest&&sel){const o=[...sel.options].find(o=>o.text.toLowerCase()===a.dataset.interest.toLowerCase());if(o)sel.value=o.value}
    root.querySelector(a.getAttribute('href')).scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})});
}

export { landingView, initLanding };
