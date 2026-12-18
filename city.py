import osmium as o, collections,json,math,re,sys
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import linemerge
from shapely import simplify,from_wkb
from pathlib import Path
from argparse import ArgumentParser
import gzip,hashlib
from enrich import lookup
from cuisine import cat
from build import build
parser=ArgumentParser(description='从 OSM 文件生成独立的城市食记地图')
parser.add_argument('source', type=Path)
parser.add_argument('--name', required=True)
parser.add_argument('--center', type=float,nargs=2,required=True,metavar=('LON','LAT'))
parser.add_argument('--km',type=float,default=20,help='方形地图半宽，单位公里')
parser.add_argument('--out',type=Path,required=True,help='输出目录')
parser.add_argument('--dp-city',type=int,help='大众点评城市编号，非行政区号。不填则默认不开启联网查询')
opt=parser.parse_args()
if opt.dp_city is not None and not 1<=opt.dp_city<=99999999:parser.error('点评编号应为 1 到 8 位正整数')
if not re.fullmatch(r'[\w .·()（）-]{1,29}',opt.name) or not opt.name.strip():parser.error('请使用普通城市名称')
if not opt.source.is_file():parser.error('找不到输入的 OSM 文件')
lon0,lat0=opt.center
if not (-180<lon0<180 and -80<lat0<80 and 1<=opt.km<=100 and 0<len(opt.name)<30):parser.error('请检查城市名、经纬度和范围')
mx=111320*math.cos(math.radians(lat0))
my=111100
d=int(opt.km*1000)
if abs(lon0)+d/mx>=180 or abs(lat0)+d/my>=90:parser.error('不支持跨越日期变更线或极点的区域')
tags=[];places=[]
geo=[]; labels=[]; shops=[]; shores=[]; district={}; kind=collections.Counter()
def xy(lon,lat):return (round((lon-lon0)*mx),round((lat0-lat)*my))
def label(k,n,x,y):
 if n and max(abs(x),abs(y))<d:labels.append([k,x,y,n])
def name(t):return t.get('name:zh-Hans') or t.get('name:zh') or t.get('name') or ''
def poi(t,n,x,y):
 if max(abs(x),abs(y))>=d:return
 a=t.get('amenity','');s=t.get('shop','')
 if n and (s=='mall' or t.get('building') in ('commercial','retail') or t.get('tourism')=='attraction'):
  places.append([x,y,n,(t.get('addr:street','')+t.get('addr:housenumber',''))])
 if a in ('restaurant','bar','cafe','fast_food','ice_cream','pub','food_court') or s in ('bakery','tea','pastry','confectionery'):
  addr=(t.get('addr:street','')+t.get('addr:housenumber','')+t.get('addr:unit','')) or t.get('addr:full','')
  tags.append([x,y,n,{k:v for k,v in t if k.startswith(('brand','chain','cuisine'))}])
  shops.append([x,y,n,a if a in ('restaurant','bar','cafe','fast_food','ice_cream','pub','food_court') else s,t.get('cuisine',''),addr])
 elif t.get('railway') in ('station','halt') or t.get('public_transport')=='station' and t.get('subway')=='yes':label('m',n,x,y)
 elif t.get('place') in ('neighbourhood','town','suburb','quarter','village'):label('n',n,x,y)
 elif a=='university' or s=='mall' or t.get('tourism') in ('museum','attraction') or t.get('leisure')=='park':label('p',n,x,y)
def add(k,pts,n=''):
 if len(pts)<2:return
 xs,ys=zip(*pts)
 if min(xs)>d or max(xs)<-d or min(ys)>d or max(ys)<-d:return
 flat=[a for pt in pts for a in pt]
 geo.append([k,n,flat]);kind[k]+=1
def line(k,pts,n='',eps=3):
 if not pts or all(x>d for x,y in pts) or all(x< -d for x,y in pts) or all(y>d for x,y in pts) or all(y< -d for x,y in pts):return
 if len(pts)>2:pts=[(int(x),int(y)) for x,y in LineString(pts).simplify(eps).coords]
 add(k,pts,n)
