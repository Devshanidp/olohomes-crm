// albums
import { topbar } from '../app/render.js';
import { art } from '../lib/art.js';
import { ST, isMgr } from '../lib/session.js';
import { D, by } from '../lib/store.js';
import { esc, ico } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { fld, inp, modal } from '../ui/modal.js';

VIEWS.albums=()=>{
  const aid=ST.album;
  if(aid&&by('albums',aid)){const a=by('albums',aid);const ph=D.photos.filter(x=>x.album===aid).sort((x,y)=>y.t-x.t);
   return topbar(esc(a.name),esc(a.desc||'')+' · '+ph.length+' photos',`<button class="btn" data-act="albumBack">‹ All albums</button><label class="btn pri" style="cursor:pointer">${ico('plus')}Add photos<input type="file" id="albfiles" accept="image/*" multiple hidden data-album="${aid}"></label>${isMgr()?`<button class="btn red" data-act="delAlbum" data-id="${aid}">${ico('trash')}</button>`:''}`)+
   (ph.length?`<div class="ph" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))">${ph.map(x=>`<img src="${x.data}" alt="${esc(x.caption||'Album photo')}" data-act="photo" data-id="${x.id}">`).join('')}</div>`:`<div class="card empty"><b>No photos yet</b>Add showroom shots, finished projects or delivery photos to show customers.</div>`)}
  const as=D.albums.slice().sort((a,b)=>(a.created||0)-(b.created||0));
  return topbar('Photo albums','Showroom, projects and happy customers',`<button class="btn pri" data-act="newAlbum">${ico('plus')}New album</button>`)+
  (as.length?`<div class="pgrid">${as.map(a=>{const ph=D.photos.filter(x=>x.album===a.id);return `<div class="prod" data-act="album" data-id="${a.id}"><img src="${ph[0]?ph[0].data:art(a.art||'decor',a.color||'#3a6dd8')}" alt="${esc(a.name)}"><div><b>${esc(a.name)}</b><small style="color:var(--muted)">${ph.length} photos · ${esc(a.desc||'')}</small></div></div>`}).join('')}</div>`:`<div class="card empty"><b>Create your first album</b>Group photos by project, room type or customer delivery.</div>`)};
function openAlbumForm(){modal(`<h2>New album<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>${fld('Album name',inp('name','','text','Living room projects 2026','required'))}${fld('Short description',inp('desc'))}<button class="btn pri" data-act="saveAlbum">Create album</button>`)}
function openPhoto(id){const x=by('photos',id);if(!x)return;modal(`<h2>${esc(x.caption||'Photo')}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2><img src="${x.data}" alt="" style="width:100%;border-radius:12px"><div class="row" style="margin-top:10px">${fld('Caption',inp('caption',x.caption))}<button class="btn" data-act="saveCaption" data-id="${id}">Save caption</button><button class="btn red" data-act="delPhoto" data-id="${id}" data-back="album">${ico('trash')}Delete</button></div>`,true)}

export { openAlbumForm, openPhoto };
