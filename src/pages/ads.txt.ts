import type {APIRoute} from 'astro';
import {ads} from '../lib/ads';
export const GET:APIRoute=()=>new Response(ads.publisherValid?'google.com, '+ads.publisher.slice(3)+', DIRECT, f08c47fec0942fa0\n':'',{headers:{'Content-Type':'text/plain; charset=utf-8'}});
