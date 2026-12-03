import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
test('SwissKit search and JSON run on this browser',async({page})=>{
  await page.goto('/es/');
  const search=page.getByRole('searchbox',{name:'Buscar una herramienta'});
  await search.fill('formatear json');
  await page.locator('#search-results').getByRole('link',{name:/Formatear JSON/}).click();
  await page.getByRole('button',{name:'Cargar ejemplo'}).click();
  await page.getByRole('button',{name:'Procesar',exact:true}).click();
  await expect(page.getByLabel('Resultado',{exact:true})).toHaveValue('{\n  "a": 1\n}');
});
test('image Flow exports PNG on this browser',async({page})=>{
  await page.goto('/en/tools/image-flow/');
  const png=Buffer.from(await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=20;canvas.height=10;
    canvas.getContext('2d')!.fillRect(0,0,20,10);
    return canvas.toDataURL('image/png').split(',')[1];
  }),'base64');
  await page.locator('#files').setInputFiles({name:'one.png',mimeType:'image/png',buffer:png});
  await page.locator('#format').selectOption('PNG');
  await page.locator('#max-side').fill('10');
  await page.getByRole('button',{name:'Run',exact:true}).click();
  const promise=page.waitForEvent('download');
  await page.getByRole('link',{name:'one.png',exact:true}).click();
  const result=await readFile(await (await promise).path());
  expect(result.readUInt32BE(16)).toBe(10);
  expect(result.readUInt32BE(20)).toBe(5);
});
