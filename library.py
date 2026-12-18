"""Build a local shelf of standalone city pages. No network or personal data."""
import argparse, base64, gzip, html, json, re
from pathlib import Path
from tempfile import TemporaryDirectory
from build import build
ROOT=Path(__file__).resolve().parent

def collect(out):
    # Rebuild the bundled examples from the public map embedded in each page.
    for path in sorted(out.glob('*.atlas.html')):
        text=path.read_text(encoding='utf-8')
        if not re.search(r'id="sharedData"[^>]*>null</script>',text) or not re.search(r'id="localGuide"[^>]*>\[\]</script>',text):
            raise ValueError(f'跳过含分享记录或专属目录的页面，请移至别处 {path}')
        raw=re.search(r'id="packed"[^>]*>([A-Za-z0-9+/=]+)</script>',text)
        if not raw:
            raise ValueError(f'底图无法读取 {path}')
        yield path,base64.b64decode(raw[1],validate=True)

def main():
    parser=argparse.ArgumentParser(description='从公开底图包制作多城市入口。请使用单独的发布目录。')
    parser.add_argument('--out',type=Path,default=ROOT)
    parser.add_argument('--add',action='append',nargs=2,default=[],metavar=('SLUG','MAP_GZ'))
    args=parser.parse_args()
    out=args.out.resolve()
    out.mkdir(exist_ok=True,parents=True)
    packs=dict(collect(out))
    for slug,source in args.add:
        if not re.fullmatch('[a-z][a-z0-9-]{0,40}',slug):parser.error('文件代号请使用小写英文、数字和短横线')
        packs[out/(slug+'.atlas.html')]=Path(source).read_bytes()
    cards=[]
    for path,buf in sorted(packs.items()):
        if not re.fullmatch(r'[a-z][a-z0-9-]{0,40}\.atlas\.html',path.name):parser.error('文件名须为英文代号.atlas.html')
        data=json.loads(gzip.decompress(buf))
        cfg=data[4]
        city=html.escape(cfg['city'])
        count=len(data[2])
        a,b,c,d=cfg['bounds']
        size='上海市域摘录' if cfg['id']=='shanghai' else f'约 {(b-a)/1000:g} × {(d-c)/1000:g} km'
        with TemporaryDirectory() as tmp:
            src=Path(tmp)/'city.json.gz'
            src.write_bytes(buf)
            build(src,path)
        print(city,count,path.name)
        cards.append(f'<a class="city" href="{path.name}"><span class="code">{path.name.split(".")[0].upper()}</span><strong>{city}</strong><span>{size}</span><b>{count:,} 个餐饮点 <i>↗</i></b></a>')
    if not cards:parser.error('请先用 --add 代号 city.json.gz 添加城市')
    tpl=(ROOT/'shelf.html').read_text(encoding='utf-8')
    (out/'index.html').write_text(tpl.replace('<!--CARDS-->','\n'.join(cards)),encoding='utf-8')
if __name__=='__main__':main()
