import type {Tool} from './catalog';
import type {DefaultTreeAdapterTypes} from 'parse5';
function record(input:string):Record<string,unknown>{
  const data:unknown=JSON.parse(input);
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Expected JSON object');
  return data as Record<string,unknown>;
}
function numeric(input:string,count:number){
  const values=input.trim().split(/[\s,]+/);
  if(values.length!==count||values.some(v=>!v||!Number.isFinite(Number(v))))throw Error('Invalid numbers');
  return values.map(Number);
}
function finite(value:number){if(!Number.isFinite(value))throw Error('Number out of range');return String(value);}
function round(n:number){return Math.round(n*100)/100;}
function iso(input:string){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(input))throw Error('ISO date required');
  const date=new Date(input+'T00:00:00Z');
  if(date.toISOString().slice(0,10)!==input)throw Error('Invalid date');
  return date;
}
function htmlText(root:DefaultTreeAdapterTypes.ChildNode){
  const pending=[root];
  const parts:string[]=[];
  while(pending.length){
    const node=pending.pop()!;
    if('value' in node)parts.push(node.value);
    else if('tagName' in node&&!['script','style','template'].includes(node.tagName)){
      if(['br','div','li','p','section','h1','h2','h3'].includes(node.tagName)) parts.push('\n');
      for(let i=node.childNodes.length-1;i>=0;i--)pending.push(node.childNodes[i]);
    }
  }
  return parts.join('');
}
export const dailyTools:Tool[]=[
  {id:"json-keys",category:"code",title:["Extraer claves JSON","Extract JSON keys"],
    description:["Enumera las claves de nivel superior de un objeto JSON.","List the top-level keys of a JSON object."],
    example:"{\"red\":1,\"blue\":2}",expected:"red\nblue",
    run:s=>Object.keys(record(s)).join('\n')},
  {id:"json-sort-keys",category:"code",title:["Ordenar claves JSON","Sort JSON keys"],
    description:["Ordena las claves de objetos JSON en todos los niveles. Mantiene el orden de los arrays.","Sort JSON object keys at every level. Array order is preserved."],
    example:"{\"b\":2,\"a\":{\"d\":4,\"c\":3}}",expected:"{\n  \"a\": {\n    \"c\": 3,\n    \"d\": 4\n  },\n  \"b\": 2\n}",
    run:s=>JSON.stringify(JSON.parse(s),(_key,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.keys(value).sort().map(key=>[key,value[key]])):value,2)},
  {id:"jwt-reader",category:"security",title:["Leer contenido de JWT","Read JWT claims"],
    description:["Muestra las declaraciones JSON de un JWT de tres partes. La lectura no verifica su firma.","Display the JSON claims in a three-part JWT. Reading does not verify its signature."],
    example:"eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.",expected:"{\n  \"sub\": \"1\"\n}",
    run:s=>{const parts=s.trim().split('.');if(parts.length!==3||!parts[0]||!parts[1]||parts.some(part=>!/^[\w-]*$/.test(part)))throw Error('Invalid JWT');const binary=atob(parts[1].replace(/-/g,'+').replace(/_/g,'/'));return JSON.stringify(record(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(binary,c=>c.charCodeAt(0)))),null,2);}},
  {id:"html-to-text",category:"files",title:["Extraer texto de HTML","Extract HTML text"],
    description:["Extrae texto del árbol de un fragmento HTML y omite scripts, estilos y contenido de plantillas.","Extract text from the HTML tree, skipping scripts, styles and template contents."],
    example:"<p>Hola <b>mundo</b>.</p>",expected:"Hola mundo.",
    run:async s=>{const {parseFragment}=await import('parse5');const fragment=parseFragment(s);return fragment.childNodes.map(htmlText).join('').replace(/\n(?:[ \t]*\n)+/g,'\n').trim();}},
  {id:"normalize-spaces",category:"text",title:["Normalizar espacios","Normalize whitespace"],
    description:["Reduce cada secuencia de espacios y saltos de línea a un espacio.","Collapse whitespace and newlines into a single space."],
    example:" uno  \n dos ",expected:"uno dos",
    run:s=>s.trim().replace(/\s+/gu,' ')},
  {id:"compare-lists",category:"text",title:["Comparar listas","Compare lists"],
    description:["Separa dos listas con una línea vacía para ver los elementos exclusivos de cada lista.","Separate two lists with a blank line to see items exclusive to each."],
    example:"a\nb\n\nb\nc",expected:"- a\n+ c",
    run:s=>{const parts=s.trim().split(/\r?\n[ \t]*\r?\n/);if(parts.length!==2)throw Error('Expected two lists');const [a,b]=parts.map(part=>new Set(part.split(/\r?\n/)));return [...Array.from(a).filter(x=>!b.has(x)).map(x=>'- '+x),...Array.from(b).filter(x=>!a.has(x)).map(x=>'+ '+x)].join('\n');}},
  {id:"line-frequency",category:"text",title:["Frecuencia de líneas","Line frequency"],
    description:["Cuenta apariciones de líneas no vacías y ordena por frecuencia.","Count nonblank line occurrences and sort by frequency."],
    example:"blue\nred\nblue",expected:"2\tblue\n1\tred",
    run:s=>{const counts=new Map<string,number>();for(const line of s.split(/\r?\n/))if(line.trim())counts.set(line,(counts.get(line)??0)+1);return [...counts].sort((a,b)=>b[1]-a[1]).map(([line,n])=>n+'\t'+line).join('\n');}},
  {id:"reverse-graphemes",category:"text",title:["Invertir caracteres","Reverse characters"],
    description:["Invierte caracteres visibles Unicode sin separar los emoji compuestos.","Reverse visible Unicode characters without splitting compound emoji."],
    example:"a👩‍💻b",expected:"b👩‍💻a",
    run:s=>[...new Intl.Segmenter().segment(s)].map(x=>x.segment).reverse().join('')},
  {id:"reduce-fraction",category:"math",title:["Simplificar fracciones","Reduce a fraction"],
    description:["Simplifica una fracción de dos enteros y normaliza el signo.","Reduce a fraction of two integers and normalize its sign."],
    example:"-42/-56",expected:"3/4",
    run:s=>{const parts=/^\s*([+-]?\d{1,100})\s*\/\s*([+-]?\d{1,100})\s*$/.exec(s);if(!parts)throw Error('Invalid fraction');let a=BigInt(parts[1]),b=BigInt(parts[2]);if(b===0n)throw Error('Zero denominator');if(b<0n){a=-a;b=-b;}let x=a<0n?-a:a,y=b;while(y)[x,y]=[y,x%y];return (a/x)+'/'+(b/x);}},
  {id:"linear-equation",category:"math",title:["Resolver ecuación lineal","Solve a linear equation"],
    description:["Introduce a, b y c para despejar x en ax + b = c. Se requiere a distinto de cero.","Enter a, b and c to solve ax + b = c. Requires nonzero a."],
    example:"2 3 9",expected:"3",
    run:s=>{const [a,b,c]=numeric(s,3);if(a===0)throw Error('Degenerate equation');return finite((c-b)/a);}},
  {id:"percent-change",category:"math",title:["Variación porcentual","Percentage change"],
    description:["Introduce valor inicial y final para calcular la variación relativa al valor inicial absoluto.","Enter starting and ending values to compute change relative to the absolute starting value."],
    example:"80 100",expected:"25%",
    run:s=>{const [a,b]=numeric(s,2);if(a===0)throw Error('Zero baseline');return finite((b-a)/Math.abs(a)*100)+'%';}},
  {id:"remove-vat",category:"finance",title:["Quitar IVA","Remove VAT"],
    description:["Introduce importe con IVA y tipo porcentual para estimar la base imponible.","Enter the VAT-inclusive amount and percentage rate to estimate the taxable base."],
    example:"121 21",expected:"100.00",
    run:s=>{const [gross,rate]=numeric(s,2);if(gross<0||rate<0)throw Error('Invalid rate');return Number(finite(gross/(1+rate/100))).toFixed(2);}},
  {id:"weeks-between",category:"time",title:["Semanas ISO de una fecha","ISO week number"],
    description:["Indica el año y la semana ISO de una fecha AAAA-MM-DD.","Find the ISO week year and number of a YYYY-MM-DD date."],
    example:"2021-01-01",expected:"2020-W53",
    run:s=>{const d=iso(s.trim());d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));const year=d.getUTCFullYear();const start=new Date(d);start.setUTCMonth(0,1);const week=Math.floor((+d-+start)/604800000)+1;return String(year).padStart(4,'0')+'-W'+String(week).padStart(2,'0');}},
  {id:"calendar-age",category:"time",title:["Calcular edad en años","Age in completed years"],
    description:["Introduce fecha de nacimiento y fecha de referencia. Para el 29 de febrero se cumple el año el 1 de marzo en años no bisiestos.","Enter a birth date and a reference date. For February 29 births, an additional year completes on March 1 in non-leap years."],
    example:"2000-02-29 2025-02-28",expected:"24",
    run:s=>{const parts=s.trim().split(/\s+/);if(parts.length!==2)throw Error('Expected two dates');const birth=iso(parts[0]),end=iso(parts[1]);if(end<birth)throw Error('Date order');return String(end.getUTCFullYear()-birth.getUTCFullYear()-Number(parts[1].slice(5)<parts[0].slice(5)));}},
  {id:"srgb-hsl",category:"design",title:["Color HEX a HSL","HEX to HSL color"],
    description:["Expresa un color HEX como matiz, saturación y luminosidad CSS.","Express a HEX color as CSS hue, saturation and lightness."],
    example:"#00ff00",expected:"hsl(120deg 100% 50%)",
    run:s=>{let hex=s.trim().replace(/^#/,'');if(!/^(?:[\da-f]{3}|[\da-f]{6})$/i.test(hex))throw Error('Invalid color');if(hex.length===3)hex=[...hex].map(c=>c+c).join('');const [r,g,b]=hex.match(/../g)!.map(x=>parseInt(x,16)/255);const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min,l=(max+min)/2;const h=!delta?0:max===r?(g-b)/delta:max===g?(b-r)/delta+2:(r-g)/delta+4;const sat=delta?delta/(1-Math.abs(2*l-1)):0;return 'hsl('+round((h*60+360)%360)+'deg '+round(sat*100)+'% '+round(l*100)+'%)';}},
  {id:"random-integer",category:"productivity",title:["Generar enteros aleatorios","Random integer generator"],
    description:["Introduce mínimo, máximo y cantidad. Admite hasta 100 resultados independientes con repetición.","Enter a minimum, maximum and count. Supports up to 100 independent results with repetition."],
    example:"1 6 12",
    run:s=>{const [min,max,count]=numeric(s,3);const span=max-min+1;if(![min,max,count].every(Number.isSafeInteger)||span<1||span>2**32||count<1||count>100)throw Error('Random range');const limit=2**32-2**32%span;const buf=new Uint32Array(1);return Array.from({length:count},()=>{do{crypto.getRandomValues(buf);}while(buf[0]>=limit);return min+buf[0]%span;}).join('\n');}},
];
