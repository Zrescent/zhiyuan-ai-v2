/*
 * compare-mount.js — 把详情页「加入对比」按钮接入独立对比模块（最小侵入挂载）
 *
 * 设计原则：不修改 app.js / engine.js / features.js 等队友模块。
 * 做法：在 document 捕获阶段拦截 data-action="f-compare-add" 按钮，
 *       改写入独立模块 localStorage（ZYStore），并在主应用页面渲染一条悬浮对比栏。
 * 依赖：compare/js/store.js（提供 window.ZYStore），在本脚本之前加载。
 */
(function (global) {
  'use strict';

  if (!global.ZYStore) return; // 未加载独立存储层时不接管，保持原逻辑

  var BAR_ID = 'zy-compare-mount-bar';
  var TOAST_ID = 'zy-compare-mount-toast';

  function esc(v) {
    if (v == null) return '';
    return String(v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function itemName(x) {
    try {
      var raw = global.localStorage.getItem('gkzy.compare.catalog.cache.v1');
      if (raw) {
        var list = JSON.parse(raw);
        for (var i = 0; i < list.length; i++) if (list[i].id === x.id) return list[i].name;
      }
    } catch (e) { /* 忽略 */ }
    return x.id;
  }

  function toast(msg) {
    var t = document.getElementById(TOAST_ID);
    if (!t) {
      t = document.createElement('div');
      t.id = TOAST_ID;
      t.setAttribute('style', 'position:fixed;left:50%;bottom:150px;transform:translateX(-50%);background:rgba(31,35,41,.92);color:#fff;padding:8px 14px;border-radius:8px;font-size:13px;z-index:9999;max-width:90%;text-align:center;');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.style.opacity = '0'; }, 1800);
  }

  function openComparePage() {
    var items = global.ZYStore.getItems();
    var q = items.map(function (x) { return x.type + ':' + x.id; }).join(',');
    var url = 'compare/index.html' + (q ? '?items=' + encodeURIComponent(q) : '');
    global.location.href = url;
  }

  function renderBar() {
    var items = global.ZYStore.getItems();
    var bar = document.getElementById(BAR_ID);
    if (!items.length) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      bar.setAttribute('style', 'position:fixed;left:0;right:0;bottom:0;z-index:9998;max-width:520px;margin:0 auto;background:#fff;border-top:1px solid #e5e7eb;box-shadow:0 -2px 8px rgba(16,24,40,.08);padding:10px 12px calc(10px + env(safe-area-inset-bottom));font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;');
      document.body.appendChild(bar);
    }
    bar.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '<span style="font-size:13px;color:#6b7280">对比栏 已选 ' + items.length + '/4</span>' +
      '<button type="button" data-zy-clear style="border:none;background:none;color:#2563eb;font-size:13px;padding:6px;cursor:pointer">清空</button></div>' +
      '<div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:6px">' +
      items.map(function (x, i) {
        return '<span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;background:#eff6ff;color:#2563eb;border-radius:6px;padding:6px 8px;font-size:12px">' +
          esc(itemName(x)) + '<button type="button" data-zy-rm="' + i + '" style="border:none;background:none;color:#2563eb;font-size:16px;line-height:1;cursor:pointer;padding:0 2px">×</button></span>';
      }).join('') + '</div>' +
      '<button type="button" data-zy-open style="width:100%;margin-top:6px;min-height:44px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-size:14px;cursor:pointer">开始对比（' + items.length + ' 项）</button>';
  }

  // 捕获阶段拦截详情页「加入对比」，阻止队友模块的 3 项旧逻辑
  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;

    var btn = target.closest('[data-action="f-compare-add"]');
    if (btn) {
      e.preventDefault();
      e.stopImmediatePropagation();
      var type = btn.getAttribute('data-type') || 'school';
      var id = btn.getAttribute('data-id');
      var res = global.ZYStore.addItem(type, id);
      if (!res.ok) {
        toast(res.reason === 'full' ? '最多选择 4 项，请先移除' : '该项已在对比栏中');
      } else {
        toast('已加入对比栏（' + res.items.length + '/4）');
        btn.textContent = '已加入';
        btn.disabled = true;
      }
      renderBar();
      return;
    }

    var rm = target.closest('[data-zy-rm]');
    if (rm) {
      e.preventDefault(); e.stopImmediatePropagation();
      var items = global.ZYStore.getItems();
      var x = items[Number(rm.getAttribute('data-zy-rm'))];
      if (x) { global.ZYStore.removeItem(x.type, x.id); toast('已移除 ' + itemName(x)); renderBar(); }
      return;
    }

    if (target.closest('[data-zy-clear]')) {
      e.preventDefault(); e.stopImmediatePropagation();
      global.ZYStore.clearItems(); toast('已清空对比栏'); renderBar(); return;
    }

    if (target.closest('[data-zy-open]')) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (global.ZYStore.getItems().length < 2) { toast('请至少选择 2 项再开始对比'); return; }
      openComparePage(); return;
    }
  }, true); // capture = true，先于 app.js 的冒泡处理

  // 广告缓存商品名，便于悬浮栏显示名称（静默失败）
  function cacheNames() {
    try {
      if (!global.GKZY_DATA || !global.GKZY_DATA.isReady()) return;
      var list = [].concat(global.GKZY_DATA.get('schools') || [], global.GKZY_DATA.get('majors') || []);
      global.localStorage.setItem('gkzy.compare.catalog.cache.v1', JSON.stringify(list.map(function (x) {
        return { id: x.id, name: x.name };
      })));
    } catch (e) { /* 忽略 */ }
  }
  try { cacheNames(); } catch (e) { /* 忽略 */ }
  global.addEventListener('hashchange', cacheNames);

  global.addEventListener('storage', function (e) {
    if (e.key === 'gkzy.compare.items.v1') renderBar();
  });

  renderBar();

  global.ZYCompareMount = { open: openComparePage, renderBar: renderBar, version: '1.0' };
})(window);
