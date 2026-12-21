// Type-to-search for long dropdowns (customer / lead pickers). Mark a <select> with data-search and a
// search box appears above it: typing narrows the list by name or phone. One match is picked straight
// away. Works on iPhone too, because the options are rebuilt rather than hidden.
const norm=s=>String(s||'').toLowerCase().replace(/\s+/g,' ');
function enhance(sel){
  if(sel.dataset.searchOn)return;sel.dataset.searchOn='1';
  const all=[...sel.options].map(o=>({v:o.value,t:o.textContent}));
  const box=document.createElement('input');box.type='search';box.className='sel-search';
  box.placeholder=sel.dataset.search||'Search name or phone';box.setAttribute('aria-label',box.placeholder);box.autocomplete='off';
  sel.parentNode.insertBefore(box,sel);
  box.addEventListener('input',e=>{e.stopPropagation();
    const q=norm(box.value),qd=q.replace(/\D/g,''),cur=sel.value;
    const hit=o=>!o.v||!q||norm(o.t).includes(q)||(qd.length>=3&&o.t.replace(/\D/g,'').includes(qd));
    const list=all.filter(o=>hit(o)||o.v===cur);
    sel.innerHTML='';list.forEach(o=>{const op=document.createElement('option');op.value=o.v;op.textContent=o.t;sel.appendChild(op)});
    const real=all.filter(o=>o.v&&hit(o));
    if(q&&real.length===1&&sel.value!==real[0].v){sel.value=real[0].v;sel.dispatchEvent(new Event('change',{bubbles:true}))}
    else sel.value=list.some(o=>o.v===cur)?cur:'';
  });
}
let q=0;
function watchSelects(){
  const run=()=>document.querySelectorAll('select[data-search]').forEach(enhance);run();
  new MutationObserver(()=>{cancelAnimationFrame(q);q=requestAnimationFrame(run)}).observe(document.body,{childList:true,subtree:true});
}
export { watchSelects };
