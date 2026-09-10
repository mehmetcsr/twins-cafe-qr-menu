import {ensureDb} from '../../../db/store';
import {getAdmin} from '../../admin-auth';

type JsonRecord=Record<string,unknown>;
const productFields=new Set(['name','price','description','allergens','badge','sold_out','active','image','alt','category_id','sort_order','deleted_at']);
const categoryFields=new Set(['name','active','sort_order','icon','deleted_at']);
const settingFields=new Set(['name','slogan','phone','phoneLabel','address','instagram','instagramUrl','googleReviewUrl','directionsUrl','mapsUrl','hours']);
const object=(value:unknown):value is JsonRecord=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const positiveId=(value:unknown)=>Number.isInteger(Number(value))&&Number(value)>0?Number(value):null;
const slugify=(value:string)=>value.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
async function readBody(req:Request){const size=Number(req.headers.get('content-length')||0);if(size>100_000)throw new Error('PAYLOAD_TOO_LARGE');const value:unknown=await req.json();if(!object(value))throw new Error('INVALID_BODY');return value}
const error=(message:string,status=400)=>Response.json({error:message},{status});

export async function GET(req:Request){
 const admin=new URL(req.url).searchParams.get('admin')==='1';
 if(admin&&!await getAdmin())return error('Yetkisiz erişim',401);
 const db=await ensureDb();
 const categorySql=admin?'SELECT id,name,slug,icon,sort_order,active,deleted_at FROM categories ORDER BY sort_order,id':'SELECT id,name,slug,icon,sort_order,active,deleted_at FROM categories WHERE active=1 AND deleted_at IS NULL ORDER BY sort_order,id';
 const productSql=admin?'SELECT id,category_id as categoryId,name,slug,price,description,allergens,image,alt,badge,sold_out as soldOut,active,sort_order,deleted_at as deletedAt FROM products ORDER BY sort_order,id':'SELECT p.id,p.category_id as categoryId,p.name,p.slug,p.price,p.description,p.allergens,p.image,p.alt,p.badge,p.sold_out as soldOut,p.active,p.sort_order,p.deleted_at as deletedAt FROM products p JOIN categories c ON c.id=p.category_id WHERE p.active=1 AND p.deleted_at IS NULL AND c.active=1 AND c.deleted_at IS NULL ORDER BY p.sort_order,p.id';
 const[c,p,s]=await Promise.all([db.prepare(categorySql).all(),db.prepare(productSql).all(),db.prepare('SELECT key,value FROM site_settings').all()]);
 return Response.json({categories:c.results,products:(p.results as JsonRecord[]).map(x=>({...x,soldOut:Boolean(x.soldOut),active:Boolean(x.active)})),settings:Object.fromEntries((s.results as {key:string;value:string}[]).map(x=>[x.key,x.value]))},{headers:{'cache-control':admin?'private,no-store':'public,max-age=30,s-maxage=60,stale-while-revalidate=300'}});
}

