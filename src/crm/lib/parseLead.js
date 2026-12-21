// Paste a WhatsApp / Instagram / call note and pick out name, mobile, city, requirement and budget.
import { CATS } from './constants.js';

const KEY={'Wardrobes':/wardrobe|almirah|alamara|cupboard/i,'Modular Kitchen':/kitchen/i,'TV Units':/tv\s*unit|tv\s*cabinet|entertainment/i,'Beds':/\bbed|cot\b/i,'Full Interiors':/full\s*(home|house)?\s*interior|complete interior|whole house|\b[1-5]\s*bhk/i,'Ceiling':/ceiling|gypsum/i,'Sofas':/sofa|couch/i,'Dining':/dining/i,'Chairs':/chair/i,'Tables':/table/i,'Storage':/shelf|storage|rack/i};
const SRC={WhatsApp:/whats\s*app|\bwa\b/i,Instagram:/insta/i,Facebook:/facebook|\bfb\b/i,Google:/google/i,Website:/website|web form/i,Referral:/refer/i,'Walk-in':/walk.?in|showroom visit/i,YouTube:/youtube/i};
function parseLead(t){
  const out={};t=String(t||'');
  const ph=t.replace(/[\s-]/g,'').match(/(?:\+?91)?([6-9]\d{9})/);if(ph)out.phone=ph[1];
  const nm=t.match(/(?:name|i am|i'm|this is|my name is)\s*[:\-]?\s*([A-Za-z][A-Za-z .]{1,30}?)(?=[,.\n]|\s+(?:from|here|and|my|phone|mobile|\d)|$)/i)||t.match(/^\s*([A-Z][a-z]+(?: [A-Z][a-z]+)?)\s*[\n,:-]/);if(nm)out.name=nm[1].trim();
  const ct=t.match(/(?:from|city|place|location|area|at)\s*[:\-]?\s*([A-Z][A-Za-z]{2,20})/);if(ct)out.city=ct[1];
  for(const c of CATS){if(KEY[c]&&KEY[c].test(t)){out.interest=c;break}}
  const bg=t.match(/(?:budget|around|approx|₹|rs\.?|inr)\s*[:\-]?\s*([\d.,]+)\s*(lakh|lac|l\b|k|thousand)?/i);
  if(bg){let n=parseFloat(bg[1].replace(/,/g,''));const u=(bg[2]||'').toLowerCase();if(/^l/.test(u))n*=100000;else if(/^k|thousand/.test(u))n*=1000;if(n>=1000)out.budget=Math.round(n)}
  for(const s in SRC)if(SRC[s].test(t)){out.source=s;break}
  return out}

export { parseLead };
