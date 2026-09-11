import {env} from 'cloudflare:workers';
import {categories,products,siteSettings} from '../app/seed-data';

const statements=[
 `CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY,name TEXT NOT NULL,slug TEXT NOT NULL UNIQUE,icon TEXT,sort_order INTEGER NOT NULL DEFAULT 0,active INTEGER NOT NULL DEFAULT 1,deleted_at TEXT)`,
 `CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,category_id INTEGER NOT NULL,name TEXT NOT NULL,slug TEXT NOT NULL,price INTEGER NOT NULL,description TEXT,allergens TEXT,image TEXT,alt TEXT,badge TEXT,sold_out INTEGER NOT NULL DEFAULT 0,active INTEGER NOT NULL DEFAULT 1,sort_order INTEGER NOT NULL DEFAULT 0,deleted_at TEXT,updated_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
 `CREATE TABLE IF NOT EXISTS site_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL,updated_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
 `CREATE TABLE IF NOT EXISTS opening_hours(day INTEGER PRIMARY KEY,opens TEXT,closes TEXT,closed INTEGER DEFAULT 0)`,
 `CREATE TABLE IF NOT EXISTS social_links(platform TEXT PRIMARY KEY,url TEXT,username TEXT,active INTEGER DEFAULT 1)`,
 `CREATE TABLE IF NOT EXISTS reviews_cache(id INTEGER PRIMARY KEY,data TEXT,fetched_at TEXT)`,
 `CREATE TABLE IF NOT EXISTS admin_users(user_id TEXT PRIMARY KEY,email TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'editor',created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
 `CREATE TABLE IF NOT EXISTS audit_logs(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id TEXT,action TEXT,entity TEXT,entity_id TEXT,payload TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
 `CREATE TABLE IF NOT EXISTS admin_login_attempts(ip TEXT PRIMARY KEY,count INTEGER NOT NULL DEFAULT 0,window_start INTEGER NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS idx_products_category_active ON products(category_id,active)`,
 `CREATE INDEX IF NOT EXISTS idx_products_deleted ON products(deleted_at)`,
 `CREATE INDEX IF NOT EXISTS idx_products_sort_order ON products(sort_order)`,
 `CREATE INDEX IF NOT EXISTS idx_categories_sort_order ON categories(sort_order)`
];

type Database=typeof env.DB;
let initialization:Promise<void>|null=null;

const hookahDescriptions:Record<string,string>={
 'Çift Elma (Anason)':'Kırmızı ve yeşil elma notalarına belirgin anasonun eşlik ettiği klasik aroma.',
 'Lady Killer':'Mango ve şeftali notalarını nane ve buz ferahlığıyla buluşturan tropikal karışım.',
 'Love 66':'Çarkıfelek meyvesi, kavun, gül ve nane notalı ferah tropikal karışım.',
 'Amsterdam':'Tatlı meyve notaları ve serin bitişi bir araya getiren dengeli özel karışım.',
 'Dejavu':'Karpuz, kavun ve vanilya notalarını buz ferahlığıyla buluşturan karışım.',
 'Dejavu Dondurma':'Dejavu meyvelerini kremamsı dondurma dokunuşuyla tamamlayan tatlı karışım.',
 'Pinkman':'Greyfurt, ahududu ve çileğin tatlı-ekşi uyumunu taşıyan meyveli karışım.',
 'Cappucıno':'Kahve ve süt kreması notalarıyla yumuşak, tatlı bir aroma profili.',
 'Pişmiş Şeftali':'Olgun şeftalinin karamelize, sıcak ve yoğun meyve aroması.',
 'Soda Limon':'Limonun ekşi canlılığını soda ferahlığıyla birleştiren serin karışım.',
 'Çilek Sakız':'Tatlı çilek ve sakız notalarını buluşturan yumuşak meyveli karışım.',
 'Dopamin':'Tatlı meyve notaları ve ferah bitişiyle dengeli özel karışım.',
 'Karışık Special':'Pişmiş şeftali, karpuz, kavun ve üzüm notalı özel meyve karışımı.',
 'Lady Love Karışım':'Lady Killer ve Love 66 profillerini buluşturan ferah tropikal karışım.',
 'Special Bögürtlen Karışım':'Böğürtlen ağırlıklı orman meyveleriyle hazırlanan tatlı-ekşi özel karışım.',
 'Cookie':'Fırınlanmış kurabiye ve krema notalarıyla tatlı bir aroma profili.',
 'Paradise':'Ananas, çilek ve muz notalarını buz ferahlığıyla buluşturan tropikal karışım.'
};

const cocktailProducts=[
 {name:'Sex on the Beach',slug:'sex-on-the-beach',description:'Şeftali, portakal ve kızıl meyve notalı ferah kokteyl.',image:'/products/cocktail-sex-on-the-beach.webp',alt:'Beyaz fonda kırmızı ve turuncu katmanlı Sex on the Beach kokteyli'},
 {name:'Gökkuşağı',slug:'gokkusagi',description:'Kırmızı, yeşil ve mavi katmanlarıyla serinletici özel kokteyl.',image:'/products/cocktail-gokkusagi.webp',alt:'Beyaz fonda kırmızı, yeşil ve mavi katmanlı Gökkuşağı kokteyli'},
 {name:'Strawberry',slug:'strawberry',description:'Yoğun çilek aromalı, tatlı ve ferah kokteyl.',image:'/products/cocktail-strawberry.webp',alt:'Beyaz fonda buzlu kırmızı Strawberry kokteyli'},
 {name:'Cool Lime',slug:'cool-lime',description:'Lime aromalı, hafif ekşi ve serinletici kokteyl.',image:'/products/cocktail-cool-lime.webp',alt:'Beyaz fonda buzlu açık yeşil Cool Lime kokteyli'},
 {name:'Q Fresh',slug:'q-fresh',description:'TWINS CAFE’ye özel, hafif ve ferah içimli imza kokteyli.',image:'/products/cocktail-q-fresh.webp',alt:'Beyaz fonda buzlu altın sarısı Q Fresh kokteyli'},
 {name:'Kivi Fresh',slug:'kivi-fresh',description:'Kivi aromalı, tatlı-ekşi ve ferah kokteyl.',image:'/products/cocktail-kivi-fresh.webp',alt:'Beyaz fonda buzlu açık yeşil Kivi Fresh kokteyli'}
] as const;

async function initialize(db:Database){
 for(const sql of statements)await db.prepare(sql).run();
 const row=await db.prepare('SELECT COUNT(*) count FROM products').first<{count:number}>();
 if(!row?.count){
  await db.batch(categories.map((c,i)=>db.prepare('INSERT INTO categories(id,name,slug,icon,sort_order) VALUES(?,?,?,?,?)').bind(c.id,c.name,c.slug,c.icon,i)));
  for(let i=0;i<products.length;i+=25)await db.batch(products.slice(i,i+25).map((p,j)=>db.prepare('INSERT INTO products(id,category_id,name,slug,price,description,allergens,image,alt,badge,sold_out,active,sort_order) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(p.id,p.categoryId,p.name,p.slug,p.price,p.description,p.allergens,p.image,p.alt,p.badge,p.soldOut?1:0,p.active?1:0,i+j)));
  await db.batch(Object.entries(siteSettings).map(([key,value])=>db.prepare('INSERT OR REPLACE INTO site_settings(key,value) VALUES(?,?)').bind(key,value)));
  for(let day=0;day<7;day++)await db.prepare('INSERT OR IGNORE INTO opening_hours(day,opens,closes,closed) VALUES(?,?,?,0)').bind(day,'10:00','00:30').run();
 }
 const seeded=await db.prepare("SELECT value FROM site_settings WHERE key='product_descriptions_v1'").first<{value:string}>();
 if(!seeded){
  for(let i=0;i<products.length;i+=25)await db.batch(products.slice(i,i+25).map(p=>db.prepare("UPDATE products SET description=? WHERE id=? AND (description IS NULL OR description='')").bind(p.description,p.id)));
  await db.prepare("INSERT OR REPLACE INTO site_settings(key,value) VALUES('product_descriptions_v1','1')").run();
 }
 const productImages=await db.prepare("SELECT value FROM site_settings WHERE key='product_images_v1'").first<{value:string}>();
 if(!productImages){
  for(let i=0;i<products.length;i+=25)await db.batch(products.slice(i,i+25).map(p=>db.prepare("UPDATE products SET image=?,alt=? WHERE id=? AND (image IS NULL OR image='' OR image LIKE '/menu/category-%')").bind(p.image,p.alt,p.id)));
  await db.prepare("INSERT OR REPLACE INTO site_settings(key,value) VALUES('product_images_v1','1')").run();
 }
 const hookahDescriptionsSeeded=await db.prepare("SELECT value FROM site_settings WHERE key='hookah_descriptions_v1'").first<{value:string}>();
 if(!hookahDescriptionsSeeded){
  const category=await db.prepare("SELECT id FROM categories WHERE name='Nargile Çeşitleri' AND deleted_at IS NULL").first<{id:number}>();
  if(category){
   const entries=Object.entries(hookahDescriptions);
   for(let i=0;i<entries.length;i+=25)await db.batch(entries.slice(i,i+25).map(([name,description])=>db.prepare('UPDATE products SET description=?,updated_at=CURRENT_TIMESTAMP WHERE category_id=? AND name=? AND deleted_at IS NULL').bind(description,category.id,name)));
   await db.prepare("INSERT OR REPLACE INTO site_settings(key,value) VALUES('hookah_descriptions_v1','1')").run();
  }
 }
 const cocktailsSeeded=await db.prepare("SELECT value FROM site_settings WHERE key='cocktail_products_v1'").first<{value:string}>();
 if(!cocktailsSeeded){
  const category=await db.prepare("SELECT id FROM categories WHERE name='Twins Kokteyller' AND deleted_at IS NULL").first<{id:number}>();
  if(category){
   const maxOrder=await db.prepare('SELECT COALESCE(MAX(sort_order),0) value FROM products').first<{value:number}>();
   await db.batch(cocktailProducts.map((product,index)=>db.prepare(`INSERT INTO products(category_id,name,slug,price,description,allergens,image,alt,badge,sold_out,active,sort_order)
    SELECT ?,?,?,?,?,NULL,?,?,NULL,0,1,? WHERE NOT EXISTS(SELECT 1 FROM products WHERE category_id=? AND name=? AND deleted_at IS NULL)`).bind(category.id,product.name,product.slug,0,product.description,product.image,product.alt,(maxOrder?.value??0)+index+1,category.id,product.name)));
   await db.prepare("INSERT OR REPLACE INTO site_settings(key,value) VALUES('cocktail_products_v1','1')").run();
  }
 }
 const mintLemonSeeded=await db.prepare("SELECT value FROM site_settings WHERE key='mint_lemon_product_v2'").first<{value:string}>();
 if(!mintLemonSeeded){
  const category=await db.prepare("SELECT id FROM categories WHERE name='Bitki Çayları' AND deleted_at IS NULL").first<{id:number}>();
  if(category){
   const existing=await db.prepare("SELECT id FROM products WHERE category_id=? AND name='Nane Limon' LIMIT 1").bind(category.id).first<{id:number}>();
   if(existing)await db.prepare("UPDATE products SET price=125,description=?,image=?,alt=?,active=1,deleted_at=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind('Nane ferahlığı ve limonun canlı aromasıyla sıcak bitki çayı.','/products/product-91-nane-limon-v2.webp','Beyaz fincan tabağında cam fincanda limon dilimli nane limon çayı',existing.id).run();
   else{
    const maxOrder=await db.prepare('SELECT COALESCE(MAX(sort_order),0) value FROM products').first<{value:number}>();
    await db.prepare("INSERT INTO products(category_id,name,slug,price,description,allergens,image,alt,badge,sold_out,active,sort_order) VALUES(?,'Nane Limon','nane-limon',125,?,NULL,?,?,NULL,0,1,?)").bind(category.id,'Nane ferahlığı ve limonun canlı aromasıyla sıcak bitki çayı.','/products/product-91-nane-limon-v2.webp','Beyaz fincan tabağında cam fincanda limon dilimli nane limon çayı',(maxOrder?.value??0)+1).run();
   }
   await db.prepare("INSERT OR REPLACE INTO site_settings(key,value) VALUES('mint_lemon_product_v2','1')").run();
  }
 }
 const softDrinkReferenceImages=await db.prepare("SELECT value FROM site_settings WHERE key='soft_drink_reference_images_v1'").first<{value:string}>();
 if(!softDrinkReferenceImages){
  const category=await db.prepare("SELECT id FROM categories WHERE name='Soft İçecekler' AND deleted_at IS NULL").first<{id:number}>();
  if(category){
   await db.batch([
    db.prepare("UPDATE products SET image=?,alt=?,updated_at=CURRENT_TIMESTAMP WHERE category_id=? AND name='Sade Soda' AND deleted_at IS NULL").bind('/products/product-64-sade-soda-v2.webp','Kırık beyaz fonda yeşil şişede Beypazarı sade soda',category.id),
    db.prepare("UPDATE products SET image=?,alt=?,updated_at=CURRENT_TIMESTAMP WHERE category_id=? AND name='Su' AND deleted_at IS NULL").bind('/products/product-65-su-v2.webp','Kırık beyaz fonda Sultan marka şişe su',category.id)
   ]);
   const avsar=await db.prepare("SELECT id FROM products WHERE category_id=? AND name='Avşar Karadut' AND deleted_at IS NULL LIMIT 1").bind(category.id).first<{id:number}>();
   if(avsar)await db.prepare("UPDATE products SET image=?,alt=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind('/products/product-94-avsar-karadut-v2.webp','Kırık beyaz fonda Avşar Karadut şişesi',avsar.id).run();
   else{
    const maxOrder=await db.prepare('SELECT COALESCE(MAX(sort_order),0) value FROM products').first<{value:number}>();
    await db.prepare("INSERT INTO products(category_id,name,slug,price,description,allergens,image,alt,badge,sold_out,active,sort_order) VALUES(?,'Avşar Karadut','avsar-karadut',100,?,NULL,?,?,NULL,0,1,?)").bind(category.id,'Karadut aromalı, soğuk servis edilen ferah gazlı içecek.','/products/product-94-avsar-karadut-v2.webp','Kırık beyaz fonda Avşar Karadut şişesi',(maxOrder?.value??0)+1).run();
   }
   await db.prepare("INSERT OR REPLACE INTO site_settings(key,value) VALUES('soft_drink_reference_images_v1','1')").run();
  }
 }
 await db.prepare('PRAGMA optimize').run();
}

export async function ensureDb(){
 const db=env.DB;
 if(!initialization)initialization=initialize(db).catch(error=>{initialization=null;throw error});
 await initialization;
 return db;
}
