import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {PDFDocument} from 'pdf-lib';
import { unzipSync,zipSync } from 'fflate';
import {tools} from '../../src/lib/catalog';
import {wav} from '../../src/lib/audio';

test('search, locale, favorite, keyboard and theme',async({page},info)=>{
  await page.goto('/es/');
  await page.screenshot({path:info.outputPath('home-desktop.png'),fullPage:true});
  await page.keyboard.press('Control+k');
  const search=page.getByRole('dialog').getByRole('searchbox');
  await expect(search).toBeFocused();
  await search.fill('formateer JSON');
  await page.getByRole('dialog').getByRole('link',{name:/Formatear JSON/}).click();
  await page.getByRole('button',{name:'Favorito'}).click();
  await expect(page.getByRole('button',{name:'Favorito'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('link',{name:'English'}).click();
  await expect(page.getByRole('heading',{name:'Format JSON',level:1})).toBeVisible();
  await page.getByRole('button',{name:'Toggle theme'}).click();
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(page.locator('#personal').getByRole('link',{name:/Format JSON/})).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:info.outputPath('home-mobile-dark.png')});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
for(const tool of tools.filter(t=>t.run)){
  test('browser example: '+tool.id,async({page})=>{
    await page.goto('/en/tools/'+tool.id+'/');
    await page.getByRole('button',{name:'Load example'}).click();
    await page.getByRole('button',{name:'Run',exact:true}).click();
    await expect(page.getByRole('status')).toHaveText('Result ready.');
    if(tool.expected!==undefined)await expect(page.getByLabel('Result',{exact:true})).toHaveValue(tool.expected.replace(/\r\n/g,'\n'));
    else await expect(page.getByLabel('Result',{exact:true})).not.toHaveValue('');
  });
}
test('image Flow converts a batch and creates a ZIP',async({page},info)=>{
  await page.goto('/en/tools/image-flow/');
  const png=Buffer.from(await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=16;canvas.height=12;
    canvas.getContext('2d')!.fillRect(0,0,16,12);
    return canvas.toDataURL('image/png').split(',')[1];
  }),'base64');
  await page.locator('#files').setInputFiles(['one.png','two.png'].map(name=>({name,mimeType:'image/png',buffer:png})));
  await page.getByRole('combobox').selectOption('PNG');
  await page.getByRole('button',{name:'Run',exact:true}).click();
  await expect(page.getByText('Downloads ready.')).toBeVisible();
  await expect(page.getByRole('img',{name:'After'})).toBeVisible();
  const promise=page.waitForEvent('download');
  await page.getByRole('link',{name:'swisskit.zip'}).click();
  const download=await promise;
  const entries=unzipSync(await readFile(await download.path()));
  expect(Object.keys(entries)).toEqual(['one.png','two.png']);
  await page.screenshot({path:info.outputPath('flow.png'),fullPage:true});
});
test('merges both PDF pages',async({page})=>{
  const pdf=await PDFDocument.create();pdf.addPage([200,300]);
  const buffer=Buffer.from(await pdf.save());
  await page.goto('/en/tools/merge-pdf/');
  await page.locator('#files').setInputFiles(['a.pdf','b.pdf'].map(name=>({name,mimeType:'application/pdf',buffer})));
  await page.getByRole('button',{name:'Run',exact:true}).click();
  const promise=page.waitForEvent('download');
  await page.getByRole('link',{name:'swisskit.pdf'}).click();
  expect((await PDFDocument.load(await readFile(await (await promise).path()))).getPageCount()).toBe(2);
});
test('ZIP creation and extraction round trip',async({page})=>{
  await page.goto('/es/tools/create-zip/');
  await page.locator('#files').setInputFiles({name:'one.txt',mimeType:'text/plain',buffer:Buffer.from('hola')});
  await page.getByRole('button',{name:'Procesar',exact:true}).click();
  const promise=page.waitForEvent('download');
  await page.getByRole('link',{name:'swisskit.zip'}).click();
  const buffer=await readFile(await (await promise).path());
  expect(Buffer.from(unzipSync(buffer)['one.txt']).toString()).toBe('hola');
  await page.goto('/es/tools/extract-zip/');
  await page.locator('#files').setInputFiles({name:'archive.zip',mimeType:'application/zip',buffer:Buffer.from(zipSync({'nested/one.txt':Buffer.from('hola')}))});
  await page.getByRole('button',{name:'Procesar',exact:true}).click();
  const extracted=page.waitForEvent('download');
  await page.getByRole('link',{name:'one.txt'}).click();
  expect(await readFile(await (await extracted).path(),'utf8')).toBe('hola');
});
test('converts an audio file to PCM WAV',async({page})=>{
  const buffer=Buffer.from(wav({sampleRate:8000,numberOfChannels:1,length:4,getChannelData:()=>Float32Array.of(0,0.2,-0.2,0)}));
  await page.goto('/en/tools/audio-to-wav/');
  await page.locator('#files').setInputFiles({name:'input.wav',mimeType:'audio/wav',buffer});
  await page.getByRole('button',{name:'Run',exact:true}).click();
  const promise=page.waitForEvent('download');
  await page.getByRole('link',{name:'input.wav',exact:true}).click();
  const result=await readFile(await (await promise).path());
  expect(result.toString('ascii',0,4)).toBe('RIFF');
  expect(result.readUInt16LE(34)).toBe(16);
});
test('visited tools work offline',async({page,context})=>{
  await page.goto('/en/tools/format-json/');
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>null));
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  await page.reload();
  await page.getByRole('button',{name:'Load example'}).click();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button',{name:'Load example'}).click();
  await page.getByRole('button',{name:'Run',exact:true}).click();
  await expect(page.getByLabel('Result',{exact:true})).toHaveValue('{\n  "a": 1\n}');
});

