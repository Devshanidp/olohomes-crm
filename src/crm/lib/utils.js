// helpers

const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
const addDays=(s,n)=>{const d=s?new Date(s+'T00:00'):new Date();d.setDate(d.getDate()+n);return ymd(d)};
const nowLocal=()=>{const d=new Date();return ymd(d)+'T'+pad(d.getHours())+':'+pad(d.getMinutes())};
const inHours=h=>{const d=new Date(Date.now()+h*36e5);return ymd(d)+'T'+pad(d.getHours())+':'+pad(d.getMinutes())};
const money=n=>'₹'+Math.round(+n||0).toLocaleString('en-IN');
const moneyK=n=>{n=+n||0;return n>=1e7?'₹'+(n/1e7).toFixed(1)+'Cr':n>=1e5?'₹'+(n/1e5).toFixed(1)+'L':n>=1e3?'₹'+(n/1e3).toFixed(0)+'K':'₹'+n}
const fdate=s=>{if(!s)return'—';const d=new Date(s.length>10?s:s+'T00:00');return d.toLocaleDateString('en-IN',{day:'numeric',month:'short'})+(s.length>10?', '+pad(d.getHours())+':'+pad(d.getMinutes()):'')};
const ago=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m<60?m+'m ago':m<1440?Math.round(m/60)+'h ago':Math.round(m/1440)+'d ago'};
const digits=s=>String(s||'').replace(/\D/g,'');
const initials=n=>String(n||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
const COLORS=['#3a6dd8','#17806d','#d6457f','#7657cf','#e07a2b','#0f8aa8','#b0482c'];
const colorFor=s=>{let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return COLORS[h%COLORS.length]};
const av=(n,id)=>`<span class="av" style="background:${colorFor(id||n)}">${esc(initials(n))}</span>`;
const IC={rupee:'<path d="M6 4h12M6 9h12M9 4c6 0 6 9 0 9H6l8 8"/>',home:'<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',kanban:'<rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="4" height="8" rx="1"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6M17 5a3.5 3.5 0 010 7M22 20c0-2.8-1.7-4.8-4-5.6"/>',check:'<path d="M4 12l5 5L20 6"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',box:'<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',cart:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l3 12h11l2-8H6"/>',img:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 16l-5-5-9 10"/>',chart:'<path d="M3 3v18h18M7 15v3M12 9v9M17 5v13"/>',trophy:'<path d="M7 4h10v6a5 5 0 01-10 0zM7 6H3c0 3 1 5 4 5M17 6h4c0 3-1 5-4 5M12 15v4M8 21h8"/>',bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',share:'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 11l7.6-4M8.2 13l7.6 4"/>',plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',phone:'<path d="M5 3h4l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z"/>',mic:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',bell:'<path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',back:'<path d="M15 18l-6-6 6-6"/>',edit:'<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',down:'<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',link:'<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',msg:'<path d="M4 4h16v12H8l-4 4z"/>',pin:'<path d="M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',moon:'<path d="M20 14A8 8 0 1110 4a7 7 0 0010 10z"/>',out:'<path d="M9 4H4v16h5M16 8l4 4-4 4M20 12H9"/>',play:'<path d="M7 4l13 8-13 8z"/>',tag:'<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.3"/>'};
const ico=n=>`<svg class="i" viewBox="0 0 24 24">${IC[n]||''}</svg>`;
// Brand logo: public/logo.png if present, otherwise public/logo.svg, otherwise the house icon.
const brandLogo=(style='')=>`<span class="logo has-img" style="${style}"><img src="/logo.png" alt="OLO HOMES" onerror="if(!this.dataset.f){this.dataset.f=1;this.src='/logo.svg'}else{this.parentNode.classList.remove('has-img');this.remove()}">${ico('home')}</span>`;
function toast(m,err){const t=document.createElement('div');t.className='toast'+(err?' err':'');t.textContent=m;$('#tt').appendChild(t);setTimeout(()=>t.remove(),3200)}
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Copied')}catch(e){const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Copied')}catch(_){toast('Select and copy the text manually','err')}ta.remove()}}
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};

export { $, esc, uid, pad, ymd, today, addDays, nowLocal, inHours, money, moneyK, fdate, ago, digits, initials, COLORS, colorFor, av, IC, ico, brandLogo, toast, copy, lsGet, lsSet };
