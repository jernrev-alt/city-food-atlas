if (document.querySelector('meta[name="food-atlas"][content="3"]')) {
  const signal = () => document.dispatchEvent(new Event('food-ready'));
  const legacy = decodeURIComponent(location.pathname).endsWith('/沪上食记.html');
  let lastGesture = -Infinity;
  for (const type of ['click', 'submit', 'keydown']) {
    document.addEventListener(type, e => {
      if (e.isTrusted) lastGesture = performance.now();
    }, true);
  }
  document.addEventListener('food-check', signal);
  document.addEventListener('food-query', e => {
    try {
      if (performance.now() - lastGesture > 5000) return;
      const {token, name, region = legacy ? '1' : ''} = JSON.parse(e.detail);
      if (typeof name !== 'string' || !name.trim() || name.length > 100 ||
          typeof region !== 'string' || !/^[1-9]\d{0,7}$/.test(region) ||
          !/^[0-9a-f-]{36}$/.test(token)) return;
      lastGesture = -Infinity;
      chrome.runtime.sendMessage({type:'search', token, name, region}).catch(() => {});
    } catch {}
  });
  chrome.runtime.onMessage.addListener(m => {
    if (m.type === 'deliver') document.dispatchEvent(new CustomEvent('food-result',{
      detail:JSON.stringify({token:m.token, rows:m.rows})
    }));
  });
  signal();
}