test('extracts PDF pages in the requested order and rotates a document',async({page})=>{
  const pdf=await PDFDocument.create();
  pdf.addPage([200,300]);pdf.addPage([400,500]);
  const buffer=Buffer.from(await pdf.save());
  for(const [id,output] of [['extract-pdf-pages','selected-pages.pdf'],['rotate-pdf','rotated.pdf']]){
    await page.goto('/en/tools/'+id+'/');
    await page.locator('#files').setInputFiles({name:'input.pdf',mimeType:'application/pdf',buffer});
    if(id==='extract-pdf-pages')await page.locator('#pages').fill('2');
    await page.getByRole('button',{name:'Run',exact:true}).click();
    const promise=page.waitForEvent('download');
    await page.getByRole('link',{name:output}).click();
    const result=await PDFDocument.load(await readFile(await (await promise).path()));
    expect(result.getPageCount()).toBe(id==='extract-pdf-pages'?1:2);
    expect(result.getPage(0).getWidth()).toBe(id==='extract-pdf-pages'?400:200);
    expect(result.getPage(0).getRotation().angle).toBe(id==='rotate-pdf'?90:0);
  }
});
test('extracts a video frame as a PNG',async({page})=>{
  // A tiny WebM with duration metadata, encoded in-browser from a canvas.
  await page.goto('/en/tools/video-frame/');
  const data=await page.evaluate(async()=>{
    const canvas=document.createElement('canvas');canvas.width=32;canvas.height=24;
    const ctx=canvas.getContext('2d')!;
    const stream=canvas.captureStream(10);
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});
    const chunks:Blob[]=[];
    const stopped=new Promise<void>(resolve=>{recorder.onstop=()=>resolve();});
    recorder.ondataavailable=event=>chunks.push(event.data);
    recorder.start();
    for(let i=0;i<5;i++){
      ctx.fillStyle=i%2?'red':'blue';ctx.fillRect(0,0,32,24);
      await new Promise(resolve=>setTimeout(resolve,110));
    }
    recorder.stop();await stopped;
    stream.getTracks().forEach(track=>track.stop());
    return Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()));
  });
  await page.locator('#files').setInputFiles({name:'video.webm',mimeType:'video/webm',buffer:Buffer.from(data)});
  await page.getByRole('button',{name:'Run',exact:true}).click();
  const promise=page.waitForEvent('download');
  await page.getByRole('link',{name:'frame.png'}).click();
  const result=await readFile(await (await promise).path());
  expect(result.readUInt32BE(16)).toBe(32);
  expect(result.readUInt32BE(20)).toBe(24);
});
test('serves canonical links, alternate locales and a sitemap without ads by default',async({page,request})=>{
  await page.goto('/en/tools/format-json/');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://swisskit.example/en/tools/format-json/');
  await expect(page.locator('link[hreflang=es]')).toHaveAttribute('href','https://swisskit.example/es/tools/format-json/');
  const xml=await (await request.get('/sitemap.xml')).text();
  expect(xml).toContain('https://swisskit.example/en/tools/format-json/');
  expect(xml).not.toContain('/info/');
  await page.goto('/en/guides/local-files/');
  await expect(page.locator('.ad-slot,script[src*="googlesyndication"]')).toHaveCount(0);
});

