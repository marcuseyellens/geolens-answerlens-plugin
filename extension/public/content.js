// 内容脚本（纯 JS，本地扫描，不上传页面内容）
(function () {
  var BRAND_KEY = 'geolens-brand';
  var COMPETITORS_KEY = 'geolens-competitors';
  function escapeRegExp(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function scan() {
    var brand = (localStorage.getItem(BRAND_KEY) || '').trim();
    var competitors = (localStorage.getItem(COMPETITORS_KEY) || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!brand) return { brandCount: 0, competitorCount: 0 };
    var text = document.body.innerText || '';
    function count(name) { return (text.match(new RegExp(escapeRegExp(name), 'gi')) || []).length; }
    return {
      brandCount: count(brand),
      competitorCount: competitors.reduce(function (n, c) { return n + count(c); }, 0),
    };
  }
  function renderBadge(result) {
    var badge = document.getElementById('geolens-badge');
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'geolens-badge';
      badge.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:2147483647;background:#1E293B;color:#fff;border-radius:10px;padding:10px 14px;font:12px system-ui;box-shadow:0 4px 14px rgba(0,0,0,.25)';
      document.body.appendChild(badge);
    }
    badge.innerHTML = '<span style="color:#22C55E">你 ' + result.brandCount + '</span> · <span style="color:#F59E0B">对手 ' + result.competitorCount + '</span>';
  }
  renderBadge(scan());
})();
