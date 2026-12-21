// Room sketch: type a few simple lines and the CRM draws the room plan; then draw on top with a finger or mouse.
// Sizes are in feet. Walls: N (top), S (bottom), W (left), E (right).
//   room 12x10                 room 12 ft wide, 10 ft deep
//   door S 2 3                 door on the S wall, 2 ft from the left corner, 3 ft wide
//   window N 4 4               window on the N wall, 4 ft from the left, 4 ft wide
//   wardrobe W 1 6 2           item along the W wall, 1 ft from the top, 6 ft long, 2 ft deep (depth optional, 2 ft)
//   bed 6x6.5 at 3,2           item 6 x 6.5 ft placed 3 ft from the left wall and 2 ft from the top wall
//   note Ceiling height 10 ft  a text line under the plan
const EXAMPLE='room 12x10\ndoor S 1 3\nwindow N 4 4\nwardrobe W 1 7 2\nbed 6x6.5 at 4,2\ntv E 3 5 1\nnote Ceiling height 10 ft';
const WALLS={N:1,S:1,E:1,W:1};
const num=s=>{const n=parseFloat(s);return isFinite(n)?n:NaN};

function parse(text){
  const out={room:null,doors:[],windows:[],items:[],notes:[],errors:[]};
  String(text||'').split(/[\n;]+/).map(x=>x.trim()).filter(Boolean).forEach(line=>{
    const p=line.split(/\s+/);const k=p[0].toLowerCase();
    if(k==='note'){out.notes.push(line.slice(5));return}
    if(k==='room'){const m=line.match(/room\s+([\d.]+)\s*[x×*]\s*([\d.]+)/i);if(m){out.room={w:num(m[1]),h:num(m[2])};return}}
    if((k==='door'||k==='window')&&p[1]&&WALLS[p[1].toUpperCase()]){
      const o={wall:p[1].toUpperCase(),at:num(p[2])||0,len:num(p[3])||(k==='door'?3:4)};(k==='door'?out.doors:out.windows).push(o);return}
    const free=line.match(/^(.+?)\s+([\d.]+)\s*[x×*]\s*([\d.]+)\s+at\s+([\d.]+)\s*,\s*([\d.]+)/i);
    if(free){out.items.push({name:free[1],x:num(free[4]),y:num(free[5]),w:num(free[2]),h:num(free[3])});return}
    const wi=p.findIndex((x,i)=>i>0&&WALLS[x.toUpperCase()]&&!isNaN(num(p[i+1])));
    if(wi>0){const name=p.slice(0,wi).join(' ');const wall=p[wi].toUpperCase();const at=num(p[wi+1])||0,len=num(p[wi+2])||4,dep=num(p[wi+3])||2;
      out.items.push({name,wall,at,len,dep});return}
    out.errors.push(line)});
  return out}

