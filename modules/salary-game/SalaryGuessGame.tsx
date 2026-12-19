import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, CATEGORY_COUNTS, CATEGORY_DB, SALARY_DATA, SLOT_PRESETS } from './data';
import { useSalaryGameStore } from './store';
import type { CategoryKey, SalaryRecord } from './types';

/** 动画样式：内联注入，无需改动 tailwind.config 或额外 css 文件 */
const STYLE = `
.sg-wrap{--brand:#6d5efc;--brand2:#9d6bff;--cyan:#22d3ee;--gold:#ffc63d;--pink:#ff5c8a;--green:#22e39a;--red:#ff5b6e;
  font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;color:#f4f6ff;position:relative;overflow:hidden;border-radius:24px}
.sg-wrap *{box-sizing:border-box}
.sg-bg{position:absolute;inset:0;z-index:0;overflow:hidden;background:radial-gradient(1200px 500px at 80% -10%,rgba(109,94,252,.35),transparent 60%),radial-gradient(800px 400px at -10% 40%,rgba(34,211,238,.18),transparent 60%),linear-gradient(160deg,#0a0e27,#111a3a 55%,#1a1040)}
.sg-orb{position:absolute;border-radius:50%;filter:blur(64px);opacity:.5;animation:sgFloat 18s ease-in-out infinite}
.sg-orb.a{width:340px;height:340px;background:#6d5efc;top:-80px;left:8%}
.sg-orb.b{width:280px;height:280px;background:#22d3ee;bottom:-60px;right:8%;animation-delay:-6s}
.sg-orb.c{width:220px;height:220px;background:#ff5c8a;top:40%;left:60%;animation-delay:-11s;opacity:.28}
@keyframes sgFloat{0%,100%{transform:translate(0,0) scale(1)}33%{transform:translate(40px,-30px) scale(1.12)}66%{transform:translate(-30px,25px) scale(.92)}}
.sg-in{position:relative;z-index:1;animation:sgFadeUp .5s ease both}
@keyframes sgFadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:none}}
.sg-card{background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.10);border-radius:22px;backdrop-filter:blur(14px);box-shadow:0 18px 60px rgba(0,0,0,.35)}
.sg-btn{border:0;cursor:pointer;font-family:inherit;font-weight:800;color:#fff;border-radius:14px;transition:transform .18s cubic-bezier(.2,.8,.2,1),box-shadow .18s;position:relative;overflow:hidden}
.sg-btn:hover{transform:translateY(-3px)} .sg-btn:active{transform:translateY(0) scale(.97)}
.sg-primary{font-size:17px;padding:15px 34px;background:linear-gradient(120deg,var(--brand),var(--brand2));box-shadow:0 12px 34px rgba(109,94,252,.5)}
.sg-primary::after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent);transform:skewX(-20deg);animation:sgShine 3.2s ease-in-out infinite}
@keyframes sgShine{0%,60%{left:-60%}100%{left:140%}}
.sg-mark{animation:sgPulse 3s ease-in-out infinite}
@keyframes sgPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
.sg-hero{font-size:clamp(38px,8vw,68px);line-height:1.08;font-weight:900;letter-spacing:-2px;background:linear-gradient(120deg,#fff 10%,var(--gold) 45%,var(--pink) 75%,var(--brand2));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 8px 30px rgba(255,198,61,.25));animation:sgHeroIn .8s cubic-bezier(.2,.9,.2,1) both}
@keyframes sgHeroIn{from{opacity:0;transform:scale(.85) translateY(20px)}to{opacity:1;transform:none}}
.sg-emoji{position:absolute;font-size:34px;animation:sgBob 4s ease-in-out infinite}
@keyframes sgBob{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-18px) rotate(8deg)}}
.sg-cat{cursor:pointer;border:1px solid rgba(255,255,255,.10);background:rgba(255,255,255,.04);border-radius:16px;padding:14px 4px;text-align:center;transition:.2s;position:relative;user-select:none}
.sg-cat:hover{transform:translateY(-4px);border-color:rgba(109,94,252,.6)}
.sg-cat.sel{background:linear-gradient(135deg,rgba(109,94,252,.35),rgba(157,107,255,.25));border-color:var(--brand2);box-shadow:0 8px 26px rgba(109,94,252,.35)}
.sg-cat.sel::after{content:"✓";position:absolute;top:6px;right:8px;color:var(--gold);font-size:13px;font-weight:900}
.sg-cat.empty{opacity:.45}
.sg-tpl{cursor:pointer;border:1px solid rgba(255,255,255,.10);background:rgba(255,255,255,.05);border-radius:12px;padding:9px 14px;font-size:12px;transition:.2s}
.sg-tpl:hover{border-color:var(--cyan)} .sg-tpl.sel{border-color:var(--cyan);background:rgba(34,211,238,.14);color:var(--cyan);font-weight:700}
.sg-slot input{width:100%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);border-radius:12px;color:#fff;font-size:19px;font-weight:800;font-family:inherit;text-align:center;padding:12px 6px;outline:none;transition:.2s}
.sg-slot input:focus{border-color:var(--brand2);box-shadow:0 0 0 3px rgba(109,94,252,.2)}
.sg-progress{height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden}
.sg-progress i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,var(--cyan),var(--brand2),var(--pink));transition:width .5s cubic-bezier(.2,.8,.2,1)}
.sg-opt{position:relative;cursor:pointer;border:1px solid rgba(255,255,255,.10);border-radius:18px;padding:22px 18px;background:linear-gradient(135deg,rgba(255,255,255,.06),rgba(255,255,255,.02));overflow:hidden;transition:transform .2s cubic-bezier(.2,.8,.2,1),border-color .2s,box-shadow .2s;animation:sgOptIn .5s ease both}
.sg-opt:nth-child(1){animation-delay:.05s}.sg-opt:nth-child(2){animation-delay:.12s}.sg-opt:nth-child(3){animation-delay:.19s}.sg-opt:nth-child(4){animation-delay:.26s}
@keyframes sgOptIn{from{opacity:0;transform:translateY(24px) scale(.94)}to{opacity:1;transform:none}}
.sg-opt:hover{transform:translateY(-6px) scale(1.02);border-color:var(--brand2);box-shadow:0 14px 40px rgba(109,94,252,.3)}
.sg-opt.picked{border-color:var(--brand2);box-shadow:0 0 0 3px rgba(109,94,252,.35),0 14px 40px rgba(109,94,252,.35)}
.sg-mask{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(6,8,22,.72);backdrop-filter:blur(8px);animation:sgFadeIn .3s ease both}
@keyframes sgFadeIn{from{opacity:0}to{opacity:1}}
.sg-reveal{width:min(560px,100%);max-height:90%;overflow-y:auto;padding:30px 26px;text-align:center;background:linear-gradient(160deg,rgba(30,26,70,.98),rgba(16,20,48,.98));border:1px solid rgba(255,255,255,.14);border-radius:26px;box-shadow:0 30px 90px rgba(0,0,0,.6);animation:sgPop .45s cubic-bezier(.2,1.3,.3,1) both}
@keyframes sgPop{from{opacity:0;transform:scale(.8) translateY(30px)}to{opacity:1;transform:none}}
.sg-big{font-size:clamp(52px,13vw,86px);font-weight:900;line-height:1.05;margin:6px 0 2px;background:linear-gradient(120deg,var(--gold),var(--pink));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 6px 26px rgba(255,198,61,.35))}
.sg-big small{font-size:.34em;-webkit-text-fill-color:#9aa6cf}
.sg-quote{text-align:left;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.10);border-left:3px solid var(--gold);border-radius:14px;padding:16px 18px}
.sg-cursor{display:inline-block;width:2px;height:1em;background:var(--gold);vertical-align:-2px;animation:sgBlink .8s steps(1) infinite}
@keyframes sgBlink{50%{opacity:0}}
.sg-pill{font-size:11px;background:rgba(109,94,252,.16);border:1px solid rgba(109,94,252,.35);padding:5px 11px;border-radius:999px}
.sg-trophy{font-size:74px;animation:sgBob 3s ease-in-out infinite;filter:drop-shadow(0 10px 30px rgba(255,198,61,.4))}
.sg-fly{position:absolute;z-index:30;font-weight:900;font-size:26px;color:var(--gold);pointer-events:none;animation:sgFly 1s ease-out forwards;text-shadow:0 4px 16px rgba(0,0,0,.5)}
@keyframes sgFly{0%{opacity:0;transform:translateY(0) scale(.6)}20%{opacity:1;transform:translateY(-14px) scale(1.2)}100%{opacity:0;transform:translateY(-90px) scale(1)}}
@media(prefers-reduced-motion:reduce){.sg-wrap *{animation-duration:.01ms!important;transition-duration:.01ms!important}}
`;

