import {writeFile} from 'node:fs/promises';
import {deflateSync,crc32} from 'node:zlib';
function chunk(type,data) {
  const name=Buffer.from(type);
  const bytes=Buffer.alloc(data.length+12);
  bytes.writeUInt32BE(data.length);
  name.copy(bytes,4);data.copy(bytes,8);
  bytes.writeUInt32BE(crc32(bytes.subarray(4,-4)),bytes.length-4);
  return bytes;
}
for(const size of [192,512]){
  const header=Buffer.alloc(13);
  header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=2;
  const stride=1+3*size;
  const pixels=Buffer.alloc(stride*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=Math.abs((x+0.5)/size-0.5),dy=Math.abs((y+0.5)/size-0.5);
    const white=(dx<0.09&&dy<0.29)||(dx<0.29&&dy<0.09);
    pixels.set(white?[255,255,255]:[239,53,43],y*stride+1+x*3);
  }
  await writeFile(new URL('../public/icon-'+size+'.png',import.meta.url),Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0)),
  ]));
}
