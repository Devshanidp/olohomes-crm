// Roles: what each kind of job can see and do, plus its usual duties.
// The owner can change any role, or add new ones, in Admin panel → Roles & access.
// A person can hold several roles (for example Admin + Sales executive); they get the highest access of all of them.
import { by } from './store.js';

const RANK={none:0,view:1,edit:2};
// perms: area → 'none' | 'view' | 'edit' (areas are listed in constants.js AREAS)
const DEFAULT_ROLES=[
  {id:'admin',name:'Admin',admin:true,scope:'all',perms:{},
   duties:['Check the dashboard every morning and evening','Approve big discounts and special prices','Manage the team, roles and settings']},
  {id:'manager',name:'Manager',scope:'all',
   perms:{leads:'edit',notes:'edit',tasks:'edit',meetings:'edit',catalog:'edit',albums:'edit',orders:'edit',billing:'edit',accounts:'edit',scoreboard:'view',reports:'view',channels:'edit',automations:'edit'},
   duties:['Review the team’s pipeline daily','Clear blocked orders and payments','Plan weekly targets with the sales leader']},
  {id:'sales_lead',name:'Sales leader',scope:'all',
   perms:{leads:'edit',notes:'edit',tasks:'edit',meetings:'edit',catalog:'view',albums:'view',orders:'edit',billing:'edit',accounts:'view',scoreboard:'view',reports:'view',channels:'view',automations:'view'},
   duties:['Assign and re-assign new leads every morning','Check overdue follow-ups of each person','Join site visits for big-budget leads','Close negotiations and hit the team target']},
  {id:'sales',name:'Sales executive',scope:'own',
   perms:{leads:'edit',notes:'edit',tasks:'edit',meetings:'edit',catalog:'view',albums:'view',orders:'edit',billing:'edit',scoreboard:'view',channels:'view'},
   duties:['Call every new lead within 1 hour','Book showroom visits and site measurements','Send the quotation and follow up after 2 days','Update the pipeline stage after every call']},
  {id:'telesales',name:'Tele sales',scope:'own',
   perms:{leads:'edit',notes:'edit',tasks:'edit',meetings:'edit',catalog:'view',albums:'view',scoreboard:'view',channels:'view'},
   duties:['Make the first call to every new lead','Ask room, size, budget and timeline','Book a showroom visit or site measurement','Hand qualified leads to the sales executive']},
  {id:'marketing',name:'Digital marketing',scope:'all',
   perms:{leads:'view',notes:'view',billing:'view',catalog:'edit',albums:'edit',scoreboard:'view',reports:'view',channels:'edit',automations:'view'},
   duties:['Run Instagram, Facebook and Google campaigns','Check new leads by source every day','Keep the catalog and photo albums fresh','Share the weekly lead report with the sales leader']},
  {id:'crm',name:'Customer relations',scope:'all',
   perms:{leads:'edit',notes:'edit',tasks:'edit',meetings:'edit',catalog:'view',albums:'view',orders:'edit',billing:'edit',accounts:'view',scoreboard:'view',channels:'view'},
   duties:['Track the work stage of every confirmed order','Place orders with production and suppliers','Update customers on production, delivery and installation','Collect feedback and reviews after handover']},
  {id:'accounts',name:'Accounts & finance',scope:'all',
   perms:{leads:'view',orders:'view',billing:'edit',accounts:'edit',reports:'view'},
   duties:['Prepare quotations and estimates','Raise invoices and record payments','Keep supplier bills and payments up to date']},
];

// Saved roles (settings "main" → roles) replace the built-in role with the same id; new ids are custom roles.
const saved=()=>((by('settings','main')||{}).roles)||[];
function allRoles(){
  const s=saved();const out=DEFAULT_ROLES.map(r=>Object.assign({},r,s.find(x=>x.id===r.id)||{},{builtin:true}));
  s.filter(x=>!DEFAULT_ROLES.find(r=>r.id===x.id)&&!x.deleted).forEach(x=>out.push(Object.assign({},x)));
  return out}
const roleById=id=>allRoles().find(r=>r.id===id);
const roleIdsOf=t=>t?[...new Set([t.role,...(t.roles||[])].filter(Boolean))]:[];
const rolesOf=t=>{const rs=roleIdsOf(t).map(roleById).filter(Boolean);return rs.length?rs:[roleById('sales')]};
const isAdminT=t=>!!t&&rolesOf(t).some(r=>r.admin);
const roleNames=t=>rolesOf(t).map(r=>r.name).join(' + ');
// Highest access across the person's roles (personal changes, if any, win).
function rolePerm(t,a){return rolesOf(t).reduce((m,r)=>{const v=(r.perms||{})[a]||'none';return RANK[v]>RANK[m]?v:m},'none')}
const roleScope=t=>rolesOf(t).some(r=>r.admin||r.scope==='all')?'all':'own';
const dutiesOf=t=>[...new Set([...rolesOf(t).flatMap(r=>r.duties||[]),...String((t&&t.duties)||'').split('\n').map(x=>x.trim()).filter(Boolean)])];

// Starter team list, ready to add from Admin panel → Team (mobile number and PIN are filled in by the owner).
const HOMEFY_TEAM=[];  // Olo Homes team comes over with the data move; add others from Admin panel → Team

export { RANK, DEFAULT_ROLES, allRoles, roleById, roleIdsOf, rolesOf, isAdminT, roleNames, rolePerm, roleScope, dutiesOf, HOMEFY_TEAM };