const shuffle = <T,>(a: T[]): T[] => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

interface Props {
  /** 紧凑模式：作为卡片嵌入现有页面（去掉大面积留白） */
  compact?: boolean;
  /** 每局题数，默认 10 */
  questionCount?: number;
  /** 一局结束回调，回传成绩供宿主页面记录/展示 */
  onFinish?: (result: import('./types').GameResult) => void;
}

export default function SalaryGuessGame({ compact = false, questionCount = 10, onFinish }: Props) {
  const s = useSalaryGameStore();
  const [revealRecord, setRevealRecord] = useState<SalaryRecord | null>(null);
  const [picked, setPicked] = useState<number>(0);
  const [hit, setHit] = useState(false);
  const [near, setNear] = useState(false);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [showReveal, setShowReveal] = useState(false);
  const [displaySalary, setDisplaySalary] = useState(0);
  const [typed, setTyped] = useState('');
  const [pickedKey, setPickedKey] = useState(-1);
  const [options, setOptions] = useState<{ v: number; i: number }[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const partsRef = useRef<any[]>([]);

  const current = useMemo(() => SALARY_DATA.find((d) => d.id === s.queue[s.qIndex]) ?? null, [s.queue, s.qIndex]);
  const normalizeSlots = () => {
    const uniq = Array.from(new Set(s.slots.map((v) => Math.max(1, Math.round(v))))).sort((a, b) => a - b);
    while (uniq.length < 4) uniq.push(uniq[uniq.length - 1] + 5);
    return uniq.slice(0, 4);
  };

  const startGame = () => {
    const slots = normalizeSlots();
    useSalaryGameStore.setState({ slots });
    const pool = SALARY_DATA.filter((d) => d.cat === s.selectedCat);
    if (!pool.length) return;
    s.start(shuffle(pool.map((d) => d.id)).slice(0, Math.min(questionCount, pool.length)));
  };

  // 每次进入新题时固定选项顺序（避免重渲染打乱导致点错）
  useEffect(() => {
    if (s.phase === 'playing' && current) {
      setOptions(shuffle(s.slots.map((v, i) => ({ v, i }))));
      setPickedKey(-1);
      setRevealRecord(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.qIndex, s.phase, current?.id]);

  const answer = (value: number, key: number) => {
    if (!current || revealRecord) return;
    setPicked(value);
    setPickedKey(key);
    const slots = s.slots;
    let ci = 0;
    let bestDist = Math.abs(slots[0] - current.salary);
    slots.forEach((v, i) => {
      const d = Math.abs(v - current.salary);
      if (d < bestDist) {
        bestDist = d;
        ci = i;
      }
    });
    const isHit = value === slots[ci];
    const diff = Math.abs(value - current.salary);
    const isNear = diff <= Math.max(3, current.salary * 0.15);
    const points = 100 + (isHit ? s.combo + 1 : 0) * 20;
    setHit(isHit);
    setNear(isNear);
    setCorrectIndex(ci);
    setRevealRecord(current);
    s.recordAnswer(points, isHit);
    if (isHit) celebrate();
    setTimeout(() => setShowReveal(true), 380);
  };

  const next = () => {
    setShowReveal(false);
    setRevealRecord(null);
    setTyped('');
    if (s.qIndex < s.queue.length - 1) {
      s.advance();
    } else {
      const result = {
        score: s.score,
        accuracy: s.answered ? s.hits / s.answered : 0,
        maxCombo: s.maxCombo,
        hits: s.hits,
        answered: s.answered,
        category: s.selectedCat,
      };
      useSalaryGameStore.setState({ lastFinish: result, phase: 'result' });
      onFinish?.(result);
    }
  };

  // 数字滚动
  useEffect(() => {
    if (!showReveal || !revealRecord) return;
    const target = revealRecord.salary;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      const e = 1 - Math.pow(1 - p, 3);
      setDisplaySalary(Number((target * e).toFixed(target % 1 ? 1 : 0)));
      if (p < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [showReveal, revealRecord]);

  // 打字机
  useEffect(() => {
    if (!showReveal || !revealRecord) return;
    const text = revealRecord.message || '（这位学长/学姐没有留下寄语，但愿你从数据里读到属于自己的答案。）';
    setTyped('');
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setTyped(text.slice(0, i));
      if (i >= text.length) clearInterval(timer);
    }, 28);
    return () => clearInterval(timer);
  }, [showReveal, revealRecord]);

  // 彩带画布
  const celebrate = () => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    cv.width = cv.clientWidth;
    cv.height = cv.clientHeight;
    const colors = ['#ffc63d', '#ff5c8a', '#22d3ee', '#6d5efc', '#22e39a', '#ffffff'];
    partsRef.current = Array.from({ length: 140 }, () => ({
      x: cv.width / 2 + (Math.random() - 0.5) * 200,
      y: cv.height / 2,
      vx: (Math.random() - 0.5) * 14,
      vy: Math.random() * -12 - 4,
      w: Math.random() * 8 + 4,
      h: Math.random() * 5 + 3,
      c: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 0.3,
      life: 1,
    }));
    const loop = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      partsRef.current = partsRef.current.filter((p) => p.life > 0);
      partsRef.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.35;
        p.rot += p.vr;
        p.life -= 0.007;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (partsRef.current.length) rafRef.current = requestAnimationFrame(loop);
      else ctx.clearRect(0, 0, cv.width, cv.height);
    };
    loop();
  };

  const isEmpty = CATEGORY_COUNTS[s.selectedCat] === 0;
  const result = useSalaryGameStore((st) => st.lastFinish);

  return (
    <div className={`sg-wrap ${compact ? '' : 'min-h-screen'}`} style={{ padding: compact ? 0 : undefined }}>
      <style>{STYLE}</style>
      <div className="sg-bg"><div className="sg-orb a" /><div className="sg-orb b" /><div className="sg-orb c" /></div>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-30" style={{ width: '100%', height: '100%' }} />

      <div className={`sg-in ${compact ? 'p-4' : 'mx-auto max-w-3xl px-4 pb-14 pt-5'}`}>
        {/* 顶栏 */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 font-extrabold tracking-wide">
            <div className="sg-mark grid h-9 w-9 place-items-center rounded-xl text-lg" style={{ background: 'linear-gradient(135deg,#6d5efc,#9d6bff)', boxShadow: '0 6px 22px rgba(109,94,252,.55)' }}>🎯</div>
            <div><b className="text-lg">知愿AI</b><small className="block text-[10px] tracking-[2px] text-slate-400">SALARY GUESS</small></div>
          </div>
          <div className="flex gap-2">
            <div className="min-w-[64px] rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-center backdrop-blur">
              <span className="block text-[10px] text-slate-400">得分</span><b className="text-base tabular-nums text-amber-300">{s.score}</b>
            </div>
            <div className="min-w-[64px] rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-center backdrop-blur">
              <span className="block text-[10px] text-slate-400">连击</span><b className="text-base tabular-nums text-pink-400">{s.combo}</b>
            </div>
          </div>
        </div>

        {/* 开场 */}
        {s.phase === 'intro' && (
          <div className="sg-card relative overflow-hidden px-6 py-12 text-center">
            <span className="sg-emoji" style={{ top: '14%', left: '7%' }}>💰</span>
            <span className="sg-emoji" style={{ top: '22%', right: '9%', animationDelay: '-2.5s', fontSize: 28 }}>📊</span>
            <span className="sg-emoji" style={{ bottom: '18%', left: '13%', animationDelay: '-3.4s', fontSize: 26 }}>🎓</span>
            <span className="sg-emoji" style={{ bottom: '24%', right: '13%', animationDelay: '-.6s' }}>🚀</span>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-400/10 px-3.5 py-1.5 text-xs text-cyan-300">🔥 郑州大学毕业生薪资大调查 · 真实投稿</div>
            <h1 className="sg-hero">猜薪资<span className="mt-3 block text-[.32em] tracking-[8px] text-slate-400">GUESS THE SALARY</span></h1>
            <p className="mx-auto my-5 max-w-lg text-sm leading-relaxed text-slate-300">学长学姐的真实薪资到底有多少？选一个学科门类，设定四个薪资档位，猜猜他们的真实年薪——答对有惊喜，还有掏心窝子的话等着你。</p>
            <button className="sg-btn sg-primary" onClick={() => s.setPhase('setup')}>开始挑战 →</button>
            <div className="mt-5 flex flex-wrap justify-center gap-5 text-xs text-slate-400">
              <span><b className="text-white">{SALARY_DATA.length}</b> 份真实样本</span>
              <span><b className="text-white">7</b> 大学科门类</span>
              <span>数据来自 <b className="text-white">薪飞扬 / 郑大小黑板</b></span>
            </div>
          </div>
        )}

        {/* 设置 */}
        {s.phase === 'setup' && (
          <div className="sg-card p-6">
            <h2 className="text-xl font-extrabold">设置你的挑战 🎛️</h2>
            <p className="mb-5 mt-1 text-xs text-slate-400">先挑学科，再定四个薪资档位——每个档位代表一个薪资水平</p>

            <div className="mb-3 flex items-center gap-2 text-sm font-extrabold"><i className="grid h-6 w-6 place-items-center rounded-lg text-xs not-italic text-white" style={{ background: 'linear-gradient(135deg,#6d5efc,#9d6bff)' }}>1</i> 选择学科门类</div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {CATEGORIES.map((c) => {
                const n = CATEGORY_COUNTS[c.key];
                return (
                  <div key={c.key} onClick={() => s.setCat(c.key as CategoryKey)}
                    className={`sg-cat ${s.selectedCat === c.key ? 'sel' : ''} ${n === 0 ? 'empty' : ''}`}>
                    <span className="mb-1.5 block text-2xl">{c.icon}</span>
                    <span className="text-[13px] font-bold">{c.label}</span>
                    <div className="mt-0.5 text-[10px] text-slate-400">{n ? `${n} 份样本` : '暂无样本'}</div>
                  </div>
                );
              })}
            </div>

            <div className="mb-3 mt-6 flex items-center gap-2 text-sm font-extrabold"><i className="grid h-6 w-6 place-items-center rounded-lg text-xs not-italic text-white" style={{ background: 'linear-gradient(135deg,#6d5efc,#9d6bff)' }}>2</i> 设定四个薪资档位（万元/年）</div>
            <div className="mb-3 flex flex-wrap gap-2">
              {SLOT_PRESETS.map((t, i) => (
                <div key={t.name} onClick={() => s.setPreset(i, t.values)} className={`sg-tpl ${s.presetIndex === i ? 'sel' : ''}`}>
                  <b className="mb-0.5 block text-[13px] text-white">{t.name}</b>{t.values.join(' / ')} 万
                </div>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {s.slots.map((v, i) => (
                <div key={i} className="sg-slot relative">
                  <div className="mb-1 text-center text-[10px] text-slate-400">档位 {i + 1}</div>
                  <input type="number" min={1} value={v} onChange={(e) => {
                    const next = [...s.slots];
                    next[i] = Math.max(1, Number(e.target.value) || 1);
                    s.setSlots(next);
                  }} />
                  <span className="absolute bottom-3 right-2.5 text-[11px] text-slate-400">万</span>
                </div>
              ))}
            </div>

            {isEmpty && <p className="mt-4 rounded-xl border border-pink-400/30 bg-pink-400/10 px-3 py-2 text-xs text-pink-300">该门类暂无薪资样本，请选择一个有数据的门类开始挑战。</p>}

            <div className="mt-7 text-center">
              <button className="sg-btn sg-primary" disabled={isEmpty} onClick={startGame} style={{ opacity: isEmpty ? 0.5 : 1 }}>开始 PK ⚔️</button>
              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">玩法：每题给出一位学长/学姐的信息（隐藏薪资），从你的四个档位里选出你认为最接近真实年薪的那个。越接近，得分越高。</p>
            </div>
          </div>
        )}

        {/* 游戏 */}
        {s.phase === 'playing' && current && (
          <>
            <div className="mb-4 flex items-center gap-3">
              <button className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-400" onClick={() => s.setPhase('setup')}>← 返回</button>
              <div className="sg-progress flex-1"><i style={{ width: `${(s.qIndex / s.queue.length) * 100}%` }} /></div>
              <div className="whitespace-nowrap text-xs text-slate-400">{s.qIndex + 1} / {s.queue.length}</div>
            </div>
            <div className="sg-card relative overflow-hidden px-6 py-6 text-center">
              <div className="absolute left-4 top-4 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-extrabold text-amber-300">{CATEGORIES.find((c) => c.key === current.cat)?.full}</div>
              <div className="text-xs text-slate-400">这位学长 / 学姐的真实年薪是？</div>
              <h3 className="mt-4 text-2xl font-black sm:text-3xl">{current.major}</h3>
              <div className="mt-1 text-sm font-bold text-cyan-300">{current.job}</div>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {[current.degree, current.tag, current.city, current.company].filter(Boolean).map((t, i) => (
                  <span key={i} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-400">{t}</span>
                ))}
              </div>
              <div className="mt-5 text-xs text-slate-400">从下方 <b className="text-amber-300">四个档位</b> 中选出你认为最接近的答案 👇</div>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {options.map((o, k) => (
                <div key={`${s.qIndex}-${o.i}`} onClick={() => answer(o.v, k)} className={`sg-opt ${pickedKey === k ? 'picked' : ''}`}>
                  <div className="absolute right-4 top-3.5 text-xs font-black text-white/25">{'ABCD'[k]}</div>
                  <div className="text-[11px] tracking-wide text-slate-400">档位 {o.i + 1}</div>
                  <div className="mt-1 text-3xl font-black tabular-nums sm:text-4xl">{o.v}<small className="ml-1 text-sm font-bold text-slate-400">万/年</small></div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* 结算 */}
        {s.phase === 'result' && result && (
          <div className="sg-card px-6 py-11 text-center">
            <div className="sg-trophy">{result.accuracy >= 0.8 ? '🏆' : result.accuracy >= 0.5 ? '🥈' : '🎖️'}</div>
            <h2 className="mt-3 text-3xl font-black">挑战完成！</h2>
            <div className="mb-7 mt-1.5 text-sm font-extrabold text-amber-300">
              {result.accuracy >= 0.8 ? '🌟 薪资预言家！' : result.accuracy >= 0.5 ? '🎯 眼光独到！' : result.accuracy >= 0.3 ? '🔥 有潜力，再来一把！' : '💪 多看数据，下次更准！'}
            </div>
            <div className="mb-7 grid grid-cols-3 gap-3">
              {[
                { v: result.score, l: '总分', c: 'text-amber-300' },
                { v: `${Math.round(result.accuracy * 100)}%`, l: '接近率', c: 'text-cyan-300' },
                { v: result.maxCombo, l: '最高连击', c: 'text-pink-400' },
              ].map((x) => (
                <div key={x.l} className="rounded-2xl border border-white/10 bg-white/5 px-2 py-4">
                  <b className={`block text-2xl tabular-nums sm:text-3xl ${x.c}`}>{x.v}</b><span className="text-[11px] text-slate-400">{x.l}</span>
                </div>
              ))}
            </div>
            <button className="sg-btn sg-primary" onClick={() => { s.reset(); s.setPhase('setup'); }}>再来一局 🔁</button>
          </div>
        )}
      </div>

      {/* 揭晓层 */}
      {showReveal && revealRecord && (
        <div className="sg-mask">
          <div className="sg-reveal">
            <div className={`inline-block rounded-full px-4 py-1.5 text-xs font-extrabold ${hit ? 'border border-emerald-400/40 bg-emerald-400/10 text-emerald-300' : near ? 'border border-cyan-400/40 bg-cyan-400/10 text-cyan-300' : 'border border-rose-400/40 bg-rose-400/10 text-rose-400'}`}>
              {hit ? '🎯 命中档位！' : near ? '👍 非常接近' : '💥 差一点点'}
            </div>
            <div className="mt-4 text-xs tracking-wide text-slate-400">真实年薪约为</div>
            <div className="sg-big">{displaySalary}<small> 万</small></div>
            <div className="text-sm font-bold text-cyan-300">原文：{revealRecord.salaryText}</div>
            <div className="mt-1 text-xs leading-relaxed text-slate-400">{revealRecord.desc || '（投稿人未补充薪资描述）'}</div>
            <div className="my-5 h-px bg-white/10" />
            <div className="sg-quote">
              <div className="mb-2 text-[11px] font-extrabold tracking-wide text-amber-300">💬 投稿人想对学弟学妹说</div>
              <div className="min-h-[24px] text-sm leading-relaxed">{typed}<span className="sg-cursor" /></div>
            </div>
            <div className="mt-4 text-left">
              <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-cyan-300">🗂️ 行业与院校专业数据库</div>
              <div className="mb-2 flex gap-2.5 text-xs"><span className="min-w-[66px] text-slate-400">所在行业</span><span className="text-white">{revealRecord.industry}</span></div>
              <div className="mb-2 flex gap-2.5 text-xs"><span className="min-w-[66px] text-slate-400">相关热门专业</span><span className="flex flex-wrap gap-1.5">{CATEGORY_DB[revealRecord.cat].majors.map((m) => <span key={m} className="sg-pill">{m}</span>)}</span></div>
              <div className="flex gap-2.5 text-xs"><span className="min-w-[66px] text-slate-400">开设院校</span><span className="text-white">{CATEGORY_DB[revealRecord.cat].schools}</span></div>
            </div>
            <button className="sg-btn sg-primary mt-5 w-full" onClick={next}>{s.qIndex < s.queue.length - 1 ? '下一题 →' : '查看战绩 →'}</button>
          </div>
        </div>
      )}

      <div className="relative z-[1] mt-5 text-center text-[10px] leading-relaxed text-slate-500 opacity-70">
        数据来源：薪飞扬 / 郑大小黑板小程序公开分享 · 整理于 2026-12-19<br />薪资为投稿人自述，单位不一，仅供参照，理性看待 · 知愿AI 职业探索模块
      </div>

      {/* 得分飘字 */}
      {pickedKey >= 0 && !showReveal && revealRecord && (
        <div className="sg-fly" style={{ left: '50%', top: '40%' }}>+{100 + (s.combo + 1) * 20}</div>
      )}
    </div>
  );
}
