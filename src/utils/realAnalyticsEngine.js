/**
 * Real-Data Analytics & Explainable Skill-Gap Engine
 * --------------------------------------------------
 * Every observed metric is computed strictly from loaded CSV/JSON/JSONL sources.
 * Calculated recommendations are explicitly labelled as rule-based outputs
 * derived from comparing user-entered skills against O*NET and India job postings.
 */

export const FEATURED_ONET_CODES = [
  { code: '15-2051.00', label: 'Data Scientists', postingQuery: 'Data Scientist' },
  { code: '15-2051.01', label: 'Business Intelligence Analysts', postingQuery: 'Data Analyst' },
  { code: '15-1252.00', label: 'Software Developers', postingQuery: 'Software' },
  { code: '15-1254.00', label: 'Web Developers', postingQuery: 'Web Developer' },
  { code: '15-1212.00', label: 'Information Security Analysts', postingQuery: 'Security' },
  { code: '15-1242.00', label: 'Database Administrators', postingQuery: 'SQL' },
  { code: '15-1211.00', label: 'Computer Systems Analysts', postingQuery: 'Analyst' },
];

export function normalizeSkillName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\.js\b/g, 'js')
    .replace(/microsoft\s+/g, '')
    .replace(/apache\s+/g, '')
    .replace(/[^a-z0-9+#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const ALIAS_MAP = {
  reactjs: 'react',
  'react js': 'react',
  nodejs: 'node',
  'node js': 'node',
  'power bi': 'powerbi',
  postgresql: 'postgres',
  'ms excel': 'excel',
  'microsoft excel': 'excel',
  'scikit learn': 'sklearn',
  'machine learning': 'ml',
  'artificial intelligence': 'ai',
  'natural language processing': 'nlp',
  javascript: 'js',
  typescript: 'ts',
  'c sharp': 'c#',
};

export function canonicalSkillKey(name) {
  const norm = normalizeSkillName(name);
  return ALIAS_MAP[norm] || norm;
}

export function skillsMatch(studentSkill, targetSkill) {
  const a = canonicalSkillKey(studentSkill);
  const b = canonicalSkillKey(targetSkill);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 4 && b.includes(a)) return true;
  if (b.length >= 4 && a.includes(b)) return true;
  return false;
}

export function parseExperienceBracket(expStr) {
  const s = String(expStr || '').toLowerCase();
  const match = s.match(/(\d+)\s*(?:-|to)?\s*(\d+)?\s*yr/);
  if (!match) return 'Not specified';
  const minYrs = parseInt(match[1], 10);
  if (minYrs <= 1) return '0–1 Yrs (Entry)';
  if (minYrs <= 3) return '2–3 Yrs (Junior)';
  if (minYrs <= 6) return '4–6 Yrs (Mid)';
  return '7+ Yrs (Senior)';
}

export function extractFilterOptions(jobs) {
  if (!Array.isArray(jobs) || jobs.length === 0) {
    return { locations: [], skills: [], experienceBrackets: [], companies: [] };
  }

  const locCounts = new Map();
  const skillCounts = new Map();
  const expCounts = new Map();
  const compCounts = new Map();

  for (const job of jobs) {
    for (const loc of job.locations || []) {
      if (loc && loc.toLowerCase() !== 'location not specified') {
        locCounts.set(loc, (locCounts.get(loc) || 0) + 1);
      }
    }
    for (const sk of job.skills || []) {
      skillCounts.set(sk, (skillCounts.get(sk) || 0) + 1);
    }
    const bracket = parseExperienceBracket(job.experience);
    expCounts.set(bracket, (expCounts.get(bracket) || 0) + 1);

    if (job.companyName && job.companyName !== 'Undisclosed Employer') {
      compCounts.set(job.companyName, (compCounts.get(job.companyName) || 0) + 1);
    }
  }

  return {
    locations: Array.from(locCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 40)
      .map(([name, count]) => ({ name, count })),
    skills: Array.from(skillCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 60)
      .map(([name, count]) => ({ name, count })),
    experienceBrackets: Array.from(expCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count })),
    companies: Array.from(compCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30)
      .map(([name, count]) => ({ name, count })),
  };
}

