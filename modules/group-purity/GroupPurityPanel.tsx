import { useMemo, useState } from 'react';
import { analyzeGroups, normalizeMajorName } from './analyze';
import type { Preferences, RawGroup, SubjectType } from './types';

/* ============ 内联样式，无需改 tailwind.config ============ */
const STYLE = `
.gp-wrap{--teal:#14b8a6;--cyan:#22d3ee;--violet:#a78bfa;--coral:#fb7185;--amber:#fbbf24;--green:#34d399;--ink:#eaf6f5;--muted:#8fa8b8;
  font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;color:var(--ink);position:relative;border-radius:22px;overflow:hidden}
.gp-wrap *{box-sizing:border-box}
.gp-bg{position:absolute;inset:0;z-index:0;background:radial-gradient(900px 460px at 88% -8%,rgba(167,139,250,.22),transparent 60%),radial-gradient(700px 380px at -8% 40%,rgba(20,184,166,.16),transparent 60%),linear-gradient(160deg,#0a1424,#0d1b2e 55%,#12132b)}
.gp-orb{position:absolute;border-radius:50%;filter:blur(60px);opacity:.35;animation:gpFloat 20s ease-in-out infinite}
.gp-orb.a{width:300px;height:300px;background:#a78bfa;top:-80px;right:5%}
.gp-orb.b{width:240px;height:240px;background:#14b8a6;bottom:-60px;left:3%;animation-delay:-7s}
@keyframes gpFloat{0%,100%{transform:translate(0,0)}33%{transform:translate(28px,-22px)}66%{transform:translate(-22px,18px)}}
.gp-in{position:relative;z-index:1;animation:gpUp .5s ease both}
@keyframes gpUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.gp-card{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:18px;backdrop-filter:blur(12px)}
.gp-tab{cursor:pointer;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);border-radius:10px;padding:8px 16px;font-size:13px;font-weight:700;color:var(--muted);transition:.2s}
.gp-tab:hover{transform:translateY(-2px);border-color:var(--violet)}
.gp-tab.sel{color:#160b2e;background:linear-gradient(120deg,#c4b5fd,#a78bfa);border-color:transparent;box-shadow:0 6px 20px rgba(167,139,250,.35)}
.gp-input{width:100%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:10px;color:#fff;font-size:13px;font-family:inherit;padding:9px 11px;outline:none;transition:.2s}
.gp-input:focus{border-color:var(--violet);box-shadow:0 0 0 3px rgba(167,139,250,.18)}
.gp-chip{display:inline-flex;align-items:center;gap:5px;font-size:11px;padding:4px 9px;border-radius:999px;margin:3px 4px 3px 0;background:rgba(167,139,250,.16);border:1px solid rgba(167,139,250,.35);color:#ddd6fe}
.gp-chip button{background:none;border:0;color:#ddd6fe;cursor:pointer;font-size:13px;line-height:1;padding:0}
.gp-stat{border-radius:14px;padding:12px 8px;text-align:center;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)}
.gp-stat b{display:block;font-size:24px;font-weight:900;font-variant-numeric:tabular-nums}
.gp-gcard{border-radius:14px;padding:14px 16px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);transition:.2s;cursor:pointer}
.gp-gcard:hover{border-color:rgba(167,139,250,.5);transform:translateY(-2px)}
.gp-bar{height:6px;border-radius:99px;background:rgba(255,255,255,.09);overflow:hidden}
.gp-bar i{display:block;height:100%;border-radius:99px;transition:width .5s}
.gp-badge{font-size:10px;font-weight:800;padding:3px 8px;border-radius:999px}
.gp-maj{font-size:12px;padding:6px 8px;border-radius:8px;display:flex;justify-content:space-between;gap:8px}
.gp-maj.want{background:rgba(52,211,153,.10);color:#6ee7b7}
.gp-maj.acceptable{background:rgba(34,211,238,.10);color:#67e8f9}
.gp-maj.reject{background:rgba(251,113,133,.10);color:#fda4af}
.gp-fade{animation:gpFade .45s ease both}
@keyframes gpFade{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}
.gp-note{font-size:11px;color:var(--amber);background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.25);border-radius:8px;padding:6px 9px;margin-top:8px}
@media(prefers-reduced-motion:reduce){.gp-wrap *{animation-duration:.01ms!important;transition-duration:.01ms!important}}
`;

