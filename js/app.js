(function () {
  'use strict';

  var KEY_PROFILE = 'gkzy.profile.v1';
  var KEY_PLANS = 'gkzy.plans.v1';
  var SUBJECTS = ['物理', '化学', '生物', '政治', '历史', '地理'];
  var REGIONS = [
    '北京', '天津', '河北', '山西', '内蒙古', '辽宁', '吉林', '黑龙江', '上海', '江苏',
    '浙江', '安徽', '福建', '江西', '山东', '河南', '湖北', '湖南', '广东', '广西',
    '海南', '重庆', '四川', '贵州', '云南', '西藏', '陕西', '甘肃', '青海', '宁夏',
    '新疆', '其他'
  ];
  var CATEGORIES = ['物理类', '历史类', '理科', '文科', '综合'];
  var BATCHES = ['本科批', '提前批', '专科批', '其他'];
  // 意向专业候选（演示词表，用户也可直接输入）
  var MAJOR_HINTS = ['计算机', '电子信息', '临床医学', '法学', '汉语言文学', '会计学', '机械', '教育学', '金融', '土木', '英语', '生物科学'];
  var LEVELS = [
    { key: 'chong', label: '冲', full: '冲一冲', color: '#d92d20' },
    { key: 'wen', label: '稳', full: '稳一稳', color: '#2563eb' },
    { key: 'bao', label: '保', full: '保一保', color: '#14804a' }
  ];
  var LEVEL_KEYS = LEVELS.map(function (l) { return l.key; });

  var state = {
    filter: 'all', query: '', subjects: [], regions: [], intendedMajors: [],
    exRegions: [], exMajors: [], exKeywords: [], formLevel: 'chong',
    matchResult: null, matchError: '', matchLoading: false, expandedReason: null,
    // 「猜薪资」游戏运行时状态
    game: { idx: 0, answers: [], selected: null, revealed: false }
  };

  var $ = function (sel) { return document.querySelector(sel); };
  var topbar = $('#topbar');
  var page = $('#page');
  var tabbar = $('#tabbar');

  function esc(v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function uid() {
    return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function readProfile() {
    try {
      var raw = localStorage.getItem(KEY_PROFILE);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function writeProfile(p) {
    p.updatedAt = new Date().toISOString();
    localStorage.setItem(KEY_PROFILE, JSON.stringify(p));
  }

  function readPlans() {
    try {
      var raw = localStorage.getItem(KEY_PLANS);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function writePlans(arr) {
    localStorage.setItem(KEY_PLANS, JSON.stringify(arr));
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function navigate(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function goBack() {
    if (window.history.length > 1) window.history.back();
    else navigate('#/plans');
  }

  function currentRoute() {
    var raw = (location.hash || '#/profile').replace(/^#\/?/, '');
    return raw.split('/');
  }

  function levelByKey(key) {
    return LEVELS.filter(function (l) { return l.key === key; })[0] || LEVELS[0];
  }

  function renderTopbar(title, withBack) {
    topbar.innerHTML = '<div class="topbar-inner">' +
      (withBack ? '<button class="back-btn" data-action="back">‹ 返回</button>' : '') +
      '<h1>' + esc(title) + '</h1></div>';
  }

  function setTab(active) {
    tabbar.style.display = active ? '' : 'none';
    Array.prototype.forEach.call(tabbar.querySelectorAll('.tab'), function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-route') === '#/' + active);
    });
  }

  function render() {
    var parts = currentRoute();
    var route = parts[0] || 'profile';
    window.scrollTo(0,0);
    if(route==='compare'){location.replace('explore/compare/index.html');return}
    if(route==='mine'||route==='career'){
      const mine=route==='mine'
      setTab(route); renderTopbar(mine?'我的志愿':'职业探索',false)
      const cards=mine?[
       ['#/profile','考生档案','修改分数、位次与选科'],['#/intent','意愿分析','专业接受度、权重及排除条件'],['#/plans','院校方案',readPlans().length+' 个已保存'],
       ['zy/index.html?tab=4','志愿体检','三组模拟样例'],['explore/index.html#/cultivation','培养方案','v0.5 模拟院校资料'],['#/about','关于','数据与使用说明']
      ]:[
       ['tools/index.html?career','猜薪资大挑战','45 条个人投稿 · 自选行业和薪资区间'],
       ['#/cases','郑大毕业生个案','按个人自述猜年薪，非行业均薪'],
       ['zy/index.html?tab=3','职业任务体验','猜月薪、处理需求变化、复盘交付'],
       ['explore/index.html#/careers','职业资料库','模拟岗位与专业路径'],
       ['explore/index.html#/scene','模拟职场','选择岗位体验工作情境'],
       ['forum/index.html','经验论坛','分享经验与模拟咨询'],['#/game','经典挑战','原版薪资练习']]
      page.innerHTML='<div class="hn desk">'+cards.map(([url,t,desc])=>'<a href="'+url+'" class="entry">'+t+'<small>'+desc+'</small></a>').join('')+'</div>'
      return
    }
    if(route==='forum'){location.replace('forum/index.html');return}
    if(route==='profile'||route==='intent'){
      setTab(null);
      if(route==='intent'&&readProfile())renderIntent(readProfile());else renderProfile();
      return;
    }
    if (route === 'home') {
      setTab('home');
      renderTopbar('知愿 AI · 工作台',false);
      const p = readProfile();
      const n = readPlans().length;
      page.innerHTML = steps(2)+`<div class="hn desk">
        <div class="tools3">
          <a id="purity" href="tools/index.html?purity"><b>◎</b>专业组纯净度<small>查看调剂风险</small></a>
          <a id="compare05" href="explore/compare/index.html"><b>⇄</b>院校对比<small>模拟 · 最多4项</small></a>
          <button data-rank><b>∿</b>一分一段<small>曲线与原表</small></button>
          <a id="game05" href="tools/index.html"><b>¥</b>猜薪资<small>投稿挑战</small></a>
        </div>
        <a href="#/intent" class="entry">${esc(p?.priority||'设置意愿')} · 编辑意愿<small>${esc([...(p?.schools||[]),...(p?.intendedMajors||[]),...(p?.regions||[])].join('、')||'尚未设置偏好')}</small></a>
        <div class="hero"><span>河南 · 本科批</span><h2>查找院校专业组</h2>
        <p>按院校、选科和位次查表，最多同时对比 3 组。</p>
        <a href="#/henan">河南查组与组内比较 →</a></div>
        <div class="duo">
        <a href="#/profile">考生信息${p?.sample?" · 模拟":""}<b>${p?esc(p.province)+' · '+esc(p.category):'补充选科与位次'}</b></a>
        <a href="#/plans">院校方案<b>${n} 个已保存</b></a></div>
        <h3>我的决策</h3>
        <a class="entry" href="explore/index.html#/intention">六维意愿分析<small>补充薪资、稳定性、成本和取舍问答</small></a>
        <div class="lab"><b>志愿推演 · 三组模拟样例</b><div><a href="zy/index.html?tab=0">意愿排序</a><a href="zy/index.html?tab=1">变化雷达</a><a href="zy/index.html?tab=4">志愿体检</a><a href="explore/index.html#/debate">反方追问</a></div></div>
        <h3>探索与练习</h3>
        <a class="entry" href="#/career">职业探索<small>薪资游戏、毕业生案例、职场任务</small></a>
        <a class="entry" href="forum/index.html">经验论坛 · 咨询从业者<small>经验分享、专家认证、模拟订单</small></a>
        <a href="#/about">关于与数据说明</a></div>`;
      return;
    }
    if (route === 'henan' || route === 'cases') {
      setTab(route==='cases'?'career':'henan');
      renderTopbar(route==='cases'?'郑大 · 薪资个案':'知愿 AI · 河南本科批',false);
      window.henanPage(page,readProfile(),route);
      return;
    }
    if (route === 'plan') {
      setTab(null);
      var editing = parts[1] === 'edit';
      renderPlanForm(editing ? parts[2] : null);
      return;
    }
    if (route === 'match') {
      setTab(null);
      renderMatch();
      return;
    }
    if (route === 'game') {
      setTab('career');
      var sub = parts[1] || 'home';
      if (sub === 'play') renderGamePlay();
      else if (sub === 'report') renderGameReport();
      else renderGameHome();
      return;
    }
    setTab(['plans','about'].includes(route)?'mine':route);
    if (route === 'plans') renderPlans();
    else if (route === 'about') renderAbout();
    else renderProfile();
  }

  /* ---------------- 考生信息 ---------------- */

  function chips(list, selected, action, extraClass) {
    return list.map(function (s) {
      return '<button type="button" class="chip' + (extraClass ? ' ' + extraClass : '') +
        (selected.indexOf(s) >= 0 ? ' selected' : '') +
        '" data-action="' + action + '" data-value="' + esc(s) + '">' + esc(s) + '</button>';
    }).join('');
  }

  function steps(i){
    return '<div class="steps">'+['考生信息','意愿分析','志愿工作台'].map((s,k)=>'<span class="'+(k<=i?'done':'')+'" '+(k===i?'aria-current="step"':'')+'>'+('0'+(k+1))+' '+s+'</span>').join('')+'</div>'
  }

  function renderIntent(saved){
    renderTopbar('知愿 AI · 意愿分析',false);
    const key='zy.intent.'+saved.updatedAt;
    const p=JSON.parse(sessionStorage.getItem(key)||'null')||saved
    const schools=p.schools||[],majors=p.intendedMajors||[],regions=p.regions||[],ex=p.exclude||{}
    const fields=['院校','专业','地区'], priority=['综合考虑','院校优先','专业优先','地区优先']
    const weights=p.intentWeights||fields.map(t=>p.priority===t+'优先'?3:1)
    const chip=(v,on)=>'<button class="chip '+(on?'selected':'')+'" aria-pressed="'+on+'">'+esc(v)+'</button>'
    const group=(id,values,selected)=>'<div class="chips" id="'+id+'">'+[...new Set([...selected,...values])].map(v=>chip(v,selected.includes(v))).join('')+'</div>'
    const interest={文:['汉语言文学','英语','新闻'],理:['数学','物理','化学'],工:['计算机','电子信息','自动化','软件工程'],农:['农学','园艺','动物医学'],医:['临床医学','口腔医学','药学'],法:['法学','知识产权'],商:['会计学','金融','工商管理'],政:['政治学','行政管理','国际政治']}
    const label=p.province+' · '+p.category+' · '+(p.rank?'第 '+p.rank+' 名':'位次未填')
    const hard=(id,v,title)=>'<label class="must"><input type="checkbox" id="'+id+'" '+(v?'checked':'')+'>'+title+'</label>'
    const input=(id,title)=>'<div class="add"><input maxlength="40" id="'+id+'Text" placeholder="'+title+'" aria-label="'+title+'"><button id="add'+id+'">添加</button></div>'
    page.innerHTML=steps(1)+`<div class="intent">
    <div class="intro"><p>${esc(label)}　<a href="#/profile">修改资料</a></p><h2>你最想去哪里，学什么？</h2>
    <p>先选喜欢的，再标出不能妥协的条件。</p><button id="demoIntent" class="chip">一键试用模拟意愿</button></div>
    <div class="switches"><button data-jump="choose">兴趣选择</button><button data-jump="trade">排序与底线</button><button data-jump="insight">匹配预览</button></div>
    <details class="card choice" id="words"><summary>用一句话表达你的意愿</summary>
      <p class="hint">只写偏好，勿填身份信息。点击提取后会将这句话交给配置的模型。离线时请手动选择。</p>
      <div class="add"><input id="sentence" maxlength="120" placeholder="想离家近，学费不超过6000"><button id="extract">提取</button></div>
      <p id="proposal" role="status"></p><button class="chip" id="acceptProposal" hidden>应用到草稿</button></details>
    <div id="choose" class="card choice"><h3>意向院校 <small>支持模糊搜索</small></h3>
    ${input('School','输入校名，如 郑州')}<div id="suggestions"></div>
    ${group('schools',['郑州大学','河南大学','河南工业大学','郑州轻工业大学'],schools)}
    ${hard('onlySchool',p.onlySchool,'只看已选院校或校名关键词')}
    <h3>想学的专业</h3>
    <div class="dirs">${Object.keys(interest).map(v=>'<button>'+v+'</button>').join('')}</div>
    ${input('Major','添加专业关键词，如 软件工程')}
    ${group('majors',MAJOR_HINTS,majors)}<div id="likes"></div>
    ${hard('onlyMajor',p.onlyMajor,'只看包含意向专业的组（限 2025 明细）')}
    <h3>意向地区</h3>${group('areas',['河南','北京','上海','江苏','湖北','陕西'],regions)}
    <details><summary>展开其他地区</summary>${group('extra',REGIONS.filter(v=>![...regions,'河南','北京','上海','江苏','湖北','陕西'].includes(v)),[])}</details>
    ${hard('onlyRegion',p.onlyRegion,'只考虑已选地区')}</div>
    <div class="card choice" id="trade"><h3>如果只能优先满足一个条件？</h3>
    <div class="dilemma"><b>假设分数够、费用相近，你更愿意选哪一个？</b>
      <button data-plan-weight="1">A　心仪的大学，专业可以接受</button>
      <button data-plan-weight="2">B　普通院校，最喜欢的专业</button>
      <button data-plan-weight="3">C　留在喜欢的城市，学校和专业都合适</button>
      <p class="hint" id="tip">点选后会调整草稿权重，你可以随时还原。</p></div>
    <div id="strategies">${priority.map(v=>chip(v,v===(p.priority||priority[0]))).join('')}</div>
    ${fields.map((v,i)=>'<label class="weight">'+v+'<input type="range" min="0" max="10" value="'+weights[i]+'"><output></output></label>').join('')}
    <p class="hint">每项命中一次，按权重相加。缺少专业名称的年份不计专业分。学校层次、升学率及收入暂无可比数据。</p>
    <button id="undo" class="chip">还原上次权重</button>
    <div class="field"><label for="tuition">每年学费上限（元）</label><input id="tuition" placeholder="不限" inputmode="numeric" value="${esc(p.tuition??'')}"></div>
    <p class="hint">用于三组模拟推演。河南原表缺少统一的专业收费口径，查表时请单独核实。</p>
    <div class="field"><label for="strategy">模拟推演侧重</label><select id="strategy"><option>专业优先</option><option>就近省钱</option></select></div>
    <details id="limits"><summary>排除地区、专业与关键词</summary>
    ${group('avoidAreas',REGIONS,ex.regions||[])}
    <div class="field"><label>排除专业（逗号分隔）</label><input id="avoid" value="${esc((ex.majors||[]).join('，'))}"></div>
    <div class="field"><label>排除院校或专业关键词</label><input id="avoidKeys" value="${esc((ex.keywords||[]).join('，'))}"></div></details></div>
    <a class="entry more-intent" href="explore/index.html?source=intent#/intention">补充六维偏好与取舍问答 →<br><small>保留当前草稿，返回后可选择应用。</small></a>
    <div class="card" id="insight"><h3>你的匹配预览</h3>
    <div id="summary" aria-live="polite"></div>
    <div id="years"><button data-year="2026">2026 查组</button><button data-year="2025">2025 看专业</button></div>
    <div id="live"></div><button class="btn ghost block" id="openResults">确认意愿并查看全部匹配</button></div>
    <div class="savebar"><small id="status"></small><div><button id="discard">取消</button><button id="finish">保存意愿，进入工作台 →</button></div></div></div>`
    const el=$('.intent'),all=sel=>Array.from(el.querySelectorAll(sel))
    const by=id=>el.querySelector('#'+id)
    by('strategy').value=p.strategy||'专业优先'
    const likes=new Map(Object.entries(p.likes||{}))
    const levels=['首选','接受','勉强','未知','排斥']
    let year=String(p.year===2025?2025:2026),data,previous=null,prior=[],last='',timer
    const sliders=all('.weight input'),get=id=>all('#'+id+' .selected').map(b=>b.textContent)
    const mark=(b,on)=>{b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on)}
    const jump=id=>by(id).scrollIntoView({block:'start'})
    function add(id,value){
      const box=by(id)
      let b=Array.from(box.children).find(x=>x.textContent===value)
      if(!b){b=document.createElement('button');b.className='chip';b.textContent=value;box.prepend(b)}
      mark(b,true)
    }
    function use(w){
      previous=sliders.map(x=>+x.value)
      sliders.forEach((x,i)=>x.value=w[i]);review()
    }
    function collect(){
      const w=sliders.map(x=>+x.value),idx=[[1,1,1],[3,1,1],[1,3,1],[1,1,3]].findIndex(a=>a.join()===w.join())
      const v={schools:get('schools'),intendedMajors:get('majors'),regions:get('areas').concat(get('extra')),priority:priority[idx]||'自定义',intentWeights:w,
        exclude:{regions:get('avoidAreas'),majors:splitComma(by('avoid').value),keywords:splitComma(by('avoidKeys').value)}}
      for(const id of ['onlySchool','onlyMajor','onlyRegion'])v[id]=by(id).checked
      v.tuition=by('tuition').value.trim()
      v.strategy=by('strategy').value
      v.likes=Object.fromEntries(v.intendedMajors.map(m=>[m,likes.get(m)||'首选']))
      return v
    }
    function preview(v){
      if(!el.isConnected)return
      const box=by('live'),old=year==='2025',rows=data?.[year+p.category]?.rows
      if(p.province!=='河南'||!['物理类','历史类'].includes(p.category)){
        box.textContent='当前仅有河南物理类、历史类资料，仍可保存意愿。';by('openResults').disabled=true;return
      }
      if(!rows){box.textContent=data?'本地资料不可用，可先保存意愿。':'正在读取本机资料…';return}
      const pool=HNsearch.select(rows,{q:'',fit:true},p,old)
      const {a,matches}=intentEvaluate(pool,v,old)
      a.sort((x,y)=>matches.get(y).score-matches.get(x).score)
      const best=a.slice(0,3),now=best.map(r=>r[2]+' '+r[3])
      const target=year+JSON.stringify(v)
      const change=last&&last.slice(0,4)===year&&prior.length&&now.length&&prior[0]!==now[0]?'首位由 '+prior[0]+' 变为 '+now[0]:''
      if(last!==target){prior=now;last=target}
      const hits=a.filter(r=>matches.get(r).tags.length).length
      const omitted=pool.length-a.length
      const interest=v.intendedMajors.filter(m=>['首选','接受'].includes(v.likes[m]))
      const noMajor=old&&interest.length&&!a.some(r=>interest.some(m=>String(r[9]).includes(m)))
      const note=!old&&interest.length?'可切换到 2025 核对专业。':noMajor?'当前结果未命中心仪专业，可尝试缩短关键词或放宽地区限制。':''
      by('status').textContent=year+' · '+a.length+' 组通过筛选，'+hits+' 组命中偏好'
      by('openResults').disabled=!a.length
      box.innerHTML='<p class="hint">河南 '+year+' · 按选科和底线筛选，未按成绩预测。'+(old?'仅作往年参考。':'缺专业名称，专业偏好与排除专业暂未应用。')+'</p><b>'+new Set(a.map(r=>r[2])).size+' 所院校 · '+a.length+' 组</b>'+
      '<p class="hint">从 '+pool.length+' 个符合选科的组中，按底线排除 '+omitted+' 组。'+note+'</p>'+
      (change?'<p>'+esc(change)+'</p>':'')+
      (!hits?'<p>'+(a.length?'未命中偏好，以下仅按原表展示。':'没有符合条件的组，试着放宽院校或地区限制。')+'</p>':'')+
      best.map((r,i)=>'<article><b>'+esc(now[i])+'</b><br>'+esc(matches.get(r).why.join(' · ')||'未命中偏好')+'<br><small>'+esc(matches.get(r).tags.join('、'))+esc(matches.get(r).risks.length?' · 含排斥项 '+matches.get(r).risks.join('、'):'')+'　原表第 '+esc(r[0])+' 行</small></article>').join('')
    }
    function review(){
      const v=collect(),e=v.exclude
      const c=v.regions.filter(x=>e.regions.includes(x)).concat(v.intendedMajors.filter(x=>['首选','接受'].includes(v.likes[x])).filter(x=>[...e.majors,...e.keywords].some(k=>x.includes(k))),v.schools.filter(x=>e.keywords.some(k=>x.includes(k))))
      if(v.tuition&&(!/^\d+$/.test(v.tuition)||!Number.isSafeInteger(+v.tuition)))c.push('预算应为非负整数')
      const list=by('likes')
      if(list.dataset.names!==JSON.stringify(v.intendedMajors)){
        list.dataset.names=JSON.stringify(v.intendedMajors)
        list.innerHTML=v.intendedMajors.length?'<p class="hint">逐项标记接受度。专业命中按最高一项计，首选全分、接受半分，其他不加分。排斥仅提醒，硬排除请在下方单独填写。</p>':''
        v.intendedMajors.forEach(m=>{
          const line=document.createElement('label')
          line.className='degree'
          line.textContent=m
          const sel=document.createElement('select')
          levels.forEach(t=>sel.add(new Option(t,t)))
          sel.value=v.likes[m]
          sel.onchange=()=>{likes.set(m,sel.value);review()}
          line.append(sel);list.append(line)
        })
      }
      if(v.onlyMajor&&!Object.values(v.likes).some(t=>t==='首选'||t==='接受'))c.push('仅看意向专业需至少一项首选或接受')
      if(v.onlySchool&&!v.schools.length)c.push('请选择院校')
      if(v.onlyMajor&&!v.intendedMajors.length)c.push('请选择专业')
      if(v.onlyRegion&&!v.regions.length)c.push('请选择地区')
      all('[data-plan-weight]').forEach(b=>mark(b,priority[Number(b.dataset.planWeight)]===v.priority))
      if(!all('[data-plan-weight].selected').length)by('tip').textContent='可先选一个情境，或自己调整下方权重。'
      else by('tip').textContent='当前草稿 · '+v.priority+'，可随时还原。'
      all('#strategies button').forEach(b=>mark(b,b.textContent===v.priority))
      all('.weight output').forEach((b,i)=>b.textContent=v.intentWeights[i])
      all('#years button').forEach(b=>mark(b,b.dataset.year===year))
      by('undo').disabled=!previous
      by('summary').innerHTML='<b>'+esc(v.priority)+'</b> · '+v.schools.length+' 所院校 / '+v.intendedMajors.length+' 个专业 / '+v.regions.length+' 个地区<p>'+esc(c.length?'偏好与排除条件冲突，请调整：'+c.join('、'):'意愿清单 · '+([...v.schools,...v.intendedMajors.map(m=>m+'（'+v.likes[m]+'）'),...v.regions].join('、')||'不限'))+'</p>'
      sessionStorage.setItem(key,JSON.stringify(v))
      clearTimeout(timer)
      if(c.length){by('status').textContent='意愿冲突 · '+c.join('、');by('live').textContent='请先调整冲突项。';return null}
      timer=setTimeout(()=>preview(v),90);return v
    }
    all('[data-jump]').forEach(b=>b.onclick=()=>jump(b.dataset.jump))
    all('.chips').forEach(box=>box.onclick=e=>{if(e.target.matches('button')){mark(e.target,!e.target.classList.contains('selected'));review()}})
    all('.dirs button').forEach(b=>b.onclick=()=>{
      all('.dirs button').forEach(x=>mark(x,x===b))
      by('majors').innerHTML=[...new Set([...get('majors'),...interest[b.textContent],...MAJOR_HINTS])].map(x=>chip(x,get('majors').includes(x))).join('')
    })
    all('[data-plan-weight]').forEach(b=>b.onclick=()=>{
      const i=Number(b.dataset.planWeight)
      use(fields.map((_,k)=>k+1===i?3:1))
      by('tip').textContent='已调整为'+priority[i]+'。匹配'+fields[i-1]+'时最多计3分，其他维度各1分。'
    })
    all('#strategies button').forEach((b,i)=>b.onclick=()=>use(fields.map((_,k)=>i===k+1?3:1)))
    all('[data-year]').forEach(b=>b.onclick=()=>{year=b.dataset.year;review()})
    const savedSix=JSON.parse(localStorage.getItem('zy.six')||'null')
    if(savedSix?.weights){
      const w=savedSix.weights
      const info=document.createElement('div')
      info.className='dilemma'
      info.textContent='六维偏好（满分100） · '+['school','major','city','salary','stability','cost'].map((k,i)=>['院校','专业','地区','薪资','稳定','成本'][i]+w[k]).join(' / ')
      const apply=document.createElement('button')
      apply.textContent='将院校、专业、地区折算为 0–10 权重'
      apply.onclick=()=>{use([w.school,w.major,w.city].map(x=>Math.round(x/10)));jump('trade')}
      info.append(apply);by('trade').append(info)
    }
    by('undo').onclick=()=>{if(previous)use(previous)}
    sliders.forEach(x=>x.onpointerdown=()=>previous=sliders.map(y=>+y.value))
    all('.choice input').forEach(x=>x.oninput=review)
    function commit(id){
      const input=by(id+'Text')
      for(const value of splitComma(input.value))add(id==='School'?'schools':'majors',value)
      input.value='';by('suggestions').innerHTML=''
    }
    for(const id of ['School','Major']){
      by('add'+id).onclick=()=>{commit(id);review()}
      by(id+'Text').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)by('add'+id).click()}
    }
    by('SchoolText').oninput=e=>{
      const q=e.target.value.trim()
      const list=data?.[year+p.category]?.rows||[]
      by('suggestions').innerHTML=q?[...new Set(list.map(r=>r[2]).filter(n=>n.includes(q)))].slice(0,5).map(n=>chip(n,false)).join(''):''
    }
    by('suggestions').onclick=e=>{if(e.target.matches('button')){add('schools',e.target.textContent);by('SchoolText').value='';by('suggestions').innerHTML='';review()}}
    by('strategy').onchange=review
    const proposal=by('proposal'),accept=by('acceptProposal')
    by('sentence').oninput=()=>{accept.hidden=true;proposal.textContent=''}
    by('extract').onclick=async()=>{
      const sentence=by('sentence').value.trim()
      if(!sentence)return toast('请先输入意愿')
      accept.hidden=true;proposal.textContent='正在提取…';by('extract').disabled=true
      try{
        const response=await fetch('/api/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'intent',sentence}),signal:AbortSignal.timeout(14000)})
        const obj=JSON.parse((await response.json()).text)
        if(!Number.isSafeInteger(obj.budget)||obj.budget<0||!sentence.match(/\d+/g)?.includes(String(obj.budget))||!['专业优先','就近省钱'].includes(obj.strategy))throw Error()
        if(sentence!==by('sentence').value.trim())return
        proposal.textContent='原句「'+sentence+'」 年预算 '+(by('tuition').value||'不限')+' → '+obj.budget+' 元，模拟策略 '+by('strategy').value+' → '+obj.strategy
        accept.hidden=false
        accept.onclick=()=>{by('tuition').value=obj.budget;by('strategy').value=obj.strategy;accept.hidden=true;review()}
      }catch{proposal.textContent='模型不可用或无法确认建议，请手动填写预算和偏好。'}
      finally{by('extract').disabled=false}
    }
    by('demoIntent').onclick=()=>{
      add('schools','郑州大学');add('schools','河南大学');add('majors','计算机');add('majors','法学')
      if(!get('extra').includes('河南'))add('areas','河南')
      use([1,3,1]);by('demoIntent').textContent='已添加示例 · 可继续修改'
    }
    function finish(open){
      commit('School');commit('Major')
      const v=review()
      if(!v){jump('insight');return toast('请先解决意愿冲突')}
      clearTimeout(timer);writeProfile({...saved,...v});sessionStorage.removeItem(key)
      let sim={}
      try{sim=JSON.parse(sessionStorage.getItem('zy1')||'{}')||{}}catch{}
      const prefs={软件工程:'首选',数据科学:'接受',自动化:'接受',材料工程:'排斥',智能制造:'未知',...sim.prefs}
      for(const m of Object.keys(prefs)){
        const word=Object.keys(v.likes).find(t=>m.includes(t))
        if(word)prefs[m]=v.likes[word]
        if(v.exclude.majors.some(t=>m.includes(t)))prefs[m]='排斥'
      }
      sessionStorage.setItem('zy1',JSON.stringify({...sim,rank:String(saved.rank||''),chem:saved.subjects?.includes('化学')??true,budget:v.tuition,weights:v.strategy==='专业优先'?[70,20,10]:[10,50,40],prefs,previous:null,draft:null}))
      if(open)sessionStorage.setItem('intentView',year+p.category)
      navigate(open?'#/henan':'#/home')
    }
    by('finish').onclick=()=>finish(false)
    by('openResults').onclick=()=>finish(true)
    by('discard').onclick=()=>{sessionStorage.removeItem(key);navigate('#/home')}
    review()
    fetch('data/henan.json').then(r=>r.json()).catch(()=>({})).then(d=>{data=d;if(el.isConnected)review()})
  }

  function renderProfile() {
    renderTopbar('知愿 AI · 考生信息',false);
    var p=readProfile();
    state.subjects=p?.subjects?.slice()||[];
    var thisYear = new Date().getFullYear();
    page.innerHTML =
      steps(0)+'<div class="intro"><h2>先认识一下你</h2><p>填写高考信息，下一步选择心仪的院校和专业。</p><button id="sample" class="chip">一键填入模拟档案</button></div>'+
      '<div class="card">' +
        '<div class="section-title">基本信息</div>' +
        '<div class="field"><label for="f-name">姓名（选填）</label><input id="f-name" type="text" maxlength="20" placeholder="例如：张三" value="' + esc(p ? p.name : '') + '" /></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="f-province">高考省份 *</label><select id="f-province">' +
            REGIONS.map(function (s) { return '<option' + ((p?.province||'河南') === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="field"><label for="f-year">高考年份 *</label><input id="f-year" type="number" inputmode="numeric" min="2000" max="2100" placeholder="' + thisYear + '" value="' + esc(p ? p.year : thisYear) + '" /></div>' +
        '</div>' +
        '<div class="field"><label for="f-category">科类 *</label><select id="f-category">' +
          CATEGORIES.map(function (s) { return '<option' + (p && p.category === s ? ' selected' : (!p && s === '物理类' ? ' selected' : '')) + '>' + s + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="f-score">高考分数 *</label><input id="f-score" type="number" inputmode="numeric" min="0" max="750" placeholder="例如：586" value="' + esc(p ? p.score : '') + '" /></div>' +
          '<div class="field"><label for="f-rank">全省位次（选填）</label><input id="f-rank" type="number" inputmode="numeric" min="1" placeholder="例如：12000" value="' + esc(p ? p.rank : '') + '" /></div>' +
        '</div>' +
        '<button type="button" class="btn ghost block" data-rank>查一分一段表 · 参考位次 →</button>' +
        '<div class="field"><label>选科组合（物理类/历史类必选 3 科）</label><div class="chips" id="subject-chips">' +
          chips(SUBJECTS, state.subjects, 'toggle-subject') +
        '</div></div>' +
        '<div class="field"><label for="f-note">备注（选填）</label><textarea id="f-note" maxlength="300" placeholder="例如：优先省内、不想去东北">' + esc(p ? p.note : '') + '</textarea></div>' +
      '</div>' +
      '<button class="btn primary block" data-action="save-profile">下一步 · 意愿分析 →</button>'+
      (p?'<a class="btn ghost block" href="#/home">返回已有工作台</a><button class="btn ghost block" data-action="clear-profile">清空档案</button>':'')+
      '<p class="hint">档案仅保存在本机。当前查组资料覆盖河南本科批。</p>';
    let sampleActive=!!p?.sample;
    if(sampleActive)$('#sample').dataset.sample='yes';
    page.querySelectorAll('input,select').forEach(control=>control.addEventListener('input',()=>{if(['f-name','f-note'].includes(control.id))return;delete $('#sample').dataset.sample;$('#sample').textContent='一键填入模拟档案'}));
    if(sampleActive)$('#sample').textContent='当前为模拟档案 · 重新填入';
    $('#sample').onclick=()=>{
      sampleActive=true;
      for(const [key,v] of Object.entries({province:'河南',year:2026,category:'物理类',score:610,rank:25000}))$('#f-'+key).value=v;
      state.subjects=['物理','化学','生物'];
      $('#subject-chips').innerHTML=chips(SUBJECTS,state.subjects,'toggle-subject');
      $('#sample').textContent='已填入模拟数据 · 可修改';
      $('#sample').dataset.sample='yes';
    };
  }

  function splitComma(v) {
    return String(v || '').split(/[,，]/).map(function (s) { return s.trim(); }).filter(function (s) { return !!s; });
  }

  function saveProfile() {
    const score=$('#f-score').valueAsNumber,rank=$('#f-rank').value===''?'':$('#f-rank').valueAsNumber,year=$('#f-year').valueAsNumber;
    if(!Number.isInteger(year)||(rank!==''&&!Number.isSafeInteger(rank)))return toast('年份和位次请填写整数');
    var province = $('#f-province').value;
    var category = $('#f-category').value;
    if (!province) return toast('请选择高考省份');
    if (isNaN(year) || year < 2000 || year > 2100) return toast('请填写有效的高考年份');
    if (CATEGORIES.indexOf(category) < 0) return toast('请选择科类');
    if (isNaN(score) || score < 0 || score > 750) return toast('请输入 0-750 之间的分数');
    if (rank!==''&&(isNaN(rank) || rank < 1)) return toast('请输入正确的全省位次');
    if ((category === '物理类' || category === '历史类') && state.subjects.length !== 3) {
      return toast('新高考科类请从 6 科中选择 3 科');
    }

    if(['物理类','历史类'].includes(category)&&(!state.subjects.includes(category.slice(0,2))||state.subjects.includes(category==='物理类'?'历史':'物理')))return toast('首选科目须与科类一致，物理与历史只选一门');
    writeProfile({regions:[],intendedMajors:[],exclude:{regions:[],majors:[],keywords:[]},...readProfile(),
      sample:$('#sample').dataset.sample==='yes',name:$('#f-name').value.trim(),province,year,category,score,rank,subjects:state.subjects.slice(),note:$('#f-note').value.trim()});
    navigate('#/intent');
  }

  /* ---------------- 院校方案 ---------------- */

  function renderPlans() {
    renderTopbar('院校方案', false);
    var p = readProfile();
    var profileBar = p
      ? '<div class="card"><div class="summary-grid">' +
        '<div class="summary-item"><div class="k">分数</div><div class="v">' + esc(p.score) + '</div></div>' +
        '<div class="summary-item"><div class="k">位次</div><div class="v">' + esc(p.rank) + '</div></div>' +
        '<div class="summary-item"><div class="k">选科</div><div class="v small">' + esc((p.subjects || []).join('/')) + '</div></div>' +
        '</div></div>'
      : '<div class="card"><p class="hint" style="margin:0">还没有考生信息，先去填一下方便对照方案吧。 <button type="button" class="btn small" data-action="goto-profile">去填写</button></p></div>';

    page.innerHTML =
      profileBar +
      '<div class="toolbar">' +
        '<input id="plan-search" class="search" type="search" placeholder="搜索院校 / 专业 / 备注" value="' + esc(state.query) + '" />' +
        '<button type="button" class="btn" data-action="new-plan">+ 新增</button>' +
      '</div>' +
      '<a class="btn primary block" href="#/henan">河南投档资料 · 查组与对比 →</a>' +
      '<div class="card match-entry">' +
        '<div class="match-entry-text"><div class="match-entry-title">模拟库 · 生成方案</div>' +
        '<p class="hint">按考生档案查询本地数据库，生成冲 / 稳 / 保方案并附匹配理由</p></div>' +
        '<button type="button" class="btn primary" data-action="goto-match">智能匹配</button>' +
      '</div>' +
      '<div class="segments">' +
        '<button type="button" class="seg' + (state.filter === 'all' ? ' active' : '') + '" data-action="filter" data-value="all">全部</button>' +
        LEVELS.map(function (l) {
          return '<button type="button" class="seg' + (state.filter === l.key ? ' active' : '') + '" data-action="filter" data-value="' + l.key + '">' + l.label + '</button>';
        }).join('') +
      '</div>' +
      '<div id="plan-list"></div>';

    refreshPlanList();
  }

  function refreshPlanList() {
    var box = $('#plan-list');
    if (!box) return;
    var all = readPlans();
    var q = state.query.trim().toLowerCase();
    var list = all.filter(function (item) {
      if (state.filter !== 'all' && item.level !== state.filter) return false;
      if (!q) return true;
      return [item.school, item.majors, item.note, item.region, item.code, item.batch]
        .join(' ').toLowerCase().indexOf(q) >= 0;
    });

    if (!list.length) {
      box.innerHTML = '<div class="card empty"><div class="big">▤</div>' +
        '<p>' + (all.length ? '没有符合条件的方案' : '还没有院校方案') + '</p>' +
        '<p>点右上角「+ 新增」记录第一所院校</p></div>';
      return;
    }

    var groups = state.filter === 'all' ? LEVEL_KEYS : [state.filter];
    box.innerHTML = groups.map(function (key) {
      var items = list.filter(function (x) { return x.level === key; });
      if (!items.length) return '';
      var lv = levelByKey(key);
      return '<div class="group-head"><span class="dot" style="background:' + lv.color + '"></span>' +
        lv.full + '<span class="group-count">' + items.length + ' 所</span></div>' +
        items.map(function (item) {
          return '<div class="plan-card ' + key + '">' +
            '<div class="plan-head"><div class="plan-name">' + esc(item.school) + '</div>' +
            '<span class="badge ' + key + '">' + lv.label + '</span></div>' +
            '<div class="plan-meta">' +
              (item.batch ? '<span class="tag">' + esc(item.batch) + '</span>' : '') +
              (item.region ? '<span class="tag">' + esc(item.region) + '</span>' : '') +
              (item.code ? '<span class="tag">代码 ' + esc(item.code) + '</span>' : '') +
              (item.scoreLine ? '<span class="tag">参考分 ' + esc(item.scoreLine) + '</span>' : '') +
              (item.rankLine ? '<span class="tag">参考位次 ' + esc(item.rankLine) + '</span>' : '') +
            '</div>' +
            (item.majors ? '<div class="plan-detail">专业：' + esc(item.majors) + '</div>' : '') +
            (item.note ? '<div class="plan-detail">备注：' + esc(item.note) + '</div>' : '') +
            '<div class="plan-actions">' +
              '<button type="button" class="btn small" data-action="edit-plan" data-id="' + esc(item.id) + '">编辑</button>' +
              '<button type="button" class="btn small danger" data-action="delete-plan" data-id="' + esc(item.id) + '">删除</button>' +
            '</div></div>';
        }).join('');
    }).join('');
  }

  function renderPlanForm(id) {
    var editing = !!id;
    var item = editing ? readPlans().filter(function (x) { return x.id === id; })[0] : null;
    if (editing && !item) {
      toast('方案不存在或已被删除');
      navigate('#/plans');
      return;
    }
    state.formLevel = item ? item.level : 'chong';
    renderTopbar(editing ? '编辑院校方案' : '新增院校方案', true);

    page.innerHTML =
      '<div class="card">' +
        '<input type="hidden" id="f-id" value="' + esc(item ? item.id : '') + '" />' +
        '<div class="field"><label for="f-school">院校名称 *</label><input id="f-school" type="text" maxlength="40" placeholder="例如：某某大学" value="' + esc(item ? item.school : '') + '" /></div>' +
        '<div class="field"><label>冲稳保分类 *</label><div class="chips" id="level-chips">' +
          LEVELS.map(function (l) {
            return '<button type="button" class="chip level-' + l.key + (state.formLevel === l.key ? ' selected' : '') +
              '" data-action="pick-level" data-value="' + l.key + '">' + l.full + '</button>';
          }).join('') +
        '</div></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="f-batch">录取批次</label><select id="f-batch">' +
            BATCHES.map(function (b) {
              return '<option' + (item && item.batch === b ? ' selected' : '') + '>' + b + '</option>';
            }).join('') +
          '</select></div>' +
          '<div class="field"><label for="f-region">地区</label><input id="f-region" type="text" maxlength="20" placeholder="例如：江苏" value="' + esc(item ? item.region : '') + '" /></div>' +
        '</div>' +
        '<div class="field"><label for="f-code">院校代码（选填）</label><input id="f-code" type="text" maxlength="20" value="' + esc(item ? item.code : '') + '" /></div>' +
        '<div class="field"><label for="f-majors">意向专业（选填）</label><textarea id="f-majors" maxlength="200" placeholder="例如：计算机类、电子信息类">' + esc(item ? item.majors : '') + '</textarea></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="f-scoreline">参考分数线</label><input id="f-scoreline" type="number" inputmode="numeric" min="0" max="750" placeholder="选填" value="' + esc(item ? item.scoreLine : '') + '" /></div>' +
          '<div class="field"><label for="f-rankline">参考位次</label><input id="f-rankline" type="number" inputmode="numeric" min="1" placeholder="选填" value="' + esc(item ? item.rankLine : '') + '" /></div>' +
        '</div>' +
        '<div class="field"><label for="f-pnote">备注（选填）</label><textarea id="f-pnote" maxlength="300" placeholder="例如：往年位次波动大，谨慎冲">' + esc(item ? item.note : '') + '</textarea></div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn" data-action="cancel-plan">取消</button>' +
          '<button type="button" class="btn primary" data-action="save-plan">保存方案</button>' +
        '</div>' +
        (editing ? '<button type="button" class="btn danger block" data-action="delete-plan" data-id="' + esc(item.id) + '" style="margin-top:10px">删除这个方案</button>' : '') +
      '</div>';
  }

  function numOrNull(id) {
    var v = $(id).value.trim();
    if (!v) return null;
    var n = parseInt(v, 10);
    return isNaN(n) ? null : n;
  }

  function savePlan() {
    var school = $('#f-school').value.trim();
    if (!school) return toast('请填写院校名称');
    var id = $('#f-id').value;
    var arr = readPlans();
    var now = new Date().toISOString();
    var data = {
      id: id || uid(),
      school: school,
      level: state.formLevel,
      batch: $('#f-batch').value,
      region: $('#f-region').value.trim(),
      code: $('#f-code').value.trim(),
      majors: $('#f-majors').value.trim(),
      scoreLine: numOrNull('#f-scoreline'),
      rankLine: numOrNull('#f-rankline'),
      note: $('#f-pnote').value.trim(),
      createdAt: now,
      updatedAt: now
    };
    var idx = -1;
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) { idx = i; break; }
    if (idx >= 0) {
      data.createdAt = arr[idx].createdAt || now;
      arr[idx] = data;
    } else {
      arr.unshift(data);
    }
    writePlans(arr);
    toast(idx >= 0 ? '方案已更新' : '方案已添加');
    navigate('#/plans');
  }

  function deletePlan(id) {
    if (!window.confirm('确定删除这个院校方案吗？删除后无法恢复。')) return;
    writePlans(readPlans().filter(function (x) { return x.id !== id; }));
    toast('已删除');
    if (currentRoute()[0] === 'plan') navigate('#/plans');
    else refreshPlanList();
  }

  /* ---------------- 智能匹配 ---------------- */

  function ensureProfileForMatch() {
    var p = readProfile();
    if (!p) return null;
    var check = window.GKZY_ENGINE.validateProfile(p);
    if (!check.ok) { toast(check.errors[0]); return null; }
    return p;
  }

  function runMatch() {
    var p = ensureProfileForMatch();
    if (!p) { navigate('#/profile'); return; }
    state.matchResult = null;
    state.matchError = '';
    state.matchLoading = true;
    state.expandedReason = null;
    renderMatch();
    window.GKZY_ENGINE.load().then(function () {
      state.matchResult = window.GKZY_ENGINE.generate(p);
      state.matchLoading = false;
      renderMatch();
    }).catch(function (err) {
      state.matchError = (err && err.message) || '数据库加载失败';
      state.matchLoading = false;
      renderMatch();
    });
  }

  function renderMatch() {
    renderTopbar('智能匹配', true);
    if (state.matchLoading) {
      page.innerHTML = '<div class="card empty"><div class="big">⏳</div><p>正在加载本地数据库并计算方案…</p></div>';
      return;
    }
    if (state.matchError) {
      page.innerHTML = '<div class="card"><p class="err-text">' + esc(state.matchError) + '</p>' +
        '<p class="hint">请确认 data 目录与 js/engine.js 已一同打包。</p>' +
        '<button type="button" class="btn primary block" data-action="run-match" style="margin-top:10px">重试</button></div>';
      return;
    }
    var r = state.matchResult;
    if (!r) {
      var p = readProfile();
      page.innerHTML =
        '<div class="card"><div class="section-title">数据库已就绪</div>' +
        '<p class="hint">按当前考生档案查询本地院校库，自动筛选并生成冲 / 稳 / 保方案。</p>' +
        (p
          ? '<div class="summary-grid" style="margin-top:10px">' +
            '<div class="summary-item"><div class="k">省份 / 年份</div><div class="v small">' + esc(p.province) + ' · ' + esc(p.year) + '</div></div>' +
            '<div class="summary-item"><div class="k">科类</div><div class="v small">' + esc(p.category) + '</div></div>' +
            '<div class="summary-item"><div class="k">分数 / 位次</div><div class="v small">' + esc(p.score) + ' / ' + esc(p.rank) + '</div></div>' +
            '</div>'
          : '<p class="hint" style="margin-top:8px">尚未保存考生档案。</p>') +
        '<button type="button" class="btn primary block" data-action="run-match" style="margin-top:14px">开始匹配</button>' +
        '</div>' +
        '<div class="disclaimer">本功能使用虚构测试数据与演示规则，不代表真实录取可能性，不构成任何录取承诺。</div>';
      return;
    }
    if (!r.ok) {
      page.innerHTML = '<div class="card"><p class="err-text">考生信息不完整：' + esc(r.errors.join('；')) + '</p>' +
        '<button type="button" class="btn primary block" data-action="goto-profile" style="margin-top:10px">去完善信息</button></div>';
      return;
    }

    var st = r.stats;
    var head =
      '<div class="card">' +
        '<div class="section-title">匹配概览</div>' +
        '<div class="stat-grid">' +
          '<div class="stat"><div class="n">' + st.totalPlans + '</div><div class="l">招生计划</div></div>' +
          '<div class="stat"><div class="n">' + st.candidates + '</div><div class="l">候选</div></div>' +
          '<div class="stat"><div class="n">' + st.excluded + '</div><div class="l">已排除</div></div>' +
        '</div>' +
        '<p class="hint" style="margin-top:10px">生成时间：' + esc((r.generatedAt || '').slice(0, 16).replace('T', ' ')) + '</p>' +
      '</div>' +
      '<div class="disclaimer">' + esc(r.disclaimer || '本结果基于虚构测试数据。') + '</div>' +
      '<p class="hint" style="margin:10px 4px 4px">' + esc(r.ruleNotice || '') + '</p>';

    var body = LEVELS.map(function (lv) {
      var items = r.groups[lv.key] || [];
      var list = items.length
        ? items.map(function (x) { return matchCard(x, lv); }).join('')
        : '<div class="card empty"><p>该档位暂无候选</p></div>';
      return '<div class="group-head"><span class="dot" style="background:' + lv.color + '"></span>' +
        lv.full + '<span class="group-count">' + items.length + ' 条</span></div>' + list;
    }).join('');

    var footer =
      '<div class="btn-row" style="margin:16px 0 8px">' +
        '<button type="button" class="btn" data-action="run-match">重新计算</button>' +
        '<button type="button" class="btn primary" data-action="save-match-all">保存全部为方案</button>' +
      '</div>' +
      '<p class="hint" style="text-align:center;padding-bottom:12px">保存后可到「院校方案」查看与编辑；每条方案的匹配理由会一并留存。</p>';

    page.innerHTML = head + body + footer;
  }

  function matchCard(x, lv) {
    var rid = x.planId;
    var open = state.expandedReason === rid;
    var reasons = (x.reasons || []).map(function (rr) {
      return '<div class="reason-item"><span class="reason-dot"></span><span>' + esc(rr.text) + '</span></div>';
    }).join('');
    return '<div class="plan-card ' + lv.key + '">' +
      '<div class="plan-head"><div class="plan-name">' + esc(x.school) + '</div>' +
      '<span class="badge ' + lv.key + '">' + lv.label + '</span></div>' +
      '<div class="plan-detail">专业：' + esc(x.major) + '</div>' +
      '<div class="plan-meta">' +
        '<span class="tag">' + esc(x.region) + '</span>' +
        (x.city ? '<span class="tag">' + esc(x.city) + '</span>' : '') +
        '<span class="tag">' + esc(x.batch) + '</span>' +
        '<span class="tag">' + esc(x.nature) + '</span>' +
        '<span class="tag">计划 ' + esc(x.quota) + ' 人</span>' +
        (x.refRank !== null ? '<span class="tag">参考位次 ' + esc(x.refRank) + '</span>' : '') +
        (x.refScore !== null ? '<span class="tag">参考分 ' + esc(x.refScore) + '</span>' : '') +
        (x.ratio !== null ? '<span class="tag">比值 ' + x.ratio.toFixed(2) + '</span>' : '') +
      '</div>' +
      (x.bandExplain ? '<div class="band-explain">' + esc(x.bandExplain) + '</div>' : '') +
      '<div class="plan-actions">' +
        '<button type="button" class="btn small" data-action="toggle-reason" data-id="' + esc(rid) + '">' +
          (open ? '收起理由' : '查看理由') + '</button>' +
        '<button type="button" class="btn small primary" data-action="save-match-one" data-id="' + esc(rid) + '">保存该方案</button>' +
      '</div>' +
      (open ? '<div class="reason-box"><div class="reason-title">匹配理由（逐条可追溯）</div>' + reasons + '</div>' : '') +
      '</div>';
  }

  function findMatchItem(id) {
    var r = state.matchResult;
    if (!r || !r.ok) return null;
    var found = null;
    LEVEL_KEYS.forEach(function (k) {
      (r.groups[k] || []).forEach(function (x) { if (x.planId === id) found = x; });
    });
    return found;
  }

  function saveMatchPlans(ids) {
    if (!ids.length) { toast('没有可保存的方案'); return; }
    var r = state.matchResult;
    var arr = readPlans();
    var existing = {};
    arr.forEach(function (it) { if (it.ref && it.ref.planId) existing[it.ref.planId] = true; });
    var now = new Date().toISOString();
    var added = 0, dup = 0;
    ids.forEach(function (id) {
      var x = findMatchItem(id);
      if (!x) return;
      if (existing[x.planId]) { dup++; return; }
      arr.unshift({
        id: uid(),
        school: x.school,
        level: x.band || 'wen',
        batch: x.batch,
        region: x.region,
        code: x.code,
        majors: x.major,
        scoreLine: x.refScore,
        rankLine: x.refRank,
        note: '由虚构测试数据自动生成',
        createdAt: now,
        updatedAt: now,
        source: 'auto',
        ref: {
          schoolId: x.schoolId, majorId: x.majorId, planId: x.planId,
          admissionIds: (x.admissionIds || []).slice()
        },
        band: { key: x.band, ratio: x.ratio, explain: x.bandExplain },
        reasons: (x.reasons || []).map(function (rr) { return { type: rr.type, text: rr.text }; }),
        profileSnapshot: r.profileSnapshot
      });
      existing[x.planId] = true;
      added++;
    });
    writePlans(arr);
    toast('已保存 ' + added + ' 条方案' + (dup ? '，跳过 ' + dup + ' 条重复' : ''));
    if (ids.length === 1) return;
    navigate('#/plans');
  }

  /* ---------------- 猜薪资小游戏 ---------------- */

  function gameQs() { return window.GKZY_GAME ? window.GKZY_GAME.QUESTIONS : []; }
  function pad2(n) { return ('0' + n).slice(-2); }
  function cnNum(n) { return ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'][n] || String(n); }

  function resetGame() {
    state.game = { idx: 0, answers: [], selected: null, revealed: false };
  }

  function renderGameHome() {
    renderTopbar('猜薪资', false);
    var qs = gameQs();
    var saved = window.GKZY_GAME.readResult();
    var levels = [];
    qs.forEach(function (q) {
      if (levels.indexOf(q.levelTitle) < 0) levels.push(q.levelTitle);
    });
    var levelList = levels.map(function (name, i) {
      return '<div class="game-level-row"><span class="game-level-no">' + cnNum(i + 1) + '</span>' +
        '<span>' + esc(name) + '</span></div>';
    }).join('');

    var savedCard = saved
      ? '<div class="card game-last"><div class="section-title">上次挑战</div>' +
        '<p class="hint">答对 ' + saved.correct + ' / ' + saved.scoredTotal + ' 题 · 共完成 ' + saved.answered + ' 题</p>' +
        '<button type="button" class="btn block" data-action="game-view-report" style="margin-top:8px">查看上次报告</button></div>'
      : '';

    page.innerHTML =
      '<a class="btn primary block" href="#/cases">郑大毕业生 · 猜匿名个案年薪 →</a><p class="hint">下方五关为原版模拟题</p>' +
      '<div class="card game-hero">' +
        '<div class="game-hero-icon">💰</div>' +
        '<div class="game-hero-title">猜薪资</div>' +
        '<p class="game-hero-sub">5 关 · ' + qs.length + ' 题，猜一猜真实的职业世界</p>' +
        '<p class="hint">参与门槛低、制造认知反差，边玩边校准你对职业的认知。答完生成一份「职业认知报告」。</p>' +
        '<button type="button" class="btn primary block" data-action="game-start" style="margin-top:14px">开始挑战</button>' +
      '</div>' +
      savedCard +
      '<div class="card"><div class="section-title">闯关内容</div>' + levelList + '</div>' +
      '<div class="disclaimer">题目与薪资均为演示示例样本，不代表真实行业水平，报告仅基于本次题目范围，不构成择业决策依据。</div>';
  }

  function gameOptionsHtml(q) {
    var rev = state.game.revealed;
    return q.options.map(function (o, i) {
      var cls = 'game-opt';
      if (state.game.selected === i) cls += ' selected';
      if (rev && q.correct !== null) {
        if (i === q.correct) cls += ' correct';
        else if (state.game.selected === i) cls += ' wrong';
      }
      var dis = rev ? ' disabled' : '';
      return '<button type="button" class="' + cls + '" data-action="game-pick" data-value="' + i + '"' + dis + '>' +
        '<span class="game-opt-label">' + esc(o.label) + '</span>' +
        '<span class="game-opt-text">' + esc(o.text) + '</span></button>';
    }).join('');
  }

  function gameRevealHtml(q) {
    var ans = state.game.answers[state.game.answers.length - 1] || {};
    var r = q.reveal || {};
    var out = [];
    if (q.correct !== null) {
      var correctText = q.options[q.correct] ? q.options[q.correct].text : '';
      out.push('<div class="game-verdict ' + (ans.correct ? 'ok' : 'no') + '">' +
        (ans.correct ? '✓ 答对了' : '✗ 答错了') + ' · 答案：' + esc(correctText) + '</div>');
    } else {
      out.push('<div class="game-verdict ok">已记录你的选择</div>');
    }
    if (ans.direction) {
      var dt = ans.direction === 'over' ? '你的猜测偏高了'
        : (ans.direction === 'under' ? '你的猜测偏低了' : '猜得很准，接近实际水平');
      var dc = ans.direction === 'right' ? 'ok' : '';
      out.push('<div class="game-bias ' + dc + '">' + dt + '</div>');
    }
    if (r.headline) out.push('<div class="game-reveal-head">' + esc(r.headline) + '</div>');
    if (r.source) out.push('<p class="hint">来源：' + esc(r.source) + '</p>');
    if (r.daily) out.push('<div class="game-block"><div class="game-block-t">这个岗位每天在做什么</div><p>' + esc(r.daily) + '</p></div>');
    if (r.factors && r.factors.length) {
      out.push('<div class="game-block"><div class="game-block-t">揭晓：还要考虑这些因素</div><ul class="game-list">' +
        r.factors.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul></div>');
    }
    if (r.skills && r.skills.length) {
      out.push('<div class="game-block"><div class="game-block-t">通常需要掌握</div><div class="game-tags">' +
        r.skills.map(function (s) { return '<span class="game-tag">' + esc(s) + '</span>'; }).join('') + '</div></div>');
    }
    if (r.majors && r.majors.length) {
      out.push('<div class="game-block"><div class="game-block-t">哪些专业可以进入</div><div class="game-tags">' +
        r.majors.map(function (m) { return '<span class="game-tag blue">' + esc(m) + '</span>'; }).join('') + '</div></div>');
    }
    if (r.paths && r.paths.length) {
      out.push('<div class="game-block"><div class="game-block-t">可能的专业路径</div><ul class="game-list">' +
        r.paths.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>');
    }
    if (r.note) out.push('<p class="hint" style="margin-top:8px">' + esc(r.note) + '</p>');
    out.push('<div class="game-mini-disclaimer">示例样本 · 仅供认知参考</div>');
    return out.join('');
  }

  function renderGamePlay() {
    var qs = gameQs();
    var idx = state.game.idx;
    if (!qs.length || idx < 0 || idx >= qs.length) { navigate('#/game'); return; }
    var q = qs[idx];
    renderTopbar('猜薪资', true);

    var html =
      '<div class="game-progress">' +
        '<div class="game-progress-bar"><span style="width:' + Math.round((idx + 1) / qs.length * 100) + '%"></span></div>' +
        '<div class="game-progress-txt">第 ' + pad2(idx + 1) + ' / ' + pad2(qs.length) + ' 题</div>' +
      '</div>' +
      '<div class="game-level-badge">第 ' + cnNum(q.level) + ' 关 · ' + esc(q.levelTitle) + '</div>' +
      '<div class="card game-card">';

    if (q.type === 'salary') {
      html += '<div class="game-job"><div class="game-job-icon">' + esc(q.icon || '💼') + '</div>' +
        '<div class="game-job-name">' + esc(q.job) + '</div></div>' +
        '<div class="game-meta">' + (q.meta || []).map(function (m) { return '<span class="game-meta-item">' + esc(m) + '</span>'; }).join('') + '</div>';
    } else if (q.type === 'compare') {
      html += '<div class="game-people">' +
        '<div class="game-person"><span class="gp-tag">A</span><div class="gp-name">' + esc(q.a.name) + '</div>' +
          '<div class="gp-meta">' + (q.a.meta || []).map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') + '</div></div>' +
        '<div class="game-vs">VS</div>' +
        '<div class="game-person"><span class="gp-tag">B</span><div class="gp-name">' + esc(q.b.name) + '</div>' +
          '<div class="gp-meta">' + (q.b.meta || []).map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') + '</div></div>' +
        '</div>';
    }

    html += '<div class="game-q">' + esc(q.question) + '</div>';
    if (q.hint) html += '<p class="hint">' + esc(q.hint) + '</p>';
    html += '<div class="game-opts">' + gameOptionsHtml(q) + '</div>';

    if (!state.game.revealed) {
      html += '<button type="button" class="btn primary block game-confirm" data-action="game-confirm"' +
        (state.game.selected === null ? ' disabled' : '') + '>确认答案</button>';
    } else {
      html += gameRevealHtml(q);
      html += '<button type="button" class="btn primary block game-confirm" data-action="game-next">' +
        (idx + 1 >= qs.length ? '查看我的报告 →' : '下一题 →') + '</button>';
    }
    html += '</div>';

    page.innerHTML = html;
  }

  function gameConfirm() {
    var qs = gameQs();
    var q = qs[state.game.idx];
    if (!q || state.game.selected === null) return;
    var choice = state.game.selected;
    var correct = null, direction = null;
    if (q.correct !== null) {
      correct = (choice === q.correct);
      if (q.type === 'salary') {
        var selMid = q.options[choice].mid;
        var actMid = q.options[q.correct].mid;
        direction = selMid > actMid ? 'over' : (selMid < actMid ? 'under' : 'right');
      }
    }
    state.game.answers.push({ qid: q.id, choice: choice, correct: correct, direction: direction });
    state.game.revealed = true;
    renderGamePlay();
  }

  function gameNext() {
    var qs = gameQs();
    if (state.game.idx + 1 >= qs.length) {
      var report = window.GKZY_GAME.computeReport(state.game.answers);
      window.GKZY_GAME.saveResult(report);
      navigate('#/game/report');
    } else {
      state.game.idx++;
      state.game.selected = null;
      state.game.revealed = false;
      renderGamePlay();
    }
  }

  function renderGameReport() {
    renderTopbar('职业认知报告', true);
    var r = window.GKZY_GAME.readResult();
    if (!r) {
      page.innerHTML = '<div class="card empty"><div class="big">📊</div><p>还没有挑战记录</p>' +
        '<button type="button" class="btn primary" data-action="game-start" style="margin-top:10px">去挑战</button></div>';
      return;
    }

    function listBlock(title, items, cls) {
      if (!items || !items.length) return '';
      return '<div class="game-report-block ' + (cls || '') + '"><div class="game-block-t">' + title + '</div>' +
        items.map(function (x) { return '<div class="game-report-item">' + esc(x) + '</div>'; }).join('') + '</div>';
    }

    var over = listBlock('你可能高估了', r.over, 'over');
    var under = listBlock('你可能低估了', r.under, 'under');
    var focus = listBlock('你最关注', r.focus, 'focus');
    var misco = listBlock('几个容易误判的点', r.misconceptions, 'misco');
    var suggest = listBlock('建议进一步探索', r.suggest, 'suggest');

    var biasPart = (over || under) ? '<div class="card">' + over + under + '</div>' : '';
    var focusPart = focus ? '<div class="card">' + focus + '</div>' : '';
    var guidePart = (misco || suggest) ? '<div class="card">' + misco + suggest + '</div>' : '';

    page.innerHTML =
      '<div class="card game-report-hero">' +
        '<div class="game-report-title">你的职业认知报告</div>' +
        '<div class="game-report-stats">' +
          '<div class="stat"><div class="n">' + r.answered + '</div><div class="l">完成挑战(题)</div></div>' +
          '<div class="stat"><div class="n">' + r.correct + '/' + r.scoredTotal + '</div><div class="l">答对(计分题)</div></div>' +
        '</div>' +
        '<p class="hint" style="text-align:center;margin-top:10px">生成时间：' + esc((r.generatedAt || '').slice(0, 16).replace('T', ' ')) + '</p>' +
      '</div>' +
      biasPart + focusPart + guidePart +
      '<div class="btn-row" style="margin:14px 0 4px">' +
        '<button type="button" class="btn" data-action="game-home">返回首页</button>' +
        '<button type="button" class="btn primary" data-action="game-retry">再玩一次</button>' +
      '</div>' +
      '<div class="disclaimer">本报告仅基于本次 ' + r.total + ' 题与示例样本，样本与薪资均为演示数据，不代表真实行业水平或你的真实特质，不作为择业决策依据。</div>';
  }

  /* ---------------- 关于 / 数据 ---------------- */

  function renderAbout() {
    renderTopbar('关于与数据', false);
    var p = readProfile();
    var plans = readPlans();
    var counts = { chong: 0, wen: 0, bao: 0 };
    plans.forEach(function (x) { if (counts[x.level] !== undefined) counts[x.level]++; });

    page.innerHTML =
      '<div class="card"><div class="section-title">应用</div>' +
        '<div style="font-size:17px;font-weight:600">志愿填报助手 Demo</div>' +
        '<p class="hint">版本 0.3.0 · 纯本地离线版</p>' +
        '<ul class="note-list">' +
          '<li>不连接网络，不依赖服务器，断网可打开。</li>' +
          '<li>数据保存在手机本地浏览器中，卸载应用会丢失。</li>' +
          '<li>院校、专业、招生计划、录取数据均为虚构测试数据，不是官方数据。</li>' +
          '<li>冲稳保由演示规则按位次比值计算，不代表真实录取可能性，不构成录取承诺。</li>' +
          '<li>匹配结果逐条记录规则与依据，方案保存后仍可查看理由。</li>' +
          '<li>「猜薪资」为职业认知小游戏，题目与薪资均为演示示例，报告仅基于本次题目范围。</li>' +
        '</ul></div>' +
      '<div class="card"><div class="section-title">当前数据</div>' +
        '<div class="stat-grid">' +
          '<div class="stat"><div class="n">' + (p ? '已填' : '未填') + '</div><div class="l">考生档案</div></div>' +
          '<div class="stat"><div class="n">' + counts.chong + '</div><div class="l">冲</div></div>' +
          '<div class="stat"><div class="n">' + counts.wen + '</div><div class="l">稳</div></div>' +
          '<div class="stat"><div class="n">' + counts.bao + '</div><div class="l">保</div></div>' +
        '</div></div>' +
      '<div class="card"><div class="section-title">导出数据</div>' +
        '<p class="hint">下方为本机全部数据，可长按复制保存。</p>' +
        '<textarea id="data-box" class="data-box" readonly>' + esc(JSON.stringify({ version: 1, profile: p, plans: plans }, null, 2)) + '</textarea>' +
        '<button type="button" class="btn block" data-action="copy-data" style="margin-top:8px">复制数据</button></div>' +
      '<div class="card"><div class="section-title">导入数据</div>' +
        '<p class="hint">粘贴之前导出的 JSON，覆盖当前数据。</p>' +
        '<textarea id="import-box" class="data-box" placeholder="在这里粘贴 JSON"></textarea>' +
        '<button type="button" class="btn block" data-action="import-data" style="margin-top:8px">导入并覆盖</button></div>' +
      '<button type="button" class="btn danger block" data-action="clear-all" style="margin:4px 0 16px">清空全部数据</button>';
  }

  function copyData() {
    var text = $('#data-box').value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制到剪贴板'); }, function () { toast('复制失败，请长按文本复制'); });
    } else {
      var box = $('#data-box');
      box.removeAttribute('readonly');
      box.select();
      box.setSelectionRange(0, text.length);
      toast('请长按选择复制');
    }
  }

  function importData() {
    var raw = $('#import-box').value.trim();
    if (!raw) return toast('请先粘贴 JSON 数据');
    var data;
    try { data = JSON.parse(raw); } catch (e) { return toast('JSON 格式不正确'); }
    if (!data || (!data.profile && !Array.isArray(data.plans))) return toast('数据格式不匹配');
    if (!window.confirm('导入会覆盖当前全部数据，确定继续吗？')) return;
    if (data.profile) writeProfile(data.profile);
    else localStorage.removeItem(KEY_PROFILE);
    writePlans(Array.isArray(data.plans) ? data.plans : []);
    toast('导入成功');
    render();
  }

  function clearAll() {
    if (!window.confirm('确定清空考生信息、院校方案、关注岗位、模拟推演和游戏记录吗？此操作不可恢复。')) return;
    localStorage.removeItem('hn.stars');
    sessionStorage.removeItem('henan4');
    sessionStorage.removeItem('zy1');
    localStorage.removeItem(KEY_PROFILE);
    localStorage.removeItem(KEY_PLANS);
    if (window.GKZY_GAME) window.GKZY_GAME.clearResult();
    toast('已清空全部数据');
    render();
  }

  /* ---------------- 事件 ---------------- */

  document.addEventListener('click', function (e) {
    var routeBtn = e.target.closest('[data-route]');
    if (routeBtn) {
      e.preventDefault();
      navigate(routeBtn.getAttribute('data-route'));
      return;
    }
    var btn = e.target.closest('[data-action]');
    if (!btn) return;
    var action = btn.getAttribute('data-action');
    var value = btn.getAttribute('data-value');
    var id = btn.getAttribute('data-id');

    if (action === 'back') goBack();
    else if (action === 'goto-profile') navigate('#/profile');
    else if (action === 'toggle-subject') {
      var si = state.subjects.indexOf(value);
      if (si >= 0) state.subjects.splice(si, 1);
      else if (state.subjects.length < 3) state.subjects.push(value);
      else return toast('最多选 3 科，请先取消一科');
      btn.classList.toggle('selected');
    } else if (action === 'toggle-region') {
      var ri = state.regions.indexOf(value);
      if (ri >= 0) state.regions.splice(ri, 1);
      else state.regions.push(value);
      btn.classList.toggle('selected');
    } else if (action === 'toggle-intent-major') {
      var mi = state.intendedMajors.indexOf(value);
      if (mi >= 0) state.intendedMajors.splice(mi, 1);
      else state.intendedMajors.push(value);
      btn.classList.toggle('selected');
    } else if (action === 'toggle-ex-region') {
      var ei = state.exRegions.indexOf(value);
      if (ei >= 0) state.exRegions.splice(ei, 1);
      else state.exRegions.push(value);
      btn.classList.toggle('selected');
    } else if (action === 'save-profile') saveProfile();
    else if (action === 'clear-profile') {
      if (window.confirm('确定清空考生信息吗？')) {
        localStorage.removeItem(KEY_PROFILE);
        toast('已清空考生信息');
        render();
      }
    } else if (action === 'new-plan') navigate('#/plan/new');
    else if (action === 'edit-plan') navigate('#/plan/edit/' + id);
    else if (action === 'delete-plan') deletePlan(id);
    else if (action === 'pick-level') {
      state.formLevel = value;
      Array.prototype.forEach.call($('#level-chips').children, function (chip) {
        chip.classList.toggle('selected', chip.getAttribute('data-value') === value);
      });
    } else if (action === 'cancel-plan') goBack();
    else if (action === 'save-plan') savePlan();
    else if (action === 'goto-match') {
      state.matchResult = null; state.matchError = ''; state.matchLoading = false;
      navigate('#/match');
    } else if (action === 'run-match') runMatch();
    else if (action === 'toggle-reason') {
      state.expandedReason = state.expandedReason === id ? null : id;
      renderMatch();
    } else if (action === 'save-match-one') saveMatchPlans([id]);
    else if (action === 'save-match-all') {
      var r = state.matchResult;
      if (!r || !r.ok) return;
      var all = [];
      LEVEL_KEYS.forEach(function (k) {
        (r.groups[k] || []).forEach(function (x) { all.push(x.planId); });
      });
      saveMatchPlans(all);
    }
    else if (action === 'filter') {
      state.filter = value;
      Array.prototype.forEach.call(document.querySelectorAll('.seg'), function (seg) {
        seg.classList.toggle('active', seg.getAttribute('data-value') === value);
      });
      refreshPlanList();
    } else if (action === 'copy-data') copyData();
    else if (action === 'import-data') importData();
    else if (action === 'clear-all') clearAll();
    else if (action === 'game-start') { resetGame(); navigate('#/game/play'); }
    else if (action === 'game-pick') {
      state.game.selected = parseInt(value, 10);
      Array.prototype.forEach.call(document.querySelectorAll('.game-opt'), function (opt) {
        opt.classList.toggle('selected', parseInt(opt.getAttribute('data-value'), 10) === state.game.selected);
      });
      var confirmBtn = document.querySelector('.game-confirm');
      if (confirmBtn) confirmBtn.disabled = false;
    } else if (action === 'game-confirm') gameConfirm();
    else if (action === 'game-next') gameNext();
    else if (action === 'game-view-report') navigate('#/game/report');
    else if (action === 'game-home') navigate('#/game');
    else if (action === 'game-retry') { resetGame(); navigate('#/game/play'); }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'plan-search') {
      state.query = e.target.value;
      refreshPlanList();
    }
  });

  window.addEventListener('hashchange', render);
  render();
})();

