import {archiveNames,makeZip,stem,type Job,type Output} from './file-engine';
const mib=1024*1024;
export async function images(job:Job,update:(done:number,total:number)=>void,mode:'worker'|'page'='worker',cancelled=()=>false):Promise<Output[]>{
  const {files,format,maxSide,quality}=job;
  if(!['png','jpeg','webp'].includes(format??'')||!Number.isInteger(maxSide)||maxSide<1||maxSide>4096||!(quality>=0.01&&quality<=1)) throw new Error('Invalid image settings');
  const items:Output[]=[];
  const names=archiveNames(files.map(file=>stem(file.name)+'.'+format));
  let bytes=0;
  for(const [index,file] of files.entries()){
    if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('Unsupported image');
    const data=new Uint8Array(await file.arrayBuffer());
    if(file.type==='image/webp' && (data[20]&2) && new TextDecoder().decode(data.subarray(12,16))==='VP8X')throw new Error('Animation');
    if(file.type==='image/png'){
      const view=new DataView(data.buffer);
      for(let pos=8;pos+12<=data.length;){
        if(view.getUint32(pos+4)===0x6163544c)throw new Error('Animation');
        pos+=12+view.getUint32(pos);
      }
    }
    if(cancelled())return [];
    const fallback=mode==='page'?await import('./image-fallback'):undefined;
    const bitmap=fallback?await fallback.decodeImage(file):await createImageBitmap(file);
    try{
      if(bitmap.width*bitmap.height>16_000_000)throw new Error('Image dimensions');
      const scale=Math.min(1,maxSide/Math.max(bitmap.width,bitmap.height));
      const width=Math.max(1,Math.round(bitmap.width*scale));
      const height=Math.max(1,Math.round(bitmap.height*scale));
      const html=fallback?.htmlCanvas(width,height);
      const canvas=html?undefined:new OffscreenCanvas(width,height);
      const ctx=html?.context??canvas!.getContext('2d')!;
      if(format==='jpeg'){ctx.fillStyle='white';ctx.fillRect(0,0,width,height);}
      ctx.drawImage(bitmap,0,0,width,height);
      const type='image/'+format;
      const blob=await (html?html.encode(type,quality):canvas!.convertToBlob({type,quality}));
      if(cancelled())return [];
      bytes+=blob.size;
      if(blob.type!=='image/'+format||bytes>60*mib)throw new Error('Image export limit');
      items.push({name:names[index],blob,index});
    }finally{if('close' in bitmap)bitmap.close();}
    update(index+1,files.length);
  }
  if(items.length>1)items.push(await makeZip(items));
  return items;
}
