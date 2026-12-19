/*
 * compare-fab.js — 全局可拖动「院校对比」悬浮按钮（独立增量模块）
 *
 * 设计原则（严格增量）：
 *   - 不修改 app.js / engine.js / features.js / features2.js / compare-mount.js
 *   - 只在 index.html 增加 <link> + <script> 两行引用
 *   - 依赖 compare/js/store.js（window.ZYStore），需在其之后加载
 *
 * 功能：
 *   1. 全局按钮，默认右侧偏下，避开底部导航与 #ai-fab
 *   2. 按住拖动，松手吸附到屏幕左/右边缘
 *   3. 位置保存在 localStorage，下次打开恢复
 *   4. 角标显示已选数量 N/4，满 4 项变色并提示不可继续
 *   5. 点击（非拖动）跳转已有院校对比页面，App→Web 透传已选列表
 *   6. 跳转前记录来源 hash + 滚动位置，对比页返回后恢复
 *   7. 输入聚焦 / 键盘弹起时隐藏，不遮挡输入框与键盘
 *
 * 存储键：
 *   gkzy.compare.fab.pos.v1    { side:'left'|'right', y:number }  位置
 *   gkzy.compare.fab.return.v1 { hash:string, scroll:number }     返回状态
 */
(function (global) {
  'use strict';

  var doc = global.document;
  var FAB_ID = 'zy-cmp-fab';
  var KEY_POS = 'gkzy.compare.fab.pos.v1';
  var KEY_RET = 'gkzy.compare.fab.return.v1';
  var MAX = 4;

  // 对比模块入口：Capacitor 用 https://localhost/ 映射 assets/public，
  // 相对路径即可命中本地资源；同时兼容 file:///android_asset/ 直开。
  var COMPARE_URL = 'compare/index.html';

  function read(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, val) {
    try { global.localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* 忽略 */ }
  }

  function items() {
    return (global.ZYStore && global.ZYStore.getItems) ? global.ZYStore.getItems() : [];
  }

  // 视口与布局边界（避免遮挡底部导航 / 顶部栏）
  function bounds() {
    var vw = global.innerWidth || doc.documentElement.clientWidth || 375;
    var vh = global.innerHeight || doc.documentElement.clientHeight || 667;
    var fabW = 96, fabH = 46;
    // 内容区在桌面端居中，最大 520px；按钮吸附到内容区边缘
    var left = Math.max(0, (vw - 520) / 2) + 12;
    var right = Math.min(vw, Math.max(0, (vw - 520) / 2) + 520) - fabW - 12;
    var topMin = 64;                       // 顶部栏之下
    var topMax = Math.max(topMin, vh - fabH - 96); // 底部导航(约60px)+对比栏之上
    return { vw: vw, vh: vh, fabW: fabW, fabH: fabH, left: left, right: right, topMin: topMin, topMax: topMax };
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  var fab = null;
  var drag = null;           // { startX, startY, baseX, baseY, moved }
  var suppressClick = false; // 拖动后抑制 click

  function applyPos(side, y) {
    var b = bounds();
    if (!fab) return;
    var x = side === 'left' ? b.left : b.right;
    var top = clamp(y, b.topMin, b.topMax);
    fab.style.left = x + 'px';
    fab.style.top = top + 'px';
    fab.style.right = 'auto';
    fab.style.bottom = 'auto';
  }

  function restorePos() {
    var p = read(KEY_POS, { side: 'right', y: 0 });
    var b = bounds();
    var y = p.y > 0 ? p.y : (b.vh - b.fabH - 150); // 默认右侧偏下，避开 ai-fab(bottom74) 与 tabbar
    applyPos(p.side === 'left' ? 'left' : 'right', y);
  }

  function savePos(side, y) {
    write(KEY_POS, { side: side, y: Math.round(y) });
  }

  // 角标：读取 ZYStore 当前列表
  function refreshBadge() {
    if (!fab) return;
    var arr = items();
    var n = arr.length;
    var badge = fab.querySelector('.zy-cmp-badge');
    var label = fab.querySelector('.zy-cmp-label');
    if (label) label.textContent = '院校对比';
    if (badge) badge.textContent = n > 0 ? (n + '/' + MAX) : '';
    if (n > 0) fab.classList.add('has-items');
    else fab.classList.remove('has-items');
    if (n >= MAX) fab.classList.add('is-full');
    else fab.classList.remove('is-full');
    fab.setAttribute('aria-label', '院校对比，已选 ' + n + ' 项，共 ' + MAX + ' 项');
  }

  function toast(msg) {
    var el = doc.getElementById('toast');
    if (!el) {
      el = doc.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      doc.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }

  // 返回状态：跳转前记录来源 hash 与滚动位置
  function saveReturnState() {
    var state = {
      hash: global.location.hash || '#/home',
      scroll: global.pageYOffset || doc.documentElement.scrollTop || 0,
      ts: Date.now()
    };
    write(KEY_RET, state);
  }

  function openCompare() {
    saveReturnState();
    var arr = items();
    var q = arr.map(function (x) { return x.type + ':' + x.id; }).join(',');
    var url = COMPARE_URL + '?view=compare&from=app';
    if (q) url += '&items=' + encodeURIComponent(q);
    if (arr.length >= MAX) toast('已达上限 4/4，可进入对比页移除后再添加');
    global.location.href = url;
  }

  // 返回后恢复滚动位置与来源页（由本模块在 index.html 重新加载时执行）
  function tryRestoreReturn() {
    var st = read(KEY_RET, null);
    if (!st || !st.ts || (Date.now() - st.ts > 30 * 60 * 1000)) return; // 30 分钟内有效
    try { global.localStorage.removeItem(KEY_RET); } catch (e) { /* 忽略 */ }
    var target = st.hash && st.hash !== '#/home' ? st.hash : null;
    function jump() {
      if (target && global.location.hash !== target) {
        try { global.history.replaceState(null, '', target); } catch (e) { /* 忽略 */ }
        global.dispatchEvent(new global.Event('hashchange'));
      }
    }
    var y = st.scroll || 0;
    // app.js 首屏是异步加载数据后渲染，页面高度会变化；多次重试直到能滚到目标
    var tries = 0;
    function restore() {
      jump();
      try { global.scrollTo(0, y); } catch (e) { /* 忽略 */ }
      // 若实际滚动位置没到目标且页面还在变高，继续重试
      var actual = global.pageYOffset || doc.documentElement.scrollTop || 0;
      if (Math.abs(actual - y) > 2 && tries < 20) {
        tries++;
        setTimeout(restore, 80);
      }
    }
    setTimeout(restore, 0);
  }

  function build() {
    if (fab) return fab;
    fab = doc.createElement('button');
    fab.type = 'button';
    fab.id = FAB_ID;
    // 内联兜底样式：即使 compare-fab.css 尚未加载也能正确定位与触控
    fab.style.position = 'fixed';
    fab.style.zIndex = '25';
    fab.style.touchAction = 'none';
    fab.innerHTML =
      '<span class="zy-cmp-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 3 4 6v6c0 5 2.2 8.4 5 9 2.8-.6 5-4 5-9V6l-5-3Z"/><path d="m15 15 5 5m0-5-5 5"/></svg></span>' +
      '<span class="zy-cmp-label">院校对比</span>' +
      '<span class="zy-cmp-badge">0/4</span>';
    doc.body.appendChild(fab);
    restorePos();
    refreshBadge();

    // —— 拖动（Pointer Events，兼容触摸与鼠标）——
    fab.addEventListener('pointerdown', function (e) {
      if (e.button != null && e.button !== 0) return;
      var b = bounds();
      var rect = fab.getBoundingClientRect();
      drag = {
        startX: e.clientX, startY: e.clientY,
        baseX: rect.left, baseY: rect.top,
        moved: false, pointerId: e.pointerId
      };
      suppressClick = false;
      fab.classList.add('is-dragging');
      try { fab.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
      e.preventDefault();
    });

    fab.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.startX;
      var dy = e.clientY - drag.startY;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 8) drag.moved = true;
      if (!drag.moved) return;
      var b = bounds();
      var x = clamp(drag.baseX + dx, b.left, b.right);
      var y = clamp(drag.baseY + dy, b.topMin, b.topMax);
      fab.style.left = x + 'px';
      fab.style.top = y + 'px';
      e.preventDefault();
    });

    function endDrag(e) {
      if (!drag) return;
      var moved = drag.moved;
      var b = bounds();
      var rect = fab.getBoundingClientRect();
      try { if (drag.pointerId != null) fab.releasePointerCapture(drag.pointerId); } catch (err) { /* 忽略 */ }
      drag = null;
      fab.classList.remove('is-dragging');
      if (moved) {
        // 吸附到较近的边缘
        var mid = (b.left + b.right) / 2;
        var side = (rect.left + b.fabW / 2) < mid ? 'left' : 'right';
        applyPos(side, rect.top);
        savePos(side, clamp(rect.top, b.topMin, b.topMax));
        suppressClick = true;
        setTimeout(function () { suppressClick = false; }, 0);
      }
      if (e && e.preventDefault) e.preventDefault();
    }
    fab.addEventListener('pointerup', endDrag);
    fab.addEventListener('pointercancel', endDrag);

    // —— 点击跳转（拖动后抑制）——
    fab.addEventListener('click', function (e) {
      if (suppressClick) { suppressClick = false; return; }
      openCompare();
    });

    // —— 键盘/输入聚焦时隐藏，避免遮挡 ——
    function isInput(el) {
      if (!el) return false;
      var tag = (el.tagName || '').toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
    }
    doc.addEventListener('focusin', function (e) {
      if (isInput(e.target)) fab.classList.add('is-hidden');
    });
    doc.addEventListener('focusout', function () {
      setTimeout(function () { fab.classList.remove('is-hidden'); }, 120);
    });
    if (global.visualViewport) {
      var vv = global.visualViewport;
      var baseH = vv.height;
      function onVV() {
        // 高度显著变小视为键盘弹起
        if (vv.height < baseH - 120) fab.classList.add('is-hidden');
        else { baseH = vv.height; fab.classList.remove('is-hidden'); }
      }
      if (vv.addEventListener) vv.addEventListener('resize', onVV);
    }

    // —— 列表变化联动（跨页面 storage + 同页点击后刷新）——
    global.addEventListener('storage', function (e) {
      if (!e || e.key === 'gkzy.compare.items.v1' || e.key === KEY_POS) refreshBadge();
    });
    global.addEventListener('pageshow', function () { restorePos(); refreshBadge(); });
    global.addEventListener('hashchange', function () { setTimeout(refreshBadge, 30); });
    doc.addEventListener('click', function () { setTimeout(refreshBadge, 0); });

    return fab;
  }

  // 入口：DOM 就绪后构建；若从对比页返回则恢复滚动
  function init() {
    build();
    tryRestoreReturn();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();

  // 暴露给原生/其他模块调用（App↔Web 通信预留）
  global.ZYCompareFab = {
    open: openCompare,
    refresh: refreshBadge,
    move: function (side, y) { applyPos(side === 'left' ? 'left' : 'right', y || 0); savePos(side === 'left' ? 'left' : 'right', y || 0); },
    getPos: function () { return read(KEY_POS, null); },
    version: '1.0'
  };
})(window);
