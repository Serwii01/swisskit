import {archiveNames,stem,type Output} from './file-engine';
export function wav(buffer:Pick<AudioBuffer,'sampleRate'|'numberOfChannels'|'length'|'getChannelData'>){
  const {length,numberOfChannels:channels,sampleRate}=buffer;
  const bytes=length*channels*2;
  if(channels<1||channels>2||bytes>40*1024*1024)throw new Error('Audio limit');
  const output=new ArrayBuffer(44+bytes);
  const view=new DataView(output);
  const ascii=(offset:number,s:string)=>{for(const [i,c] of [...s].entries())view.setUint8(offset+i,c.charCodeAt(0));};
  ascii(0,'RIFF');view.setUint32(4,36+bytes,true);ascii(8,'WAVE');ascii(12,'fmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels,true);
  view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*channels*2,true);
  view.setUint16(32,channels*2,true);view.setUint16(34,16,true);ascii(36,'data');view.setUint32(40,bytes,true);
  const samples=Array.from({length:channels},(_,i)=>buffer.getChannelData(i));
  for(let i=0;i<length;i++){
    for(let c=0;c<channels;c++){
      const n=Math.max(-1,Math.min(1,samples[c][i]));
      view.setInt16(44+(i*channels+c)*2,Math.round(n*(n<0?32768:32767)),true);
    }
  }
  return output;
}
export async function convertAudio(files:File[],cancelled:()=>boolean,progress:(done:number,total:number)=>void):Promise<Output[]>{
  const context=new AudioContext();
  const names=archiveNames(files.map(file=>stem(file.name)+'.wav'));
  const outputs:Output[]=[];
  let total=0;
  try{
    for(const [index,file] of files.entries()){
      if(cancelled())break;
      const decoded=await context.decodeAudioData(await file.arrayBuffer());
      if(cancelled())break;
      const result=wav(decoded);total+=result.byteLength;
      if(total>60*1024*1024)throw new Error('Audio output limit');
      outputs.push({name:names[index],blob:new Blob([result],{type:'audio/wav'})});
      progress(index+1,files.length);
    }
  }finally{await context.close();}
  return outputs;
}
