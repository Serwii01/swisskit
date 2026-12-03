import type {Tool} from './catalog';
import {csvToJson,jsonToCsv} from './tabular.ts';
const escapeHtml=(s:string)=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function color(input:string){
  const hex=input.replace(/^#/,'');
  if(!/^([a-f0-9]{3}|[a-f0-9]{6})$/i.test(hex))throw new Error('Invalid color');
  return hex.length===3?[...hex].map(c=>c.repeat(2)).join(''):hex;
}
function luminance(hex:string){
  const channels=color(hex).match(/../g)!.map(x=>parseInt(x,16)/255).map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);
  return channels[0]*0.2126+channels[1]*0.7152+channels[2]*0.0722;
}
export const structuredTools:Tool[]=[
  {id:'csv-to-json',category:'files',title:['CSV a JSON','CSV to JSON'],description:['Convierte CSV separado por comas con encabezados en objetos JSON. Conserva los valores como texto.','Convert comma-separated CSV with headers into JSON objects. Values are preserved as strings.'],example:'name,city\nAna,"Madrid, ES"',expected:'[\n  {\n    "name": "Ana",\n    "city": "Madrid, ES"\n  }\n]',run:csvToJson},
  {id:'json-to-csv',category:'files',title:['JSON a CSV','JSON to CSV'],description:['Convierte un array de objetos con valores escalares en CSV. Protege las celdas de texto con prefijos de fórmula.','Convert an array of flat objects to CSV. Prefixes formula-like text to protect spreadsheet cells.'],example:'[{"name":"Ana","score":7}]',expected:'name,score\r\nAna,7',output:'csv',run:jsonToCsv},
  {id:'yaml-to-json',category:'code',title:['YAML a JSON','YAML to JSON'],description:['Convierte un documento YAML 1.2 a JSON. Admite claves de texto y limita la expansión de alias.','Convert one YAML 1.2 document to JSON. Supports string keys and limits alias expansion.'],example:'name: SwissKit\nstatic: true',expected:'{\n  "name": "SwissKit",\n  "static": true\n}',run:async s=>{
    const {parseDocument}=await import('yaml');
    const document=parseDocument(s,{stringKeys:true});
    if(document.errors.length||document.warnings.length)throw new Error('Invalid YAML');
    return JSON.stringify(document.toJS({maxAliasCount:30}),null,2);
  }},
  {id:'json-to-yaml',category:'code',title:['JSON a YAML','JSON to YAML'],description:['Convierte un documento JSON válido a YAML con sangría.','Convert valid JSON to indented YAML.'],example:'{"enabled":true,"count":3}',expected:'enabled: true\ncount: 3\n',run:async s=>{
    const {stringify}=await import('yaml');
    return stringify(JSON.parse(s));
  }},
  {id:'contrast-ratio',category:'web',title:['Contraste WCAG','WCAG contrast ratio'],description:['Introduce dos colores HEX separados por un espacio. Obtén su relación de contraste.','Enter two HEX colors separated by a space. Get their contrast ratio.'],example:'#000 #fff',expected:'21.00:1',run:s=>{
    const parts=s.trim().split(/\s+/);
    if(parts.length!==2)throw new Error('Expected two colors');
    const [a,b]=parts.map(luminance);
    return ((Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)).toFixed(2)+':1';
  }},
  {id:'meta-tags',category:'web',title:['Generar metadatos HTML','HTML metadata generator'],description:['Introduce título y descripción en dos líneas para generar etiquetas HTML escapadas.','Enter a title and description on two lines to generate escaped HTML tags.'],example:'SwissKit\nA & B',expected:'<title>SwissKit</title>\n<meta name="description" content="A &amp; B">',run:s=>{
    const [title,description,...rest]=s.trim().split(/\r?\n/);
    if(!title||!description||rest.length)throw new Error('Expected two lines');
    return '<title>'+escapeHtml(title)+'</title>\n<meta name="description" content="'+escapeHtml(description)+'">';
  }},
  {id:'css-gradient',category:'design',title:['Generar un degradado CSS','CSS gradient generator'],description:['Introduce ángulo en grados y dos colores HEX separados por espacios.','Enter an angle in degrees and two HEX colors, separated by spaces.'],example:'90 #fff #123456',expected:'linear-gradient(90deg, #ffffff, #123456)',run:s=>{
    const [angle,a,b,...rest]=s.trim().split(/\s+/);
    if(!angle||!Number.isFinite(Number(angle))||!a||!b||rest.length)throw Error('Invalid gradient');
    return 'linear-gradient('+Number(angle)+'deg, #'+color(a)+', #'+color(b)+')';
  }},
  {id:'qr-code',category:'productivity',title:['Generar código QR','QR code generator'],description:['Crea un QR en SVG a partir de texto o una URL. Puedes descargarlo y ampliarlo sin pérdida.','Create an SVG QR code from text or a URL. Download it and scale it without quality loss.'],example:'https://example.com',output:'svg',run:async s=>{
    if(!s.trim()||new TextEncoder().encode(s).length>1500)throw new Error('QR input limit');
    const {toString}=await import('qrcode');
    return toString(s,{type:'svg',errorCorrectionLevel:'M',margin:4});
  }},
  {id:'random-teams',category:'productivity',title:['Repartir equipos al azar','Random team generator'],description:['Escribe el número de equipos y un participante por línea. Los tamaños difieren como máximo en una persona.','Enter the number of teams and one participant per line. Team sizes differ by at most one.'],example:'2\nAna\nJo\nKim\nLuz',run:s=>{
    const [count,...lines]=s.trim().split(/\r?\n/);
    const people=lines.map(line=>line.trim()).filter(Boolean);
    const groups=Number(count);
    if(!Number.isInteger(groups)||groups<1||groups>people.length||people.length>1000)throw Error('Invalid team count');
    for(let i=people.length-1;i>0;i--){
      const limit=2**32-2**32%(i+1);
      const random=new Uint32Array(1);
      do{crypto.getRandomValues(random);}while(random[0]>=limit);
      const j=random[0]%(i+1);
      [people[i],people[j]]=[people[j],people[i]];
    }
    const teams=Array.from({length:groups},()=>[] as string[]);
    people.forEach((person,i)=>teams[i%groups].push(person));
    return teams.map((team,i)=>(i+1)+'. '+team.join(', ')).join('\n');
  }},
];
