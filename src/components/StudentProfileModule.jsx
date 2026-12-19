import React, { useState, useMemo } from 'react';
import {
  UserPlus,
  GraduationCap,
  Code2,
  Plus,
  X,
  Search,
  AlertCircle,
  CheckCircle2,
  FolderGit2,
} from 'lucide-react';
import { FEATURED_ONET_CODES, analyzeIndiaJobs } from '../utils/realAnalyticsEngine';

export default function StudentProfileModule({
  sources,
  onSaveStudent,
  selectedOnetCode,
  onNavigate,
}) {
  const [name, setName] = useState('');
  const [education, setEducation] = useState('');
  const [experienceYears, setExperienceYears] = useState('0');
  const [targetOnetCode, setTargetOnetCode] = useState(selectedOnetCode || '15-2051.00');
  const [roleKeyword, setRoleKeyword] = useState('Data Scientist');
  const [skills, setSkills] = useState([]);
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [skillSearch, setSkillSearch] = useState('');

  const [projects, setProjects] = useState([]);
  const [projTitle, setProjTitle] = useState('');
  const [projSummary, setProjSummary] = useState('');

  const [errors, setErrors] = useState({});
  const [savedSuccess, setSavedSuccess] = useState(null);

  const onetLoaded = sources.onet?.status === 'loaded' && sources.onet.data;
  const jobsLoaded = sources.indiaJobs?.status === 'loaded' && Array.isArray(sources.indiaJobs.data);

  // Build real skill vocabulary strictly from loaded India job postings + O*NET software skills
  const realSkillVocabulary = useMemo(() => {
    const map = new Map();
    if (jobsLoaded) {
      const stats = analyzeIndiaJobs(sources.indiaJobs.data);
      for (const sk of stats.topSkills) {
        map.set(sk.name.toLowerCase(), {
          name: sk.name,
          source: `India Postings (${sk.count})`,
        });
      }
    }
    if (onetLoaded) {
      const sw = sources.onet.data.softwareByOcc[targetOnetCode] || [];
      for (const item of sw.slice(0, 40)) {
        const key = item.example.toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            name: item.example,
            source: item.hotTechnology ? 'O*NET Hot Tech' : 'O*NET Software',
          });
        }
      }
    }
    return Array.from(map.values());
  }, [jobsLoaded, onetLoaded, sources.indiaJobs, sources.onet, targetOnetCode]);

  const filteredVocab = useMemo(() => {
    const q = skillSearch.trim().toLowerCase();
    if (!q) return realSkillVocabulary.slice(0, 36);
    return realSkillVocabulary
      .filter((s) => s.name.toLowerCase().includes(q))
      .slice(0, 36);
  }, [realSkillVocabulary, skillSearch]);

  const toggleSkill = (skillName) => {
    setSkills((prev) => {
      const exists = prev.some((s) => s.toLowerCase() === skillName.toLowerCase());
      if (exists) return prev.filter((s) => s.toLowerCase() !== skillName.toLowerCase());
      return [...prev, skillName];
    });
    if (errors.skills) setErrors((prev) => ({ ...prev, skills: undefined }));
  };

  const handleAddCustomSkill = () => {
    const trimmed = customSkillInput.trim();
    if (!trimmed) return;
    if (!skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkills((prev) => [...prev, trimmed]);
    }
    setCustomSkillInput('');
    if (errors.skills) setErrors((prev) => ({ ...prev, skills: undefined }));
  };

  const handleAddProject = () => {
    if (!projTitle.trim()) return;
    setProjects((prev) => [
      ...prev,
      {
        title: projTitle.trim(),
        summary: projSummary.trim() || 'User-entered project.',
      },
    ]);
    setProjTitle('');
    setProjSummary('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Please enter your full name.';
    if (!education.trim()) nextErrors.education = 'Please enter your degree / education.';
    if (skills.length === 0) {
      nextErrors.skills = 'Please select or enter at least one technical skill to compare against real roles.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSavedSuccess(null);
      return;
    }

    const finalProjects = projTitle.trim()
      ? [...projects, { title: projTitle.trim(), summary: projSummary.trim() || 'User-entered project.' }]
      : projects;

    const student = {
      id: `user-${Date.now()}`,
      name: name.trim(),
      education: education.trim(),
      experienceYears: Number(experienceYears) || 0,
      targetOnetCode,
      roleKeyword: roleKeyword.trim(),
      skills,
      projects: finalProjects,
      createdAt: new Date().toISOString(),
    };

    onSaveStudent(student);
    setSavedSuccess(student);
    setErrors({});
    if (projTitle.trim()) {
      setProjects(finalProjects);
      setProjTitle('');
      setProjSummary('');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <UserPlus className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              Voluntary Student Profile Entry
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              CareerLens AI does not generate fake or synthetic student profiles. Enter your real academic details and skills below to compare against loaded{' '}
              <span className="text-sky-300 font-medium">O*NET 31.1</span> and{' '}
              <span className="text-emerald-300 font-medium">India Job Postings</span> requirements.
            </p>
          </div>
        </div>
      </div>

      {savedSuccess && (
        <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-emerald-200">
                Profile saved for {savedSuccess.name} ({savedSuccess.skills.length} skills)
              </div>
              <div className="text-xs text-emerald-300/80">
                Stored locally in your browser. View explainable skill-gap matching or learning recommendations.
              </div>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('skill-gaps')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
            >
              View Skill-Gap Analysis
            </button>
            <button
              type="button"
              onClick={() => onNavigate('learning-plan')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-emerald-200 border border-emerald-500/30 cursor-pointer"
            >
              Learning Plan
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-5 sm:p-6 space-y-6" noValidate>
        {/* Identity */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="real-student-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Full Name <span className="text-rose-400">*</span>
            </label>
            <input
              id="real-student-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors({ ...errors, name: undefined });
              }}
              placeholder="Enter your name"
              className={`w-full bg-[#090F22] border ${
                errors.name ? 'border-rose-500' : 'border-slate-700/80'
              } rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500`}
            />
            {errors.name && (
              <p className="text-xs text-rose-400 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.name}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="real-student-edu" className="block text-xs font-medium text-slate-300 mb-1.5">
              <span className="inline-flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                Education <span className="text-rose-400">*</span>
              </span>
            </label>
            <input
              id="real-student-edu"
              type="text"
              value={education}
              onChange={(e) => {
                setEducation(e.target.value);
                if (errors.education) setErrors({ ...errors, education: undefined });
              }}
              placeholder="e.g., B.Tech CSE, Final Year"
              className={`w-full bg-[#090F22] border ${
                errors.education ? 'border-rose-500' : 'border-slate-700/80'
              } rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500`}
            />
            {errors.education && (
              <p className="text-xs text-rose-400 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.education}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="real-student-exp" className="block text-xs font-medium text-slate-300 mb-1.5">
              Experience (Years)
            </label>
            <input
              id="real-student-exp"
              type="number"
              min={0}
              max={30}
              step={0.5}
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              className="w-full bg-[#090F22] border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Target O*NET Role + India Market Keyword */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Target O*NET Occupation
            </label>
            <select
              value={targetOnetCode}
              onChange={(e) => {
                const code = e.target.value;
                setTargetOnetCode(code);
                const preset = FEATURED_ONET_CODES.find((f) => f.code === code);
                if (preset) setRoleKeyword(preset.postingQuery);
              }}
              className="w-full bg-[#090F22] border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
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
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              India Job Postings Keyword Filter (for benchmarking)
            </label>
            <input
              type="text"
              value={roleKeyword}
              onChange={(e) => setRoleKeyword(e.target.value)}
              placeholder="e.g., Data Scientist, Software Engineer, SQL..."
              className="w-full bg-[#090F22] border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Skills Input */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Code2 className="w-4 h-4 text-sky-400" />
              <span>Your Technical &amp; Software Skills ({skills.length} entered)</span>
            </label>
          </div>

          {errors.skills && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errors.skills}</span>
            </div>
          )}

          {/* Selected Skills Pills */}
          {skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-[#090F22] border border-slate-800">
              {skills.map((sk) => (
                <span
                  key={sk}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-500/20 text-blue-200 border border-blue-500/35"
                >
                  <span>{sk}</span>
                  <button
                    type="button"
                    onClick={() => toggleSkill(sk)}
                    aria-label={`Remove ${sk}`}
                    className="text-blue-300 hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Add Custom Skill */}
          <div className="flex gap-2">
            <input
              type="text"
              value={customSkillInput}
              onChange={(e) => setCustomSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomSkill();
                }
              }}
              placeholder="Type any skill (e.g., Python, SQL, React, TensorFlow) and press Add..."
              className="flex-1 bg-[#090F22] border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={handleAddCustomSkill}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Skill</span>
            </button>
          </div>

          {/* Real Observed Skill Suggestions */}
          {realSkillVocabulary.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                  placeholder="Filter observed skills from India job postings & O*NET..."
                  className="w-full bg-[#090F22] border border-slate-800 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto p-1">
                {filteredVocab.map((item) => {
                  const selected = skills.some(
                    (s) => s.toLowerCase() === item.name.toLowerCase()
                  );
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => toggleSkill(item.name)}
                      className={`px-2.5 py-1 rounded-lg text-xs border transition cursor-pointer ${
                        selected
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-medium'
                          : 'bg-[#090F22] border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                      title={item.source}
                    >
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Optional Projects */}
        <div className="space-y-3 pt-2 border-t border-slate-800/80">
          <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <FolderGit2 className="w-4 h-4 text-purple-400" />
            <span>Completed Projects (Optional)</span>
          </div>
          {projects.length > 0 && (
            <div className="space-y-2">
              {projects.map((p, idx) => (
                <div
                  key={`${p.title}-${idx}`}
                  className="p-3 rounded-xl bg-[#090F22] border border-slate-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{p.title}</div>
                    <div className="text-slate-400">{p.summary}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProjects((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={projTitle}
              onChange={(e) => setProjTitle(e.target.value)}
              placeholder="Project title"
              className="sm:col-span-5 bg-[#090F22] border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              value={projSummary}
              onChange={(e) => setProjSummary(e.target.value)}
              placeholder="Short summary"
              className="sm:col-span-5 bg-[#090F22] border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={handleAddProject}
              className="sm:col-span-2 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 cursor-pointer"
            >
              + Add
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-lg shadow-blue-600/25 transition cursor-pointer"
          >
            Save Profile &amp; Compare Against Real Data
          </button>
        </div>
      </form>
    </div>
  );
}
