// images
import { ST } from './session.js';
import { put } from './store.js';

function shrink(file,max,q){return new Promise(res=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,(max||640)/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',q||.6))};im.onerror=()=>res(null);im.src=r.result};r.onerror=()=>res(null);r.readAsDataURL(file)})}
async function addPhotos(files,fields){let n=0;for(const f of files){const d=await shrink(f);if(d){await put('photos',Object.assign({data:d,t:Date.now(),by:ST.me},fields));n++}}return n}

export { shrink, addPhotos };