roads={'motorway':5,'trunk':5,'primary':4,'secondary':3,'tertiary':2,'unclassified':1,'residential':1,'living_street':1,'pedestrian':1,'service':0,'footway':0,'cycleway':0,'path':0,'steps':0, 'road':1}
factory=o.geom.WKBFactory()
for f in o.FileProcessor(str(opt.source)).with_locations().with_areas():
 t=f.tags
 if not t: continue
 n=name(t)
 if f.is_node():
  if n:poi(t,n,*xy(f.location.lon,f.location.lat))
 elif f.is_way():
  hw=t.get('highway','').split('_link')[0];w=t.get('waterway');nat=t.get('natural')
  if not (n or hw in roads or w or nat=='coastline' or t.get('railway') in ('rail','subway')):continue
  pts=[xy(p.lon,p.lat) for p in f.nodes if p.location.valid()]
  if len(pts)<2:continue
  if nat=='coastline':line(-1,pts)
  if n:poi(t,n,*[round(sum(i)/len(i)) for i in zip(*pts)])
  if hw in roads and t.get('area')!='yes':line(roads[hw],pts,n,2)
  elif w in ('river','canal','stream','ditch','drain'):line(-1 if w in ('river','canal') else -2,pts,n,4)
  elif t.get('railway') in ('rail','subway'):line(7 if t.get('railway')=='subway' else 6,pts,'',5)
 elif f.is_area():
  isdistrict=t.get('admin_level') in ('6','8') and n
  if isdistrict:
   try:
    shape=from_wkb(factory.create_multipolygon(f))
    if shape.intersects(box(lon0-d/mx,lat0-d/my,lon0+d/mx,lat0+d/my)):district[n]=shape
   except Exception as e:print(e)
  water=t.get('natural') in ('water','bay') or t.get('waterway')=='riverbank'
  park=t.get('leisure') in ('park','garden','golf_course','nature_reserve') or t.get('landuse') in ('forest','grass','recreation_ground') or t.get('natural') in ('wood','grassland')
  if not(park or water):continue
  for ring in f.outer_rings():
   coords=[xy(p.lon,p.lat) for p in ring if p.location.valid()]
   if len(coords)<4:continue
   a=Polygon(coords).area
   if a<500:continue
   line((-5 if a>60000 else -4) if water else (-8 if a>80000 else -7),coords,n,4)

import shapely
for region in district.values():shapely.prepare(region)
def area(x,y):
 pt=Point(lon0+x/mx,lat0-y/my)
 return next((n for n,r in district.items() if r.contains(pt)),'')
rows=[];seen={}
for x,y,n,a,cu,addr in shops:
 if any(math.hypot(x-i,y-j)<22 for i,j in seen.get(n,[])):continue
 seen.setdefault(n,[]).append((x,y))
 rows.append([x,y,n,cat(n,a,cu),addr,area(x,y)])
if not geo:parser.error('在所选范围没有找到地理数据，请检查地图与中心坐标')
brands=lookup(rows,tags)
edge=[-d,-d,d,-d,d,d,-d,d,-d,-d]
geo.insert(0,[-9,'',edge])
slug=hashlib.sha256(json.dumps([opt.name,lon0,lat0]).encode()).hexdigest()[:16]
cfg={'city':opt.name,'title':opt.name+'食记','id':'city-'+slug,'lon':lon0,'lat':lat0,'mx':mx,'my':my,'initial':[0,0],'bounds':[-d,d,-d,d],'shortcut':['回到市心',0,0],'aliases':brands,'dpCity':str(opt.dp_city or ''),'places':places}
opt.out.mkdir(parents=True,exist_ok=True)
dst=opt.out/'city.json.gz'
dst.write_bytes(gzip.compress(json.dumps([geo,labels,rows,[edge],cfg],ensure_ascii=False,separators=(',',':')).encode(),compresslevel=6,mtime=0))
build(dst,opt.out/'city.atlas.html')
print(opt.name,len(rows),'家门店',opt.out/'city.atlas.html')
