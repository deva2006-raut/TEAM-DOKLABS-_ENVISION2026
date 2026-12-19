import Papa from 'papaparse';

/**
 * Pure CSV / JSON / JSONL Data Ingestion Layer
 * --------------------------------------------
 * Reads only actual external/local source files or user-uploaded datasets.
 * Never falls back to synthetic or fabricated records.
 */

export function parseCsvText(text) {
  const result = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  if (result.errors?.length > 0 && result.data.length === 0) {
    throw new Error(result.errors[0].message || 'Failed to parse CSV');
  }
  return result.data || [];
}

/**
 * Parses official O*NET occupation_data.csv
 */
export function parseOnetOccupations(csvText) {
  const rows = parseCsvText(csvText);
  return rows
    .filter((r) => r['O*NET-SOC Code'] && r['Title'])
    .map((r) => ({
      code: String(r['O*NET-SOC Code']).trim(),
      title: String(r['Title']).trim(),
      description: String(r['Description'] || '').trim(),
    }));
}

/**
 * Parses official O*NET essential_skills.csv
 * Keeps Importance (IM) and Level (LV) ratings that are not suppressed/irrelevant.
 */
export function parseOnetEssentialSkills(csvText) {
  const rows = parseCsvText(csvText);
  const byOcc = {};
  let validCount = 0;

  for (const r of rows) {
    const code = r['O*NET-SOC Code']?.trim();
    const elementName = r['Element Name']?.trim();
    const scaleId = r['Scale ID']?.trim();
    const val = parseFloat(r['Data Value']);
    if (!code || !elementName || Number.isNaN(val)) continue;
    if (r['Recommend Suppress'] === 'Y' || r['Not Relevant'] === 'Y') continue;

    validCount += 1;
    if (!byOcc[code]) byOcc[code] = {};
    if (!byOcc[code][elementName]) {
      byOcc[code][elementName] = {
        elementId: r['Element ID']?.trim() || '',
        name: elementName,
        importance: null,
        level: null,
        date: r['Date']?.trim() || '',
      };
    }
    if (scaleId === 'IM') byOcc[code][elementName].importance = val;
    if (scaleId === 'LV') byOcc[code][elementName].level = val;
  }

  return { byOcc, recordCount: validCount };
}

/**
 * Parses official O*NET software_skills.csv
 */
export function parseOnetSoftwareSkills(csvText) {
  const rows = parseCsvText(csvText);
  const byOcc = {};
  const uniqueExamples = new Set();
  let validCount = 0;

  for (const r of rows) {
    const code = r['O*NET-SOC Code']?.trim();
    const example = r['Workplace Example']?.trim();
    if (!code || !example) continue;

    validCount += 1;
    uniqueExamples.add(example);
    if (!byOcc[code]) byOcc[code] = [];
    byOcc[code].push({
      example,
      elementName: r['Element Name']?.trim() || '',
      hotTechnology: r['Hot Technology']?.trim() === 'Y',
      inDemand: r['In Demand']?.trim() === 'Y',
    });
  }

  return {
    byOcc,
    uniqueExamples: Array.from(uniqueExamples).sort((a, b) => a.localeCompare(b)),
    recordCount: validCount,
  };
}

/**
 * Parses official National Career Service (NCS) Report Dashboard CSV or JSON
 */
export function parseNcsData(rawText, fileName = 'ncs_report_dashboard.csv') {
  const trimmed = rawText.trim();
  if (!trimmed) throw new Error('NCS file is empty');

  let records = [];
  if (fileName.toLowerCase().endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed);
    records = Array.isArray(parsed) ? parsed : parsed.rows || parsed.records || [];
  } else {
    records = parseCsvText(trimmed);
  }

  if (records.length === 0) throw new Error('No NCS records found in file');

  // Identify fiscal year columns dynamically (e.g. 2015-16 .. 2026-2027)
  const firstRowKeys = Object.keys(records[0]);
  const yearCols = firstRowKeys.filter((k) => /^\d{4}-\d{2,4}$/.test(k.trim()));

  const metricsSet = new Set();
  const statesSet = new Set();
  const rowsByMetric = {};
  const grandTotals = {};

  for (const row of records) {
    const metric = String(row.Metric || row.metric || 'Unknown Metric').trim();
    const state = String(row.State_UT || row.state || row.State || '').trim();
    if (!state) continue;

    const totalNum = Number(String(row.Total ?? row.total ?? 0).replace(/,/g, '')) || 0;
    const yearlyValues = yearCols.map((y) => ({
      year: y,
      value: Number(String(row[y] ?? 0).replace(/,/g, '')) || 0,
    }));

    metricsSet.add(metric);
    if (state.toLowerCase() === 'grand total') {
      grandTotals[metric] = { state, total: totalNum, yearlyValues };
    } else {
      statesSet.add(state);
      if (!rowsByMetric[metric]) rowsByMetric[metric] = [];
      rowsByMetric[metric].push({ state, total: totalNum, yearlyValues });
    }
  }

  // Sort states descending by total within each metric
  Object.values(rowsByMetric).forEach((arr) => arr.sort((a, b) => b.total - a.total));

  return {
    recordCount: records.length,
    metrics: Array.from(metricsSet),
    states: Array.from(statesSet).sort((a, b) => a.localeCompare(b)),
    yearCols,
    rowsByMetric,
    grandTotals,
  };
}

