// WhatsApp message templates, each shown only to the roles that use it.
// {name} customer first name · {me} your name · {company} · {interest} · {stage} · {amount} order balance
import { by } from './store.js';
import { roleIdsOf } from './roles.js';

const DEFAULT_TEMPLATES=[
  {id:'t1',name:'First reply',roles:['telesales','sales','sales_lead'],text:'Hello {name}, thank you for contacting {company}! I am {me}. Which room are you planning — wardrobe, kitchen, TV unit or full interiors? Please share your budget range and I will send ideas right away.'},
  {id:'t2',name:'Book site measurement',roles:['telesales','sales','sales_lead'],text:'Hi {name}, to give you an exact quotation our designer will visit and take measurements. Which day and time suits you this week? The visit is free.'},
  {id:'t3',name:'Showroom invite',roles:['telesales','sales','sales_lead'],text:'Hi {name}, you can see our wardrobe, kitchen and interior finishes in person at the {company} showroom (10 am – 8 pm). Tell me a time and I will keep a designer free for you.'},
  {id:'t4',name:'Quotation sent',roles:['sales','sales_lead','accounts'],text:'Hi {name}, I have shared the quotation for your {interest}. Sizes, finishes and hardware can be changed to fit your budget. Shall we go through it on a quick call?'},
  {id:'t5',name:'Quotation follow-up',roles:['sales','sales_lead'],text:'Hi {name}, just checking if you had a chance to look at the quotation. If you confirm this week we can start production right away.'},
  {id:'t6',name:'Advance payment request',roles:['sales','sales_lead','accounts','crm'],text:'Thank you {name} for choosing {company}! To confirm the order and start production, please pay the 50% advance. I will share the account / UPI details here.'},
  {id:'t7',name:'Payment reminder',roles:['accounts','crm','sales_lead'],text:'Hi {name}, a gentle reminder: ₹{amount} is due before delivery and installation. Please share the payment screenshot once done. Thank you!'},
  {id:'t8',name:'Work stage update',roles:['crm'],text:'Hi {name}, update on your {company} project: {stage}. Our team will call you before the next step. Please message me for anything you need.'},
  {id:'t9',name:'Delivery & installation',roles:['crm'],text:'Hi {name}, your furniture is ready. Our installation team will reach on the scheduled day and call you before arriving.'},
  {id:'t10',name:'Review request',roles:['crm','marketing'],text:'Hi {name}, thank you for trusting {company}! It would mean a lot if you could share a Google review and a photo of your new space.'},
  {id:'t11',name:'Offer broadcast',roles:['marketing'],text:'Hi {name}, this month at {company}: free design consultation and special prices on modular kitchens and wardrobes. Reply YES to book a visit.'},
];
const TPLS=()=>{const s=(by('settings','main')||{}).waTemplates;return Array.isArray(s)?s:DEFAULT_TEMPLATES};
// Templates for this person: those with no roles (everyone) or sharing one of their roles. Admins see all.
const tplsFor=(t,isAdmin)=>TPLS().filter(x=>isAdmin||!x.roles||!x.roles.length||roleIdsOf(t).some(r=>x.roles.includes(r)));
function fillTpl(text,v){return String(text).replace(/\{(\w+)\}/g,(m,k)=>v[k]!=null&&v[k]!==''?String(v[k]):m)}

export { DEFAULT_TEMPLATES, TPLS, tplsFor, fillTpl };
