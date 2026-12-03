export async function decodeImage(file:File):Promise<HTMLImageElement>{
  const url=URL.createObjectURL(file);
  const image=new Image();
  try{
    image.src=url;
    await image.decode();
    return image;
  }finally{URL.revokeObjectURL(url);}
}
export function htmlCanvas(width:number,height:number){
  const element=document.createElement('canvas');
  element.width=width;element.height=height;
  const context=element.getContext('2d');
  if(!context)throw new Error('Canvas unavailable');
  return {
    context,
    encode:(type:string,quality:number)=>new Promise<Blob>((resolve,reject)=>{
      element.toBlob(blob=>blob?resolve(blob):reject(new Error('Image export unavailable')),type,quality);
    }),
  };
}
