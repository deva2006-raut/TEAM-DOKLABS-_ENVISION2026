import React, { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  Circle,
  UserPlus,
  Copy,
  Check,
  Info,
} from 'lucide-react';
import {
  filterIndiaJobs,
  getOnetRoleProfile,
  evaluateStudentAgainstRealData,
} from '../utils/realAnalyticsEngine';

export default function LearningPlanModule({
  sources,
  activeStudent,
  selectedOnetCode,
  filters,
  completedTasks,
  onToggleTask,
  onNavigate,
}) {
  const [copied, setCopied] = useState(false);

  const onetLoaded = sources.onet?.status === 'loaded' && sources.onet.data;
  const jobsLoaded = sources.indiaJobs?.status === 'loaded' && Array.isArray(sources.indiaJobs.data);
  const activeSoc = selectedOnetCode || activeStudent?.targetOnetCode || '15-2051.00';

  const onetProfile = useMemo(
    () => (onetLoaded ? getOnetRoleProfile(sources.onet.data, activeSoc) : null),
    [onetLoaded, sources.onet, activeSoc]
  );

  const filteredJobs = useMemo(
    () => (jobsLoaded ? filterIndiaJobs(sources.indiaJobs.data, filters) : []),
    [jobsLoaded, sources.indiaJobs, filters]
  );

  const evaluation = useMemo(() => {
    if (!activeStudent) return null;
    return evaluateStudentAgainstRealData({
      student: activeStudent,
      onetProfile,
      filteredJobs,
    });
  }, [activeStudent, onetProfile, filteredJobs]);

  if (!activeStudent) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center max-w-2xl mx-auto space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center mx-auto">
          <UserPlus className="w-6 h-6 text-purple-400" />
        </div>
        <h2 className="font-display text-xl font-bold text-white">
          Enter Your Skills to Generate a Personalized Plan
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Learning recommendations are derived strictly from the difference between your actual entered skills and real O*NET / India job posting requirements.
        </p>
        <button
          onClick={() => onNavigate('student-profile')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 text-white cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Enter Student Profile</span>
        </button>
      </div>
    );
  }

  const gaps = evaluation?.prioritizedGaps || [];
  const keyPrefix = `${activeStudent.id}::${activeSoc}`;
  const doneCount = gaps.filter((g) => completedTasks[`${keyPrefix}::${g.name}`]).length;
  const pct = gaps.length > 0 ? Math.round((doneCount / gaps.length) * 100) : 100;

  const handleCopy = () => {
    const lines = [
      `# CareerLens AI — Explainable Learning Plan`,
      `Student: ${activeStudent.name} (${activeStudent.education})`,
      `O*NET Target: ${onetProfile?.occupation?.title || activeSoc}`,
      `Filtered India Job Postings Analyzed: ${filteredJobs.length}`,
      '',
      '## Prioritized Missing Skills (Calculated from Observed Data)',
      ...gaps.map(
        (g) =>
          `- [ ] #${g.rank} ${g.name} [${g.priority}]\n  Evidence: ${g.evidence}\n  Action: ${g.recommendedAction}`
      ),
    ];
    navigator.clipboard?.writeText(lines.join('\n')).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-purple-300 bg-purple-500/15 border border-purple-500/30 px-3 py-1 rounded-full mb-2">
            <Info className="w-3.5 h-3.5" />
            <span>Calculated Recommendations Derived from Real Observed Gaps</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-white">
            Actionable Learning Plan for {activeStudent.name}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Targeting{' '}
            <span className="text-sky-300 font-medium">
              {onetProfile?.occupation?.title || activeSoc}
            </span>{' '}
            backed by {filteredJobs.length.toLocaleString()} real India postings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-[#090F22] border border-slate-800 rounded-xl px-4 py-2.5 min-w-[170px]">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-400">Progress</span>
              <span className="font-mono font-semibold text-emerald-300">
                {doneCount}/{gaps.length} ({pct}%)
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied!' : 'Copy Checklist'}</span>
          </button>
        </div>
      </div>

      {gaps.length === 0 ? (
        <div className="glass-panel rounded-2xl p-6 text-sm text-emerald-200 border border-emerald-500/30">
          No critical skill gaps detected for the current role &amp; postings filter (or source datasets are unavailable).
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {gaps.map((gap) => {
            const taskId = `${keyPrefix}::${gap.name}`;
            const checked = !!completedTasks[taskId];
            return (
              <div
                key={gap.name}
                className={`glass-panel rounded-2xl p-5 border transition ${
                  checked ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-slate-800/80'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs text-slate-400">Step #{gap.rank}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                        {gap.priority}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-white">{gap.name}</h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleTask(taskId)}
                    aria-label={`Toggle ${gap.name} completed`}
                    className="p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
                  >
                    {checked ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-500" />
                    )}
                  </button>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-[#090F22] border border-slate-800/90 text-slate-300">
                    <span className="text-sky-300 font-semibold">Observed Evidence: </span>
                    {gap.evidence}
                  </div>
                  <div className="p-2.5 rounded-xl bg-blue-500/8 border border-blue-500/20 text-slate-200 flex items-start gap-2">
                    <BookOpenCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <span>{gap.recommendedAction}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
