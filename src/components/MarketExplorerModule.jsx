import React, { useState, useMemo } from 'react';
import {
  Search,
  MapPin,
  Briefcase,
  Code2,
  ExternalLink,
  AlertCircle,
  Flame,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  FEATURED_ONET_CODES,
  extractFilterOptions,
  filterIndiaJobs,
  analyzeIndiaJobs,
  getOnetRoleProfile,
} from '../utils/realAnalyticsEngine';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0F172A] border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl text-xs">
      <div className="font-semibold text-white mb-1">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 py-0.5">
          <span className="text-slate-300">{entry.name}</span>
          <span className="font-mono font-semibold text-white">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

export default function MarketExplorerModule({
  sources,
  filters,
  setFilters,
  selectedOnetCode,
  setSelectedOnetCode,
}) {
  const [onetQuery, setOnetQuery] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const jobsLoaded = sources.indiaJobs?.status === 'loaded' && Array.isArray(sources.indiaJobs.data);
  const onetLoaded = sources.onet?.status === 'loaded' && sources.onet.data;

  const filterOptions = useMemo(
    () => (jobsLoaded ? extractFilterOptions(sources.indiaJobs.data) : null),
    [jobsLoaded, sources.indiaJobs]
  );

  const filteredJobs = useMemo(
    () => (jobsLoaded ? filterIndiaJobs(sources.indiaJobs.data, filters) : []),
    [jobsLoaded, sources.indiaJobs, filters]
  );

  const jobStats = useMemo(() => analyzeIndiaJobs(filteredJobs), [filteredJobs]);

  const matchingOnetOccupations = useMemo(() => {
    if (!onetLoaded) return [];
    const q = onetQuery.trim().toLowerCase();
    const list = sources.onet.data.occupations;
    if (!q) return list.slice(0, 60);
    return list
      .filter((o) => o.title.toLowerCase().includes(q) || o.code.toLowerCase().includes(q))
      .slice(0, 60);
  }, [onetLoaded, sources.onet, onetQuery]);

  const onetProfile = useMemo(
    () => (onetLoaded ? getOnetRoleProfile(sources.onet.data, selectedOnetCode) : null),
    [onetLoaded, sources.onet, selectedOnetCode]
  );

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedJobs = filteredJobs.slice((safePage - 1) * pageSize, safePage * pageSize);

  const updateFilter = (key, val) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, [key]: val }));
  };

  const resetFilters = () => {
    setPage(1);
    setFilters({ roleQuery: '', location: 'All', experienceBracket: 'All', skill: 'All' });
  };

  return (
    <div className="space-y-6">
      {/* Section 1: O*NET 31.1 Occupation & Skill Explorer */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-300 bg-sky-500/15 border border-sky-500/30 px-3 py-1 rounded-full mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Official O*NET 31.1 Database (CC BY 4.0)</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              O*NET Occupation Skills &amp; Technology Requirements
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {onetLoaded
                ? `Loaded ${sources.onet.data.counts.occupations.toLocaleString()} occupations, ${sources.onet.data.counts.essentialRatings.toLocaleString()} essential skill ratings, and ${sources.onet.data.counts.softwareSkills.toLocaleString()} software skills.`
                : 'O*NET Database: Data unavailable.'}
            </p>
          </div>
        </div>

        {!onetLoaded ? (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>O*NET Database: Data unavailable. Restore or upload O*NET CSV files on the Data Sources page.</span>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Quick-Select Tech Roles & Search */}
            <div className="flex flex-wrap gap-2">
              {FEATURED_ONET_CODES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setSelectedOnetCode(item.code)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                    selectedOnetCode === item.code
                      ? 'bg-blue-600/25 border-blue-500 text-white'
                      : 'bg-[#090F22] border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {item.label} ({item.code})
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={onetQuery}
                  onChange={(e) => setOnetQuery(e.target.value)}
                  placeholder="Search all 1,016 O*NET occupations by title or SOC code..."
                  className="w-full bg-[#090F22] border border-slate-700/80 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <select
                aria-label="Select O*NET Occupation"
                value={selectedOnetCode}
                onChange={(e) => setSelectedOnetCode(e.target.value)}
                className="bg-[#090F22] border border-slate-700/80 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {matchingOnetOccupations.map((occ) => (
                  <option key={occ.code} value={occ.code}>
                    {occ.title} ({occ.code})
                  </option>
                ))}
              </select>
            </div>

            {onetProfile && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 pt-2">
                <div className="xl:col-span-5 bg-[#090F22] border border-slate-800 rounded-xl p-4 space-y-3">
                  <div>
                    <div className="font-mono text-xs text-sky-400">{onetProfile.occupation.code}</div>
                    <h3 className="font-display text-base font-bold text-white mt-0.5">
                      {onetProfile.occupation.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      {onetProfile.occupation.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80">
                    <div className="text-xs font-semibold text-slate-200 mb-2">
                      Top Essential Skills (O*NET Importance IM / 5.0)
                    </div>
                    {onetProfile.essentialSkills.length === 0 ? (
                      <div className="text-xs text-slate-500">Data unavailable for this occupation.</div>
                    ) : (
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {onetProfile.essentialSkills.slice(0, 12).map((es) => (
                          <div
                            key={es.name}
                            className="flex items-center justify-between text-xs py-1 border-b border-slate-800/50"
                          >
                            <span className="text-slate-300">{es.name}</span>
                            <span className="font-mono text-sky-300">
                              IM {es.importance?.toFixed(2)} {es.level !== null ? `• LV ${es.level.toFixed(2)}` : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="xl:col-span-7 bg-[#090F22] border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-slate-200">
                      O*NET Software &amp; Technology Skills ({onetProfile.softwareSkills.length} recorded)
                    </div>
                    <span className="text-[11px] text-amber-300 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" /> Hot Technology / In-Demand
                    </span>
                  </div>

                  {onetProfile.softwareSkills.length === 0 ? (
                    <div className="text-xs text-slate-500">
                      No software skills recorded in O*NET software_skills.csv for this SOC code.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
                      {onetProfile.softwareSkills.slice(0, 40).map((sw) => (
                        <div
                          key={sw.example}
                          className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-white truncate">{sw.example}</div>
                            <div className="text-[10px] text-slate-400 truncate">{sw.elementName}</div>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            {sw.inDemand && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                In-Demand
                              </span>
                            )}
                            {sw.hotTechnology && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                Hot
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Section 2: Verified India Job Postings & Filters */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              Verified India Job Postings Explorer
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {jobsLoaded
                ? `Showing ${filteredJobs.length.toLocaleString()} matching postings out of ${sources.indiaJobs.data.length.toLocaleString()} loaded records.`
                : 'India Job Postings: Data unavailable.'}
            </p>
          </div>

          {jobsLoaded && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer self-start"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {!jobsLoaded ? (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>India Job Postings: Data unavailable. Upload or restore dataset on Data Sources page.</span>
          </div>
        ) : (
          <>
            {/* 4 Supported Real Filters: Role, Location, Experience, Skill */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Job Role / Keyword</label>
                <div className="relative">
                  <Briefcase className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={filters.roleQuery}
                    onChange={(e) => updateFilter('roleQuery', e.target.value)}
                    placeholder="e.g., Data Scientist, Java, React..."
                    className="w-full bg-[#090F22] border border-slate-700/80 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Location</label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    aria-label="Filter by location"
                    value={filters.location}
                    onChange={(e) => updateFilter('location', e.target.value)}
                    className="w-full bg-[#090F22] border border-slate-700/80 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value="All">All Locations ({sources.indiaJobs.data.length})</option>
                    {filterOptions.locations.map((loc) => (
                      <option key={loc.name} value={loc.name}>
                        {loc.name} ({loc.count})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Experience Level</label>
                <select
                  aria-label="Filter by experience"
                  value={filters.experienceBracket}
                  onChange={(e) => updateFilter('experienceBracket', e.target.value)}
                  className="w-full bg-[#090F22] border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  <option value="All">All Experience Levels</option>
                  {filterOptions.experienceBrackets.map((exp) => (
                    <option key={exp.name} value={exp.name}>
                      {exp.name} ({exp.count})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Required Skill</label>
                <div className="relative">
                  <Code2 className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    aria-label="Filter by skill"
                    value={filters.skill}
                    onChange={(e) => updateFilter('skill', e.target.value)}
                    className="w-full bg-[#090F22] border border-slate-700/80 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value="All">All Skills</option>
                    {filterOptions.skills.map((sk) => (
                      <option key={sk.name} value={sk.name}>
                        {sk.name} ({sk.count})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Filtered Real Data Charts */}
            {filteredJobs.length > 0 && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 pt-2">
                <div className="min-w-0 bg-[#090F22] border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-200 mb-3">
                    Top Observed Skills in Filtered Postings ({filteredJobs.length} jobs)
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={jobStats.topSkills.slice(0, 8)}
                        layout="vertical"
                        margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                        <XAxis type="number" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={120}
                          tick={{ fill: '#E2E8F0', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar dataKey="count" name="Postings" fill="#38BDF8" radius={[0, 5, 5, 0]} barSize={15} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="min-w-0 bg-[#090F22] border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-200 mb-3">
                    Experience Breakdown in Filtered Postings
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={jobStats.experienceDistribution}
                        margin={{ top: 10, right: 12, left: -10, bottom: 10 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                        <XAxis
                          dataKey="name"
                          tick={{ fill: '#94A3B8', fontSize: 10 }}
                          axisLine={{ stroke: '#334155' }}
                          tickLine={false}
                        />
                        <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar dataKey="count" name="Postings" fill="#A855F7" radius={[5, 5, 0, 0]} barSize={26} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {/* Real Job Postings Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-3">Job Title &amp; Source</th>
                    <th className="py-3 px-3">Company</th>
                    <th className="py-3 px-3">Location</th>
                    <th className="py-3 px-3">Experience</th>
                    <th className="py-3 px-3">Salary</th>
                    <th className="py-3 px-3">Required Skills</th>
                    <th className="py-3 px-3 text-right">Listing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {pagedJobs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        No job postings match the selected filters. Try clearing or broadening filters.
                      </td>
                    </tr>
                  ) : (
                    pagedJobs.map((job, idx) => (
                      <tr key={`${job.jobId}-${idx}`} className="hover:bg-slate-800/35">
                        <td className="py-3 px-3 font-semibold text-white max-w-[230px]">
                          <div className="truncate" title={job.title}>
                            {job.title}
                          </div>
                          <div className="text-[10px] text-slate-500 font-normal">
                            {job.createdDate ? job.createdDate.slice(0, 10) : job.sourceDataset}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-200 max-w-[160px] truncate" title={job.companyName}>
                          {job.companyName}
                        </td>
                        <td className="py-3 px-3 text-slate-300 max-w-[140px] truncate" title={job.location}>
                          {job.location}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-300 whitespace-nowrap">
                          {job.experience}
                        </td>
                        <td className="py-3 px-3 text-emerald-300 whitespace-nowrap">
                          {job.salary}
                        </td>
                        <td className="py-3 px-3 max-w-[260px]">
                          <div className="flex flex-wrap gap-1">
                            {(job.skills || []).slice(0, 5).map((sk) => (
                              <span
                                key={sk}
                                className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/80"
                              >
                                {sk}
                              </span>
                            ))}
                            {(job.skills || []).length > 5 && (
                              <span className="text-[10px] text-slate-500">
                                +{job.skills.length - 5}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          {job.jdURL ? (
                            <a
                              href={job.jdURL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
                            >
                              <span>View</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {filteredJobs.length > pageSize && (
              <div className="flex items-center justify-between pt-2 text-xs text-slate-400">
                <span>
                  Page {safePage} of {totalPages} ({filteredJobs.length.toLocaleString()} records)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
