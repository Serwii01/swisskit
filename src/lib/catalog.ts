import { dailyTools } from './daily-tools.ts';
import { structuredTools } from './structured-tools.ts';
import { extraTools } from './extra-tools.ts';
export const languages = ['es', 'en'] as const;
export type Lang = typeof languages[number];
type Label = readonly [string, string];
export const tr = (lang: Lang, label: Label) => label[lang === 'es' ? 0 : 1];
export const categories = {
  text: ['Texto', 'Text'], code: ['Programación', 'Programming'], web: ['Web y SEO', 'Web and SEO'],
  security: ['Seguridad', 'Security'], math: ['Matemáticas', 'Math'], finance: ['Finanzas', 'Finance'],
  time: ['Fechas', 'Dates'], units: ['Conversores', 'Converters'], design: ['Diseño', 'Design'],
  productivity: ['Productividad', 'Productivity'], image: ['Imágenes', 'Images'], files: ['Archivos', 'Files'],
  pdf: ['PDF', 'PDF'], audio: ['Audio', 'Audio'], video: ['Vídeo','Video'],
} satisfies Record<string, Label>;
export type Category = keyof typeof categories;
type Operation = (input: string) => string | Promise<string>;
export type Tool = {
  id: string; category: Category; title: Label; description: Label; example: string;
  output?: 'svg' | 'csv'; expected?: string; run?: Operation; file?: 'image' | 'zip' | 'unzip' | 'pdf' | 'audio' | 'video' | 'pdf-extract' | 'pdf-rotate' | 'pdf-split' | 'pdf-number' | 'pdf-images' | 'rename' | 'checksum';
  keywords?: string;
};
const lines = (s: string) => s.split(/\r?\n/);
const number = (s: string) => {
  const n = Number(s.trim());
  if (!s.trim() || !Number.isFinite(n)) throw new Error('Invalid number');
  return n;
};
const numbers = (s: string) => s.trim().split(/[\s,]+/).map(number);
const binary = (s: string, operation: (a: number,b: number) => number) => {
  const values = numbers(s);
  if (values.length !== 2) throw new Error('Expected two numbers');
  return String(operation(values[0], values[1]));
};
const date = (s: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error('ISO date required');
  const d = new Date(s + 'T00:00:00Z');
  if (d.toISOString().slice(0,10) !== s) throw new Error('Invalid date');
  return d;
};
const utf8 = new TextEncoder();
const encode64 = (s: string) => btoa(Array.from(utf8.encode(s), b => String.fromCharCode(b)).join(''));
const decode64 = (s: string) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
const row = (id: string, category: Category, title: Label, description: Label, example: string, expected: string, run: Operation, keywords?: string): Tool =>
  ({id, category, title, description, example, expected, run, keywords});
