import {writeFile} from 'node:fs/promises';
import {categories,tools} from '../src/lib/catalog.ts';
let markdown='# Catálogo de SwissKit\n\n'+tools.length+' herramientas publicables en español e inglés. Cada herramienta tiene su propia ruta.\n';
for(const [id,label] of Object.entries(categories)){
  markdown+='\n## '+label[0]+'\n\n';
  for(const tool of tools.filter(item=>item.category===id)){
    markdown+='- '+tool.title[0]+' — `/es/tools/'+tool.id+'/`\n';
  }
}
await writeFile(new URL('../TOOL_CATALOG.md',import.meta.url),markdown);
