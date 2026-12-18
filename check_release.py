"""Offline consistency checks for the bundled public examples."""
import base64, gzip, json, re, subprocess, sys, tempfile
from pathlib import Path
root=Path(__file__).resolve().parent
pages=sorted(root.glob('*.atlas.html'))
ids=set()
with tempfile.TemporaryDirectory() as tmp:
    for page in pages:
        raw=page.read_bytes()
        for field,value in [('sharedData',b'null'),('localGuide',b'[]')]:
            assert b'id="'+field.encode()+b'" type="application/json">'+value+b'</script>' in raw
        assert (b'/'+b'Users/') not in raw
        data=base64.b64decode(re.search(rb'id="packed">([^<]+)',raw)[1],validate=True)
        geom,labels,shops,outline,cfg=json.loads(gzip.decompress(data))
        assert geom and outline and cfg['id'] not in ids
        ids.add(cfg['id'])
        assert all(len(shop)<=9 for shop in shops)
        assert not any(key in cfg for key in ('entries','preferences','photo','note','account','key','password'))
        (Path(tmp)/page.name).write_bytes(raw)
    assert len(pages)>=3
    subprocess.run([sys.executable,str(root/'library.py'),'--out',tmp],check=True)
    for page in [*pages,root/'index.html']:
        assert (Path(tmp)/page.name).read_bytes()==page.read_bytes(),page.name
manifest=json.loads((root/'manifest.json').read_text(encoding='utf8'))
assert manifest['permissions']==['storage']
assert (root/manifest['background']['service_worker']).exists()
assert all((root/f).exists() for group in manifest['content_scripts'] for f in group['js'])
print('Public examples, rebuild and extension files OK')
