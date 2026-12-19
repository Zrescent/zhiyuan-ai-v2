// 2026 曲线来自团队 a2599be 的 rank-visualizer/data.ts，含 OCR 插值。
document.addEventListener('click',async event=>{
 if(!event.target.closest('[data-rank]'))return
 const p=JSON.parse(localStorage.getItem('gkzy.profile.v1')||'{}')
 const val=k=>document.getElementById('f-'+k)?.value??p[k]
 const year=String(val('year')||2026),cat=val('category')||'物理类',score=Number(val('score'))
 if(!event.target.closest('[data-scans]')){
  const panel=document.createElement('dialog')
  panel.style.cssText='margin:auto;width:min(100%,760px);max-width:100%;height:96dvh;max-height:100%;padding:0;border:none;border-radius:16px;background:#0a1026;color:white'
  panel.innerHTML='<div style="display:flex;justify-content:space-between;padding:10px"><button data-rank data-scans>查看历年原表与回填</button><button id="dismiss">关闭</button></div><iframe title="一分一段表" style="width:100%;border:0;height:calc(100% - 68px)"></iframe>'
  panel.querySelector('iframe').src='tools/index.html?'+new URLSearchParams({rank:'1',cat,score:String(score)})
  panel.querySelector('#dismiss').onclick=()=>panel.close()
  panel.querySelector('[data-scans]').onclick=()=>panel.close()
  panel.onclose=()=>panel.remove()
  document.body.append(panel)
  panel.showModal()
  return
 }
 const canFill=!!document.querySelector('#f-rank')&&val('province')==='河南'&&year==='2026'&&['物理类','历史类'].includes(cat)
 const initial=(['2024','2025','2026'].includes(year)?year.slice(2):'26')+(['历史类','文科'].includes(cat)?'h':'p')
 const modal=document.createElement('dialog')
 modal.className='rankview'
 modal.innerHTML=`<div class="rankhead"><b>河南 · 一分一段表</b><button id="closeRank">关闭</button></div>
 <select id="rankbook" aria-label="年份科类">${['2026 物理','2026 历史','2025 物理','2025 历史','2024 理科','2024 文科'].map((t,i)=>'<option value="'+(26-Math.floor(i/2))+(i%2?'h':'p')+'">'+t+'</option>').join('')}</select>
 <section id="chart"><div class="rankhead"><label>分数 <input type="number" id="mark" min="300" max="750"></label><output aria-live="polite"></output></div>
 <svg viewBox="0 0 300 96" aria-label="分数与累计人数曲线"><polyline stroke="#2860cf" fill="none" stroke-width="2"/><line y1="0" y2="96" stroke="#e76b30" stroke-width="2"/></svg>
 <input type="range" id="slide" min="300" max="750" aria-label="拖动查看分数"><div class="rankhead">300 分<span>750 分</span></div>
 <small>河南 2026 · 扫描识别与插值，显示该分及以上累计人数。请核对原表，以个人成绩单为准。</small>
 <button id="useRank">填入参考位次</button></section>
 <div class="rankhead"><b>扫描原表</b><select aria-label="页码" id="sheet">${Array.from({length:8},(_,i)=>'<option value="'+(i+1)+'">第 '+(i+1)+' 页</option>').join('')}</select></div>
 <div style="overflow:auto;max-height:48vh"><img alt="一分一段原表，点击放大"></div>`
 document.body.append(modal)
 const q=t=>modal.querySelector(t),book=q('#rankbook'),mark=q('#mark'),slider=q('#slide'),img=q('img'),use=q('#useRank')
 book.value=initial;mark.value=score>=300&&score<=750?score:550
 modal.onclose=()=>modal.remove();q('#closeRank').onclick=()=>modal.close();modal.showModal()
 let data={}
 function update(){
 const a=data[book.value],v=+mark.value,n=a?.[v],x=(v-300)*2/3
 q('output').textContent=n?'约第 '+n+' 名':'请输入 300–750 的整数'
 use.hidden=!canFill||book.value!==initial||!n||score!==v
 q('line').style.display=n?'':'none'
 if(n){slider.value=v;q('line').setAttribute('x1',x);q('line').setAttribute('x2',x)}
 }
 function draw(){
 const a=data[book.value]
 q('#chart').hidden=!a
 img.src='data/rank/'+book.value+'-'+q('#sheet').value+'.png'
 if(a)q('polyline').setAttribute('points',Object.entries(a).map(([s,r])=>((s-300)*2/3)+','+(93-90*r/a[300])).join(' '))
 update()
 }
 img.onclick=()=>img.classList.toggle('zoom')
 book.onchange=()=>{q('#sheet').value=1;draw()};q('#sheet').onchange=draw
 mark.oninput=update;slider.oninput=()=>{mark.value=slider.value;update()}
 use.onclick=()=>{const f=document.querySelector('#f-rank');if(!use.hidden&&(!f.value||confirm('替换当前已填写的位次？'))){f.value=data[initial][score];f.dispatchEvent(new Event('input',{bubbles:true}));modal.close()}}
 draw()
 try{data=await (await fetch('data/rank-2026.json')).json();draw()}catch{q('output').textContent='请查看原表'}
})
