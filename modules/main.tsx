import {createRoot} from 'react-dom/client'
import {lazy,Suspense} from 'react'
const Purity=lazy(()=>import('./Purity'))
import Rank from './rank-visualizer/RankVisualizer'
import Game from './salary-game/SalaryGuessGame'
import './style.css'
const p=new URLSearchParams(location.search)
const purity=p.has('purity'),rank=p.has('rank'), score=Number(p.get('score'))
const back=p.has('henan')?'henan':p.has('career')?'career':'home'
createRoot(document.getElementById('root')!).render(<>
<header>{(window.self===window.top || window.name==="app") && <a href={'../index.html#/'+back}>← 返回</a>}
{purity?'河南 2026 · OCR 未核验，纯净度不代表录取或调剂概率':rank?'河南 2026 · 含 OCR 插值，位次请以正式原表为准':'郑州大学 45 条个人投稿，部分金额按年折算，非行业平均薪资。'}</header>
{purity?<Suspense fallback="正在读取专业组…"><Purity/></Suspense>:rank?<Rank initialScore={score>=300&&score<=750?score:550} initialCategory={p.get('cat')==='历史类'?'历史类':'物理类'}/>:<Game/>}
</>)

