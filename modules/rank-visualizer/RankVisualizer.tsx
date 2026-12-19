import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  CATEGORIES,
  PROVINCES,
  YEARS,
  getRankData,
  getTotalCandidates,
  queryRank,
} from './data';
import type { SubjectCategory } from './data';

/* ============ 内联样式：无需改 tailwind.config / 额外 css ============ */
const STYLE = `
.rv-wrap{--teal:#14b8a6;--cyan:#22d3ee;--coral:#fb7185;--amber:#fbbf24;--ink:#eaf6f5;--muted:#8fa8b8;
  font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;color:var(--ink);position:relative;overflow:hidden;border-radius:24px}
.rv-wrap *{box-sizing:border-box}
.rv-bg{position:absolute;inset:0;z-index:0;overflow:hidden;
  background:radial-gradient(1000px 500px at 85% -10%,rgba(20,184,166,.28),transparent 60%),
             radial-gradient(800px 400px at -10% 50%,rgba(34,211,238,.16),transparent 60%),
             linear-gradient(160deg,#071a1f,#0b2430 55%,#0a1c2e)}
.rv-orb{position:absolute;border-radius:50%;filter:blur(64px);opacity:.45;animation:rvFloat 20s ease-in-out infinite}
.rv-orb.a{width:320px;height:320px;background:#14b8a6;top:-90px;right:6%}
.rv-orb.b{width:260px;height:260px;background:#22d3ee;bottom:-70px;left:4%;animation-delay:-7s}
@keyframes rvFloat{0%,100%{transform:translate(0,0) scale(1)}33%{transform:translate(30px,-24px) scale(1.1)}66%{transform:translate(-24px,20px) scale(.93)}}
.rv-in{position:relative;z-index:1;animation:rvUp .5s ease both}
@keyframes rvUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.rv-card{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:20px;backdrop-filter:blur(14px);box-shadow:0 16px 50px rgba(0,0,0,.3)}
.rv-tab{cursor:pointer;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);border-radius:11px;padding:8px 15px;font-size:13px;font-weight:700;transition:.2s;color:var(--muted)}
.rv-tab:hover{transform:translateY(-2px);border-color:var(--teal)}
.rv-tab.sel{color:#04201f;background:linear-gradient(120deg,#2dd4bf,#22d3ee);border-color:transparent;box-shadow:0 6px 20px rgba(45,212,191,.35)}
.rv-btn{border:0;cursor:pointer;font-family:inherit;font-weight:800;color:#fff;border-radius:12px;transition:transform .18s,box-shadow .18s}
.rv-btn:hover{transform:translateY(-2px)} .rv-btn:active{transform:scale(.97)}
.rv-primary{font-size:15px;padding:12px 26px;background:linear-gradient(120deg,#0d9488,#14b8a6);box-shadow:0 10px 28px rgba(20,184,166,.4);color:#fff}
.rv-num{font-variant-numeric:tabular-nums;font-weight:900;line-height:1}
.rv-big{font-size:clamp(46px,10vw,72px);background:linear-gradient(120deg,#2dd4bf,#22d3ee);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 6px 24px rgba(45,212,191,.3))}
.rv-svg{display:block;width:100%;height:auto;touch-action:none;cursor:grab;user-select:none}
.rv-svg.dragging{cursor:grabbing}
.rv-cursor-dot{animation:rvPulse 1.6s ease-in-out infinite}
@keyframes rvPulse{0%,100%{r:9}50%{r:12}}
.rv-input{width:100%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:12px;color:#fff;font-size:22px;font-weight:800;font-family:inherit;text-align:center;padding:10px;outline:none;transition:.2s}
.rv-input:focus{border-color:var(--teal);box-shadow:0 0 0 3px rgba(20,184,166,.2)}
.rv-chip{font-size:11px;background:rgba(20,184,166,.14);border:1px solid rgba(20,184,166,.35);padding:5px 11px;border-radius:999px;color:#5eead4}
.rv-fade{animation:rvFade .6s ease both}
@keyframes rvFade{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.rv-wrap *{animation-duration:.01ms!important;transition-duration:.01ms!important}}
`;

const VIEW_W = 700;
const VIEW_H = 300;
const PAD_L = 46;
const PAD_R = 20;
const PAD_T = 22;
const PAD_B = 36;
const MIN_SCORE = 300;
const MAX_SCORE = 750;

interface CurvePoint {
  score: number;
  count: number;
}

interface Props {
  /** 紧凑模式：作为卡片嵌入现有页面 */
  compact?: boolean;
  /** 初始分数 */
  initialScore?: number;
  /** 初始科类 */
  initialCategory?: SubjectCategory;
}