export function filterIndiaJobs(jobs, filters = {}) {
  if (!Array.isArray(jobs)) return [];
  const { roleQuery = '', location = 'All', experienceBracket = 'All', skill = 'All' } = filters;
  const q = roleQuery.trim().toLowerCase();

  return jobs.filter((job) => {
    if (q) {
      const hay = `${job.title} ${job.companyName} ${(job.skills || []).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (location && location !== 'All') {
      const hasLoc = (job.locations || []).some(
        (l) => l.toLowerCase() === location.toLowerCase()
      );
      if (!hasLoc) return false;
    }
    if (experienceBracket && experienceBracket !== 'All') {
      if (parseExperienceBracket(job.experience) !== experienceBracket) return false;
    }
    if (skill && skill !== 'All') {
      const hasSkill = (job.skills || []).some(
        (s) => s.toLowerCase() === skill.toLowerCase()
      );
      if (!hasSkill) return false;
    }
    return true;
  });
}

export function analyzeIndiaJobs(filteredJobs) {
  if (!Array.isArray(filteredJobs) || filteredJobs.length === 0) {
    return {
      count: 0,
      topSkills: [],
      topLocations: [],
      topCompanies: [],
      experienceDistribution: [],
      disclosedSalaryCount: 0,
    };
  }

  const skillMap = new Map();
  const locMap = new Map();
  const compMap = new Map();
  const expMap = new Map();
  let disclosedSalaryCount = 0;

  for (const job of filteredJobs) {
    // Deduplicate skills within same posting so % reflects share of postings requiring skill
    const seenJobSkills = new Set();
    for (const sk of job.skills || []) {
      const clean = sk.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!seenJobSkills.has(key)) {
        seenJobSkills.add(key);
        const existing = skillMap.get(key) || { name: clean, count: 0 };
        existing.count += 1;
        skillMap.set(key, existing);
      }
    }

    for (const loc of job.locations || []) {
      if (!loc) continue;
      locMap.set(loc, (locMap.get(loc) || 0) + 1);
    }

    if (job.companyName && job.companyName !== 'Undisclosed Employer') {
      compMap.set(job.companyName, (compMap.get(job.companyName) || 0) + 1);
    }

    const exp = parseExperienceBracket(job.experience);
    expMap.set(exp, (expMap.get(exp) || 0) + 1);

    if (job.salary && !job.salary.toLowerCase().includes('not disclosed')) {
      disclosedSalaryCount += 1;
    }
  }

  const total = filteredJobs.length;
  const topSkills = Array.from(skillMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 25)
    .map((s) => ({
      ...s,
      percent: Math.round((s.count / total) * 100),
    }));

  const topLocations = Array.from(locMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([name, count]) => ({ name, count, percent: Math.round((count / total) * 100) }));

  const topCompanies = Array.from(compMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([name, count]) => ({ name, count }));

  const experienceDistribution = Array.from(expMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count, percent: Math.round((count / total) * 100) }));

  return {
    count: total,
    topSkills,
    topLocations,
    topCompanies,
    experienceDistribution,
    disclosedSalaryCount,
  };
}

export function getOnetRoleProfile(onetData, socCode) {
  if (!onetData) return null;
  const occ =
    onetData.occupations.find((o) => o.code === socCode) || onetData.occupations[0];
  if (!occ) return null;

  const essentialObj = onetData.essentialByOcc[occ.code] || {};
  const essentialSkills = Object.values(essentialObj)
    .filter((s) => s.importance !== null)
    .sort((a, b) => (b.importance || 0) - (a.importance || 0));

  const rawSoftware = onetData.softwareByOcc[occ.code] || [];
  // Deduplicate workplace examples while preserving Hot/InDemand flags
  const swMap = new Map();
  for (const item of rawSoftware) {
    const k = item.example.toLowerCase();
    const prev = swMap.get(k);
    if (!prev) {
      swMap.set(k, { ...item });
    } else {
      prev.hotTechnology = prev.hotTechnology || item.hotTechnology;
      prev.inDemand = prev.inDemand || item.inDemand;
    }
  }

  const softwareSkills = Array.from(swMap.values()).sort((a, b) => {
    const scoreA = (a.inDemand ? 2 : 0) + (a.hotTechnology ? 1 : 0);
    const scoreB = (b.inDemand ? 2 : 0) + (b.hotTechnology ? 1 : 0);
    return scoreB - scoreA || a.example.localeCompare(b.example);
  });

  return {
    occupation: occ,
    essentialSkills,
    softwareSkills,
  };
}

/**
 * Compares a real user-entered student profile against:
 *  1. Real O*NET occupation software & essential skills (if O*NET loaded)
 *  2. Real filtered India job postings top skills (if India Jobs loaded)
 * Returns explainable gaps and concrete learning recommendations.
 */
export function evaluateStudentAgainstRealData({
  student,
  onetProfile,
  filteredJobs,
}) {
  const studentSkills = Array.isArray(student?.skills) ? student.skills : [];

  // 1. Evaluate against Real India Job Postings
  let marketResult = null;
  if (Array.isArray(filteredJobs) && filteredJobs.length > 0) {
    const analysis = analyzeIndiaJobs(filteredJobs);
    const benchmarkSkills = analysis.topSkills.slice(0, 15);
    const totalWeight = benchmarkSkills.reduce((s, sk) => s + sk.count, 0);
    let matchedWeight = 0;
    const matched = [];
    const missing = [];

    for (const req of benchmarkSkills) {
      const matchedBy = studentSkills.find((ss) => skillsMatch(ss, req.name));
      if (matchedBy) {
        matchedWeight += req.count;
        matched.push({
          name: req.name,
          matchedStudentSkill: matchedBy,
          postingCount: req.count,
          postingPercent: req.percent,
        });
      } else {
        missing.push({
          name: req.name,
          postingCount: req.count,
          postingPercent: req.percent,
        });
      }
    }

    const coveragePercent =
      totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 100) : 0;

    marketResult = {
      postingsAnalyzed: filteredJobs.length,
      benchmarkCount: benchmarkSkills.length,
      coveragePercent,
      matched,
      missing,
    };
  }

  // 2. Evaluate against Real O*NET Occupation Software & Essential Skills
  let onetResult = null;
  if (onetProfile) {
    const swList = onetProfile.softwareSkills || [];
    // Focus benchmark on In Demand / Hot Technologies (or top 25 if fewer)
    const prioritizedSw = swList.filter((s) => s.inDemand || s.hotTechnology);
    const swBenchmark = (prioritizedSw.length > 0 ? prioritizedSw : swList).slice(0, 25);

    const matchedSw = [];
    const missingSw = [];
    for (const sw of swBenchmark) {
      const matchedBy = studentSkills.find((ss) => skillsMatch(ss, sw.example));
      if (matchedBy) {
        matchedSw.push({ ...sw, matchedStudentSkill: matchedBy });
      } else {
        missingSw.push(sw);
      }
    }

    const swCoveragePercent =
      swBenchmark.length > 0
        ? Math.round((matchedSw.length / swBenchmark.length) * 100)
        : null;

    // Essential skills (cognitive/applied skills from O*NET IM ratings)
    const essBenchmark = (onetProfile.essentialSkills || []).slice(0, 12);
    const essMatched = [];
    const essMissing = [];
    for (const es of essBenchmark) {
      const matchedBy = studentSkills.find((ss) => skillsMatch(ss, es.name));
      if (matchedBy) {
        essMatched.push({ ...es, matchedStudentSkill: matchedBy });
      } else {
        essMissing.push(es);
      }
    }

    onetResult = {
      occupation: onetProfile.occupation,
      softwareBenchmarkCount: swBenchmark.length,
      softwareCoveragePercent: swCoveragePercent,
      matchedSoftware: matchedSw,
      missingSoftware: missingSw,
      essentialSkills: essBenchmark,
      matchedEssential: essMatched,
      missingEssential: essMissing,
    };
  }

  // Combined explainable score (only computed from sources actually loaded!)
  let overallMatchPercent = null;
  let formulaDescription = 'Data unavailable';

  if (marketResult && onetResult && onetResult.softwareCoveragePercent !== null) {
    overallMatchPercent = Math.round(
      marketResult.coveragePercent * 0.65 + onetResult.softwareCoveragePercent * 0.35
    );
    formulaDescription =
      '0.65 × India Job Posting Skill Coverage (frequency-weighted) + 0.35 × O*NET Priority Software Match';
  } else if (marketResult) {
    overallMatchPercent = marketResult.coveragePercent;
    formulaDescription =
      '1.00 × India Job Posting Skill Coverage (O*NET benchmark unavailable or empty)';
  } else if (onetResult && onetResult.softwareCoveragePercent !== null) {
    overallMatchPercent = onetResult.softwareCoveragePercent;
    formulaDescription =
      '1.00 × O*NET Priority Software Match (India Job Postings filter has 0 records)';
  }

  // Merge prioritized missing skills across both real sources for explainable recommendations
  const combinedGapsMap = new Map();
  if (marketResult) {
    for (const m of marketResult.missing) {
      const key = canonicalSkillKey(m.name);
      combinedGapsMap.set(key, {
        name: m.name,
        postingCount: m.postingCount,
        postingPercent: m.postingPercent,
        postingsAnalyzed: marketResult.postingsAnalyzed,
        onetHot: false,
        onetInDemand: false,
        onetCategory: null,
        priorityScore: m.postingPercent * 2 + m.postingCount * 0.05,
      });
    }
  }
  if (onetResult) {
    for (const sw of onetResult.missingSoftware) {
      const key = canonicalSkillKey(sw.example);
      const existing = combinedGapsMap.get(key);
      if (existing) {
        existing.onetHot = existing.onetHot || sw.hotTechnology;
        existing.onetInDemand = existing.onetInDemand || sw.inDemand;
        existing.onetCategory = sw.elementName;
        existing.priorityScore += (sw.inDemand ? 30 : 0) + (sw.hotTechnology ? 20 : 10);
      } else {
        combinedGapsMap.set(key, {
          name: sw.example,
          postingCount: 0,
          postingPercent: 0,
          postingsAnalyzed: marketResult?.postingsAnalyzed || 0,
          onetHot: sw.hotTechnology,
          onetInDemand: sw.inDemand,
          onetCategory: sw.elementName,
          priorityScore: (sw.inDemand ? 30 : 0) + (sw.hotTechnology ? 20 : 10),
        });
      }
    }
  }

  const prioritizedGaps = Array.from(combinedGapsMap.values())
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 12)
    .map((gap, idx) => {
      const evidenceParts = [];
      if (gap.postingCount > 0) {
        evidenceParts.push(
          `Observed in ${gap.postingCount} of ${gap.postingsAnalyzed} filtered India postings (${gap.postingPercent}%)`
        );
      }
      if (gap.onetInDemand || gap.onetHot) {
        const flags = [
          gap.onetInDemand ? 'O*NET In-Demand' : null,
          gap.onetHot ? 'O*NET Hot Technology' : null,
        ]
          .filter(Boolean)
          .join(' & ');
        evidenceParts.push(
          `${flags} for ${onetResult.occupation.title} (${gap.onetCategory || 'Software Skill'})`
        );
      } else if (gap.onetCategory) {
        evidenceParts.push(`Listed in O*NET Software Skills (${gap.onetCategory})`);
      }

      const priority =
        idx < 3 || gap.postingPercent >= 25 || gap.onetInDemand
          ? 'P1 — High Market Priority'
          : idx < 7
          ? 'P2 — Core Role Requirement'
          : 'P3 — Supporting Skill';

      return {
        ...gap,
        rank: idx + 1,
        priority,
        evidence: evidenceParts.join(' • '),
        recommendedAction: `Build a documented portfolio artifact demonstrating ${gap.name} applied to a ${
          onetResult?.occupation?.title || 'target role'
        } workflow, and validate against real job descriptions referencing ${gap.name}.`,
      };
    });

  return {
    studentSkillsCount: studentSkills.length,
    overallMatchPercent,
    formulaDescription,
    marketResult,
    onetResult,
    prioritizedGaps,
  };
}
