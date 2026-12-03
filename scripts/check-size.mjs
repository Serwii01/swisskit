import { readdir,stat } from 'node:fs/promises';
const root=new URL('../dist/',import.meta.url);
const files=await readdir(root,{recursive:true,withFileTypes:true});
for(const file of files.filter(entry=>entry.isFile())){
  const info=await stat(file.parentPath+'/'+file.name);
  if(info.size>25*1024*1024)throw new Error('Cloudflare Pages asset exceeds 25 MiB: '+file.name);
}
console.log('Cloudflare Pages asset sizes verified');
