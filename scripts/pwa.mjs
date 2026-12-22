import {readdir,readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';
import {normalizeBasePath} from './paths.mjs';
const root=path.resolve('dist/browser');
const html=await readFile(path.join(root,'index.html'),'utf8');
const base=normalizeBasePath(html.match(/<base\s+href="([^"]+)"/)?.[1]||'/');
function crc32(b){let n=0xffffffff;for(const byte of b){n^=byte;for(let j=0;j<8;j++)n=(n>>>1)^((n&1)?0xedb88320:0);}return(n^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([len,name,data,crc]);}
function icon(size){const header=Buffer.alloc(13);header.writeUInt32BE(size);header.writeUInt32BE(size,4);header[8]=8;header[9]=6;const raw=Buffer.alloc((size*4+1)*size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const X=x*512/size,Y=y*512/size;const dot=(X-154)**2+(Y-256)**2<32**2;const dash=Y>224&&Y<288&&X>230&&X<380;const cap1=(X-230)**2+(Y-256)**2<32**2,cap2=(X-380)**2+(Y-256)**2<32**2;const orange=dot||dash||cap1||cap2;const i=y*(size*4+1)+1+x*4;raw[i]=orange?243:23;raw[i+1]=orange?164:30;raw[i+2]=orange?75:42;raw[i+3]=255;}return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);}
await mkdir(root,{recursive:true});
for(const [name,size] of [['icon-192.png',192],['icon-512.png',512],['icon-maskable.png',512]]){
  const data=await readFile(path.resolve('public',name)).catch(()=>icon(size));
  await writeFile(path.join(root,name),data);
}
const manifest=JSON.parse(await readFile(path.join(root,'manifest.webmanifest'),'utf8'));
Object.assign(manifest,{id:base,start_url:base,scope:base});
await writeFile(path.join(root,'manifest.webmanifest'),JSON.stringify(manifest));
await writeFile(path.join(root,'.nojekyll'),'');
async function walk(dir){const entries=await readdir(dir,{withFileTypes:true});return(await Promise.all(entries.map(e=>e.isDirectory()?walk(path.join(dir,e.name)):path.join(dir,e.name)))).flat();}
const files=(await walk(root)).filter(f=>!f.endsWith('sw.js')&&!f.endsWith('.map')).sort();
const hash=createHash('sha256');for(const f of files)hash.update(await readFile(f));
const version=hash.digest('hex').slice(0,16),urls=files.map(f=>base+path.relative(root,f).replaceAll('\\','/'));
urls.push(base);
const prefix='azbuka-morse-'+encodeURIComponent(base)+'-';
await writeFile(path.join(root,'sw.js'),`const PREFIX=${JSON.stringify(prefix)};
const CACHE=PREFIX+${JSON.stringify(version)};
const ASSETS=${JSON.stringify(urls)};
const ROOT=new URL('./',self.location.href);
const INDEX=new URL('index.html',ROOT).href;
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==ROOT.origin||!url.pathname.startsWith(ROOT.pathname))return;
if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).then(response=>{if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(c=>c.put(INDEX,copy)));}return response;}).catch(()=>caches.match(INDEX)));return;}
event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)));
});
`);
console.log('PWA: '+urls.length+' resources precached at '+base+'; version '+version);
