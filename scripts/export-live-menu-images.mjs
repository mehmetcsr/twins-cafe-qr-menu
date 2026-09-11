import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';

const origin=(process.argv[2]||'https://twinscafe.csrqrmenu.com').replace(/\/$/,'');
const output=path.resolve(process.argv[3]||'outputs/TWINS_CAFE_MENU_GORSELLERI');
const activeDir=path.join(output,'aktif-menu-gorselleri');
const uploadedDir=path.join(output,'yonetim-panelinden-yuklenenler');
const publicDir=path.resolve('public');
const overrides=new Map([
 ['Sade Soda','/products/product-64-sade-soda-v2.webp'],
 ['Su','/products/product-65-su-v2.webp'],
 ['Avşar Karadut','/products/product-94-avsar-karadut-v2.webp']
]);

const slug=value=>String(value).toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
const extension=contentType=>contentType.includes('png')?'png':contentType.includes('jpeg')||contentType.includes('jpg')?'jpg':contentType.includes('avif')?'avif':'webp';

await mkdir(activeDir,{recursive:true});
await mkdir(uploadedDir,{recursive:true});
const response=await fetch(`${origin}/api/menu?export=${Date.now()}`,{headers:{accept:'application/json'}});
if(!response.ok)throw new Error(`Menü verisi alınamadı: ${response.status}`);
const menu=await response.json();
const categories=new Map(menu.categories.map(category=>[Number(category.id),category.name]));
const manifest=[];

for(const product of menu.products){
 const configured=overrides.get(product.name)||product.image;
 if(!configured)continue;
 let bytes,contentType='image/webp',source;
 const localPath=configured.startsWith('/')?path.join(publicDir,...configured.slice(1).split('/')):'';
 if(localPath&&existsSync(localPath)){
  bytes=await readFile(localPath);
  source=`proje:${configured}`;
  contentType=configured.endsWith('.png')?'image/png':configured.endsWith('.jpg')||configured.endsWith('.jpeg')?'image/jpeg':configured.endsWith('.avif')?'image/avif':'image/webp';
 }else{
  const url=new URL(configured,origin).href;
  const imageResponse=await fetch(url);
  if(!imageResponse.ok)throw new Error(`${product.name} görseli indirilemedi: ${imageResponse.status}`);
  bytes=Buffer.from(await imageResponse.arrayBuffer());
  contentType=imageResponse.headers.get('content-type')||contentType;
  source=url;
 }
 const category=categories.get(Number(product.categoryId))||'Kategori';
 const fileName=`${String(product.id).padStart(3,'0')}_${slug(category)}_${slug(product.name)}.${extension(contentType)}`;
 await writeFile(path.join(activeDir,fileName),bytes);
 if(String(product.image).startsWith('/api/files/'))await writeFile(path.join(uploadedDir,fileName),bytes);
 manifest.push({id:product.id,kategori:category,urun:product.name,dosya:fileName,kaynak:source,yonetimPanelindenYuklendi:String(product.image).startsWith('/api/files/')});
}

await writeFile(path.join(output,'GORSEL_LISTESI.json'),JSON.stringify(manifest,null,2));
await writeFile(path.join(output,'BILGI.txt'),`TWINS CAFE aktif menü görselleri\r\nToplam ürün görseli: ${manifest.length}\r\nYönetim panelinden yüklenen: ${manifest.filter(item=>item.yonetimPanelindenYuklendi).length}\r\nOluşturulma: ${new Date().toISOString()}\r\n`);
console.log(JSON.stringify({output,total:manifest.length,uploaded:manifest.filter(item=>item.yonetimPanelindenYuklendi).length},null,2));