/**
 * Parses India Job Postings JSONL, JSON, or CSV into normalized real job records.
 */
export function parseIndiaJobsData(rawText, fileName = 'india_naukri_jobs.jsonl') {
  const trimmed = rawText.trim();
  if (!trimmed) throw new Error('Job postings file is empty');

  let rawRows = [];
  const lowerName = fileName.toLowerCase();

  if (lowerName.endsWith('.jsonl') || (!trimmed.startsWith('[') && !trimmed.startsWith('{') && trimmed.split('\n')[0]?.trim().startsWith('{'))) {
    const lines = trimmed.split(/\r?\n/);
    for (const line of lines) {
      if (!line.trim()) continue;
      rawRows.push(JSON.parse(line));
    }
  } else if (lowerName.endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    rawRows = Array.isArray(parsed) ? parsed : parsed.jobs || parsed.records || parsed.data || [];
  } else {
    rawRows = parseCsvText(trimmed);
  }

  const normalized = [];
  for (const r of rawRows) {
    const title = String(r.title || r.job_title || r.role || r.Title || '').trim();
    const companyName = String(r.companyName || r.company || r.Company || '').trim();
    if (!title && !companyName) continue;

    const rawSkills = r.tagsAndSkills ?? r.skills ?? r.Skills ?? '';
    const skills = Array.isArray(rawSkills)
      ? rawSkills.map((s) => String(s).trim()).filter(Boolean)
      : String(rawSkills)
          .split(/[,;|]/)
          .map((s) => s.trim())
          .filter(Boolean);

    const rawLoc = String(r.location || r.city || r.Location || '').trim();
    const locations = rawLoc
      ? rawLoc
          .split(/[,;/]/)
          .map((l) => l.trim())
          .filter(Boolean)
      : [];

    const experience = String(r.experience || r.Experience || '').trim() || 'Not specified';
    const salary = String(r.salary || r.Salary || '').trim() || 'Not disclosed';

    normalized.push({
      jobId: String(r.jobId || r.id || normalized.length + 1),
      title: title || 'Untitled Role',
      companyName: companyName || 'Undisclosed Employer',
      location: rawLoc || 'Location not specified',
      locations,
      salary,
      experience,
      skills,
      createdDate: String(r.createdDate || r.posted_date || r.date || '').trim(),
      jdURL: String(r.jdURL || r.url || '').trim(),
      mode: String(r.mode || r.work_mode || '').trim(),
      sourceDataset: String(r.sourceDataset || fileName),
    });
  }

  if (normalized.length === 0) {
    throw new Error('No valid job posting records parsed from file');
  }

  return normalized;
}

/**
 * Loads all bundled real datasets from /public/data/ (no synthetic fallback!).
 * If any individual file is missing or fails, returns status: 'unavailable' for that source.
 */
