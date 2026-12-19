(() => {
 const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
 const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v))
 const safe=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const jobs=[
 ['工程预算','工程管理','本科','税后',15,[10,15,22],'01','核算工程量、编制预算和复核成本'],
 ['律师','法学','硕士','税前',10,[10,18,25],'03','检索法规、起草文书和准备案件材料']]
 let data,profile,ocr
 function breakdown(r,cat){
 const ref=ocr?.[cat+':'+r[0]]
 if(!ref||ref[0]!==r[1]||ref[1]!==r[3])return ''
 let count=0,num=0
 const detail=ref[3].map(([m,n])=>{
 const pref=profile?.likes||{}
 const tags=Object.keys(pref).filter(k=>m.includes(k)).map(k=>pref[k])
 const level=profile?.exclude?.majors?.some(k=>m.includes(k))?'排斥':['排斥','勉强','首选','接受'].find(k=>tags.includes(k))||'未知'
 if(['首选','接受'].includes(level)){count++;num+=n}
 return '<p>'+safe(m)+' · '+n+' 人 · '+level+'</p>'
 }).join('')
 return '<details class="ocr"><summary>专业组匹配 · OCR 参考明细</summary>可接受专业 '+count+'/'+ref[3].length+' 个 · 计划 '+num+'/'+r[5]+' 人（'+(num*100/r[5]).toFixed(1)+'%）'+detail+'<small>《招生之友》扫描识别 '+safe(ref[2])+'，未知留在分母。未人工核准，不推算调剂概率，不计入排序。</small></details>'
 }
 function cases(el){
 const stars=read('hn.stars',[])
 el.innerHTML='<div class="hero">郑州大学毕业生分享<h2>猜猜这份工作的年薪</h2>每题只对应一个匿名自述，不代表行业水平。工作内容为岗位示例。</div>'+jobs.map(([job,major,degree,tax,n,opts,id,task],i)=>
 '<div class="card"><h3>'+job+' · '+degree+'</h3>'+major+' → '+task+'<p>这位分享者的'+tax+'年薪是多少？</p>'+opts.map(v=>'<button data-guess="'+v+'">'+v+' 万</button>').join('')+
 '<output hidden data-n="'+n+'">'+tax+' '+n+' 万元 / 年 · 样本 1 人<br>《郑州大学薪资信息整理》截图 1 第 '+id+' 条 · 薪飞扬 / 郑大小黑板，整理于 2026-12-19，未独立核实</output><button data-star="'+i+'">'+(stars.includes(job)?'已关注':'＋ 关注岗位')+'</button></div>').join('')+'<a href="#/henan">← 返回原候选</a><a href="#/game">模拟挑战</a>'
 el.querySelectorAll('output').forEach(o=>o.style.display='none')
 el.onclick=e=>{
 const b=e.target
 if(b.dataset.guess){
 const o=b.parentElement.querySelector('output')
 if(o.hidden){o.hidden=false;o.style.display='block';o.prepend(b.dataset.guess===o.dataset.n?'猜对了！':'答案是 ')}
 }
 if(b.dataset.star!=null){
 const title=jobs[+b.dataset.star][0],i=stars.indexOf(title)
 if(i<0)stars.push(title);else stars.splice(i,1)
 put('hn.stars',stars);b.textContent=i<0?'已关注':'＋ 关注岗位'
 }
 }
 }
 window.henanPage=async(page,p,route)=>{
 page.innerHTML='<div class="hn">正在读取本机资料…</div>'
 const el=page.firstChild
 if(route==='cases')return cases(el)
 try{data??=await (await fetch('data/henan.json')).json()}catch{el.textContent='资料加载失败，请检查本地数据文件后重新进入';return}
 profile=p?.province==='河南'&&['历史类','物理类'].includes(p.category)&&(!p.batch||p.batch==='本科批')?p:null
 try{ocr??=await (await fetch('data/ocr26.json')).json()}catch{}
 const sig=profile?.updatedAt||'-'
 let s=JSON.parse(sessionStorage.getItem('henan4')||'null')
 if(!s||s.sig!==sig)s={sig,key:(profile?.year===2025?'2025':'2026')+(profile?.category||'物理类'),q:profile?'':'郑州大学',picks:[],limit:12,sort:profile?'意愿优先':'原表',diff:false}
 const view=sessionStorage.getItem('intentView')
 if(view&&data[view]){
 sessionStorage.removeItem('intentView')
 s={sig,key:view,q:'',picks:s.key===view?s.picks:[],limit:12,sort:'意愿优先',diff:false,fit:true}
 }
 const save=()=>sessionStorage.setItem('henan4',JSON.stringify(s))
 const label=r=>safe(r[2]+' '+r[1]+' · '+r[3])
 function draw(){
 save()
 const {file,rows}=data[s.key],old=s.key.startsWith('2025')
 const rank=s.key===String(profile?.year)+profile?.category?+profile.rank:0
 const canFit=profile?.subjects?.length===3&&s.key.endsWith(profile.category)
 if(!canFit)s.fit=false
 const menu=(name,title,values)=>'<select aria-label="'+title+'" data-field="'+name+'"><option value="">'+title+'</option>'+[...new Set(values)].sort((a,b)=>a.localeCompare(b,'zh')).map(v=>'<option '+(s[name]===v?'selected':'')+'>'+safe(v)+'</option>').join('')+'</select>'
 const field=(name,title,type='text')=>'<input aria-label="'+title+'" data-field="'+name+'" type="'+type+'" placeholder="'+title+'" value="'+safe(s[name])+'">'
 const pick=s.picks.map(n=>rows.find(r=>r[0]===n)).filter(Boolean)
 const stars=read('hn.stars',[])
 el.innerHTML='<div class="hero compact"><h2>河南查组与对比</h2><a href="tools/index.html?purity&henan">专业组纯净度</a><a href="explore/index.html#/schools">模拟院校库</a><a href="explore/index.html#/majors">专业库</a><button data-rank>一分一段表</button>'+
 (profile?safe(profile.year+' '+profile.category+' · 位次 '+(profile.rank||'未填')+' · '+profile.subjects.join('/')):'未关联河南本科批档案，可直接查表')+
 '<div><a href="#/profile">修改档案</a><a href="#/intent">意愿分析</a><a href="#/cases">岗位与薪资</a></div></div>'+
 (stars.length?'关注岗位 · '+safe(stars.join('、')):'')+
 '<div class="card"><div class="tools"><select aria-label="年度科类" id="year">'+Object.keys(data).map(k=>'<option '+(s.key===k?'selected':'')+'>'+k+'</option>').join('')+'</select><select aria-label="排序" id="sort">'+['意愿优先','原表','计划多优先','位次接近'].map(k=>'<option '+(k===s.sort?'selected':'')+'>'+k+'</option>').join('')+'</select></div>'+
 '<input aria-label="搜索院校或专业组" type="search" placeholder="搜索院校、代码、组名'+(old?'或专业':'')+'" value="'+safe(s.q)+'">'+
 '<details id="refine" '+(s.expanded?'open':'')+'><summary>更多筛选 · 地区、选科、位次 <span id="filterCount"></span></summary><div class="tools">'+menu('area','全部地区',rows.map(HNsearch.area))+menu('req','选科要求',rows.map(r=>r[4]))+'</div>'+
 (old?field('major','专业关键词，如 法学'):'<button id="majorTab">按专业找学校 · 切至 2025 明细</button>')+
 '<div class="range">'+field('min','起始位次','number')+field('max','截止位次','number')+'</div>'+
 '<small>按表内投档位次筛选，含上下限。设置区间后略过缺位次的组。</small>'+
 (canFit?'<button id="fit" class="'+(s.fit?'primary':'')+'">'+(s.fit?'✓ ':'')+'仅看符合我的选科</button>':'<small>保存同科类的三门选科后，可按档案筛选。</small>')+
 '</details><button id="clearFilters">清空筛选</button><a href="https://gaokao.chsi.com.cn/" target="_blank" rel="noopener noreferrer">阳光高考官网 ↗</a>'+
 '<small>' +safe(s.key.slice(0,4)+'年'+s.key.slice(4))+' · 项目资料未经官方核验</small><details><summary>数据来源与限制</summary>来源 · '+safe(file)+'，项目提供，未经官方核验。'+(old?'专业列表按原表展示。':'简表未列专业名称。')+'缺项显示 —，不推算录取概率。</details>'+
 '<details><summary>志愿规则与数据边界</summary>据《河南省 2026 年普通高等学校招生工作规定》PDF 第 15 页及《河南省志愿填报规则》，普通本科批设 48 个院校专业组平行志愿，每组含 6 个专业志愿和是否同意调剂选项，专项须另核资格。请以当年官方系统与院校章程为准。两年组号及专业范围可能变化，不按同号直接相减。两表缺少逐专业人数，无法计算计划纯净度。</details><details id="segments"><summary>一分一段 · 查原表</summary><select id="book" aria-label="一分一段表"><option value="26p">2026 物理</option><option value="26h">2026 历史</option><option value="25p">2025 物理</option><option value="25h">2025 历史</option><option value="24p">2024 理科</option><option value="24h">2024 文科</option></select><select id="leaf" aria-label="页码">'+Array.from({length:8},(_,i)=>'<option value="'+(i+1)+'">第 '+(i+1)+' 页</option>').join('')+'</select><small>点击原表放大，左右滑动查阅。2024 文理科与新高考科类不可直接比较。</small><div style="overflow:auto;max-height:60vh"><img alt="一分一段原表" style="width:100%;max-width:none" /></div></details></div>'+
 (!old&&ocr?'<button id="ocrOnly" class="'+(s.ocrOnly?'primary':'')+'">'+(s.ocrOnly?'✓ ':'')+'仅看含 OCR 专业明细的组</button>':'')+
 '<a href="zy/index.html">模拟推演 · 独立样例 →</a><div id="compare"></div><div id="results"></div><a href="zy/index.html">进入模拟推演 · 纯净度、权重与体检 →</a>'
 const refine=el.querySelector('#refine')
 refine.ontoggle=()=>{if(refine.isConnected){s.expanded=refine.open;save()}}
 const book=el.querySelector('#book'),leaf=el.querySelector('#leaf'),img=el.querySelector('img')
 book.value=s.key.slice(2,4)+(s.key.includes('物理')?'p':'h')
 const load=()=>img.src='data/rank/'+book.value+'-'+leaf.value+'.png'
 book.onchange=leaf.onchange=el.querySelector('#segments').ontoggle=load
 img.onclick=()=>img.style.width=img.style.width==='100%'?'850px':'100%'
 const results=el.querySelector('#results')
 const compare=el.querySelector('#compare')
 if(pick.length){
 const fields=['院校组','要求','计划','投档线','位次',old?'专业':'专业数','来源行']
 const cells=pick.map(r=>[label(r),...([4,5,6,7,9,0].map(i=>safe(r[i]||'—')))])
 compare.innerHTML='<div class="card"><h3>已选 '+pick.length+' / 3</h3><button id="diff">'+(s.diff?'显示全部':'仅看差异')+'</button><button id="reset">清空对比</button><div style="overflow:auto"><table>'+fields.map((t,i)=>s.diff&&pick.length>1&&new Set(cells.map(a=>a[i])).size===1?'':'<tr><th>'+t+'</th>'+cells.map(a=>'<td>'+a[i]+'</td>').join('')+'</tr>').join('')+'</table></div>'+
 '<h3>志愿体检 · 规则版</h3>'+pick.map(r=>label(r)+' · '+(rank&&+r[7]?'档案位次比表中'+(rank<=+r[7]?'靠前或相同 ':'靠后 ')+Math.abs(rank-r[7])+' 位':'位次不可比')+'<br>').join('')+
 pick.slice(1).map(r=>'<p>相对首组，'+label(r)+' 的计划 '+safe(r[5]||'—')+' 对 '+safe(pick[0][5]||'—')+'，选科要求 '+safe(r[4])+' 对 '+safe(pick[0][4])+'。</p>').join('')+
 '<div class="warn">组内专业是否都能接受？请核实调剂范围、专项资格和实际校区。计划多不代表容易录取。</div><a href="#/cases">猜薪资，了解岗位 →</a></div>'
 }
 function filter(){
 const count=[s.area,s.req,s.min,s.max,s.fit,old&&s.major].filter(Boolean).length
 el.querySelector('#filterCount').textContent=count?'已用 '+count+' 项':''
 save()
 const invalid=['min','max'].some(k=>s[k]&&!/^[1-9]\d*$/.test(s[k]))||(+s.min>+s.max&&!!s.max)
 if(invalid){results.innerHTML='<div class="warn">请输入正整数位次，起始位次不能大于截止位次。</div>';return}
 const {a,matches}=intentEvaluate(HNsearch.select(rows,s,profile,old),profile||{},old)
 if(!old&&s.ocrOnly)for(let i=a.length-1;i>=0;i--)if(!ocr?.[s.key.slice(4)+':'+a[i][0]])a.splice(i,1)
 if(s.sort==='意愿优先')a.sort((x,y)=>matches.get(y).score-matches.get(x).score)
 const counts=new Map()
 for(const r of a)counts.set(r[2],(counts.get(r[2])||0)+1)
 if(s.sort==='计划多优先')a.sort((x,y)=>(+y[5]||0)-(+x[5]||0))
 if(s.sort==='位次接近'&&rank){const d=r=>+r[7]?Math.abs(r[7]-rank):Infinity;a.sort((x,y)=>d(x)-d(y))}
 results.innerHTML=(profile?'<small>'+safe(profile.priority||'综合考虑')+' · 院校 / 专业 / 地区权重 '+safe((profile.intentWeights||['默认']).join(' / '))+'。'+(old?'专业按原表关键词匹配。':'本年无专业明细，专业偏好与排除专业暂未应用。')+'</small>':'')+'<h3>'+counts.size+' 所院校 · '+a.length+' 个专业组</h3>'+
 (counts.size?'<details class="card"><summary>按院校查看 · 符合条件的组数</summary>'+Array.from(counts).slice(0,30).map(([name,n])=>'<button data-school="'+safe(name)+'">'+safe(name)+' · '+n+'</button>').join('')+(counts.size>30?'仅列前 30 所，请继续筛选':'')+'</details>':'')+
 (s.sort==='位次接近'&&!rank?'<div class="warn">缺少同年同科档案，保留表序。</div>':'')+
 a.slice(0,s.limit).map(r=>{
 const on=s.picks.includes(r[0])
 const excluded=(profile?.exclude?.majors||[]).filter(m=>old&&r[9].includes(m))
 return '<div class="card"><small>表内第 '+r[0]+' 行 · '+safe(r[8])+'</small><h3>'+label(r)+'</h3>选科 · '+safe(r[4]||'待核实')+
 (matches.get(r).risks.length?'<div class="warn">排斥提醒 · '+safe(matches.get(r).risks.join('、'))+'</div>':'')+
 (matches.get(r).tags.length?'<div class="match">符合意愿 · '+safe(matches.get(r).tags.join('、'))+' · '+safe(matches.get(r).why.join(' / '))+'</div>':'')+
 '<div class="facts">'+['计划人数','投档分','投档位次'].map((l,i)=>'<div>'+l+'<b>'+safe(r[5+i]||'—')+'</b></div>').join('')+'</div>'+
 (old?'<details '+(s.major?.trim()?'open':'')+'><summary>组内专业与学费</summary>'+safe(r[9])+'<br>学费原表 · '+safe(r[10]||'—')+'<br>'+safe(r[11])+'</details>':'<small>组内专业数 · '+safe(r[9]||'—')+'</small>')+
 (old?'':breakdown(r,s.key.slice(4)))+
 (excluded.length?'<div class="warn">含排斥词 '+safe(excluded.join('、'))+'</div>':'')+
 '<button class="'+(on?'':'primary')+'" data-pick="'+r[0]+'">'+(on?'移出对比':'＋ 对比')+'</button><button data-cross="'+r[0]+'">查另年同名校</button>'+
 '<details><summary>加入院校方案</summary>自选标签，系统不预测录取<br>'+['冲','稳','保'].map((v,i)=>'<button data-plan="'+r[0]+'" data-level="'+i+'">'+v+'</button>').join('')+'</details></div>'
 }).join('')+(a.length>s.limit?'<button id="more">再看 12 组</button>':!a.length?'请调整关键词或切换年度。':'')
 }
 el.querySelector('input').oninput=e=>{s.q=e.target.value;s.limit=12;filter()}
 el.querySelectorAll('[data-field]').forEach(control=>control.oninput=()=>{s[control.dataset.field]=control.value;s.limit=12;filter()})
 function reset(){Object.assign(s,{ocrOnly:false,area:'',req:'',min:'',max:'',fit:false,major:'',q:'',limit:12})}
 el.querySelector('#year').onchange=e=>{s.key=e.target.value;s.picks=[];s.limit=12;s.req='';s.major='';draw()}
 el.querySelector('#sort').onchange=e=>{s.sort=e.target.value;filter()}
 el.onclick=e=>{
 const b=e.target,d=b.dataset
 if(b.id==='ocrOnly'){s.ocrOnly=!s.ocrOnly;draw();return}
 if(b.id==='clearFilters'){reset();draw()}
 else if(b.id==='fit'){s.fit=!s.fit;draw()}
 else if(b.id==='majorTab'){reset();s.expanded=true;s.key='2025'+s.key.slice(4);s.picks=[];draw();el.querySelector('[data-field=major]').focus();return}
 else if(d.school){s.q=d.school;s.limit=12;draw()}
 else if(d.pick){
 const n=+d.pick
 if(s.picks.includes(n))s.picks=s.picks.filter(x=>x!==n)
 else if(s.picks.length<3)s.picks.push(n)
 else {b.textContent='已满，请先移出一组';return}
 draw()
 if(s.picks.length)el.querySelector('#compare').scrollIntoView()
 return
 }else if(d.cross){
 reset();s.q=rows.find(r=>r[0]===+d.cross)[2];s.key=(old?'2026':'2025')+s.key.slice(4);s.picks=[];s.limit=12;draw()
 }else if(d.plan){
 const r=rows.find(r=>r[0]===+d.plan),id='hn-'+s.key+'-'+r[0],plans=read('gkzy.plans.v1',[])
 if(!plans.some(x=>x.id===id)){
 const now=new Date().toISOString()
 plans.push({id,school:r[2],code:r[1],batch:'本科批',region:r[8],majors:r[3]+(old?' '+r[9]:''),scoreLine:+r[6]||null,rankLine:+r[7]||null,level:['chong','wen','bao'][d.level],source:'manual',note:file+' 第'+r[0]+'行 · 自选标签',createdAt:now,updatedAt:now})
 put('gkzy.plans.v1',plans)}
 location.hash='/plans'
 }else if(b.id==='more'){s.limit+=12;filter();return}
 else if(b.id==='diff'){s.diff=!s.diff;draw()}
 else if(b.id==='reset'){s.picks=[];draw()}
 else return
 el.scrollIntoView()
 }
 filter()
 }
 draw()
 }
})()

