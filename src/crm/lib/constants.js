// constants

const STAGES=[['New','#3a6dd8'],['Contacted','#0f8aa8'],['Showroom Visit','#7657cf'],['Quote Sent','#e07a2b'],['Customisation','#d6457f'],['Negotiation','#b08a14'],['Won','#17806d'],['Lost','#8a90a6']];
const stageColor=s=>(STAGES.find(x=>x[0]===s)||[0,'#888'])[1];
const SOURCES=[['WhatsApp','#1fa855','WA'],['Instagram','#d6457f','IG'],['Facebook','#3a6dd8','FB'],['Website','#7657cf','WEB'],['Google','#e07a2b','G'],['Walk-in','#17806d','WLK'],['Referral','#0f8aa8','REF'],['YouTube','#d4433b','YT'],['Other','#8a90a6','OTH']];
const srcColor=s=>(SOURCES.find(x=>x[0]===s)||[0,'#888'])[1];
const CATS=['Sofas','Beds','Dining','Wardrobes','Chairs','Tables','Storage','Decor'];
const ORDER_ST=['Confirmed','In production','Quality check','Dispatched','Delivered','Cancelled'];
const MEET_TYPES=['Showroom visit','Home visit','Video call','Site measurement','Delivery & install'];
const ROLES=[['admin','Admin'],['manager','Manager'],['sales','Sales executive']];

export { STAGES, stageColor, SOURCES, srcColor, CATS, ORDER_ST, MEET_TYPES, ROLES };
