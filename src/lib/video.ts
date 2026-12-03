import type {Output} from './file-engine';
function when(video:HTMLVideoElement,event:string,signal:AbortSignal){
  return new Promise<void>((resolve,reject)=>{
    const cleanup=()=>{clearTimeout(timer);video.removeEventListener(event,ready);video.removeEventListener('error',failed);signal.removeEventListener('abort',failed);};
    const ready=()=>{cleanup();resolve();};
    const failed=()=>{cleanup();reject(new Error('Video decoding failed'));};
    const timer=setTimeout(failed,15000);
    if(signal.aborted){failed();return;}
    video.addEventListener(event,ready);video.addEventListener('error',failed);signal.addEventListener('abort',failed);
  });
}
export async function videoFrame(file:File,timestamp:number,signal:AbortSignal):Promise<Output>{
  const video=document.createElement('video');video.muted=true;video.preload='auto';
  const url=URL.createObjectURL(file);
  try{
    const ready=when(video,'loadeddata',signal);
    video.src=url;
    await ready;
    if(!Number.isFinite(timestamp)||timestamp<0||timestamp>=video.duration)throw Error('Invalid timestamp');
    if(!video.videoWidth||!video.videoHeight||video.videoWidth*video.videoHeight>16_000_000)throw Error('Video dimensions');
    if(timestamp!==0){
      const seeked=when(video,'seeked',signal);
      video.currentTime=timestamp;
      await seeked;
    }
    const canvas=document.createElement('canvas');canvas.width=video.videoWidth;canvas.height=video.videoHeight;
    canvas.getContext('2d')!.drawImage(video,0,0);
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(Error('PNG encoding failed')),'image/png'));
    return {name:'frame.png',blob};
  }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url);}
}
