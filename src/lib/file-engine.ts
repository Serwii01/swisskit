export type Output={name:string;blob:Blob;index?:number};
export type Job={kind:string;files:File[];maxSide:number;format?:string;quality:number;pages?:string;rotation?:number;prefix?:string};
export function parsePages(input:string,total:number){
  const indices=new Set<number>();
  for(const item of input.trim().split(',')){
    const match=/^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(item.trim());
    if(!match)throw Error('Invalid page range');
    const start=Number(match[1]),end=Number(match[2]??match[1]);
    if(start<1||start>end||end>total)throw Error('Page out of range');
    for(let page=start;page<=end;page++)indices.add(page-1);
  }
  return [...indices];
}
export const stem=(name:string)=>name.replace(/\.[^.]+$/,'') || 'file';
export function safeName(name:string){
  return name.split(/[/\\]/).pop()!.replace(/[<>:"|?*\p{Cc}]/gu,'_').replace(/^\.+|[. ]+$/g,'') || 'file';
}
export function archiveNames(names:string[]){
  const used=new Set<string>();
  return names.map(raw=>{
    const base=safeName(raw);
    const prefix=stem(base);
    const suffix=base.slice(prefix.length);
    let name=base;
    for(let i=2;used.has(name.toLowerCase());i++)name=prefix+'-'+i+suffix;
    used.add(name.toLowerCase());
    return name;
  });
}
export async function makeZip(files:Output[]):Promise<Output>{
  const {zipSync}=await import('fflate');
  const names=archiveNames(files.map(f=>f.name));
  const entries:Record<string,Uint8Array>=Object.create(null);
  for(const [index,file] of files.entries())entries[names[index]]=new Uint8Array(await file.blob.arrayBuffer());
  return {name:'swisskit.zip',blob:new Blob([new Uint8Array(zipSync(entries,{level:3}))],{type:'application/zip'})};
}
