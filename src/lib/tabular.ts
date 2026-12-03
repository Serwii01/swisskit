export function csvToJson(input:string){
  const rows:string[][]=[];
  let row:string[]=[];
  let field='';
  let state:'start'|'unquoted'|'quoted'|'closed'='start';
  const endField=()=>{row.push(field);field='';state='start';};
  const endRow=()=>{endField();rows.push(row);row=[];};
  const source=input.replace(/^\uFEFF/,'');
  for(let i=0;i<source.length;i++){
    const c=source[i];
    if(state==='quoted'){
      if(c!=='"')field+=c;
      else if(source[i+1]==='"'){field+='"';i++;}
      else state='closed';
    }else if(c===',')endField();
    else if(c==='\n'||c==='\r'){
      if(c==='\r'&&source[i+1]==='\n')i++;
      endRow();
    }else if(c==='"'&&state==='start')state='quoted';
    else if(c==='"'||state==='closed')throw new Error('Invalid CSV quoting');
    else{field+=c;state='unquoted';}
  }
  if(state==='quoted')throw new Error('Unclosed CSV field');
  if(row.length||state!=='start')endRow();
  const header=rows.shift();
  if(!header?.length||header.some(key=>!key.trim())||new Set(header).size!==header.length)throw new Error('Expected unique nonempty headers');
  if(rows.some(values=>values.length!==header.length))throw new Error('Ragged CSV');
  return JSON.stringify(rows.map(values=>Object.fromEntries(header.map((key,i)=>[key,values[i]]))),null,2);
}
export function jsonToCsv(input:string){
  const value:unknown=JSON.parse(input);
  if(!Array.isArray(value)||!value.length||value.some(row=>!row||Array.isArray(row)||typeof row!=='object'))throw new Error('Expected records');
  const records=value as Array<Record<string,unknown>>;
  const keys=[...new Set(records.flatMap(Object.keys))];
  if(!keys.length)throw new Error('Expected columns');
  const cell=(value:unknown)=>{
    if(value===null||value===undefined)return '';
    if(!['string','number','boolean'].includes(typeof value))throw new Error('Expected scalar values');
    const text=String(value);
    const safe=typeof value==='string' && /^(?:\s*[=+@-]|[\t\r\n])/.test(text) ? "'"+text : text;
    return /[",\r\n]/.test(safe)?'"'+safe.replaceAll('"','""')+'"':safe;
  };
  return [keys.map(cell),...records.map(record=>keys.map(key=>cell(Object.hasOwn(record,key)?record[key]:null)))].map(row=>row.join(',')).join('\r\n');
}
