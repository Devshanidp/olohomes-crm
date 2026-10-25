// example data
import { render } from '../app/render.js';
import { art } from './art.js';
import { hashPin } from './auth.js';
import { ST } from './session.js';
import { COLS, D, by, del, put } from './store.js';
import { COLORS, addDays, inHours, toast, today } from './utils.js';

async function loadSample(){
  ST.busy=true;toast('Loading example data…');
  const S={sample:true};const day=n=>Date.now()-n*864e5;
  const team=[['st1','Priya Nair','9811111111','1111','manager'],['st2','Arjun Mehta','9822222222','2222','sales'],['st3','Sneha Rao','9833333333','3333','sales'],['st4','Karan Shah','9844444444','4444','sales']];
  for(const t of team)await put('team',Object.assign({id:t[0],name:t[1],mobile:t[2],pin:await hashPin(t[3],t[2]),role:t[4],active:true,target:300000,created:day(60)},S));
  const P=[['Aria 3-Seater Sofa','Sofas','sofa','#5b7a99',48500,56000,4,'Fabric, sheesham frame','210 × 90 × 85 cm','Slate blue, Grey, Beige'],['Orion L-Shape Sofa','Sofas','sofa','#8a6a4f',82000,95000,2,'Leatherette, pine frame','280 × 170 × 85 cm','Tan, Charcoal'],['Haven King Bed','Beds','bed','#7a5238',62000,72000,3,'Teak wood','200 × 190 cm','Walnut, Natural teak'],['Nest Queen Bed with Storage','Beds','bed','#a07850',54000,60000,0,'Engineered wood, hydraulic storage','210 × 160 cm','Oak, White'],['Mira 6-Seater Dining Set','Dining','dining','#6b4a32',74000,85000,2,'Sheesham wood','180 × 90 cm','Honey, Walnut'],['Loft 4-Seater Dining','Dining','dining','#b08a5a',42000,48000,5,'Mango wood','135 × 80 cm','Natural, Black'],['Atlas 3-Door Wardrobe','Wardrobes','wardrobe','#4d6a5a',58000,64000,3,'Engineered wood, laminate','180 × 55 × 210 cm','Green, Walnut, White'],['Zen Sliding Wardrobe','Wardrobes','wardrobe','#888f9c',96000,110000,0,'Glass & laminate','240 × 62 × 220 cm','Grey, Black'],['Cove Accent Chair','Chairs','chair','#c46a3c',14500,17000,9,'Velvet, metal legs','70 × 72 × 85 cm','Rust, Teal, Mustard'],['Muse Coffee Table','Tables','table','#8b5e3c',16800,19500,6,'Sheesham wood','100 × 60 × 45 cm','Walnut, Natural'],['Stack Bookshelf','Storage','shelf','#6d7f4f',21500,25000,7,'Pine wood','80 × 35 × 180 cm','Olive, Oak'],['Bloom Planter Set','Decor','decor','#3e8c7b',3800,4500,20,'Ceramic','Set of 3','Teal, White']];
  P.forEach((p,i)=>put('products',Object.assign({id:'sp'+(i+1),name:p[0],category:p[1],art:p[2],color:p[3],price:p[4],mrp:p[5],stock:p[6],material:p[7],dims:p[8],colors:p[9],lead:'2–3 weeks',desc:'Handcrafted with a 5-year warranty. Size and finish can be customised.'},S)));
  const L=[['Meera Rao','9900011111','Instagram','Bengaluru','Sofas',85000,'Quote Sent','st2',4],['Rahul Verma','9900022222','WhatsApp','Hyderabad','Beds',62000,'Negotiation','st3',6],['Anita Desai','9900033333','Walk-in','Pune','Dining',74000,'Won','st2',40],['Vikram Singh','9900044444','Facebook','Delhi','Wardrobes',58000,'Contacted','st4',2],['Pooja Iyer','9900055555','Website','Chennai','Sofas',48500,'Won','st3',35],['Sandeep Nair','9900066666','Referral','Kochi','Dining',120000,'Customisation','st2',9],['Divya Menon','9900077777','Instagram','Bengaluru','Decor',18000,'New','st4',0],['Imran Khan','9900088888','WhatsApp','Hyderabad','Beds',96000,'Won','st4',70],['Neha Gupta','9900099999','Google','Mumbai','Sofas',150000,'Showroom Visit','st3',3],['Arvind Kumar','9900010101','Walk-in','Bengaluru','Storage',21500,'Lost','st2',20],['Kavya Shetty','9900020202','Instagram','Mangaluru','Chairs',29000,'Quote Sent','st3',5],['Rohit Jain','9900030303','Referral','Jaipur','Wardrobes',96000,'Won','st2',55],['Shilpa Reddy','9900040404','WhatsApp','Hyderabad','Sofas',82000,'Negotiation','st4',7],['Manish Patel','9900050505','Facebook','Ahmedabad','Tables',16800,'New','st3',1],['Lakshmi Nair','9900060606','YouTube','Kochi','Beds',54000,'Contacted','st2',3],['Faisal Ahmed','9900070707','WhatsApp','Bengaluru','Dining',42000,'Won','st3',25],['Tanvi Joshi','9900080808','Instagram','Pune','Sofas',64000,'Won','st4',12],['Ganesh Rao','9900090909','Walk-in','Mysuru','Wardrobes',58000,'Lost','st4',30],['Ritu Sharma','9900101010','Google','Delhi','Beds',72000,'Showroom Visit','st2',2],['Deepak Menon','9900111111','Website','Kochi','Sofas',48500,'Won','st2',8]];
  const sd=(x,s)=>Object.assign({},x,S);
  for(let i=0;i<L.length;i++){const a=L[i];const l=Object.assign({id:'sl'+(i+1),name:a[0],phone:a[1],source:a[2],city:a[3],interest:a[4],budget:a[5],stage:a[6],owner:a[7],created:day(a[8]+1),next:['Won','Lost'].includes(a[6])?'':addDays(today(),i%4),log:[]},S);
    l.log=[{t:day(a[8]),by:a[7],kind:'create',text:'Lead created from '+a[2]}];if(a[8]<8)l.log.unshift({t:day(Math.max(0,a[8]-2)),by:a[7],kind:'stage',text:'Stage moved to '+a[6]});
    await put('leads',l)}
  await put('notes',Object.assign({id:'sn1',lead:'sl6',kind:'custom',text:'Wants the dining table 10 ft long in dark walnut, with 8 chairs in grey fabric. Extension leaf optional.',t:day(2),by:'st2'},S));
  await put('notes',Object.assign({id:'sn2',lead:'sl1',kind:'custom',text:'Sofa depth reduced to 80 cm. Fabric: slate blue, water-repellent.',t:day(1),by:'st2'},S));
  await put('notes',Object.assign({id:'sn3',lead:'sl2',kind:'followup',text:'Asked for 5% discount if advance is paid this week.',t:day(1),by:'st3'},S));
  const O=[['sl3',['sp5'],1,35],['sl5',['sp1'],1,30],['sl8',['sp3','sp9'],1,62],['sl12',['sp8'],1,48],['sl16',['sp6'],1,18],['sl17',['sp1','sp10'],1,9],['sl20',['sp1'],1,4],['sl3',['sp11'],2,95]];
  for(let i=0;i<O.length;i++){const [lid,pids,q,d]=O[i];const l=by('leads',lid);const items=pids.map(pid=>{const p=by('products',pid);return {pid,name:p.name,qty:q,price:p.price}});const total=items.reduce((s,x)=>s+x.qty*x.price,0);
    const status=d>40?'Delivered':d>20?'Dispatched':d>8?'In production':'Confirmed';
    await put('orders',Object.assign({id:'so'+(i+1),no:'OLO-'+(1001+i),lead:lid,customer:l.name,phone:l.phone,items,disc:0,total,delivery:addDays(today(),20-d),addr:l.city,cnote:i===2?'Headboard height 5 ft, dark walnut polish.':'',owner:l.owner,status,created:day(d),pays:[{amt:Math.round(total*.4),t:day(d),by:l.owner,mode:'Advance'}].concat(d>40?[{amt:total-Math.round(total*.4),t:day(d-30),by:l.owner,mode:'Balance'}]:[])},S))}
  await put('meetings',Object.assign({id:'sm1',title:'Sofa selection – Neha Gupta',type:'Showroom visit',lead:'sl9',date:today(),time:'16:00',place:'Main showroom',owner:'st3',status:'Planned'},S));
  await put('meetings',Object.assign({id:'sm2',title:'Measurement – Sandeep Nair',type:'Site measurement',lead:'sl6',date:addDays(today(),1),time:'11:30',place:'Kochi, Panampilly Nagar',owner:'st2',status:'Planned'},S));
  await put('meetings',Object.assign({id:'sm3',title:'Video call – Ritu Sharma',type:'Video call',lead:'sl19',date:addDays(today(),2),time:'18:00',place:'Google Meet',owner:'st2',status:'Planned'},S));
  await put('meetings',Object.assign({id:'sm4',title:'Delivery – Deepak Menon',type:'Delivery & install',lead:'sl20',date:addDays(today(),-1),time:'10:00',owner:'st2',status:'Done'},S));
  await put('tasks',Object.assign({id:'stk1',title:'Send quote revision to Meera Rao',at:inHours(1),lead:'sl1',owner:'st2',done:false,alarm:true,created:Date.now()},S));
  await put('tasks',Object.assign({id:'stk2',title:'Call Shilpa Reddy about advance',at:today()+'T17:00',lead:'sl13',owner:'st4',done:false,alarm:true,created:Date.now()},S));
  await put('tasks',Object.assign({id:'stk3',title:'Confirm fabric swatches with Sandeep',at:addDays(today(),1)+'T10:00',lead:'sl6',owner:'st2',done:false,alarm:true,created:Date.now()},S));
  const AL=[['sa1','Showroom','Our main showroom, Bengaluru','sofa','#5b7a99',['sofa','dining','chair','shelf']],['sa2','Completed projects','Customer homes we furnished','bed','#7a5238',['bed','wardrobe','table','sofa']],['sa3','Festive collection','Diwali 2026 offers','decor','#3e8c7b',['decor','chair','table']]];
  for(const a of AL){await put('albums',Object.assign({id:a[0],name:a[1],desc:a[2],art:a[3],color:a[4],created:day(30)},S));
    for(let i=0;i<a[5].length;i++)await put('photos',Object.assign({id:a[0]+'p'+i,album:a[0],data:art(a[5][i],COLORS[(i+2)%COLORS.length]),caption:'',t:day(i)},S))}
  ST.busy=false;toast('Example data loaded');render()}
async function clearSample(){
  ST.busy=true;let n=0;
  for(const c of COLS){if(c==='settings')continue;for(const d of D[c].slice()){if(d.sample){await del(c,d.id);n++}}}
  ST.busy=false;toast(n+' example records removed');render()}

export { loadSample, clearSample };
