"""Join public brand and cuisine tags to the original, stable point index."""
import re,json,gzip,collections,unicodedata
from pathlib import Path
groups=[
'星巴克|Starbucks|星巴克咖啡','肯德基|KFC','麦当劳|McDonalds|McDonald’s|McDonald\'s','瑞幸咖啡|瑞幸|Luckin Coffee','库迪咖啡|Cotti Coffee|Cotti Coffee 库迪咖啡','哈根达斯|Häagen-Dazs|Haagen-Dazs','汉堡王|Burger King','食其家|すき家|Sukiya','必胜客|Pizza Hut','赛百味|Subway','达美乐比萨|Dominos|达美乐披萨|达美乐','味千拉面|味千','海底捞火锅|海底捞','Costa咖啡|Costa|Costa Coffee','CoCo都可|Coco|都可','塔可钟|Taco Bell','一点点|1点点','棒约翰|Papa John\'s','皮爷咖啡|Peet\'s Coffee','Tim Hortons|Tims咖啡|Tims','7分甜|七分甜','DQ|Dairy Queen|冰雪皇后','喜茶|HEYTEA','蜜雪冰城|Mixue','霸王茶姬|Chagee','Manner Coffee|Manner','奈雪的茶|奈雪','巴黎贝甜|Paris Baguette','小杨生煎|Yang’s Dumpling','麦咖啡|McCafé']
groups+='和府捞面 吉祥馄饨 平成屋 谷田稻香 大米先生 苹果花园 泰煌鸡 悸动烧仙草 桂桂茶 乐乐茶 克里斯丁 上岛咖啡 陈香贵 溪雨观酸菜鱼 新旺茶餐厅 和记小菜 老盛昌 大富贵酒楼 巴比馒头 胖哥俩 来伊份 小满手工粉 新石器烤肉 上海小南国 耶里夏丽 乔家栅 留夫鸭 乐凯撒披萨 大壶春 杏花楼 沈大成 老盛兴 老乡鸡 桂满陇 老娘舅 小菜园 西贝莜面村 木屋烧烤 外婆家 茶百道'.split()+['Baker & Spice','Zoo Coffee','Pain Chaud']
def norm(s):return re.sub(r"[\s\-’'·]","",unicodedata.normalize('NFKC',s).lower())
alias={norm(a):g.split('|')[0] for g in groups for a in g.split('|')}
def normalize_name(n):
 return norm(re.sub(r'[（(][^()（）]{1,50}[)）]$','',n.strip()))
def lookup(rows,tags):
 known=dict(alias)
 for x,y,n,t in tags:
  b=t.get('brand','')
  if b and b not in ('Coffee House','WILD GALLERY'):
   k=known.setdefault(norm(b),b)
   for key in ['brand:en','brand:zh','brand:zh-Hans']:
    if t.get(key):known.setdefault(norm(t[key]),k)
 index={(x,y,n):t for x,y,n,t in tags}
 stat=collections.Counter()
 for item in rows:
  x,y,n=item[:3];t=index.get((x,y,n),{})
  b=known.get(norm(t.get('brand','')),'')
  evidence='地图品牌' if b else ''
  if not b:
   b=known.get(normalize_name(n),'')
   if b:evidence='品牌名匹配'
  if t.get('chain')=='no':b='';evidence='独立'
  if t.get('chain')=='yes' and not b:b=n;evidence='地图标注'
  item.extend([b,evidence,t.get('cuisine','')]);stat[evidence]+=1
 print(stat)
 return known
