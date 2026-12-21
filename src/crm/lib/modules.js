// Modules the owner can switch on or off (Admin panel → Modules). Switched-off modules disappear from the menu
// for everyone; their data stays and comes back when switched on again.
import { by } from './store.js';

const MODULES=[
  ['hrm','HR & attendance','Check in / check out, monthly register, leave requests',['hrm']],
  ['sites','Site visits','Site measurement, status, updates, photos and room sketches',['sites']],
  ['suppliers','Suppliers','Supplier orders, accounts, payments with screenshots',['suppliers']],
  ['billing','Billing','Estimates, quotations, GST invoices, receipts, work orders, delivery challans',['billing']],
  ['accounts','Accounts & Finance','Quotations, estimates, billing, purchases',['accounts']],
  ['catalog','Catalog','Products and enquiry sharing',['catalog']],
  ['albums','Photo albums','Project photos',['albums']],
  ['scoreboard','Scoreboard & goals','Leaderboard and goal roadmap',['scoreboard']],
  ['reports','Reports','Business figures',['reports']],
  ['channels','Social channels','Instagram, Facebook, WhatsApp links',['channels']],
];
const modOn=id=>(((by('settings','main')||{}).modules)||{})[id]!==false;
const viewOn=v=>{const m=MODULES.find(x=>x[3].includes(v));return !m||modOn(m[0])};

export { MODULES, modOn, viewOn };
