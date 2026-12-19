/*
 * bridge.js — App ↔ Web 通信接口（独立对比模块）
 *
 * Web → App（回传事件）：
 *   ZYBridge.emit('removeItem',   { id, type })   移除项目
 *   ZYBridge.emit('startCompare', { ids:[...] })  开始对比
 *   ZYBridge.emit('addItem',      { id, type })   加入对比失败/成功通知
 *   ZYBridge.emit('ready',        {...})          页面就绪
 *
 * App → Web（下发数据）：任选其一
 *   1) URL 查询参数：compare/index.html?items=S0001,M001&weights=...&mode=...
 *   2) 注入全局：window.ZY_APP_STATE = { items:[...], weights:{...}, intention:{...} }（在 ui.js 之前定义）
 *   3) 调用 API：window.ZYBridge.receive('setItems', [...]) / receive('setWeights', {...})
 *
 * 底层优先使用宿主注入的原生桥（Capacitor / Android JavascriptInterface /
 * WKWebView messageHandlers），没有原生桥时降级为 localStorage + CustomEvent，
 * 保证纯浏览器离线演示也能跑通。
 */
(function (global) {
  'use strict';

  var LS_EVENTS = 'gkzy.compare.events.v1';
  var listeners = {};
  var seq = 0;

  function nativeMedia() {
    // Capacitor
    if (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.ZYBridge) {
      return {
        type: 'capacitor',
        post: function (name, payload) {
          var p = global.Capacitor.Plugins.ZYBridge;
          var fn = p[name] || p.postMessage;
          if (typeof fn === 'function') return fn.call(p, { event: name, data: payload });
        }
      };
    }
    // Android @JavascriptInterface
    if (global.ZYAndroidBridge && typeof global.ZYAndroidBridge.postMessage === 'function') {
      return {
        type: 'android',
        post: function (name, payload) {
          global.ZYAndroidBridge.postMessage(JSON.stringify({ event: name, data: payload }));
        }
      };
    }
    // iOS WKWebView
    if (global.webkit && global.webkit.messageHandlers && global.webkit.messageHandlers.ZYBridge) {
      return {
        type: 'ios',
        post: function (name, payload) {
          global.webkit.messageHandlers.ZYBridge.postMessage({ event: name, data: payload });
        }
      };
    }
    return null;
  }

  function fallbackLog(event, data) {
    try {
      var arr = [];
      try { arr = JSON.parse(global.localStorage.getItem(LS_EVENTS) || '[]'); } catch (e) { arr = []; }
      arr.push({ seq: ++seq, event: event, data: data, at: new Date().toISOString() });
      global.localStorage.setItem(LS_EVENTS, JSON.stringify(arr.slice(-50)));
    } catch (e) { /* 无存储权限时静默 */ }
  }

  function emit(event, data) {
    var payload = { event: event, data: data || {}, from: 'web', at: new Date().toISOString() };
    var media = nativeMedia();
    if (media) {
      try { media.post(event, payload.data); } catch (e) { fallbackLog(event, payload.data); }
    } else {
      fallbackLog(event, payload.data);
    }
    // 同源页面内广播（供主应用监听）
    if (typeof global.dispatchEvent === 'function') {
      global.dispatchEvent(new CustomEvent('zybridge:' + event, { detail: payload }));
    }
    // 父窗口（若以 iframe 嵌入）
    try { if (global.parent && global.parent !== global) global.parent.postMessage(payload, '*'); } catch (e) { /* 忽略 */ }
    return payload;
  }

  function on(event, cb) {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(cb);
  }

  function receive(event, data) {
    var cbs = listeners[event] || [];
    cbs.forEach(function (cb) { try { cb(data); } catch (e) { /* 单个监听器异常不影响其他 */ } });
  }

  // App 通过 URL 传参时的轻量解析
  function fromQuery() {
    var out = {};
    try {
      var q = new URLSearchParams(global.location.search);
      if (q.has('items')) {
        out.items = q.get('items').split(',').map(function (s) {
          var p = s.split(':');
          return { type: p[0] || 'school', id: p[1] || p[0] };
        }).filter(function (x) { return x.id; });
      }
      if (q.has('mode')) out.mode = q.get('mode');
      if (q.has('view')) out.view = q.get('view');
      if (q.has('weights')) {
        try { out.weights = JSON.parse(q.get('weights')); } catch (e) { /* 忽略非法 */ }
      }
      if (q.has('intention')) {
        try { out.intention = JSON.parse(q.get('intention')); } catch (e) { /* 忽略非法 */ }
      }
    } catch (e) { /* 老浏览器无 URLSearchParams */ }
    return out;
  }

  function initialState() {
    var injected = global.ZY_APP_STATE || {};
    var query = fromQuery();
    return {
      items: injected.items || query.items || null,
      weights: injected.weights || query.weights || null,
      intention: injected.intention || query.intention || null,
      mode: injected.mode || query.mode || null,
      view: injected.view || query.view || null
    };
  }

  function mediaName() {
    var m = nativeMedia();
    return m ? m.type : 'localStorage+CustomEvent（离线演示）';
  }

  global.ZYBridge = {
    emit: emit,
    on: on,
    receive: receive,
    fromQuery: fromQuery,
    initialState: initialState,
    mediaName: mediaName,
    version: '1.0'
  };
})(window);
