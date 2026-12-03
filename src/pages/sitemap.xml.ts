import type {APIRoute} from 'astro';
import {languages,categoryEntries,categoryPath,toolPath,tools} from '../lib/catalog';
const xml=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
export const GET:APIRoute=({site})=>{
  const paths=site?languages.flatMap(lang=>[
    '/'+lang+'/', '/'+lang+'/guides/local-files/',
    ...categoryEntries.map(([id])=>categoryPath(lang,id)),
    ...tools.map(({id})=>toolPath(lang,id)),
  ]):[];
  return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(path=>'<url><loc>'+xml(new URL(path,site).href)+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml; charset=utf-8'}});
};