const REC_LABEL: Record<string, { text: string; cls: string }> = {
  safe: { text: '推荐', cls: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30' },
  caution: { text: '谨慎', cls: 'bg-cyan-400/15 text-cyan-300 border-cyan-400/30' },
  risky: { text: '有风险', cls: 'bg-amber-400/15 text-amber-300 border-amber-400/30' },
  avoid: { text: '避开', cls: 'bg-rose-400/15 text-rose-300 border-rose-400/30' },
};

interface Props {
  /**
   * 原始专业组数据（来自招生之友 OCR）。
   * - 传数组：视为物理类数据（兼容旧用法 / 仅单一科类场景）。
   * - 传对象：按科类分别提供，切换 tab 时会真正切换数据集。
   */
  data: RawGroup[] | { physics: RawGroup[]; history: RawGroup[] };
  /** 科类 */
  subjectType?: SubjectType;
  /** 紧凑模式 */
  compact?: boolean;
  /** 初始偏好 */
  initialPreferences?: Preferences;
}

const EMPTY_GROUPS: RawGroup[] = [];

const DEFAULT_PREFS: Preferences = {
  want: ['计算机', '软件工程', '人工智能', '电子信息', '临床医学'],
  acceptable: ['数学', '自动化', '电气', '机械', '经济', '金融', '会计'],
  reject: ['土木', '化工', '护理', '材料', '环境', '农学'],
  // 界面默认：未明确提到的专业视为可接受（学生通常只标注特别想去/特别排斥的）
  unmatchedAsAcceptable: true,
};

export default function GroupPurityPanel({
  data,
  subjectType = 'physics',
  compact = false,
  initialPreferences = DEFAULT_PREFS,
}: Props) {
  const [prefs, setPrefs] = useState<Preferences>(initialPreferences);
  const [subject, setSubject] = useState<SubjectType>(subjectType);
  const [draft, setDraft] = useState<Record<'want' | 'acceptable' | 'reject', string>>({ want: '', acceptable: '', reject: '' });
  const [expanded, setExpanded] = useState<number | null>(null);

  // 切换物理/历史 tab 时展示对应科类的数据集
  const dataBySubject = useMemo(
    () => (Array.isArray(data) ? { physics: data, history: EMPTY_GROUPS } : data),
    [data],
  );
  const activeData = dataBySubject[subject] ?? EMPTY_GROUPS;
  const result = useMemo(() => analyzeGroups(activeData, prefs, subject), [activeData, prefs, subject]);

  const addPref = (key: 'want' | 'acceptable' | 'reject') => {
    const v = draft[key].trim();
    if (!v) return;
    setPrefs((p) => ({ ...p, [key]: [...p[key], v] }));
    setDraft((d) => ({ ...d, [key]: '' }));
  };
  const removePref = (key: 'want' | 'acceptable' | 'reject', idx: number) => {
    setPrefs((p) => ({ ...p, [key]: p[key].filter((_, i) => i !== idx) }));
  };

  // 只展示有数据的组；若数据为空给出提示
  const groups = result.groups;
  const s = result.summary;

  const prefRow = (key: 'want' | 'acceptable' | 'reject', label: string, color: string) => (
    <div className="mb-3">
      <div className="mb-1.5 flex items-center gap-2 text-xs font-bold" style={{ color }}>
        <span className="inline-block h-2 w-2 rounded-full" style={{ background: color }} />{label}
      </div>
      <div className="mb-2 min-h-[28px]">
        {prefs[key].map((p, i) => (
          <span className="gp-chip" key={`${p}-${i}`}>{p}<button onClick={() => removePref(key, i)} aria-label="删除">×</button></span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          className="gp-input"
          value={draft[key]}
          placeholder={key === 'want' ? '如：计算机 / 03' : key === 'acceptable' ? '如：数学' : '如：土木'}
          onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
          onKeyDown={(e) => { if (e.key === 'Enter') addPref(key); }}
        />
        <button className="gp-tab" style={{ whiteSpace: 'nowrap' }} onClick={() => addPref(key)}>添加</button>
      </div>
    </div>
  );

  return (
    <div className={`gp-wrap ${compact ? '' : 'min-h-screen'}`}>
      <style>{STYLE}</style>
      <div className="gp-bg"><div className="gp-orb a" /><div className="gp-orb b" /></div>
      <div className={`gp-in ${compact ? 'p-4' : 'mx-auto max-w-5xl px-4 pb-14 pt-6'}`}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="mb-1 text-[11px] font-bold text-violet-300">📊 知愿AI · 招生分析</div>
            <h2 className="text-xl font-black sm:text-2xl">专业组纯净度分析</h2>
            <p className="mt-1 text-xs text-slate-400">配置你的专业偏好，识别专业组里的"排斥专业"与调剂风险</p>
          </div>
          <div className="flex gap-2">
            <button className={`gp-tab ${subject === 'physics' ? 'sel' : ''}`} onClick={() => setSubject('physics')}>物理类</button>
            <button className={`gp-tab ${subject === 'history' ? 'sel' : ''}`} onClick={() => setSubject('history')}>历史类</button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_1fr]">
          {/* 偏好配置 */}
          <div className="gp-card p-4">
            <div className="mb-3 text-sm font-bold">我的专业偏好</div>
            {prefRow('want', '想去的专业', '#34d399')}
            {prefRow('acceptable', '可以接受', '#22d3ee')}
            {prefRow('reject', '不能接受', '#fb7185')}
            <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-lg border border-white/10 bg-white/5 p-2.5 text-[11px] leading-relaxed text-slate-300">
              <input
                type="checkbox"
                className="mt-0.5 h-3.5 w-3.5 accent-violet-400"
                checked={prefs.unmatchedAsAcceptable !== false}
                onChange={(e) => setPrefs((p) => ({ ...p, unmatchedAsAcceptable: e.target.checked }))}
              />
              <span>未匹配任何偏好的专业视为「可接受」<span className="text-slate-500">（关闭则视为排斥，风险更高）</span></span>
            </label>
            <div className="mt-2 rounded-lg bg-white/5 p-2 text-[10px] leading-relaxed text-slate-400">
              匹配规则：代码精确匹配优先，名称标准化后包含匹配。支持填写专业名称或两位专业代号。
            </div>
          </div>

          {/* 结果区 */}
          <div>
            {/* 统计概览 */}
            <div className="gp-card mb-4 grid grid-cols-5 gap-2 p-3">
              {[
                { v: s.total_groups, l: '专业组', c: 'text-white' },
                { v: s.safe_groups, l: '推荐', c: 'text-emerald-300' },
                { v: s.caution_groups, l: '谨慎', c: 'text-cyan-300' },
                { v: s.risky_groups, l: '有风险', c: 'text-amber-300' },
                { v: s.avoid_groups, l: '避开', c: 'text-rose-300' },
              ].map((x) => (
                <div className="gp-stat" key={x.l}><b className={x.c}>{x.v}</b><span className="text-[10px] text-slate-400">{x.l}</span></div>
              ))}
            </div>

            {result.preference_missing && (
              <div className="gp-note">尚未配置任何偏好，仅展示原始专业组列表。</div>
            )}
            {groups.length === 0 && (
              <div className="gp-card p-8 text-center text-sm text-slate-400">暂无该科类的专业组数据。</div>
            )}

            {/* 专业组卡片 */}
            <div className="gp-fade space-y-3" key={`${subject}-${prefs.want.length}-${prefs.acceptable.length}-${prefs.reject.length}`}>
              {groups.slice(0, 60).map((g, i) => {
                const rec = REC_LABEL[g.recommendation];
                const open = expanded === i;
                const ratioPct = g.acceptable_ratio === null ? 0 : Math.round(g.acceptable_ratio * 100);
                return (
                  <div className="gp-gcard" key={`${g.college_code}-${g.group_code}-${i}`} onClick={() => setExpanded(open ? null : i)}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold">{g.college_name || '未知院校'} <span className="text-slate-500">· 第{g.group_code}组</span></div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          院校代号 {g.college_code || '—'} · 再选 {g.subject_requirement || '—'} · 计划 {g.total_plan || '—'} 人 · {g.total_count} 个专业
                        </div>
                      </div>
                      <span className={`gp-badge border ${rec.cls}`}>{rec.text}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="gp-bar flex-1">
                        <i style={{ width: `${ratioPct}%`, background: 'linear-gradient(90deg,#34d399,#22d3ee)' }} />
                      </div>
                      <span className="text-xs font-bold text-teal-300">可接受 {ratioPct}%</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-2 text-[10px] text-slate-400">
                      <span className="text-emerald-300">想去 {g.want_count}</span>
                      <span className="text-cyan-300">可接受 {g.acceptable_count}</span>
                      <span className="text-rose-300">排斥 {g.reject_count}</span>
                      <span>纯净度 {g.purity_level} 级</span>
                      <span>调剂排斥风险 {g.reject_plan_ratio === null ? '—' : Math.round(g.reject_plan_ratio * 100) + '%'}</span>
                    </div>
                    {g.risk_note && <div className="gp-note">⚠️ {g.risk_note}</div>}
                    {open && (
                      <div className="mt-3 grid grid-cols-1 gap-1 border-t border-white/10 pt-3 sm:grid-cols-2">
                        {g.majors.map((m, mi) => (
                          <div className={`gp-maj ${m.category}`} key={`${m.major_code}-${mi}`}>
                            <span>{m.major_code} {m.major_name}</span>
                            <span className="whitespace-nowrap opacity-70">{m.plan_count}人 · {m.category === 'want' ? '想去' : m.category === 'acceptable' ? '可接受' : '排斥'}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              {groups.length > 60 && (
                <div className="py-3 text-center text-xs text-slate-500">仅展示前 60 个专业组（共 {groups.length} 个）</div>
              )}
            </div>

            <div className="mt-4 text-center text-[10px] text-slate-500">
              数据来源：《招生之友》2026 河南专业目录扫描件 OCR 提取 · 仅供参照，正式填报以官方公布为准
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
