// constants

const STAGES=[['New','#3a6dd8'],['Contacted','#0f8aa8'],['Showroom Visit','#7657cf'],['Site Measurement','#0d9488'],['Design','#9333ea'],['Quote Sent','#e07a2b'],['Customisation','#d6457f'],['Negotiation','#b08a14'],['Won','#17806d'],['Lost','#8a90a6']];
const stageColor=s=>(STAGES.find(x=>x[0]===s)||[0,'#888'])[1];
const SOURCES=[['WhatsApp','#1fa855','WA'],['Instagram','#d6457f','IG'],['Facebook','#3a6dd8','FB'],['Website','#7657cf','WEB'],['Google','#e07a2b','G'],['Walk-in','#17806d','WLK'],['Referral','#0f8aa8','REF'],['YouTube','#d4433b','YT'],['Other','#8a90a6','OTH']];
const srcColor=s=>(SOURCES.find(x=>x[0]===s)||[0,'#888'])[1];
const CATS=['Wardrobes','Modular Kitchen','TV Units','Beds','Full Interiors','Ceiling','Sofas','Dining','Chairs','Tables','Storage','Decor'];
const ORDER_ST=['Confirmed','In production','Quality check','Dispatched','Delivered','Cancelled'];
const MEET_TYPES=['Showroom visit','Home visit','Video call','Site measurement','Site work check','Delivery & install'];
// Visits that happen at the customer's site: they show on the Site visits screen with status, updates, photos and room sketches.
const SITE_TYPES=['Site measurement','Home visit','Site work check','Delivery & install'];
const SITE_ST=['Planned','Done','Pending','Cancelled'];
// Role list now lives in roles.js (editable by the owner). Kept for older code.
const ROLES=[['admin','Admin'],['manager','Manager'],['sales','Sales executive']];

// Team permissions: each area can be 'none' (No access), 'view' (View only) or 'edit' (View and edit).
// [key, label, screens it controls]
const AREAS=[['leads','Leads & pipeline',['leads','pipeline']],['notes','Notes & voice',[]],['tasks','Reminders',['tasks']],['meetings','Meetings & site visits',['meetings','sites']],
  ['catalog','Catalog',['catalog']],['albums','Photo albums',['albums']],['orders','Orders, suppliers & payments',['orders','suppliers']],['billing','Billing (estimates, invoices, receipts, work orders)',['billing']],['accounts','Accounts & Finance (quotations, billing, purchases)',['accounts']],['scoreboard','Scoreboard',['scoreboard']],
  ['reports','Reports (all business figures)',['reports']],['channels','Social channels',['channels']],['automations','Automations',['automations']]];
const LEVELS=[['none','No access'],['view','View only'],['edit','View and edit']];
const SCOPES=[['own','Only their own'],['all','Whole team']];
// Usual access per role. 'scope' = whose leads, orders, reminders and meetings they see.
const ROLE_DEFAULTS={
  admin:{scope:'all'},
  manager:{scope:'all',leads:'edit',notes:'edit',tasks:'edit',meetings:'edit',catalog:'edit',albums:'edit',orders:'edit',accounts:'edit',scoreboard:'view',reports:'view',channels:'edit',automations:'edit'},
  sales:{scope:'own',leads:'edit',notes:'edit',tasks:'edit',meetings:'edit',catalog:'view',albums:'view',orders:'edit',accounts:'none',scoreboard:'view',reports:'none',channels:'view',automations:'none'}};

export { STAGES, stageColor, SOURCES, srcColor, CATS, ORDER_ST, MEET_TYPES, SITE_TYPES, SITE_ST, ROLES, AREAS, LEVELS, SCOPES, ROLE_DEFAULTS };
