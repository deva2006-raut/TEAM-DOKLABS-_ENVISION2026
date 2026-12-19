import React, { useMemo } from 'react';
import {
  Target,
  CheckCircle2,
  AlertTriangle,
  UserPlus,
  BookOpenCheck,
  Info,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import {
  FEATURED_ONET_CODES,
  filterIndiaJobs,
  getOnetRoleProfile,
  evaluateStudentAgainstRealData,
} from '../utils/realAnalyticsEngine';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0F172A] border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl text-xs">
      <div className="font-semibold text-white mb-1">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 py-0.5">
          <span className="text-slate-300">{entry.name}</span>
          <span className="font-mono font-semibold text-white">{entry.value}%</span>
        </div>
      ))}
    </div>
  );
}

export default function SkillGapModule({
  sources,
  activeStudent,
  selectedOnetCode,
  setSelectedOnetCode,
  filters,
  setFilters,
  onNavigate,
}) {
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
        <div className="w-12 h-12 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center mx-auto">
          <UserPlus className="w-6 h-6 text-blue-400" />
        </div>
        <h2 className="font-display text-xl font-bold text-white">
          No Student Profile Entered Yet
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          CareerLens AI never generates synthetic student profiles. Enter your actual skills and background voluntarily to compare them against loaded{' '}
          <span className="text-sky-300">O*NET 31.1</span> and{' '}
          <span className="text-emerald-300">India Job Postings</span> requirements.
        </p>
        <button
          onClick={() => onNavigate('student-profile')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 text-white cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Enter Your Student Profile</span>
        </button>
      </div>
    );
  }

  const chartData = (evaluation?.marketResult ? [...evaluation.marketResult.matched, ...evaluation.marketResult.missing] : [])
    .slice(0, 12)
    .map((item) => ({
      name: item.name,
      percent: item.postingPercent,
      matched: !!item.matchedStudentSkill,
    }));

  return (
    <div className="space-y-6">
      {/* Header & Role/Filter Controls */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-purple-300 bg-purple-500/15 border border-purple-500/30 px-3 py-1 rounded-full mb-2">
              <Info className="w-3.5 h-3.5" />
              <span>Distinguishes Observed Source Data vs. Calculated Recommendations</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              Explainable Skill-Gap Match — {activeStudent.name}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Comparing {activeStudent.skills.length} user-entered skills against real O*NET role benchmarks and {filteredJobs.length.toLocaleString()} filtered India job postings.
            </p>
          </div>
          <button
            onClick={() => onNavigate('learning-plan')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition cursor-pointer self-start lg:self-auto"
          >
            <BookOpenCheck className="w-4 h-4" />
            <span>Open Learning Recommendations</span>
          </button>
        </div>

        {/* Role & Posting Filter Bar */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              O*NET Benchmark Occupation
            </label>
            <select
              value={activeSoc}
              onChange={(e) => {
                const code = e.target.value;
                setSelectedOnetCode(code);
                const preset = FEATURED_ONET_CODES.find((f) => f.code === code);
                if (preset) {
                  setFilters((prev) => ({ ...prev, roleQuery: preset.postingQuery }));
                }
              }}
              className="w-full bg-[#090F22] border border-slate-700/80 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-blue-500"
            >
              {FEATURED_ONET_CODES.map((f) => (
                <option key={f.code} value={f.code}>
                  {f.label} ({f.code})
                </option>
              ))}
              {onetLoaded &&
                sources.onet.data.occupations
                  .filter((o) => !FEATURED_ONET_CODES.some((f) => f.code === o.code))
                  .slice(0, 120)
                  .map((o) => (
                    <option key={o.code} value={o.code}>
                      {o.title} ({o.code})
                    </option>
                  ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              India Job Postings Keyword Filter ({filteredJobs.length} matching postings)
            </label>
            <input
              type="text"
              value={filters.roleQuery}
              onChange={(e) => setFilters((prev) => ({ ...prev, roleQuery: e.target.value }))}
              placeholder="Filter India postings (e.g., Data Scientist, Software, Python)..."
              className="w-full bg-[#090F22] border border-slate-700/80 rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Summary KPI Strip: Clearly labeled Calculated vs Observed */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-[#090F22] border border-purple-500/30 rounded-xl p-4">
            <div className="text-[11px] uppercase tracking-wider text-purple-300 font-semibold">
              Calculated: Combined Skill Match
            </div>
            <div className="font-display text-3xl font-bold text-white mt-1">
              {evaluation.overallMatchPercent !== null ? `${evaluation.overallMatchPercent}%` : 'Data unavailable'}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">{evaluation.formulaDescription}</div>
          </div>

          <div className="bg-[#090F22] border border-sky-500/30 rounded-xl p-4">
            <div className="text-[11px] uppercase tracking-wider text-sky-300 font-semibold">
              Observed: India Postings Benchmark
            </div>
            <div className="font-display text-3xl font-bold text-white mt-1">
              {evaluation.marketResult ? `${evaluation.marketResult.coveragePercent}%` : 'Data unavailable'}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {evaluation.marketResult
                ? `${evaluation.marketResult.matched.length}/${evaluation.marketResult.benchmarkCount} top skills across ${evaluation.marketResult.postingsAnalyzed} postings`
                : 'No matching India job postings loaded'}
            </div>
          </div>

          <div className="bg-[#090F22] border border-emerald-500/30 rounded-xl p-4">
            <div className="text-[11px] uppercase tracking-wider text-emerald-300 font-semibold">
              Observed: O*NET Software Match
            </div>
            <div className="font-display text-3xl font-bold text-white mt-1">
              {evaluation.onetResult && evaluation.onetResult.softwareCoveragePercent !== null
                ? `${evaluation.onetResult.softwareCoveragePercent}%`
                : 'Data unavailable'}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {evaluation.onetResult
                ? `${evaluation.onetResult.matchedSoftware.length}/${evaluation.onetResult.softwareBenchmarkCount} priority O*NET tools (${evaluation.onetResult.occupation.title})`
                : 'O*NET source unavailable'}
            </div>
          </div>
        </div>
      </div>

      {/* Market Skill Frequency Chart */}
      {chartData.length > 0 && (
        <div className="glass-panel rounded-2xl p-5 sm:p-6 min-w-0">
          <h3 className="font-display text-base font-bold text-white mb-1">
            Observed Skill Demand vs. Your Profile ({filteredJobs.length} India postings)
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Green bars = matched in your entered skills • Amber bars = missing from your entered skills
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 5, right: 24, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                <XAxis type="number" unit="%" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={140}
                  tick={{ fill: '#E2E8F0', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="percent" name="Posting Frequency" radius={[0, 6, 6, 0]} barSize={16}>
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.matched ? '#34D399' : '#F59E0B'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Matched vs Missing Diagnostic Columns */}
      {!evaluation.marketResult && !evaluation.onetResult ? (
        <div className="glass-panel rounded-2xl p-6 border border-amber-500/30 flex items-center gap-3 text-amber-200 text-sm">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
          <span>Real benchmark data unavailable. Load O*NET or India Job Postings on Data Sources.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Matched Skills */}
          <div className="glass-panel rounded-2xl p-5 space-y-3 border-t-2 border-t-emerald-400">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <h3 className="font-display text-sm font-bold text-white">
                  Matched Skills (Observed in Your Profile)
                </h3>
              </div>
              <span className="text-[11px] font-mono text-emerald-300">Verified Match</span>
            </div>

            {(!evaluation.marketResult?.matched.length &&
              !evaluation.onetResult?.matchedSoftware.length) ? (
              <div className="p-4 rounded-xl bg-[#090F22] border border-slate-800 text-xs text-slate-400">
                None of your currently entered skills matched the top benchmark skills for this filter. Try broadening your keyword or adding specific tools in Student Profile.
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {evaluation.marketResult?.matched.map((m) => (
                  <div
                    key={`mkt-${m.name}`}
                    className="p-3 rounded-xl bg-emerald-500/8 border border-emerald-500/25 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{m.name}</div>
                      <div className="text-[11px] text-slate-400">
                        Matched your &quot;{m.matchedStudentSkill}&quot;
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-300 shrink-0">
                      {m.postingCount} postings ({m.postingPercent}%)
                    </span>
                  </div>
                ))}
                {evaluation.onetResult?.matchedSoftware.map((sw) => (
                  <div
                    key={`onet-${sw.example}`}
                    className="p-3 rounded-xl bg-sky-500/8 border border-sky-500/25 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{sw.example}</div>
                      <div className="text-[11px] text-slate-400">
                        O*NET {sw.elementName} • Matched &quot;{sw.matchedStudentSkill}&quot;
                      </div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500/15 text-sky-300">
                      O*NET Match
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Prioritized Missing Skills (Calculated Recommendations) */}
          <div className="glass-panel rounded-2xl p-5 space-y-3 border-t-2 border-t-amber-400">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <h3 className="font-display text-sm font-bold text-white">
                  Calculated Skill Gaps ({evaluation.prioritizedGaps.length})
                </h3>
              </div>
              <span className="text-[11px] font-mono text-amber-300">Ranked by Evidence</span>
            </div>

            {evaluation.prioritizedGaps.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
                Your entered skills cover all top benchmark skills for this selection!
              </div>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {evaluation.prioritizedGaps.map((gap) => (
                  <div
                    key={gap.name}
                    className="p-3.5 rounded-xl bg-amber-500/8 border border-amber-500/25 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">
                        #{gap.rank} {gap.name}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-500/30 font-semibold">
                        {gap.priority}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{gap.evidence}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
