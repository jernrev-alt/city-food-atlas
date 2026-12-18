const host = 'https://www.dianping.com';
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (!sender.tab || sender.frameId !== 0 || !sender.url) return;
  const url = new URL(sender.url);
  if (m.type === 'search') {
    if (url.protocol !== 'file:' || !/([.]atlas[.]html|\/沪上食记[.]html)$/.test(decodeURIComponent(url.pathname)) ||
        typeof m.name !== 'string' || !m.name.trim() || m.name.length > 100 ||
        typeof m.region !== 'string' || !/^[1-9]\d{0,7}$/.test(m.region) ||
        !/^[a-f0-9-]{36}$/.test(m.token)) return;
    (async () => {
      const tab = await chrome.tabs.create({url:'about:blank', active:false});
      const request = {source:sender.tab.id, token:m.token, name:m.name, region:m.region, expires:Date.now()+93000};
      await chrome.storage.session.set({['dp'+tab.id]:request});
      await chrome.tabs.update(tab.id, {url:host+'/search/keyword/'+m.region+'/0_'+encodeURIComponent(m.name)});
      reply(true);
    })().catch(() => reply(false));
    return true;
  }
  if (url.origin !== host || !['check','result'].includes(m.type)) return;
  const key = 'dp'+sender.tab.id;
  (async () => {
    const request = (await chrome.storage.session.get(key))[key];
    if (!request) return reply(false);
    if (request.expires < Date.now()) {
      await chrome.storage.session.remove(key);
      return reply(false);
    }
    const prefix = '/search/keyword/'+request.region+'/0_';
    if (!url.pathname.startsWith(prefix) ||
        decodeURIComponent(url.pathname.slice(prefix.length).replace(/\+/g,' ')) !== request.name) return reply(false);
    if (m.type === 'check') return reply(true);
    if (!Array.isArray(m.rows)) return reply(false);
    const rows = m.rows.slice(0,30)
      .filter(t => t && typeof t.name==='string' && t.name.length<=140 && /^\w{6,40}$/.test(t.sid))
      .map(t => ({name:t.name, sid:t.sid, closed:!!t.closed}));
    await chrome.storage.session.remove(key);
    await chrome.tabs.sendMessage(request.source, {type:'deliver', token:request.token, rows});
    reply(true);
  })().catch(() => reply(false));
  return true;
});
chrome.tabs.onRemoved.addListener(id => chrome.storage.session.remove('dp'+id));
