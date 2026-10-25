// files
import { toast } from './utils.js';

async function saveFile(name,data){try{const cl=window.claude;const d=cl&&cl.use?await cl.use('downloads'):null;if(!d){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('File ready');return true}await d.save({filename:name,data});toast('File ready');return true}catch(e){if(!e||e.code!=='declined')toast('Could not save the file','err');return false}}
const csv=rows=>rows.map(r=>r.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(',')).join('\n');

export { saveFile, csv };
