"""Optional integration test. Supply a Chrome for Testing executable with --chrome."""
from pathlib import Path
from argparse import ArgumentParser
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
from urllib.parse import unquote

arg=ArgumentParser()
arg.add_argument('--chrome',required=True)
opt=arg.parse_args()
root=Path(__file__).resolve().parent
with sync_playwright() as pw, TemporaryDirectory() as tmp:
    browser=pw.chromium.launch_persistent_context(tmp,headless=True,executable_path=opt.chrome,
        args=['--disable-background-networking','--disable-extensions-except='+str(root),'--load-extension='+str(root)])
    queries=[];errors=[]
    def mock(route):
        if not route.request.url.startswith('https://www.dianping.com/search/keyword/'):
            return route.abort()
        queries.append(unquote(route.request.url))
        route.fulfill(content_type='text/html; charset=utf-8',body='<ul><li><a href="/shop/ABCDEF01234"><h4>测试鲜面(星光广场店)</h4></a></li><li><a href="/shop/ABCDEF01235"><h4>测试鲜面(测试中心店)</h4></a></li><li><a href="/shop/ABCDEF01236"><h4>测试鲜面(关门店)</h4></a>暂停营业</li></ul>')
    browser.route('https://**/*',mock)
    q=browser.pages[0];q.set_default_timeout(10000)
    q.on('pageerror',lambda e:errors.append(str(e)))
    for slug,num in [('beijing','2'),('hangzhou','3'),('shanghai','1')]:
        q.goto((root/'index.html').as_uri())
        q.click('a[href="'+slug+'.atlas.html"]')
        q.wait_for_url('**/'+slug+'.atlas.html',timeout=20000)
        q.wait_for_selector('#map',state='attached')
        q.wait_for_selector('#loading',state='hidden',timeout=25000)
        print(slug,q.evaluate('[city.city,region,bridge,records.length,foods.length]'),errors,flush=True)
        assert q.evaluate('n=>region===n&&bridge&&records.length===0&&foods.length>100',num)
        q.click('#add');q.click('#usePoint');q.fill('[name=name]','测试鲜面')
        q.check('#autoDP');q.click('#save')
        q.wait_for_selector('#branchQueue',timeout=12000)
        assert queries[-1].endswith('/'+num+'/0_测试鲜面') and q.evaluate('lookupData.length===2')
        q.click('#backup');q.click('#regionSettings summary')
        q.fill('#dpRegion','https://www.dianping.com/search/keyword/77/0_test?x=1')
        q.click('#setRegion')
        assert q.evaluate('region==="77"&&!document.querySelector("#autoDP").checked')
        q.fill('#dpRegion','https://example.org/search/keyword/88/0_test')
        q.click('#setRegion');assert q.evaluate('region==="77"')
        q.click('#files .close');q.reload();q.wait_for_selector('#loading',state='hidden',timeout=20000)
        assert q.evaluate('region==="77"&&records.length===1&&lookupData.length===2')
        q.locator('#list .row').first.click();q.click('.lookupStart')
        q.get_by_text('仅核对当前可见结果。',exact=False).first.wait_for()
        assert queries[-1].endswith('/77/0_测试鲜面')
        q.click('#branchInbox .close');q.click('#backup');q.click('#regionSettings summary')
        q.click('#noRegion');assert q.evaluate('!region&&!dpSearch("test")')
        q.click('#defaultRegion');assert q.evaluate('n=>region===n',num)
    assert not errors and len(queries)==6,(errors,queries)
    print('PASS three maps, six simulated lookups, disabled/invalid settings, record isolation')
    browser.close()