function useAnimatedNumber(target: number, duration = 600) {
  const [v, setV] = useState(target);
  const ref = useRef(target);
  useEffect(() => {
    const from = ref.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      const cur = from + (target - from) * e;
      ref.current = cur;
      setV(cur);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}

export default function RankVisualizer({
  compact = false,
  initialScore = 550,
  initialCategory = '物理类',
}: Props) {
  const [province] = useState('河南省');
  const [year] = useState('2026');
  const [category, setCategory] = useState<SubjectCategory>(initialCategory);
  const [score, setScore] = useState<number>(initialScore);
  const [inputText, setInputText] = useState<string>(String(initialScore));
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const gradId = useId().replace(/:/g, '');

  const total = getTotalCandidates(category);
  const rank = queryRank(category, score) ?? 0;
  const animatedRank = useAnimatedNumber(rank);
  const pct = total > 0 ? ((total - rank) / total) * 100 : 0;
  const animatedPct = useAnimatedNumber(pct);
  const scoreCount = useMemo(() => {
    const r1 = queryRank(category, score);
    const r2 = queryRank(category, score + 1);
    return r1 != null && r2 != null ? Math.max(0, r1 - r2) : 0;
  }, [category, score]);

  // 分布曲线数据：每个分数的人数 = rank(s) - rank(s+1)
  const { points, maxCount } = useMemo(() => {
    const data = getRankData(category);
    const map = new Map(data.map((d) => [d.score, d.rank]));
    const pts: CurvePoint[] = data
      .map((d) => ({
        score: d.score,
        count: Math.max(0, (map.get(d.score) ?? 0) - (map.get(d.score + 1) ?? 0)),
      }))
      .sort((a, b) => a.score - b.score);
    return { points: pts, maxCount: Math.max(...pts.map((p) => p.count), 1) };
  }, [category]);

  const xOf = useCallback((s: number) => PAD_L + ((s - MIN_SCORE) / (MAX_SCORE - MIN_SCORE)) * (VIEW_W - PAD_L - PAD_R), []);
  const yOf = useCallback((c: number) => VIEW_H - PAD_B - (c / maxCount) * (VIEW_H - PAD_T - PAD_B), [maxCount]);

  const { linePath, areaPath } = useMemo(() => {
    const line = points.map((p, i) => `${i ? 'L' : 'M'}${xOf(p.score).toFixed(1)},${yOf(p.count).toFixed(1)}`).join(' ');
    const area = `${line} L${xOf(MAX_SCORE).toFixed(1)},${VIEW_H - PAD_B} L${xOf(MIN_SCORE).toFixed(1)},${VIEW_H - PAD_B} Z`;
    return { linePath: line, areaPath: area };
  }, [points, xOf, yOf]);

  const countAtScore = useCallback(
    (s: number) => points.find((p) => p.score === s)?.count ?? 0,
    [points],
  );

  const setFromClientX = useCallback(
    (clientX: number) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const vbX = ((clientX - rect.left) / rect.width) * VIEW_W;
      const s = Math.round(MIN_SCORE + ((vbX - PAD_L) / (VIEW_W - PAD_L - PAD_R)) * (MAX_SCORE - MIN_SCORE));
      const clamped = Math.max(MIN_SCORE, Math.min(MAX_SCORE, s));
      setScore(clamped);
      setInputText(String(clamped));
    },
    [],
  );

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    setDragging(true);
    (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
    setFromClientX(e.clientX);
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    setFromClientX(e.clientX);
  };
  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    setDragging(false);
    try { (e.currentTarget as SVGSVGElement).releasePointerCapture(e.pointerId); } catch { /* noop */ }
  };

  const commitInput = () => {
    const n = Number(inputText);
    if (!Number.isFinite(n)) { setInputText(String(score)); return; }
    const clamped = Math.max(MIN_SCORE, Math.min(MAX_SCORE, Math.round(n)));
    setScore(clamped);
    setInputText(String(clamped));
  };

  const randomize = () => {
    const s = Math.floor(Math.random() * (620 - 380 + 1)) + 380;
    setScore(s);
    setInputText(String(s));
  };

  const cx = xOf(score);
  const cy = yOf(countAtScore(score));
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ y: yOf(maxCount * f), label: Math.round(maxCount * f) }));

  return (
    <div className={`rv-wrap ${compact ? '' : 'min-h-screen'}`}>
      <style>{STYLE}</style>
      <div className="rv-bg"><div className="rv-orb a" /><div className="rv-orb b" /></div>

      <div className={`rv-in ${compact ? 'p-4' : 'mx-auto max-w-3xl px-4 pb-12 pt-6'}`}>
        {/* 标题 + 选择栏 */}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="mb-1 inline-flex items-center gap-2 text-[11px] font-bold text-teal-300">
              <span className="rv-chip">📊 知愿AI · 志愿决策</span>
            </div>
            <h2 className="text-xl font-black tracking-tight sm:text-2xl">一分一段 · 位次可视化</h2>
            <p className="mt-1 text-xs text-slate-400">输入分数看位次，拖动曲线上的光标自由探索</p>
          </div>
        </div>

        <div className="rv-card mb-4 flex flex-wrap items-center gap-2 p-3">
          <span className="text-[11px] text-slate-400">省份</span>
          {PROVINCES.map((p) => (
            <span key={p} className="rv-tab sel" style={{ cursor: 'default' }}>{p}</span>
          ))}
          <span className="mx-1 h-4 w-px bg-white/10" />
          <span className="text-[11px] text-slate-400">年份</span>
          {YEARS.map((y) => (
            <span key={y} className="rv-tab sel" style={{ cursor: 'default' }}>{y}</span>
          ))}
          <span className="mx-1 h-4 w-px bg-white/10" />
          <span className="text-[11px] text-slate-400">科类</span>
          {CATEGORIES.map((c) => (
            <button key={c} className={`rv-tab ${category === c ? 'sel' : ''}`} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>

        {/* 分数输入 + 位次结果 */}
        <div className="rv-card mb-4 grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs text-slate-400">我的高考分数</label>
            <div className="flex items-center gap-2">
              <input
                className="rv-input"
                type="number"
                min={MIN_SCORE}
                max={MAX_SCORE}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onBlur={commitInput}
                onKeyDown={(e) => { if (e.key === 'Enter') commitInput(); }}
              />
              <button className="rv-btn rv-primary whitespace-nowrap" onClick={commitInput}>查询</button>
            </div>
            <button onClick={randomize} className="mt-2 text-[11px] text-teal-300 underline-offset-2 hover:underline">🎲 随机抽一个分数</button>
            <p className="mt-2 text-[10px] text-slate-500">支持 {MIN_SCORE}–{MAX_SCORE} 分</p>
          </div>
          <div className="rv-fade flex flex-col justify-center rounded-2xl border border-teal-400/20 bg-teal-400/5 px-4 py-3" key={`${category}-${score}`}>
            <div className="text-xs text-slate-400">全省位次约</div>
            <div className="rv-num rv-big">{Math.round(animatedRank).toLocaleString()}<span className="ml-1 text-base text-slate-400">名</span></div>
            <div className="mt-1 flex flex-wrap gap-2 text-[11px]">
              <span className="rv-chip">超越 {animatedPct.toFixed(2)}% 考生</span>
              <span className="rv-chip">同分约 {scoreCount} 人</span>
              <span className="rv-chip">考生总数 {total.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* 分布曲线 */}
        <div className="rv-card p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-sm font-bold">分数分布曲线</div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: 'var(--coral)' }} />
              拖动光标查看位次
            </div>
          </div>
          <svg
            ref={svgRef}
            className={`rv-svg ${dragging ? 'dragging' : ''}`}
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <defs>
              <linearGradient id={`area-${gradId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.03" />
              </linearGradient>
              <linearGradient id={`line-${gradId}`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#2dd4bf" />
              </linearGradient>
            </defs>

            {/* 网格与Y轴刻度 */}
            {yTicks.map((t, i) => (
              <g key={i}>
                <line x1={PAD_L} y1={t.y} x2={VIEW_W - PAD_R} y2={t.y} stroke="rgba(255,255,255,.08)" strokeWidth="1" />
                <text x={PAD_L - 8} y={t.y + 4} textAnchor="end" fontSize="10" fill="#7f98a8">{t.label}</text>
              </g>
            ))}
            {/* X轴刻度 */}
            {[300, 400, 500, 600, 700].map((s) => (
              <text key={s} x={xOf(s)} y={VIEW_H - 12} textAnchor="middle" fontSize="11" fill="#7f98a8">{s}</text>
            ))}

            {/* 面积 + 曲线 */}
            <path d={areaPath} fill={`url(#area-${gradId})`} />
            <path d={linePath} fill="none" stroke={`url(#line-${gradId})`} strokeWidth="2.5" strokeLinejoin="round" />

            {/* 用户游标 */}
            <line x1={cx} y1={PAD_T} x2={cx} y2={VIEW_H - PAD_B} stroke="var(--coral)" strokeWidth="1.5" strokeDasharray="5 4" opacity="0.85" />
            <circle className="rv-cursor-dot" cx={cx} cy={cy} r="9" fill="var(--coral)" stroke="#fff" strokeWidth="2.5" />
            {/* 游标气泡 */}
            <g transform={`translate(${Math.max(PAD_L + 30, Math.min(VIEW_W - PAD_R - 30, cx))}, ${Math.max(PAD_T + 14, cy - 26)})`}>
              <rect x="-52" y="-30" width="104" height="26" rx="8" fill="rgba(251,113,133,.95)" />
              <text x="0" y="-12" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">{score}分 · {Math.round(rank).toLocaleString()}名</text>
            </g>
          </svg>
          <p className="mt-2 text-center text-[10px] text-slate-500">
            曲线为该科类各分数段人数分布（近似正态），数据来自 2026 河南一分一段表，仅供参照
          </p>
        </div>
      </div>
    </div>
  );
}
