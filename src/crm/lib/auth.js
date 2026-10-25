// hash pin

async function hashPin(pin,mobile){const s='olo|'+mobile+'|'+pin;try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return 'p:'+s}}

export { hashPin };