test('splits a PDF and preserves all pages',async({page})=>{
  const pdf=await PDFDocument.create();pdf.addPage([200,300]);pdf.addPage([400,500]);
  await page.goto('/en/tools/split-pdf/');
  await page.locator('#files').setInputFiles({name:'input.pdf',mimeType:'application/pdf',buffer:Buffer.from(await pdf.save())});
  await page.getByRole('button',{name:'Run',exact:true}).click();
  const promise=page.waitForEvent('download');
  await page.getByRole('link',{name:'swisskit.zip'}).click();
  const result=unzipSync(await readFile(await (await promise).path()));
  expect(Object.keys(result)).toEqual(['page-1.pdf','page-2.pdf']);
  expect((await PDFDocument.load(result['page-2.pdf'])).getPage(0).getWidth()).toBe(400);
});
test('adds page numbers to a PDF',async({page})=>{
  const pdf=await PDFDocument.create();pdf.addPage([200,300]);pdf.addPage([400,500]);
  await page.goto('/en/tools/number-pdf/');
  await page.locator('#files').setInputFiles({name:'input.pdf',mimeType:'application/pdf',buffer:Buffer.from(await pdf.save())});
  await page.getByRole('button',{name:'Run',exact:true}).click();
  const promise=page.waitForEvent('download');
  await page.getByRole('link',{name:'numbered.pdf'}).click();
  const result=await PDFDocument.load(await readFile(await (await promise).path()));
  expect(result.getPageCount()).toBe(2);
  expect(result.getPages().every(page=>page.node.Contents()!==undefined)).toBe(true);
});
test('exports two images as two PDF pages',async({page})=>{
  await page.goto('/en/tools/images-to-pdf/');
  const png=Buffer.from(await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=20;canvas.height=10;
    canvas.getContext('2d')!.fillRect(0,0,20,10);
    return canvas.toDataURL('image/png').split(',')[1];
  }),'base64');
  await page.locator('#files').setInputFiles(['one.png','two.png'].map(name=>({name,mimeType:'image/png',buffer:png})));
  await page.getByRole('button',{name:'Run',exact:true}).click();
  const promise=page.waitForEvent('download');
  await page.getByRole('link',{name:'images.pdf'}).click();
  const pdf=await PDFDocument.load(await readFile(await (await promise).path()));
  expect(pdf.getPageCount()).toBe(2);
  expect(pdf.getPage(0).getWidth()).toBeCloseTo(595.28);
});
test('checksums a file and batch renames two files',async({page})=>{
  const abc={name:'one.txt',mimeType:'text/plain',buffer:Buffer.from('abc')};
  await page.goto('/en/tools/checksum-file/');
  await page.locator('#files').setInputFiles(abc);
  await page.getByRole('button',{name:'Run',exact:true}).click();
  const checksum=page.waitForEvent('download');
  await page.getByRole('link',{name:'sha256.txt'}).click();
  expect(await readFile(await (await checksum).path(),'utf8')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  one.txt\n');
  await page.goto('/en/tools/rename-batch/');
  await page.getByLabel('Filename prefix').fill('project');
  await page.locator('#files').setInputFiles([abc,{...abc,name:'second.md'}]);
  await page.getByRole('button',{name:'Run',exact:true}).click();
  const archive=page.waitForEvent('download');
  await page.getByRole('link',{name:'swisskit.zip'}).click();
  expect(Object.keys(unzipSync(await readFile(await (await archive).path())))).toEqual(['project-01.txt','project-02.md']);
});
test('downloads an SVG QR code and preserves CSV CRLF on download',async({page})=>{
  await page.goto('/en/tools/qr-code/');
  await page.getByRole('button',{name:'Load example'}).click();
  await page.getByRole('button',{name:'Run',exact:true}).click();
  await expect(page.getByRole('img',{name:'QR code'})).toBeVisible();
  const svg=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download SVG'}).click();
  expect(await readFile(await (await svg).path(),'utf8')).toContain('<svg');
  await page.goto('/en/tools/json-to-csv/');
  await page.getByRole('button',{name:'Load example'}).click();
  await page.getByRole('button',{name:'Run',exact:true}).click();
  const csv=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download CSV'}).click();
  const download=await csv;
  expect(download.suggestedFilename()).toBe('json-to-csv.csv');
  expect(await readFile(await download.path(),'utf8')).toBe('name,score\r\nAna,7');
});