export async function loadBundledRealSources() {
  let manifest = null;
  try {
    const mRes = await fetch('/data/sources_manifest.json');
    if (mRes.ok) manifest = await mRes.json();
  } catch {
    manifest = null;
  }

  // 1. Load NCS
  let ncsState;
  try {
    const res = await fetch('/data/ncs_report_dashboard.csv');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const parsed = parseNcsData(text, 'ncs_report_dashboard.csv');
    ncsState = {
      status: 'loaded',
      error: null,
      data: parsed,
      meta: {
        name: manifest?.sources?.ncs?.name || 'National Career Service (NCS) — Official Report Dashboard',
        publisher: manifest?.sources?.ncs?.publisher || 'Ministry of Labour & Employment, Government of India',
        originalUrl: manifest?.sources?.ncs?.originalUrl || 'https://ncs.gov.in/NCSReportDashboard',
        lastUpdated: manifest?.sources?.ncs?.lastUpdated || 'Unknown',
        coverage: manifest?.sources?.ncs?.coverage || `${parsed.states.length} States/UTs`,
        license: manifest?.sources?.ncs?.license || 'Government of India Portal Public Dashboard (Static Snapshot)',
        recordCount: parsed.recordCount,
        isLiveApi: false,
      },
    };
  } catch (err) {
    ncsState = {
      status: 'unavailable',
      error: err.message || 'Source unavailable',
      data: null,
      meta: {
        name: 'National Career Service (NCS) — Official Report Dashboard',
        publisher: 'Ministry of Labour & Employment, Government of India',
        originalUrl: 'https://ncs.gov.in/NCSReportDashboard',
        lastUpdated: 'Unavailable',
        coverage: 'Unavailable',
        license: 'Government of India Portal Public Dashboard',
        recordCount: 0,
        isLiveApi: false,
      },
    };
  }

  // 2. Load O*NET 31.1
  let onetState;
  try {
    const [occRes, essRes, softRes] = await Promise.all([
      fetch('/data/onet_occupation_data.csv'),
      fetch('/data/onet_essential_skills.csv'),
      fetch('/data/onet_software_skills.csv'),
    ]);
    if (!occRes.ok || !essRes.ok || !softRes.ok) {
      throw new Error('One or more O*NET CSV files could not be loaded');
    }
    const [occText, essText, softText] = await Promise.all([
      occRes.text(),
      essRes.text(),
      softRes.text(),
    ]);

    const occupations = parseOnetOccupations(occText);
    const essential = parseOnetEssentialSkills(essText);
    const software = parseOnetSoftwareSkills(softText);

    const totalRecords = occupations.length + essential.recordCount + software.recordCount;

    onetState = {
      status: 'loaded',
      error: null,
      data: {
        occupations,
        essentialByOcc: essential.byOcc,
        softwareByOcc: software.byOcc,
        uniqueSoftwareSkills: software.uniqueExamples,
        counts: {
          occupations: occupations.length,
          essentialRatings: essential.recordCount,
          softwareSkills: software.recordCount,
        },
      },
      meta: {
        name: manifest?.sources?.onet?.name || 'O*NET 31.1 Database',
        publisher: manifest?.sources?.onet?.publisher || 'USDOL/ETA O*NET Resource Center',
        originalUrl: manifest?.sources?.onet?.originalUrl || 'https://www.onetcenter.org/database.html',
        lastUpdated: manifest?.sources?.onet?.lastUpdated || 'Unknown',
        coverage: `${occupations.length.toLocaleString()} occupations, ${essential.recordCount.toLocaleString()} essential skill ratings, ${software.recordCount.toLocaleString()} software skill records`,
        license: manifest?.sources?.onet?.license || 'CC BY 4.0',
        recordCount: totalRecords,
        isLiveApi: false,
      },
    };
  } catch (err) {
    onetState = {
      status: 'unavailable',
      error: err.message || 'Source unavailable',
      data: null,
      meta: {
        name: 'O*NET 31.1 Database',
        publisher: 'USDOL/ETA O*NET Resource Center',
        originalUrl: 'https://www.onetcenter.org/database.html',
        lastUpdated: 'Unavailable',
        coverage: 'Unavailable',
        license: 'CC BY 4.0',
        recordCount: 0,
        isLiveApi: false,
      },
    };
  }

  // 3. Load Verified India Job Postings
  let indiaJobsState;
  try {
    const res = await fetch('/data/india_naukri_jobs.jsonl');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const jobs = parseIndiaJobsData(text, 'india_naukri_jobs.jsonl');
    indiaJobsState = {
      status: 'loaded',
      error: null,
      data: jobs,
      meta: {
        name: manifest?.sources?.indiaJobs?.name || 'Naukri India Job Postings Dataset',
        publisher: manifest?.sources?.indiaJobs?.publisher || 'Hugging Face Hub (muhammetakkurt/naukri-jobs-dataset)',
        originalUrl: manifest?.sources?.indiaJobs?.originalUrl || 'https://huggingface.co/datasets/muhammetakkurt/naukri-jobs-dataset',
        lastUpdated: manifest?.sources?.indiaJobs?.lastUpdated || 'Unknown',
        coverage: `${jobs.length.toLocaleString()} verified Indian job postings with title, company, location, salary, experience & skills`,
        license: manifest?.sources?.indiaJobs?.license || 'CC BY-NC 4.0',
        recordCount: jobs.length,
        isLiveApi: false,
      },
    };
  } catch (err) {
    indiaJobsState = {
      status: 'unavailable',
      error: err.message || 'Source unavailable',
      data: null,
      meta: {
        name: 'Naukri India Job Postings Dataset',
        publisher: 'Hugging Face Hub (muhammetakkurt/naukri-jobs-dataset)',
        originalUrl: 'https://huggingface.co/datasets/muhammetakkurt/naukri-jobs-dataset',
        lastUpdated: 'Unavailable',
        coverage: 'Unavailable',
        license: 'CC BY-NC 4.0',
        recordCount: 0,
        isLiveApi: false,
      },
    };
  }

  return {
    ncs: ncsState,
    onet: onetState,
    indiaJobs: indiaJobsState,
  };
}
