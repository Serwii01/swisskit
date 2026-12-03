import { images } from './images';
import { archiveNames,makeZip,parsePages,safeName,stem,type Job,type Output } from './file-engine';
const update=(done:number,total:number)=>postMessage({done,total});
const mib=1024*1024;
async function process(job:Job):Promise<Output[]>{
  const {kind,files}=job;
  if(!files.length||files.length>25||files.reduce((sum,file)=>sum+file.size,0)>40*mib)throw new Error('File limit');
  if(kind==='image') return images(job,update);
  if(kind==='zip') return [await makeZip(files.map(file=>({name:file.name,blob:file})))];
  if(kind==='unzip'){
    const {unzipSync}=await import('fflate');
    let size=0,count=0;
    const entries=unzipSync(new Uint8Array(await files[0].arrayBuffer()),{filter:entry=>{
      if(entry.name.endsWith('/'))return false;
      size+=entry.originalSize;
      if(++count>250||size>60*mib)throw new Error('Extraction limit');
      return true;
    }});
    const names=archiveNames(Object.keys(entries));
    if(names.length===0)throw new Error('Empty ZIP');
    return Object.values(entries).map((data,index)=>({name:names[index],blob:new Blob([new Uint8Array(data)],{type:'application/octet-stream'})}));
  }


  if(kind==='checksum'){
    const lines:string[]=[];
    for(const [index,file] of files.entries()){
      const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
      const hex=Array.from(new Uint8Array(hash),value=>value.toString(16).padStart(2,'0')).join('');
      lines.push(hex+'  '+safeName(file.name));
      update(index+1,files.length);
    }
    return [{name:'sha256.txt',blob:new Blob([lines.join('\n')+'\n'],{type:'text/plain;charset=utf-8'})}];
  }
  if(kind==='rename'){
    const prefix=job.prefix?.trim();
    if(!prefix||prefix.length>50||safeName(prefix)!==prefix)throw new Error('Invalid prefix');
    return [await makeZip(files.map((file,index)=>({
      blob:file,name:prefix+'-'+String(index+1).padStart(2,'0')+safeName(file.name).slice(stem(safeName(file.name)).length),
    })))];
  }
  if(kind==='pdf-split'||kind==='pdf-number'){
    const {PDFDocument,StandardFonts}=await import('pdf-lib');
    const source=await PDFDocument.load(await files[0].arrayBuffer(),{updateMetadata:false});
    const total=source.getPageCount();
    if(total<1||total>250)throw new Error('PDF page limit');
    if(kind==='pdf-number'){
      const font=await source.embedFont(StandardFonts.Helvetica);
      for(const [index,page] of source.getPages().entries()){
        const label=String(index+1);
        const box=page.getCropBox();
        const size=Math.min(10,box.height/12,box.width/(label.length+2));
        const x=box.x+(box.width-font.widthOfTextAtSize(label,size))/2;
        page.drawText(label,{x,y:box.y+size,size,font});
      }
      return [{name:'numbered.pdf',blob:new Blob([new Uint8Array(await source.save())],{type:'application/pdf'})}];
    }
    const parts:Output[]=[];
    let size=0;
    for(const index of source.getPageIndices()){
      const part=await PDFDocument.create();
      const [page]=await part.copyPages(source,[index]);
      part.addPage(page);
      const data=new Uint8Array(await part.save());
      size+=data.byteLength;
      if(size>60*mib)throw new Error('PDF output limit');
      parts.push({name:'page-'+(index+1)+'.pdf',blob:new Blob([data],{type:'application/pdf'})});
      update(index+1,total);
    }
    return [await makeZip(parts)];
  }
  if(kind==='pdf-images'){
    const {PDFDocument,PageSizes}=await import('pdf-lib');
    const output=await PDFDocument.create();
    for(const [index,file] of files.entries()){
      if(!['image/jpeg','image/png'].includes(file.type))throw new Error('Unsupported file');
      const data=await file.arrayBuffer();
      const image=file.type==='image/png'?await output.embedPng(data):await output.embedJpg(data);
      if(image.width*image.height>16_000_000)throw new Error('Image limit');
      const page=output.addPage(PageSizes.A4);
      const {width,height}=page.getSize();
      const fit=image.scaleToFit(width-48,height-48);
      page.drawImage(image,{...fit,x:(width-fit.width)/2,y:(height-fit.height)/2});
      update(index+1,files.length);
    }
    return [{name:'images.pdf',blob:new Blob([new Uint8Array(await output.save())],{type:'application/pdf'})}];
  }
  if(kind==='pdf-extract'||kind==='pdf-rotate'){
    const {PDFDocument,degrees}=await import('pdf-lib');
    const source=await PDFDocument.load(await files[0].arrayBuffer(),{updateMetadata:false});
    if(kind==='pdf-rotate'){
      if(![90,180,270].includes(job.rotation??0))throw new Error('Invalid rotation');
      for(const page of source.getPages()) page.setRotation(degrees((page.getRotation().angle+job.rotation!)%360));
      return [{name:'rotated.pdf',blob:new Blob([new Uint8Array(await source.save())],{type:'application/pdf'})}];
    }
    const selected=parsePages(job.pages??'',source.getPageCount());
    const output=await PDFDocument.create();
    for(const page of await output.copyPages(source,selected))output.addPage(page);
    return [{name:'selected-pages.pdf',blob:new Blob([new Uint8Array(await output.save())],{type:'application/pdf'})}];
  }
  if(kind==='pdf'){
    const {PDFDocument}=await import('pdf-lib');
    const output=await PDFDocument.create();
    for(const [index,file] of files.entries()){
      const source=await PDFDocument.load(await file.arrayBuffer(),{updateMetadata:false});
      for(const page of await output.copyPages(source,source.getPageIndices()))output.addPage(page);
      update(index+1,files.length);
    }
    return [{name:'swisskit.pdf',blob:new Blob([new Uint8Array(await output.save())],{type:'application/pdf'})}];
  }
  throw new Error('Unknown file operation');
}
addEventListener('message',async event=>{
  try{postMessage({items:await process(event.data)});}
  catch{postMessage({error:true});}
});
