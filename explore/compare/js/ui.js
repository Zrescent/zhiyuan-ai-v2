/*
 * ui.js — 独立对比模块界面与交互
 * 依赖：ZYBridge / ZYStore / ZYModel
 */
(function (global) {
  'use strict';

  var page = document.getElementById('page');
  var bar = document.getElementById('compare-bar');
  var chipsEl = document.getElementById('chips');
  var countEl = document.getElementById('compare-count');
  var toastEl = document.getElementById('toast');

  var state = { view: 'catalog', filter: 'all', query: '', ocCache: null, ocFor: null };
  var toastTimer = null;

  function esc(v) {
    if (v == null) return '';
    return String(v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
  }

  function itemName(x) {
    var it = global.ZYModel.findItem(x.id, x.type);
    return it ? it.name : x.id;
  }

  // ---------- 悬浮对比栏 ----------
  function renderBar() {
    var items = global.ZYStore.getItems();
    if (!items.length) { bar.hidden = true; return; }
    bar.hidden = false;
    countEl.textContent = '已选 ' + items.length + '/' + global.ZYStore.MAX;
    chipsEl.innerHTML = items.map(function (x, i) {
      return '<span class="chip-item">' + esc(itemName(x)) +
        '<button type="button" data-remove-idx="' + i + '" aria-label="移除 ' + esc(itemName(x)) + '">×</button></span>';
    }).join('') || '<span class="hint">暂无项目</span>';
  }

  // ---------- 项目目录 ----------
  function catalogView() {
    var all = global.ZYModel.allItems();
    var q = state.query.trim().toLowerCase();
    var list = all.filter(function (it) {
      var typeOk = state.filter === 'all' || it.type === state.filter;
      var qOk = !q || [it.name, it.subtitle, it.type].join(' ').toLowerCase().indexOf(q) >= 0;
      return typeOk && qOk;
    });
    var items = global.ZYStore.getItems();
    var full = items.length >= global.ZYStore.MAX;

    return '<div class="toolbar"><input id="cat-search" class="search" type="search" placeholder="搜索院校或专业" value="' + esc(state.query) + '" /></div>' +
      '<div class="filter-tabs">' +
      ['all:全部', 'school:院校', 'major:专业'].map(function (t) {
        var p = t.split(':');
        return '<button type="button" class="chip' + (state.filter === p[0] ? ' selected' : '') + '" data-filter="' + p[0] + '">' + p[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="card">' +
      (list.map(function (it) {
        var added = global.ZYStore.hasItem(it.type, it.id);
        var dis = added || full;
        return '<div class="list-row">' +
          '<div class="list-main"><strong>' + esc(it.name) + '</strong>' +
          '<span class="list-sub">' + esc(it.subtitle) + '</span>' +
          '<span class="list-sub"><span class="tag">' + (it.type === 'school' ? '院校' : '专业') + '</span>' + esc((it.credibility && it.credibility.lastRank) || '模拟数据') + '</span></div>' +
          '<button type="button" class="btn small ' + (added ? '' : 'ghost') + '" data-add-type="' + it.type + '" data-add-id="' + it.id + '"' + (dis ? ' disabled' : '') + '>' +
          (added ? '已加入' : (full ? '已满' : '加入对比')) + '</button></div>';
      }).join('') || '<div class="empty"><p>没有匹配项目</p></div>') +
      '</div>' +
      '<p class="disclaimer">全部项目为虚构演示数据，位次、计划、薪资不构成录取结论或承诺。最多选择 4 项。</p>';
  }

  // ---------- 查看已选 ----------
  function selectedView() {
    var items = global.ZYStore.getItems();
    if (!items.length) {
      return '<div class="card"><div class="empty"><div class="big">⇄</div><p>还没有选择对比项</p><p>在项目目录点「加入对比」，最多 4 项。</p></div></div>' + disclaimer();
    }
    return '<div class="card"><h2 class="card-title">已选项目（' + items.length + '/4）</h2>' +
      '<div class="selected-list">' + items.map(function (x, i) {
        var it = global.ZYModel.findItem(x.id, x.type);
        return '<div class="selected-item"><div class="meta"><strong>' + esc(it ? it.name : x.id) + '</strong>' +
          '<span class="hint">' + esc(it ? it.subtitle : '') + '</span></div>' +
          '<button type="button" class="btn small" data-remove-idx="' + i + '">移除</button></div>';
      }).join('') + '</div>' +
      '<div class="btn-row" style="margin-top:12px">' +
      '<button type="button" class="btn" data-go="catalog">继续选择</button>' +
      '<button type="button" class="btn primary" data-go="compare" data-need="2">开始对比</button></div></div>' + disclaimer();
  }

  // ---------- 对比表格 ----------
  function compareView() {
    var items = global.ZYStore.getItems();
    if (items.length < 2) {
      return '<div class="card"><div class="empty"><p>至少选择 2 项才能对比</p></div>' +
        '<button type="button" class="btn block" data-go="catalog">去选择项目</button></div>' + disclaimer();
    }
    var mode = global.ZYStore.getMode();
    var weights = global.ZYStore.getWeights();
    var rows = global.ZYModel.displayRows(items, mode, weights);
    var resolved = items.map(function (x) { return global.ZYModel.findItem(x.id, x.type); }).filter(Boolean);

    var head = '<thead><tr><th class="dim-cell">对比维度</th>' + resolved.map(function (it, i) {
      return '<th>项目 ' + 'ABCD'[i] + '<br />' + esc(it.name) + '</th>';
    }).join('') + '</tr></thead>';
    var body = '<tbody>' + rows.map(function (r) {
      return '<tr><td class="dim-cell">' + esc(r.label) + (r.focused ? '<span class="focus-dot">在意</span>' : '') + '</td>' +
        r.values.map(function (v, i) {
          return '<td>' + esc(v) + '<span class="cred">' + esc(r.credits[i]) + '</span></td>';
        }).join('') + '</tr>';
    }).join('') + '</tbody>';

    return '<div class="card">' +
      '<h2 class="card-title">横向对比（' + items.length + ' 项）</h2>' +
      '<div class="filter-tabs">' +
      [['all', '全部信息'], ['diff', '只看差异'], ['focus', '只看我在意的指标']].map(function (t) {
        return '<button type="button" class="chip' + (mode === t[0] ? ' selected' : '') + '" data-mode="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>' +
      '<p class="hint">' + (mode === 'diff' ? '已隐藏所有项目取值完全相同的维度。' :
        mode === 'focus' ? (weights ? '按本地意愿档案的高权重维度（阈值 60）筛选。' : '无意愿档案，使用默认重点维度。') : '显示全部 16 个维度。') + '</p>' +
      (rows.length ? '<div class="table-wrap"><table class="cmp-table">' + head + body + '</table></div>' :
        '<div class="empty"><p>当前筛选下没有可比维度</p></div>') +
      '<div class="btn-row" style="margin-top:12px">' +
      '<button type="button" class="btn primary block" data-go="oc">机会成本分析</button>' +
      '<button type="button" class="btn block" data-go="cultivation">培养方案对比（预留）</button></div></div>' +
      '<p class="disclaimer">数据为虚构演示，取值与可信度标签逐格标注；筛选规则：只看差异=隐藏全同值行，只看在意=按权重≥60或默认重点维度。</p>';
  }

  // ---------- 机会成本 ----------
  function ocView() {
    var items = global.ZYStore.getItems();
    if (items.length < 2) return compareView();
    var results = global.ZYModel.opportunityCost(items);
    return '<div class="card"><h2 class="card-title">机会成本分析（本地规则生成）</h2>' +
      '<p class="hint">对每一项分别给出：选择它获得的优势、需要接受的风险、提交志愿前需核实的问题。</p>' +
      results.map(function (r) {
        function lines(arr, cls) {
          return arr.map(function (o) {
            return '<div class="oc-line">' + esc(o.text) + '<div class="oc-why">依据：' + esc(o.when) + '（规则 ' + esc(o.rule) + '）</div></div>';
          }).join('');
        }
        return '<div style="margin-top:14px"><strong>' + esc(r.name) + '</strong>' +
          '<div class="oc-block adv"><div class="oc-title">选择它获得的优势</div>' + lines(r.advantage) + '</div>' +
          '<div class="oc-block risk"><div class="oc-title">需要接受的风险</div>' + lines(r.risk) + '</div>' +
          '<div class="oc-block q"><div class="oc-title">提交志愿前需核实</div>' + lines(r.question) + '</div></div>';
      }).join('') +
      '<button type="button" class="btn block" data-go="compare" style="margin-top:8px">返回对比表</button></div>' +
      '<p class="disclaimer">' + esc(results[0].credibility) + '</p>';
  }

  // ---------- 培养方案对比（预留入口）----------
  function cultivationView() {
    var items = global.ZYStore.getItems();
    var s = global.ZYModel.cultivationStructure(items);
    return '<div class="card"><h2 class="card-title">培养方案对比（结构预留）</h2>' +
      '<p class="hint">本轮只定义数据结构，不调用 AI。课程、倾向与职业匹配字段留空，待后续接入真实培养方案后自动填充。</p>' +
      '<div class="sub-title" style="font-weight:600;margin-top:10px">数据结构预览</div>' +
      '<pre style="white-space:pre-wrap;word-break:break-all;font-size:11px;background:#f9fafb;border:1px solid var(--line);border-radius:8px;padding:10px;max-height:320px;overflow:auto">' +
      esc(JSON.stringify(s, null, 2)) + '</pre>' +
      '<div class="btn-row" style="margin-top:12px">' +
      '<button type="button" class="btn block" data-go="compare">返回对比表</button></div></div>' +
      '<p class="disclaimer">status=placeholder 表示接口尚未启用；所有课程与结论字段均为空，不生成任何 AI 结论。</p>';
  }

  function disclaimer() {
    return '<p class="disclaimer">本模块全部数据为虚构演示（模拟数据 / 群体调查 / 个人经历），不构成录取结论或收入承诺。提交志愿前请以省考试院公布的招生章程与计划为准。</p>';
  }

  function render() {
    renderBar();
    if (state.view === 'catalog') page.innerHTML = catalogView();
    else if (state.view === 'selected') page.innerHTML = selectedView();
    else if (state.view === 'compare') page.innerHTML = compareView();
    else if (state.view === 'oc') page.innerHTML = ocView();
    else if (state.view === 'cultivation') page.innerHTML = cultivationView();
  }

  // ---------- 事件 ----------
  function add(type, id) {
    var res = global.ZYStore.addItem(type, id);
    if (!res.ok) {
      toast(res.reason === 'full' ? '最多选择 4 项，请先移除' : '该项已在对比栏中');
      return;
    }
    global.ZYBridge.emit('addItem', { id: id, type: type, total: res.items.length });
    toast('已加入对比（' + res.items.length + '/4）');
    render();
  }

  function removeAt(idx) {
    var items = global.ZYStore.getItems();
    var x = items[Number(idx)];
    if (!x) return;
    global.ZYStore.removeItem(x.type, x.id);
    global.ZYBridge.emit('removeItem', { id: x.id, type: x.type });
    toast('已移除 ' + itemName(x));
    render();
  }

  function go(view, need) {
    if (need && global.ZYStore.getItems().length < Number(need)) {
      toast('请先选择至少 ' + need + ' 项');
      return;
    }
    state.view = view;
    render();
    page.scrollTop = 0;
    global.scrollTo(0, 0);
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var addType = t.getAttribute('data-add-type');
    if (addType) { add(addType, t.getAttribute('data-add-id')); return; }
    if (t.hasAttribute('data-remove-idx')) { removeAt(t.getAttribute('data-remove-idx')); return; }
    var f = t.getAttribute('data-filter');
    if (f) { state.filter = f; render(); return; }
    var m = t.getAttribute('data-mode');
    if (m) { global.ZYStore.setMode(m); render(); return; }
    var g = t.getAttribute('data-go');
    if (g) { go(g, t.getAttribute('data-need')); return; }
    if (t.id === 'btn-start') {
      global.ZYBridge.emit('startCompare', { ids: global.ZYStore.getItems().map(function (x) { return x.id; }), items: global.ZYStore.getItems() });
      go('compare', '2');
      return;
    }
    if (t.id === 'btn-view') { go('selected'); return; }
    if (t.id === 'btn-clear') {
      var items = global.ZYStore.clearItems();
      global.ZYBridge.emit('clearItems', { items: items });
      toast('已清空对比栏');
      render();
      return;
    }
    if (t.id === 'btn-back') {
      if (state.view !== 'catalog') go('catalog');
      else {
        global.ZYBridge.emit('back', {});
        try { global.history.length > 1 ? global.history.back() : (global.location.href = '../index.html'); }
        catch (e) { /* 忽略 */ }
      }
      return;
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'cat-search') {
      state.query = e.target.value;
      var pos = e.target.selectionStart;
      render();
      var el = document.getElementById('cat-search');
      if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (err) { /* 忽略 */ } }
    }
  });

  // App → Web：接收下发数据
  global.ZYBridge.on('setItems', function (d) { global.ZYStore.setItems(d && d.items ? d.items : d); render(); });
  global.ZYBridge.on('setWeights', function (d) { global.ZYStore.setWeights(d); render(); });
  global.ZYBridge.on('openCompare', function () { go('compare', '2'); });

  // 初始化
  function init() {
    var initState = global.ZYBridge.initialState();
    global.ZYStore.hydrate(initState);
    if (initState.view && ['catalog', 'selected', 'compare', 'oc', 'cultivation'].indexOf(initState.view) >= 0) {
      state.view = initState.view;
    }
    global.ZYModel.load().then(function () {
      render();
      global.ZYBridge.emit('ready', { items: global.ZYStore.getItems(), media: global.ZYBridge.mediaName() });
    }).catch(function (err) {
      page.innerHTML = '<div class="card"><div class="empty"><p>数据加载失败</p><p class="hint">' + esc(err.message) + '</p></div></div>';
    });
  }

  init();
})(window);
