// Content Script（EXB-05/06）：被动只读，仅在收到 background 的 ANNOTATE_DOM 时渲染插件自身组件；无页面加载即注入路径
(function () {
  var SCHEMA = 1, FLAG = 'aeo_extension_20261129';
  var badge = null;

  function ensureBadge() {
    if (badge) return badge;
    badge = document.createElement('div');
    badge.id = 'alx-annotation-badge';
    badge.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:2147483647;background:#1E293B;color:#fff;border-radius:10px;padding:8px 12px;font:12px system-ui;box-shadow:0 4px 14px rgba(0,0,0,.25)';
    document.body.appendChild(badge);
    return badge;
  }

  // 只渲染插件自己画的标签，绝不 innerHTML 注入模型返回的 HTML
  chrome.runtime.onMessage.addListener(function (msg) {
    if (!msg || msg.flagScope !== FLAG || msg.schemaVersion !== SCHEMA) return;
    if (msg.type !== 'ANNOTATE_DOM') return;
    var p = msg.payload || {};
    var el = ensureBadge();
    el.textContent = '三盏灯：' + (p.traffic || '暂未标注') + ' · ' + (p.note || '三盏灯各看各的，不是一个总分');
  });
})();
