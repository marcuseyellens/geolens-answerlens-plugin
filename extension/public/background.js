// MV3 service worker（纯 JS）：右键检查 + 后端转发
const API_BASE = 'http://127.0.0.1:18098';
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'geolens-check-url', title: '用 GeoLens 检查此网址', contexts: ['link', 'page'] });
});
chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === 'geolens-check-url') {
    const target = info.linkUrl || info.pageUrl;
    if (target) chrome.storage.sync.set({ lastCheckUrl: target });
    chrome.action.openPopup && chrome.action.openPopup();
  }
});
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === 'SITE_AUDIT') {
    fetch(API_BASE + '/api/v1/minimal/landing')
      .then((r) => r.json())
      .then((data) => sendResponse({ ok: true, data }))
      .catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true;
  }
  return false;
});
