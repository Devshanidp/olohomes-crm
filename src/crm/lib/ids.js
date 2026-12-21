// ID codes: OH + financial year (April–March), e.g. OH26-27 for Apr 2026 – Mar 2027.
// New orders: OH26-27-001. Supplier orders: OH26-27-PO001. Billing: OH26-27-INV001, -QT, -EST, -RC, -WO, -DC.
// Only new records get these codes; existing records keep the numbers they already have.
const fyCode=(date)=>{const d=date?new Date(String(date).slice(0,10)+'T12:00:00'):new Date();const y=d.getFullYear()%100,s=d.getMonth()>=3?y:y-1;
  const p=n=>String((n+100)%100).padStart(2,'0');return 'OH'+p(s)+'-'+p(s+1)};
const pad3=n=>String(n).padStart(3,'0');
// Next number in a series such as "OH26-27-" or "OH26-27-PO", from the codes already used.
const nextCode=(base,used)=>{const re=new RegExp('^'+base.replace(/[-]/g,'\\-')+'(\\d+)$');
  const max=used.reduce((m,c)=>{const x=re.exec(String(c||''));return x?Math.max(m,+x[1]):m},0);return base+pad3(max+1)};
export { fyCode, pad3, nextCode };
