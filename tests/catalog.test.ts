import {describe,expect,it} from 'vitest';
import {tools,categories} from '../src/lib/catalog';
import {archiveNames} from '../src/lib/file-engine';
import {wav} from '../src/lib/audio';
describe('catalog',()=>{
  it('has unique IDs and a tool in every published category',()=>{
    expect(new Set(tools.map(t=>t.id)).size).toBe(tools.length);
    expect(new Set(tools.map(t=>t.category))).toEqual(new Set(Object.keys(categories)));
  });
  for(const tool of tools.filter(t=>t.run && t.expected!==undefined && t.id!=='format-xml')){
    it(tool.id,async()=>expect(await tool.run!(tool.example)).toBe(tool.expected));
  }
  it('rejects invalid calendar dates',()=>expect(()=>tools.find(t=>t.id==='date-difference')!.run!('2024-02-31 2024-03-01')).toThrow());
  it('returns independently generated valid UUIDs',async()=>{
    const result=(await tools.find(t=>t.id==='uuid')!.run!('10')).split('\n');
    expect(new Set(result).size).toBe(10);
    for(const id of result)expect(id).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  });
  it('generates passwords at the requested length',async()=>{
    expect(await tools.find(t=>t.id==='password')!.run!('32')).toMatch(/^[\w-]{32}$/);
  });
  it('sanitizes ZIP names and avoids collisions',()=>{
    expect(archiveNames(['../file.txt','FILE.txt','file-2.txt','a\\b?.zip'])).toEqual(['file.txt','FILE-2.txt','file-2-2.txt','b_.zip']);
  });
  it('writes little-endian PCM with correct clipping',()=>{
    const buffer=wav({sampleRate:8000,numberOfChannels:1,length:3,getChannelData:()=>Float32Array.of(-2,0,2)});
    const view=new DataView(buffer);
    expect(new TextDecoder().decode(buffer.slice(0,4))).toBe('RIFF');
    expect(view.getUint32(40,true)).toBe(6);
    expect([44,46,48].map(offset=>view.getInt16(offset,true))).toEqual([-32768,0,32767]);
  });
});
