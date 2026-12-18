from pathlib import Path
from base64 import b64encode
import json,gzip,html
root=Path(__file__).parent
def build(src,out,guide=None):
 def read(name):return (root/name).read_text(encoding='utf8')
 data=Path(src).read_bytes()
 cfg=json.loads(gzip.decompress(data))[4]
 if not cfg.get('city') or not cfg.get('title'):raise ValueError('缺少城市名或标题')
 tpl=read('template.html').replace('上海',html.escape(cfg['city'])).replace('沪上食记',html.escape(cfg['title']))
 if cfg['id']!='shanghai':tpl=tpl.replace('SHANGHAI FOOD JOURNAL','CITY FOOD JOURNAL').replace('https://download.geofabrik.de/asia/china/shanghai.html','https://download.geofabrik.de/')
 if guide is not None:
  guide_json=json.dumps(json.loads(Path(guide).read_text()),ensure_ascii=False).replace('<',r'\u003c')
  tpl=tpl.replace('id="localGuide" type="application/json">[]','id="localGuide" type="application/json">'+guide_json)
 js=read('app.js')
 js=js.replace('const icons=',read('atlas.js')+'\nconst icons=')+'\n'+read('directory.js')+'\n'+read('share.js')+'\n'+read('features.js')+'\n'+read('lookup.js')+'\nboot();'
 text=tpl.replace('%%CSS%%',read('style.css')).replace('%%JS%%',js).replace('%%MAP%%',b64encode(data).decode())
 Path(out).write_text(text,encoding='utf8')
if __name__=='__main__':
 import sys
 build(*(sys.argv[1:] or ['map.gz','city.atlas.html']))
