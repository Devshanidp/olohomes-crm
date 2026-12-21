// Supabase table layout: one table per CRM list, one column per field.
// Each field: [app field name, column type, column name if different].
// Types: text, num (numbers, money), ms (time in milliseconds), bool, json (lists/objects).
// A value that does not fit its column (or a field not listed here) is kept in the row's `extra` column,
// so nothing is ever lost. supabase/schema.sql is generated from this file: npm run schema
const TABLES={
  team:[['name','text'],['mobile','text'],['role','text'],['dept','text'],['title','text'],['active','bool'],['target','num'],['access','json'],['uid','text'],['created','ms']],
  leads:[['name','text'],['phone','text'],['source','text'],['city','text'],['interest','text'],['budget','num'],['stage','text'],['owner','text'],['next','text','next_follow_up'],['created','ms'],['wonAt','ms','won_at'],['lostAt','ms','lost_at'],['log','json','activity']],
  products:[['name','text'],['category','text'],['price','num'],['mrp','num'],['stock','num'],['material','text'],['dims','text','dimensions'],['colors','text'],['lead','text','lead_time'],['desc','text','description'],['art','text'],['color','text']],
  orders:[['no','text','order_no'],['lead','text'],['customer','text'],['phone','text'],['items','json'],['disc','num','discount'],['total','num'],['pays','json','payments'],['delivery','text','delivery_date'],['addr','text','address'],['cnote','text','custom_note'],['owner','text'],['status','text'],['created','ms']],
  meetings:[['title','text'],['type','text'],['lead','text'],['date','text'],['time','text'],['place','text'],['alarm','bool'],['owner','text'],['status','text']],
  tasks:[['title','text'],['at','text','due_at'],['lead','text'],['owner','text'],['done','bool'],['doneAt','ms','done_at'],['alarm','bool'],['auto','bool'],['created','ms']],
  notes:[['lead','text'],['kind','text'],['text','text'],['audio','text'],['t','ms','created'],['by','text','created_by']],
  albums:[['name','text'],['desc','text','description'],['art','text'],['color','text'],['created','ms']],
  photos:[['album','text'],['ref','text'],['caption','text'],['data','text','image'],['t','ms','created'],['by','text','created_by']],
  settings:[['company','text'],['target','num'],['rules','json'],['channels','json'],['lastBackup','ms','last_backup']],
  dailyreports:[['date','text'],['member','text'],['summary','text'],['leadsCount','num','leads_count'],['meetsCount','num','meets_count'],['ordersCount','num','orders_count'],['challenges','text'],['plan','text'],['created','ms']]
};
const SQL_TYPE={text:'text',num:'numeric',ms:'bigint',bool:'boolean',json:'jsonb'};
const fits=(type,v)=>type==='text'?typeof v==='string':type==='num'?typeof v==='number'&&isFinite(v):type==='ms'?Number.isInteger(v):type==='bool'?typeof v==='boolean':type==='json'?typeof v==='object':false;

// App record -> table row
function toRow(table,obj){
  const row={id:obj.id},extra={};const known={id:1};
  for(const [k,type,colName] of TABLES[table]){known[k]=1;const v=obj[k];const col=colName||k;
    if(v===undefined||v===null)row[col]=null;else if(fits(type,v))row[col]=v;else{row[col]=null;extra[k]=v}}
  for(const k in obj)if(!known[k]&&obj[k]!==undefined)extra[k]=obj[k];
  row.extra=extra;return row}
// Table row -> app record (empty columns are left out, as if the field was never set)
function fromRow(table,row){
  const o={id:row.id};
  for(const [k,type,colName] of TABLES[table]){let v=row[colName||k];if(v===null||v===undefined)continue;
    if((type==='num'||type==='ms')&&typeof v==='string')v=Number(v);o[k]=v}
  return Object.assign(o,row.extra||{})}

export { TABLES, SQL_TYPE, toRow, fromRow };