export async function PATCH(req:Request){
 const user=await getAdmin();if(!user)return error('Yetkisiz erişim',401);
 let body:JsonRecord;try{body=await readBody(req)}catch(e){return error(e instanceof Error&&e.message==='PAYLOAD_TOO_LARGE'?'İstek çok büyük':'Geçersiz istek',e instanceof Error&&e.message==='PAYLOAD_TOO_LARGE'?413:400)}
 const db=await ensureDb();
 if(body.type==='reorder'){
  if((body.entity!=='product'&&body.entity!=='category')||!Array.isArray(body.items)||body.items.length<1||body.items.length>500)return error('Geçersiz sıralama');
  const items=body.items.map((item:unknown)=>object(item)?{id:positiveId(item.id),sortOrder:Number(item.sortOrder)}:null);
  if(items.some(item=>!item?.id||!Number.isInteger(item.sortOrder)||item.sortOrder<0))return error('Geçersiz sıralama');
  const table=body.entity==='product'?'products':'categories';
  await db.batch(items.map(item=>db.prepare(`UPDATE ${table} SET sort_order=? WHERE id=?`).bind(item!.sortOrder,item!.id)));
  await db.prepare('INSERT INTO audit_logs(user_id,action,entity,payload) VALUES(?,?,?,?)').bind(user.userId,'reorder',body.entity,JSON.stringify(items)).run();
  return Response.json({ok:true});
 }
 if(body.type==='settings'){
  if(!object(body.data))return error('Geçersiz ayarlar');
  const entries=Object.entries(body.data).filter(([key,value])=>settingFields.has(key)&&typeof value==='string').map(([key,value])=>[key,String(value).trim()] as const);
  if(!entries.length)return error('Kaydedilecek ayar bulunamadı');
  await db.batch(entries.map(([key,value])=>db.prepare('INSERT OR REPLACE INTO site_settings(key,value,updated_at) VALUES(?,?,CURRENT_TIMESTAMP)').bind(key,value)));
  await db.prepare('INSERT INTO audit_logs(user_id,action,entity,payload) VALUES(?,?,?,?)').bind(user.userId,'update','settings',JSON.stringify(Object.fromEntries(entries))).run();
  return Response.json({ok:true});
 }
 const id=positiveId(body.id),fields=body.type==='product'?productFields:body.type==='category'?categoryFields:null;
 if(!id||!fields||!object(body.data))return error('Geçersiz işlem');
 const entries=Object.entries(body.data).filter(([key])=>fields.has(key));if(!entries.length)return error('Geçersiz alan');
 if(entries.some(([key,value])=>(key==='price'&&(typeof value!=='number'||value<0))||(key==='name'&&(typeof value!=='string'||value.trim().length<2))||(key==='sort_order'&&(!Number.isInteger(value)||Number(value)<0))))return error('Alan değerleri geçersiz');
 const table=body.type==='product'?'products':'categories',updated=body.type==='product'?',updated_at=CURRENT_TIMESTAMP':'';
 await db.prepare(`UPDATE ${table} SET ${entries.map(([key])=>`${key}=?`).join(',')}${updated} WHERE id=?`).bind(...entries.map(([,value])=>value),id).run();
 await db.prepare('INSERT INTO audit_logs(user_id,action,entity,entity_id,payload) VALUES(?,?,?,?,?)').bind(user.userId,'update',body.type,String(id),JSON.stringify(body.data)).run();
 return Response.json({ok:true});
}

export async function POST(req:Request){
 const user=await getAdmin();if(!user)return error('Yetkisiz erişim',401);
 let body:JsonRecord;try{body=await readBody(req)}catch{return error('Geçersiz istek')}
 const db=await ensureDb(),name=typeof body.name==='string'?body.name.trim():'';if(name.length<2||name.length>120)return error('Geçerli bir ad girin');
 if(body.type==='category'){
  const order=await db.prepare('SELECT COALESCE(MAX(sort_order),-1)+1 value FROM categories').first<{value:number}>();
  const result=await db.prepare('INSERT INTO categories(name,slug,sort_order,active) VALUES(?,?,?,1)').bind(name,`${slugify(name)}-${crypto.randomUUID().slice(0,8)}`,order?.value??0).run();
  await db.prepare('INSERT INTO audit_logs(user_id,action,entity,entity_id,payload) VALUES(?,?,?,?,?)').bind(user.userId,'create','category',String(result.meta.last_row_id),JSON.stringify({name})).run();return Response.json({ok:true,id:result.meta.last_row_id},{status:201});
 }
 if(body.type==='product'){
  const price=Number(body.price),categoryId=positiveId(body.categoryId);if(!Number.isFinite(price)||price<0||!categoryId)return error('Ürün bilgileri geçersiz');
  if(!await db.prepare('SELECT id FROM categories WHERE id=? AND deleted_at IS NULL').bind(categoryId).first())return error('Kategori bulunamadı',404);
  const order=await db.prepare('SELECT COALESCE(MAX(sort_order),-1)+1 value FROM products').first<{value:number}>();
  const description=typeof body.description==='string'?body.description.trim().slice(0,500):'',allergens=typeof body.allergens==='string'?body.allergens.trim().slice(0,500):'',badge=body.badge==='Yeni'||body.badge==='Çok Sevilen'?body.badge:'',alt=typeof body.alt==='string'&&body.alt.trim()?body.alt.trim().slice(0,200):`${name} görseli`,active=body.active===false?0:1,soldOut=body.soldOut===true?1:0;
  const result=await db.prepare('INSERT INTO products(category_id,name,slug,price,description,allergens,image,alt,badge,sold_out,sort_order,active) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(categoryId,name,`${slugify(name)}-${crypto.randomUUID().slice(0,8)}`,price,description,allergens,'/menu/fallback.webp',alt,badge,soldOut,order?.value??0,active).run();
  await db.prepare('INSERT INTO audit_logs(user_id,action,entity,entity_id,payload) VALUES(?,?,?,?,?)').bind(user.userId,'create','product',String(result.meta.last_row_id),JSON.stringify({name,price,categoryId,active,soldOut})).run();return Response.json({ok:true,id:result.meta.last_row_id},{status:201});
 }
 return error('Geçersiz işlem');
}
