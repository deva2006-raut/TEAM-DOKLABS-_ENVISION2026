import React, { useState } from 'react';
import {
  LayoutDashboard,
  Briefcase,
  UserPlus,
  Target,
  BookOpenCheck,
  Database,
  Sparkles,
  Menu,
  X,
  ShieldCheck,
  ChevronDown,
  Trash2,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: 'NCS & Market' },
  { id: 'explorer', label: 'Job & O*NET Explorer', icon: Briefcase, badge: 'Real Postings' },
  { id: 'student-profile', label: 'Student Profile', icon: UserPlus, badge: 'User Input' },
  { id: 'skill-gaps', label: 'Skill-Gap & Match', icon: Target, badge: 'Explainable' },
  { id: 'learning-plan', label: 'Learning Plan', icon: BookOpenCheck, badge: 'Gap Roadmap' },
  { id: 'data-sources', label: 'Data Sources', icon: Database, badge: 'CSV / JSON' },
];

export default function Layout({
  activeTab,
  setActiveTab,
  sources,
  sourcesLoading,
  students,
  activeStudent,
  onSelectStudent,
  onClearStudents,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const loadedCount = [sources.ncs, sources.onet, sources.indiaJobs].filter(
    (s) => s?.status === 'loaded'
  ).length;
  const totalRecords =
    (sources.ncs?.meta?.recordCount || 0) +
    (sources.onet?.meta?.recordCount || 0) +
    (sources.indiaJobs?.meta?.recordCount || 0);

  const handleNavClick = (id) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#070B19] text-slate-100 flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#0B1124] border-b border-slate-800/80 sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-display font-bold text-base tracking-tight text-white leading-none">
              CareerLens <span className="text-blue-400">AI</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Verified Sources Only</div>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation"
          className="p-2 rounded-lg bg-slate-800/70 text-slate-200 hover:bg-slate-800 border border-slate-700/60"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? 'fixed inset-0 z-50 flex' : 'hidden'
        } lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0B1124]/95 backdrop-blur-xl border-r border-slate-800/80`}
      >
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 bg-black/60 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        <div className="relative z-10 flex flex-col w-72 h-full bg-[#0B1124] border-r border-slate-800/80 p-4 overflow-y-auto">
          {/* Brand */}
          <div className="flex items-center justify-between px-2 py-2 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="font-display font-bold text-lg tracking-tight text-white leading-tight">
                  CareerLens <span className="gradient-text">AI</span>
                </div>
                <div className="text-[11px] font-medium text-slate-400">
                  Real-Data Career Intelligence
                </div>
              </div>
            </div>
            {mobileMenuOpen && (
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Navigation */}
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-3 mb-2">
            Modules
          </div>
          <nav className="space-y-1 flex-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600/25 via-indigo-600/20 to-purple-600/15 text-white border border-blue-500/40 shadow-sm shadow-blue-500/10'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                      isActive
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
                        : 'bg-slate-800/90 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Data Integrity & Student Status */}
          <div className="mt-5 pt-4 border-t border-slate-800/80 space-y-3">
            {/* Loaded Real Sources Status */}
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="uppercase tracking-wider font-semibold text-slate-400">
                  Ingested Sources
                </span>
                <span className="font-mono text-emerald-300 font-semibold">
                  {sourcesLoading ? 'Loading...' : `${loadedCount}/3 Active`}
                </span>
              </div>
              <div className="font-mono text-xs text-white">
                {sourcesLoading
                  ? 'Parsing CSV / JSONL...'
                  : `${totalRecords.toLocaleString()} real records`}
              </div>
              <button
                onClick={() => handleNavClick('data-sources')}
                className="text-[11px] text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                Inspect provenance or import files →
              </button>
            </div>

            {/* Voluntary User Profile Box */}
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                  User Profile
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {students.length > 0 ? 'User-Entered' : 'None Entered'}
                </span>
              </div>

              {activeStudent ? (
                <div>
                  <div className="font-semibold text-sm text-white truncate">
                    {activeStudent.name}
                  </div>
                  <div className="text-xs text-slate-400 truncate mt-0.5">
                    {activeStudent.education} • {activeStudent.skills?.length || 0} skills
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-400 leading-relaxed">
                  No student profiles stored. Enter your own skills voluntarily to run gap analysis.
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => handleNavClick('student-profile')}
                  className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 transition cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{activeStudent ? 'Add / Edit' : 'Enter Profile'}</span>
                </button>
                {students.length > 0 && (
                  <button
                    onClick={onClearStudents}
                    className="p-1.5 rounded-lg text-xs bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-700 transition cursor-pointer"
                    title="Clear all user-entered student profiles"
                    aria-label="Clear student profiles"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2 px-1 text-[11px] text-slate-500 leading-snug">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Real data only: NCS India, O*NET 31.1 &amp; verified Naukri postings. Zero synthetic data.
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen min-w-0">
        <div className="sticky top-0 z-30 bg-[#070B19]/85 backdrop-blur-md border-b border-slate-800/70 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>CareerLens AI</span>
                <span>/</span>
                <span className="text-blue-400 font-medium">{activeNav.label}</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                {activeNav.label}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {students.length > 0 && (
                <div className="relative">
                  <label htmlFor="student-switcher" className="sr-only">
                    Select User-Entered Student Profile
                  </label>
                  <select
                    id="student-switcher"
                    value={activeStudent?.id || ''}
                    onChange={(e) => onSelectStudent(e.target.value)}
                    className="appearance-none bg-[#0F172A] border border-slate-700/80 hover:border-blue-500/50 text-slate-100 text-xs sm:text-sm rounded-xl pl-3.5 pr-9 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500/40 cursor-pointer"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.skills?.length || 0} skills)
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              )}

              <button
                onClick={() => setActiveTab('student-profile')}
                className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-md shadow-blue-600/20 transition cursor-pointer"
              >
                + Enter Student Profile
              </button>
            </div>
          </div>
        </div>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