// Draw the plan on a canvas. Returns the parsed plan (with errors) so the form can show lines it did not understand.
function drawPlan(cv,text){
  const g=cv.getContext('2d');const W=cv.width,H=cv.height;
  g.fillStyle='#fff';g.fillRect(0,0,W,H);
  const pl=parse(text);if(!pl.room){g.fillStyle='#8a90a6';g.font='16px sans-serif';g.fillText('Type "room 12x10" to start, or draw freehand.',24,40);return pl}
  const {w,h}=pl.room;const pad=60,noteH=pl.notes.length*20;
  const s=Math.min((W-pad*2)/w,(H-pad*2-noteH)/h);const ox=(W-w*s)/2,oy=pad;
  const X=f=>ox+f*s,Y=f=>oy+f*s;
  // light 1 ft grid
  g.strokeStyle='#eef0f5';g.lineWidth=1;
  for(let i=1;i<w;i++){g.beginPath();g.moveTo(X(i),Y(0));g.lineTo(X(i),Y(h));g.stroke()}
  for(let i=1;i<h;i++){g.beginPath();g.moveTo(X(0),Y(i));g.lineTo(X(w),Y(i));g.stroke()}
  // items
  const COL=['#d6457f','#7657cf','#0f8aa8','#e07a2b','#17806d','#b08a14'];
  pl.items.forEach((it,i)=>{let x,y,iw,ih;
    if(it.wall){const d=it.dep;if(it.wall==='N'){x=it.at;y=0;iw=it.len;ih=d}else if(it.wall==='S'){x=it.at;y=h-d;iw=it.len;ih=d}else if(it.wall==='W'){x=0;y=it.at;iw=d;ih=it.len}else{x=w-d;y=it.at;iw=d;ih=it.len}}
    else{x=it.x;y=it.y;iw=it.w;ih=it.h}
    const c=COL[i%COL.length];g.fillStyle=c+'22';g.strokeStyle=c;g.lineWidth=2;g.fillRect(X(x),Y(y),iw*s,ih*s);g.strokeRect(X(x),Y(y),iw*s,ih*s);
    g.fillStyle=c;g.font='bold 13px sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillText(it.name,X(x+iw/2),Y(y+ih/2)-7);g.font='11px sans-serif';g.fillText(`${iw}×${ih} ft`,X(x+iw/2),Y(y+ih/2)+8)});
  // walls
  g.strokeStyle='#1f2433';g.lineWidth=6;g.strokeRect(X(0),Y(0),w*s,h*s);
  const seg=(o,fn)=>{const a=o.at,b=o.at+o.len;if(o.wall==='N')fn(X(a),Y(0),X(b),Y(0));else if(o.wall==='S')fn(X(a),Y(h),X(b),Y(h));else if(o.wall==='W')fn(X(0),Y(a),X(0),Y(b));else fn(X(w),Y(a),X(w),Y(b))};
  pl.doors.forEach(o=>seg(o,(x1,y1,x2,y2)=>{g.strokeStyle='#fff';g.lineWidth=8;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
    const r=o.len*s;g.strokeStyle='#e07a2b';g.lineWidth=1.5;g.beginPath();
    if(o.wall==='N')g.arc(x1,y1,r,0,Math.PI/2);else if(o.wall==='S')g.arc(x1,y1,r,-Math.PI/2,0);else if(o.wall==='W')g.arc(x1,y1,r,0,Math.PI/2);else g.arc(x1,y1,r,Math.PI/2,Math.PI);
    g.stroke();g.fillStyle='#e07a2b';g.font='11px sans-serif';g.textAlign='center';g.fillText('Door '+o.len+' ft',(x1+x2)/2+(o.wall==='E'?-30:o.wall==='W'?30:0),(y1+y2)/2+(o.wall==='N'?14:o.wall==='S'?-8:0))}));
  pl.windows.forEach(o=>seg(o,(x1,y1,x2,y2)=>{g.strokeStyle='#3a6dd8';g.lineWidth=8;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
    g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
    g.fillStyle='#3a6dd8';g.font='11px sans-serif';g.textAlign='center';g.fillText('Window '+o.len+' ft',(x1+x2)/2+(o.wall==='E'?-36:o.wall==='W'?36:0),(y1+y2)/2+(o.wall==='N'?-10:o.wall==='S'?18:0))}));
  // dimensions
  g.fillStyle='#1f2433';g.font='bold 14px sans-serif';g.textAlign='center';g.textBaseline='alphabetic';
  g.fillText(w+' ft',X(w/2),Y(0)-24);g.save();g.translate(X(0)-28,Y(h/2));g.rotate(-Math.PI/2);g.fillText(h+' ft',0,0);g.restore();
  g.font='11px sans-serif';g.fillStyle='#8a90a6';g.fillText('N',X(w/2),Y(0)-8);
  g.font='13px sans-serif';g.fillStyle='#1f2433';g.textAlign='left';pl.notes.forEach((n,i)=>g.fillText('• '+n,X(0),Y(h)+30+i*20));
  return pl}

export { EXAMPLE, parse, drawPlan };
