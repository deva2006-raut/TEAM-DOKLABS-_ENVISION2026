import React, { useState, useMemo } from 'react';
import {
  Database,
  Users,
  Briefcase,
  Building2,
  ExternalLink,
  AlertCircle,
  TrendingUp,
  MapPin,
  ArrowRight,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { analyzeIndiaJobs } from '../utils/realAnalyticsEngine';

function formatCompactIndian(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return 'Data unavailable';
  if (n >= 10000000) return `${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `${(n / 100000).toFixed(2)} L`;
  return Number(n).toLocaleString('en-IN');
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0F172A] border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl text-xs">
      <div className="font-semibold text-white mb-1">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 py-0.5">
          <span className="text-slate-300">{entry.name}</span>
          <span className="font-mono font-semibold text-white">
            {Number(entry.value).toLocaleString('en-IN')}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function DashboardModule({ sources, sourcesLoading, onNavigate }) {
  const ncs = sources.ncs;
  const onet = sources.onet;
  const indiaJobs = sources.indiaJobs;

  const [selectedMetric, setSelectedMetric] = useState('Jobseeker Registered');
  const [selectedState, setSelectedState] = useState('All States/UTs (Grand Total)');

  const ncsAvailable = ncs?.status === 'loaded' && ncs.data;
  const onetAvailable = onet?.status === 'loaded' && onet.data;
  const jobsAvailable = indiaJobs?.status === 'loaded' && Array.isArray(indiaJobs.data);

  const activeMetricName = useMemo(() => {
    if (!ncsAvailable) return selectedMetric;
    if (ncs.data.metrics.includes(selectedMetric)) return selectedMetric;
    return ncs.data.metrics[0] || selectedMetric;
  }, [ncsAvailable, ncs, selectedMetric]);

  const ncsTrendData = useMemo(() => {
    if (!ncsAvailable) return [];
    if (selectedState === 'All States/UTs (Grand Total)') {
      return ncs.data.grandTotals[activeMetricName]?.yearlyValues || [];
    }
    const found = (ncs.data.rowsByMetric[activeMetricName] || []).find(
      (r) => r.state === selectedState
    );
    return found?.yearlyValues || [];
  }, [ncsAvailable, ncs, activeMetricName, selectedState]);

  const ncsTopStates = useMemo(() => {
    if (!ncsAvailable) return [];
    return (ncs.data.rowsByMetric[activeMetricName] || [])
      .filter((r) => r.state !== 'State Not Specified')
      .slice(0, 10);
  }, [ncsAvailable, ncs, activeMetricName]);

  const jobAnalytics = useMemo(() => {
    if (!jobsAvailable) return null;
    return analyzeIndiaJobs(indiaJobs.data);
  }, [jobsAvailable, indiaJobs]);

  if (sourcesLoading) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center space-y-2">
        <div className="font-display text-lg font-bold text-white">
          Ingesting Real Datasets...
        </div>
        <p className="text-xs text-slate-400">
          Parsing NCS Report Dashboard CSV, O*NET 31.1 CSVs, and Naukri India job postings JSONL.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Observed Data Integrity Header */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
              <Info className="w-3.5 h-3.5" />
              <span>Real Observed Source Data Only • Zero Synthetic Profiles or Mock Metrics</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              India Employment (NCS) &amp; Verified Job-Market Intelligence
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              Every statistic and chart on this dashboard is computed directly from loaded source records:{' '}
              <span className="font-mono text-sky-300">
                {ncsAvailable ? `${ncs.meta.recordCount} NCS rows` : 'NCS: Data unavailable'}
              </span>{' '}
              •{' '}
              <span className="font-mono text-purple-300">
                {onetAvailable
                  ? `${onet.meta.recordCount.toLocaleString()} O*NET records`
                  : 'O*NET: Data unavailable'}
              </span>{' '}
              •{' '}
              <span className="font-mono text-emerald-300">
                {jobsAvailable
                  ? `${indiaJobs.meta.recordCount.toLocaleString()} India job postings`
                  : 'India Jobs: Data unavailable'}
              </span>
              .
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate('explorer')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 transition cursor-pointer"
            >
              <span>Filter Job Postings &amp; O*NET</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('data-sources')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition cursor-pointer"
            >
              <Database className="w-4 h-4" />
              <span>Data Sources</span>
            </button>
          </div>
        </div>
      </div>

      {/* NCS Official Macro KPIs */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-white">
              National Career Service (NCS) — Official India Employment Statistics
            </h3>
            <p className="text-xs text-slate-400">
              Source:{' '}
              <a
                href="https://ncs.gov.in/NCSReportDashboard"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                <span>ncs.gov.in/NCSReportDashboard</span>
                <ExternalLink className="w-3 h-3" />
              </a>{' '}
              • Static Official Snapshot ({ncs?.meta?.lastUpdated || 'Unavailable'}) •{' '}
              {ncsAvailable ? `${ncs.meta.recordCount} records loaded` : '0 records loaded'}
            </p>
          </div>
        </div>

        {!ncsAvailable ? (
          <div className="glass-panel rounded-2xl p-6 border border-amber-500/30 flex items-center gap-3 text-amber-200 text-sm">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <span className="font-semibold">NCS Statistics: Data unavailable.</span> Load or restore the official NCS CSV on the Data Sources page.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { key: 'Jobseeker Registered', label: 'Registered Jobseekers', icon: Users, color: 'text-sky-400', bg: 'bg-sky-500/15 border-sky-500/30' },
              { key: 'Active Jobseekers', label: 'Active Jobseekers', icon: TrendingUp, color: 'text-indigo-400', bg: 'bg-indigo-500/15 border-indigo-500/30' },
              { key: 'Vacancies', label: 'Cumulative Vacancies', icon: Briefcase, color: 'text-purple-400', bg: 'bg-purple-500/15 border-purple-500/30' },
              { key: 'Active Employer', label: 'Active Employers', icon: Building2, color: 'text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/30' },
            ].map((card) => {
              const Icon = card.icon;
              const grand = ncs.data.grandTotals[card.key]?.total;
              return (
                <div key={card.key} className="glass-panel glass-panel-hover rounded-2xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-400">{card.label}</span>
                    <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${card.bg}`}>
                      <Icon className={`w-4 h-4 ${card.color}`} />
                    </div>
                  </div>
                  <div className="mt-3 font-display text-3xl font-bold text-white">
                    {grand !== undefined ? formatCompactIndian(grand) : 'Data unavailable'}
                  </div>
                  <div className="mt-1 font-mono text-xs text-slate-400">
                    {grand !== undefined ? `${grand.toLocaleString('en-IN')} exact` : 'Data unavailable'}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* NCS Charts (Year Trend + State Breakdown) */}
      {ncsAvailable && (
        <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-white">
                NCS Fiscal Year &amp; State Breakdown ({ncs.meta.recordCount} records)
              </h3>
              <p className="text-xs text-slate-400">
                Observed state-level and national counts from FY 2015-16 through FY 2026-2027
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Select NCS Metric"
                value={activeMetricName}
                onChange={(e) => setSelectedMetric(e.target.value)}
                className="bg-[#090F22] border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {ncs.data.metrics.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              <select
                aria-label="Select State or UT"
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="bg-[#090F22] border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="All States/UTs (Grand Total)">All States/UTs (Grand Total)</option>
                {ncs.data.states.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-300 mb-3">
                {activeMetricName} by Fiscal Year — {selectedState}
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={ncsTrendData} margin={{ top: 10, right: 12, left: 10, bottom: 10 }}>
                    <defs>
                      <linearGradient id="ncsArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                    <XAxis
                      dataKey="year"
                      tick={{ fill: '#94A3B8', fontSize: 10 }}
                      axisLine={{ stroke: '#334155' }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => formatCompactIndian(v)}
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="value"
                      name={activeMetricName}
                      stroke="#38BDF8"
                      strokeWidth={2}
                      fill="url(#ncsArea)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-300 mb-3">
                Top 10 States/UTs — {activeMetricName} (Cumulative)
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={ncsTopStates}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => formatCompactIndian(v)}
                      tick={{ fill: '#94A3B8', fontSize: 10 }}
                      axisLine={{ stroke: '#334155' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="state"
                      width={120}
                      tick={{ fill: '#E2E8F0', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }} />
                    <Bar
                      dataKey="total"
                      name={activeMetricName}
                      fill="#818CF8"
                      radius={[0, 6, 6, 0]}
                      barSize={16}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* India Job Postings Overview */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-white">
              Verified India Tech Job Postings Overview
            </h3>
            <p className="text-xs text-slate-400">
              {jobsAvailable
                ? `Computed from ${jobAnalytics.count.toLocaleString()} real job postings (${indiaJobs.meta.license})`
                : 'India Job Postings: Data unavailable'}
            </p>
          </div>
          {jobsAvailable && (
            <button
              onClick={() => onNavigate('explorer')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
            >
              Open Interactive Filters &amp; Listings →
            </button>
          )}
        </div>

        {!jobsAvailable ? (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>India Job Postings: Data unavailable.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-300 mb-3">
                Most Frequently Required Skills (Observed across {jobAnalytics.count.toLocaleString()} postings)
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={jobAnalytics.topSkills.slice(0, 10)}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                      axisLine={{ stroke: '#334155' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      tick={{ fill: '#E2E8F0', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(56, 189, 248, 0.08)' }} />
                    <Bar
                      dataKey="count"
                      name="Job Postings Mentioning Skill"
                      fill="#34D399"
                      radius={[0, 6, 6, 0]}
                      barSize={16}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-300 mb-3 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-purple-400" />
                <span>Top Hiring Locations in Loaded India Dataset</span>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={jobAnalytics.topLocations.slice(0, 10)}
                    margin={{ top: 10, right: 12, left: -10, bottom: 28 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#94A3B8', fontSize: 10 }}
                      axisLine={{ stroke: '#334155' }}
                      tickLine={false}
                      interval={0}
                      angle={-22}
                      textAnchor="end"
                      height={56}
                    />
                    <YAxis
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(168, 85, 247, 0.08)' }} />
                    <Bar
                      dataKey="count"
                      name="Job Postings"
                      fill="#C084FC"
                      radius={[6, 6, 0, 0]}
                      barSize={22}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
