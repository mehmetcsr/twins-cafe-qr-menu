import io,json,re,time,urllib.parse,urllib.request
from pathlib import Path
from PIL import Image,ImageEnhance

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public'/'products'
queries=[
'strawberry smoothie glass','raspberry smoothie glass','mango smoothie glass','pineapple smoothie glass',
'lemon soda glass','iced tea lemon glass','sparkling lemon water glass','cola glass ice','diet cola glass','orange soda glass ice',
'energy drink glass can','lemon lime soda glass ice','mandarin soda glass','fruit sparkling water glass','mineral water glass bottle','water glass bottle',
'kibbeh food','small french fries','french fries plate','grilled cheese toast sandwich','sausage toast sandwich','mixed toast sandwich','french fries sandwich',
'tiramisu slice','baked rice pudding bowl','cream pudding cup','waffle fruit chocolate','cookie cup dessert','pistachio mini cake','profiterole chocolate dessert','mango entremet dessert',
'lemon cheesecake slice','raspberry cheesecake slice','biscoff cheesecake','basque burnt cheesecake','heart shaped cake','chocolate brownie slice','pistachio cake slice','pistachio mousse mini cake']

def get(url):
 req=urllib.request.Request(url,headers={'User-Agent':'TWINS-Cafe-Menu/1.0'})
 with urllib.request.urlopen(req,timeout=30) as r:return r.read()

files=sorted([p for p in OUT.glob('product-*.webp') if 50<=int(re.search(r'product-(\d+)',p.name).group(1))<=88],key=lambda p:int(re.search(r'product-(\d+)',p.name).group(1)))
credits=[]
for target,query in zip(files,queries):
 api='https://api.openverse.org/v1/images/?'+urllib.parse.urlencode({'q':query,'license_type':'commercial','page_size':20})
 data=json.loads(get(api)); saved=False
 for item in data.get('results',[]):
  for image_url in (item.get('thumbnail'),item.get('url')):
   if not image_url:continue
   try:
    im=Image.open(io.BytesIO(get(image_url))).convert('RGB')
    if min(im.size)<120:continue
    side=max(im.size); canvas=Image.new('RGB',(side,side),'white'); canvas.paste(im,((side-im.width)//2,(side-im.height)//2)); canvas.thumbnail((900,900),Image.Resampling.LANCZOS)
    canvas=ImageEnhance.Color(canvas).enhance(.92); canvas.save(target,'WEBP',quality=84,method=6)
    credits.append({'file':target.name,'query':query,'title':item.get('title'),'creator':item.get('creator'),'license':item.get('license'),'license_url':item.get('license_url'),'source':item.get('foreign_landing_url')});saved=True;break
   except Exception:pass
  if saved:break
 if not saved:print('FAILED',target.name,query)
 else:print('OK',target.name)
 time.sleep(.15)
(ROOT/'OPENVERSE_CREDITS.json').write_text(json.dumps(credits,ensure_ascii=False,indent=2),encoding='utf-8')
print('saved',len(credits),'of',len(files))