export const tools: Tool[] = [
  ...dailyTools,
  ...structuredTools,
  { id:'split-pdf',category:'pdf',title:['Dividir PDF en páginas','Split PDF into pages'],description:['Crea un PDF de una página por cada página original y los descarga juntos en ZIP.','Create one single-page PDF for each source page and download them together as a ZIP.'],example:'',file:'pdf-split'},
  { id:'number-pdf',category:'pdf',title:['Numerar páginas PDF','Number PDF pages'],description:['Añade un número consecutivo en el margen inferior de cada página.','Add sequential numbers to the bottom margin of each page.'],example:'',file:'pdf-number'},
  { id:'images-to-pdf',category:'pdf',title:['Imágenes a PDF','Images to PDF'],description:['Combina JPEG y PNG en un PDF con una imagen por página centrada en papel A4.','Combine JPEG and PNG images into a PDF with one image centered on each A4 page.'],example:'',file:'pdf-images'},
  { id:'checksum-file',category:'security',title:['Checksum SHA-256 de archivos','File SHA-256 checksum'],description:['Calcula SHA-256 para cada archivo y descarga los resultados en texto.','Compute SHA-256 for each file and download the results as text.'],example:'',file:'checksum'},
  { id:'rename-batch',category:'files',title:['Renombrar archivos por lotes','Batch rename files'],description:['Aplica un prefijo y una numeración consecutiva, conserva las extensiones y descarga un ZIP.','Apply a prefix and sequential numbers, preserve extensions and download a ZIP.'],example:'',file:'rename'},

  ...extraTools,
  { id:'extract-pdf-pages',category:'pdf',title:['Extraer páginas de PDF','Extract PDF pages'],description:['Crea un PDF con las páginas o rangos elegidos, en el orden indicado.','Create a PDF from selected pages or ranges, in the specified order.'],example:'',file:'pdf-extract'},
  { id:'rotate-pdf',category:'pdf',title:['Rotar PDF','Rotate PDF'],description:['Gira todas las páginas de un PDF en sentido horario.','Rotate every page of a PDF clockwise.'],example:'',file:'pdf-rotate'},
  { id:'video-frame',category:'video',title:['Extraer fotograma de vídeo','Extract video frame'],description:['Captura un fotograma PNG en un instante indicado en segundos.','Capture a PNG frame at a timestamp in seconds.'],example:'',file:'video'},

  row('word-count','text',['Contar palabras','Word counter'],['Cuenta palabras y números con segmentación Unicode.','Count words and numbers using Unicode segmentation.'],'Hola mundo','2',s=>String([...new Intl.Segmenter(undefined,{granularity:'word'}).segment(s)].filter(x=>x.isWordLike).length),'contador wordcount'),
  row('character-count','text',['Contar caracteres','Character counter'],['Cuenta símbolos visibles, incluidos emoji compuestos.','Count visible symbols, including compound emoji.'],'a👩‍💻','2',s=>String([...new Intl.Segmenter().segment(s)].length)),
  row('line-count','text',['Contar líneas','Line counter'],['Cuenta líneas, incluida una última línea vacía.','Count lines, including a final empty line.'],'a\nb','2',s=>String(s ? lines(s).length : 0)),
  row('sort-lines','text',['Ordenar líneas','Sort lines'],['Ordena líneas de forma natural, teniendo en cuenta números.','Sort lines naturally, taking numbers into account.'],'x10\nx2','x2\nx10',s=>lines(s).sort(new Intl.Collator('en',{numeric:true}).compare).join('\n')),
  row('deduplicate-lines','text',['Quitar líneas repetidas','Remove duplicate lines'],['Conserva la primera aparición de cada línea.','Keep the first occurrence of each line.'],'a\nb\na','a\nb',s=>[...new Set(lines(s))].join('\n')),
  row('trim-lines','text',['Recortar espacios','Trim whitespace'],['Elimina espacios al principio y al final de cada línea.','Strip whitespace from the start and end of each line.'],' a \n b ','a\nb',s=>lines(s).map(x=>x.trim()).join('\n')),
  row('remove-empty-lines','text',['Quitar líneas vacías','Remove blank lines'],['Elimina líneas vacías o compuestas solo por espacios.','Remove empty and whitespace-only lines.'],'a\n \nb','a\nb',s=>lines(s).filter(x=>x.trim()).join('\n')),
  row('uppercase','text',['Pasar a mayúsculas','Convert to uppercase'],['Convierte letras Unicode a mayúsculas.','Convert Unicode letters to uppercase.'],'áé','ÁÉ',s=>s.toUpperCase()),
  row('lowercase','text',['Pasar a minúsculas','Convert to lowercase'],['Convierte letras Unicode a minúsculas.','Convert Unicode letters to lowercase.'],'ÁÉ','áé',s=>s.toLowerCase()),
  row('slug','text',['Crear un slug','Slug generator'],['Crea un segmento de URL ASCII a partir de un título.','Create an ASCII URL segment from a title.'],'Guía de diseño','guia-de-diseno',s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')),
  row('extract-emails','text',['Extraer correos','Extract email addresses'],['Recoge direcciones convencionales sin duplicados.','Collect conventional email addresses without duplicates.'],'Escribe a hi@example.com','hi@example.com',s=>[...new Set(s.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi))].join('\n')),
  row('extract-urls','text',['Extraer URL','Extract URLs'],['Extrae direcciones HTTP y HTTPS separadas por espacios.','Extract whitespace-delimited HTTP and HTTPS addresses.'],'Visita https://example.com','https://example.com',s=>[...new Set(s.match(/https?:\/\/[^\s<>"']+/gi))].join('\n')),
  row('format-json','code',['Formatear JSON','Format JSON'],['Valida JSON y aplica sangría de dos espacios.','Validate JSON and indent it with two spaces.'],'{"a":1}','{\n  "a": 1\n}',s=>JSON.stringify(JSON.parse(s),null,2),'pretty json parser'),
  row('minify-json','code',['Minificar JSON','Minify JSON'],['Valida JSON y elimina el espacio de formato.','Validate JSON and remove formatting whitespace.'],'{ "a": 1 }','{"a":1}',s=>JSON.stringify(JSON.parse(s))),
  row('format-xml','code',['Validar XML','Validate XML'],['Comprueba que un documento XML esté bien formado en el navegador.','Check whether an XML document is well-formed in your browser.'],'<items><item/></items>','<items><item/></items>',s=>{
    const doc = new DOMParser().parseFromString(s,'application/xml');
    if(doc.getElementsByTagNameNS('http://www.mozilla.org/newlayout/xml/parsererror.xml','parsererror').length) throw new Error('Invalid XML');
    return new XMLSerializer().serializeToString(doc);
  }),
  row('base64-encode','files',['Codificar Base64','Encode Base64'],['Representa texto UTF-8 como Base64.','Represent UTF-8 text as Base64.'],'café','Y2Fmw6k=',encode64),
  row('base64-decode','files',['Decodificar Base64','Decode Base64'],['Recupera texto UTF-8 desde Base64 estándar.','Recover UTF-8 text from standard Base64.'],'Y2Fmw6k=','café',decode64),
  row('encode-url','web',['Codificar URL','URL encode'],['Escapa un valor para incluirlo en una URL.','Escape a value for use inside a URL.'],'café & té','caf%C3%A9%20%26%20t%C3%A9',encodeURIComponent),
  row('decode-url','web',['Decodificar URL','URL decode'],['Descodifica un componente escapado de una URL.','Decode an escaped URL component.'],'caf%C3%A9','café',decodeURIComponent),
  row('utm-builder','web',['Crear enlaces UTM','UTM link builder'],['Introduce URL, fuente, medio y campaña en líneas separadas.','Enter URL, source, medium and campaign on separate lines.'],'https://example.com\nnewsletter\nemail\nwinter','https://example.com/?utm_source=newsletter&utm_medium=email&utm_campaign=winter',s=>{
    const [address,source,medium,campaign] = lines(s).map(x=>x.trim());
    const url = new URL(address);
    if(!['http:','https:'].includes(url.protocol) || !source || !medium || !campaign) throw new Error('Missing campaign data');
    Object.entries({utm_source:source,utm_medium:medium,utm_campaign:campaign}).forEach(([key,value])=>url.searchParams.set(key,value));
    return url.href;
  }),
  row('sha256','security',['Hash SHA-256','SHA-256 hash'],['Calcula el resumen SHA-256 de texto UTF-8.','Compute the SHA-256 digest of UTF-8 text.'],'abc','ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',utf8.encode(s))),x=>x.toString(16).padStart(2,'0')).join('')),
  row('hex-text','files',['Texto a hexadecimal','Text to hexadecimal'],['Muestra los bytes UTF-8 como pares hexadecimales.','Display UTF-8 bytes as hexadecimal pairs.'],'é','c3a9',s=>Array.from(utf8.encode(s),n=>n.toString(16).padStart(2,'0')).join('')),
  row('percentage','math',['Calcular porcentajes','Percentage calculator'],['Introduce el porcentaje y la base separados por un espacio.','Enter the percentage and base separated by a space.'],'20 150','30',s=>binary(s,(a,b)=>a*b/100)),
  row('mean','math',['Media aritmética','Arithmetic mean'],['Introduce números separados por espacios o comas.','Enter numbers separated by spaces or commas.'],'1 2 6','3',s=>{const a=numbers(s);return String(a.reduce((sum,n)=>sum+n,0)/a.length);}),
  row('median','math',['Mediana','Median'],['Encuentra el centro de una lista numérica.','Find the middle of a numeric list.'],'9 1 4 2','3',s=>{const a=numbers(s).sort((a,b)=>a-b);return String(a[(a.length-1)>>1]/2+a[a.length>>1]/2);}),
  row('vat','finance',['Añadir IVA','Add VAT'],['Introduce importe base y tipo de IVA en porcentaje.','Enter the base amount and the VAT rate as a percentage.'],'100 21','121.00',s=>binary(s,(a,b)=>a*(1+b/100)).includes('Infinity') ? (()=>{throw new Error('Out of range')})() : Number(binary(s,(a,b)=>a*(1+b/100))).toFixed(2)),
  row('discount','finance',['Aplicar descuento','Discount calculator'],['Introduce precio y porcentaje de descuento.','Enter the price and discount percentage.'],'80 25','60.00',s=>Number(binary(s,(a,b)=>{if(b<0||b>100)throw new Error('Invalid discount');return a*(1-b/100);})).toFixed(2)),
  row('date-difference','time',['Días entre fechas','Days between dates'],['Introduce dos fechas AAAA-MM-DD separadas por un espacio.','Enter two YYYY-MM-DD dates separated by a space.'],'2024-02-28 2024-03-01','2',s=>{const a=s.trim().split(/\s+/);if(a.length!==2)throw new Error('Expected two dates');return String((+date(a[1])-+date(a[0]))/86400000);}),
  row('unix-date','time',['Unix a fecha','Unix timestamp to date'],['Convierte segundos Unix a una fecha ISO en UTC.','Convert Unix seconds into an ISO date in UTC.'],'0','1970-01-01T00:00:00.000Z',s=>new Date(number(s)*1000).toISOString()),
  row('temperature','units',['Celsius a Fahrenheit','Celsius to Fahrenheit'],['Introduce una temperatura en grados Celsius.','Enter a temperature in degrees Celsius.'],'100','212',s=>String(number(s)*9/5+32)),
  row('aspect-ratio','design',['Relación de aspecto','Aspect ratio'],['Introduce ancho y alto enteros para simplificar la proporción.','Enter integer width and height to simplify their ratio.'],'1920 1080','16:9',s=>{const a=numbers(s);if(a.length!==2||a.some(n=>!Number.isSafeInteger(n)||n<1))throw new Error('Expected positive integers');let [x,y]=a;while(y)[x,y]=[y,x%y];return a.map(n=>n/x).join(':');}),
  row('hex-rgb','design',['Color HEX a RGB','HEX to RGB'],['Convierte un hexadecimal de tres o seis dígitos a RGB.','Convert a three- or six-digit hexadecimal color to RGB.'],'#e32','rgb(238, 51, 34)',s=>{let h=s.trim().replace(/^#/,''); if(!/^(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(h))throw new Error('Invalid color');if(h.length===3)h=[...h].map(c=>c.repeat(2)).join('');return 'rgb('+h.match(/../g)!.map(x=>parseInt(x,16)).join(', ')+')';}),
  { id:'uuid', category:'productivity',title:['Generar UUID','UUID generator'],description:['Genera identificadores aleatorios UUID v4. Introduce una cantidad de 1 a 100.','Generate random UUID v4 identifiers. Enter a count between 1 and 100.'],example:'3',run:s=>{const n=number(s);if(!Number.isInteger(n)||n<1||n>100)throw new Error('Expected 1–100');return Array.from({length:n},()=>crypto.randomUUID()).join('\n');}},
  { id:'password',category:'security',title:['Generar contraseña','Password generator'],description:['Genera una contraseña aleatoria. Introduce una longitud entre 12 y 128.','Generate a random password. Enter a length between 12 and 128.'],example:'24',run:s=>{const n=number(s);if(!Number.isInteger(n)||n<12||n>128)throw new Error('Expected 12–128');const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';return Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>alphabet[x&63]).join('');}},
  { id:'image-flow',category:'image',title:['SwissKit Flow para imágenes','SwissKit Image Flow'],description:['Redimensiona, convierte y ajusta la calidad de varias imágenes en un solo flujo. La exportación elimina los metadatos de origen.','Resize, convert and adjust the quality of several images in one flow. Export strips source metadata.'],example:'',file:'image',keywords:'webp jpg png jpeg resize compress redimensionar convertir comprimir exif'},
  { id:'create-zip',category:'files',title:['Crear ZIP','Create ZIP'],description:['Empaqueta archivos en un ZIP descargable.','Package files into a downloadable ZIP.'],example:'',file:'zip'},
  { id:'extract-zip',category:'files',title:['Extraer ZIP','Extract ZIP'],description:['Abre un ZIP y descarga los archivos por separado.','Open a ZIP and download its files separately.'],example:'',file:'unzip'},
  { id:'merge-pdf',category:'pdf',title:['Unir PDF','Merge PDF'],description:['Copia las páginas de varios PDF en un documento en el orden de selección.','Copy the pages of multiple PDFs into one document in selection order.'],example:'',file:'pdf'},
  { id:'audio-to-wav',category:'audio',title:['Convertir audio a WAV','Convert audio to WAV'],description:['Decodifica el audio con el navegador y exporta WAV PCM de 16 bits.','Decode audio in your browser and export 16-bit PCM WAV.'],example:'',file:'audio'},
];
export const categoryEntries = Object.entries(categories) as [Category, Label][];
export const toolPath = (lang: Lang, id: string) => '/' + lang + '/tools/' + id + '/';
export const categoryPath = (lang: Lang, id: string) => '/' + lang + '/categories/' + id + '/';
