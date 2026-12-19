/*
 * store.js — 本地持久化（独立对比模块）
 *
 * 所有数据保存在设备 localStorage，应用重启后仍可读取：
 *   gkzy.compare.items.v1   已加入对比的项目 [{type,id}]
 *   gkzy.compare.weights.v1 意愿权重（从主应用档案同步或 WebView 注入）
 *   gkzy.compare.mode.v1    当前筛选模式 all|diff|focus
 *   gkzy.compare.ocache.v1  最近一次机会成本分析结果（缓存）
 *
 * 兼容：读取主应用档案 zy.explore.profile 中的 weights（若存在），作为意愿来源。
 */
(function (global) {
  'use strict';

  var K = {
    items: 'gkzy.compare.items.v1',
    weights: 'gkzy.compare.weights.v1',
    mode: 'gkzy.compare.mode.v1',
    ocache: 'gkzy.compare.ocache.v1',
    profile: 'zy.explore.profile'
  };
  var MAX = 4;

  function read(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }

  function write(key, val) {
    try { global.localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { return false; }
  }

  function getItems() {
    var arr = read(K.items, []);
    if (!Array.isArray(arr)) return [];
    // 去重 + 校正结构
    var seen = {}, out = [];
    arr.forEach(function (x) {
      if (!x || !x.id) return;
      var key = (x.type || 'school') + ':' + x.id;
      if (seen[key]) return;
      seen[key] = 1;
      out.push({ type: x.type || 'school', id: x.id });
    });
    return out.slice(0, MAX);
  }

  function setItems(items) {
    var arr = (Array.isArray(items) ? items : []).slice(0, MAX);
    write(K.items, arr);
    return arr;
  }

  function hasItem(type, id) {
    return getItems().some(function (x) { return x.type === type && x.id === id; });
  }

  // 返回 { ok:bool, reason:'full'|'duplicate'|null, items:[] }
  function addItem(type, id) {
    var items = getItems();
    if (items.some(function (x) { return x.type === type && x.id === id; })) {
      return { ok: false, reason: 'duplicate', items: items };
    }
    if (items.length >= MAX) return { ok: false, reason: 'full', items: items };
    items.push({ type: type, id: id });
    setItems(items);
    return { ok: true, reason: null, items: items };
  }

  function removeItem(type, id) {
    var items = getItems().filter(function (x) { return !(x.type === type && x.id === id); });
    setItems(items);
    return items;
  }

  function clearItems() { setItems([]); return []; }

  function getWeights() {
    var w = read(K.weights, null);
    if (w && typeof w === 'object') return w;
    // 从主应用档案同步权重
    var profile = read(K.profile, null);
    if (profile && profile.weights && typeof profile.weights === 'object') return profile.weights;
    return null;
  }

  function setWeights(w) { write(K.weights, w || {}); return w; }

  function getMode() {
    var m = read(K.mode, 'all');
    return (m === 'all' || m === 'diff' || m === 'focus') ? m : 'all';
  }
  function setMode(m) { write(K.mode, m); return m; }

  function getOCache() { return read(K.ocache, null); }
  function setOCache(v) { write(K.ocache, v); return v; }

  // 供 App 下发的批量初始化
  function hydrate(state) {
    if (!state) return;
    if (Array.isArray(state.items)) setItems(state.items);
    if (state.weights && typeof state.weights === 'object') setWeights(state.weights);
    if (state.mode) setMode(state.mode);
  }

  global.ZYStore = {
    KEYS: K,
    MAX: MAX,
    getItems: getItems,
    setItems: setItems,
    hasItem: hasItem,
    addItem: addItem,
    removeItem: removeItem,
    clearItems: clearItems,
    getWeights: getWeights,
    setWeights: setWeights,
    getMode: getMode,
    setMode: setMode,
    getOCache: getOCache,
    setOCache: setOCache,
    hydrate: hydrate
  };
})(window);
