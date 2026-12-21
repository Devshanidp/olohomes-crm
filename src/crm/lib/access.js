// What each button needs, so view-only and no-access people cannot change things.
import { AREAS } from './constants.js';
import { canEdit, canSee } from './session.js';
import { by } from './store.js';

const EDIT={
  leads:['newLead','editLead','delLead','delLeadYes','stageTo','setFollow','saveLead','enquire','sendEnquiry'],
  notes:['addNote','rec','dictate','delNote'],
  tasks:['newTask','saveTask','taskDone','taskUndo','toggleAlarm','delTask'],
  meetings:['newMeeting','editMeet','saveMeet','meetDone','delMeet'],
  catalog:['newProduct','editProduct','saveProduct','delProduct'],
  albums:['newAlbum','saveAlbum','delAlbum','saveCaption'],
  orders:['newOrder','editOrder','saveOrder','delOrder','orderStatus','addPay'],
  channels:['editChannel','saveChannel'],
  billing:['newBdoc','editBdoc','saveBdoc','bdConvert','delBdoc','editBcust','saveBcust','saveBitem','delBitem','bitemStarter','saveBillSet'],
  automations:['rule','runSweep'],
};
const VIEW={lead:'leads',order:'orders',product:'catalog',album:'albums',photo:'albums'};
const EDIT_OF={};for(const a in EDIT)EDIT[a].forEach(x=>EDIT_OF[x]=a);
const label=a=>((AREAS.find(x=>x[0]===a)||[0,a])[1]);

// Area a click needs edit rights for (photos belong to the catalog or an album).
function editArea(act,data){
  if(act==='delPhoto'){const p=data&&by('photos',data.id);return p&&p.ref?'catalog':'albums'}
  return EDIT_OF[act]||null}

// Returns a message if this click is not allowed, otherwise ''.
function blocked(act,data){
  const v=VIEW[act];if(v&&!canSee(v))return 'You do not have access to '+label(v);
  const a=editArea(act,data);if(a&&!canEdit(a))return 'You have view-only access to '+label(a);
  return ''}

// Hide buttons and upload pickers the person cannot use.
function applyPerms(root){
  if(!root)return;
  root.querySelectorAll('[data-act]').forEach(b=>{const a=editArea(b.dataset.act,b.dataset);if(a&&!canEdit(a))b.hidden=true});
  const hidePicker=(sel,a)=>{const i=root.querySelector(sel);if(i&&!canEdit(a)){(i.closest('label')||i).hidden=true}};
  hidePicker('#albfiles','albums');hidePicker('#aud','notes');hidePicker('#pfiles','catalog');
  if(!canEdit('leads'))root.querySelectorAll('.lc[draggable]').forEach(c=>c.removeAttribute('draggable'))}

export { blocked, applyPerms, editArea };
