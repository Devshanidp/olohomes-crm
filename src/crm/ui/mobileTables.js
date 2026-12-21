// Phones: tables inside .tblw are shown as stacked cards (see "Phone fit" in crm.css).
// Each cell gets data-label from its column heading so the card can show "Status  Confirmed" etc.
// Runs after every screen or popup change, so the view code stays as it is.
function labelTables(root){
  (root||document).querySelectorAll('.tblw table').forEach(t=>{
    const heads=[...t.querySelectorAll('thead th')].map(th=>th.textContent.trim());
    if(!heads.length)return;
    t.querySelectorAll('tbody tr').forEach(tr=>{let c=0;
      [...tr.children].forEach(td=>{const span=+td.getAttribute('colspan')||1;
        if(!td.hasAttribute('data-label'))td.setAttribute('data-label',span>1?'':(heads[c]||''));c+=span})})})}
let q=0;
function watchTables(){
  labelTables();
  new MutationObserver(()=>{cancelAnimationFrame(q);q=requestAnimationFrame(()=>labelTables())}).observe(document.body,{childList:true,subtree:true});
}
export { labelTables, watchTables };
