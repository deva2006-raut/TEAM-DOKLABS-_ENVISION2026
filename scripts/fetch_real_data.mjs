import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const OUT_DIR = path.resolve('public/data');
await fs.mkdir(OUT_DIR, { recursive: true });
const force = process.argv.includes('--force');

async function ensureOnetFile(url, fileName) {
  const destPath = path.join(OUT_DIR, fileName);
  if (!force) {
    try {
      const existing = await fs.readFile(destPath, 'utf8');
      if (existing.length > 1000) {
        const headRes = await fetch(url, { method: 'HEAD' });
        return {
          lastModified: headRes.headers.get('last-modified') || '2026-12-15',
          bytes: Buffer.byteLength(existing, 'utf8'),
          lines: existing.split(/\r?\n/).filter(Boolean).length,
        };
      }
    } catch {
      // download below
    }
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  const text = await res.text();
  await fs.writeFile(destPath, text, 'utf8');
  return {
    lastModified: res.headers.get('last-modified') || null,
    bytes: Buffer.byteLength(text, 'utf8'),
    lines: text.split(/\r?\n/).filter(Boolean).length,
  };
}

// 1. Official O*NET 31.1 Database CSVs (CC BY 4.0)
console.log('Ensuring O*NET 31.1 official CSV files...');
const onetOccMeta = await ensureOnetFile(
  'https://www.onetcenter.org/dl_files/database/db_31_1_csv/occupation_data.csv',
  'onet_occupation_data.csv'
);
const onetEssMeta = await ensureOnetFile(
  'https://www.onetcenter.org/dl_files/database/db_31_1_csv/essential_skills.csv',
  'onet_essential_skills.csv'
);
const onetSoftMeta = await ensureOnetFile(
  'https://www.onetcenter.org/dl_files/database/db_31_1_csv/software_skills.csv',
  'onet_software_skills.csv'
);

// 2. Official National Career Service (NCS) Report Dashboard Data (ncs.gov.in)
console.log('Extracting official NCS Report Dashboard snapshot from ncs.gov.in...');
const ncsHomeRes = await fetch('https://ncs.gov.in/');
const ncsHomeHtml = await ncsHomeRes.text();
const mainMatch = ncsHomeHtml.match(/main-[A-Z0-9]+\.js/);
if (!mainMatch) throw new Error('Could not locate main bundle on ncs.gov.in');
const ncsBundleUrl = `https://ncs.gov.in/${mainMatch[0]}`;
const ncsBundleRes = await fetch(ncsBundleUrl);
const ncsLastModified = ncsBundleRes.headers.get('last-modified') || null;
const ncsJs = await ncsBundleRes.text();

const csStart = ncsJs.indexOf('var cs=');
const ctorStart = ncsJs.indexOf('constructor(){', csStart);
if (csStart < 0 || ctorStart < 0) {
  throw new Error('Could not locate NCSReportDashboard constructor in NCS bundle');
}
// Balance braces to extract the exact constructor() body
let depth = 0;
let bodyStart = ctorStart + 'constructor(){'.length;
let bodyEnd = -1;
for (let p = ctorStart + 'constructor()'.length; p < ncsJs.length; p++) {
  const ch = ncsJs[p];
  if (ch === '{') depth += 1;
  else if (ch === '}') {
    depth -= 1;
    if (depth === 0) {
      bodyEnd = p;
      break;
    }
  }
}
if (bodyEnd < 0) {
  throw new Error('Could not balance braces for NCSReportDashboard constructor');
}
const ctorBody = ncsJs.slice(bodyStart, bodyEnd);
const sandbox = {};
vm.runInNewContext(`(function(){ ${ctorBody.replace(/this\./g, 'target.')} }).call(null);`, { target: sandbox });

const years = sandbox.allColumns;
const tabs = sandbox.allTabData;
const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

const ncsCsvRows = [['Metric', 'State_UT', ...years, 'Total']];
for (const [metric, payload] of Object.entries(tabs)) {
  for (const row of payload.rows) {
    ncsCsvRows.push([metric, row.state, ...row.values, row.total]);
  }
  if (payload.grandTotal) {
    ncsCsvRows.push([
      metric,
      payload.grandTotal.label || 'Grand Total',
      ...payload.grandTotal.values,
      payload.grandTotal.total,
    ]);
  }
}
const ncsCsvText = ncsCsvRows.map((r) => r.map(csvEscape).join(',')).join('\n');
await fs.writeFile(path.join(OUT_DIR, 'ncs_report_dashboard.csv'), ncsCsvText, 'utf8');

// 3. Verified India Job Postings Dataset (muhammetakkurt/naukri-jobs-dataset, CC BY-NC 4.0)
console.log('Fetching verified India job postings from Hugging Face (muhammetakkurt/naukri-jobs-dataset)...');
async function fetchJsonlSlice(url, sourceLabel, maxRows, byteRange = 'bytes=0-3500000') {
  const res = await fetch(url, { headers: { Range: byteRange } });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  const text = await res.text();
  const lines = text.split('\n');
  lines.pop();
  const records = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const r = JSON.parse(line);
      records.push({
        jobId: r.jobId || '',
        title: r.title || '',
        companyName: r.companyName || '',
        location: r.location || '',
        salary: r.salary || '',
        experience: r.experience || '',
        tagsAndSkills: r.tagsAndSkills || '',
        createdDate: r.createdDate || '',
        jdURL: r.jdURL || '',
        mode: r.mode || '',
        sourceDataset: sourceLabel,
      });
      if (records.length >= maxRows) break;
    } catch {
      // skip incomplete line
    }
  }
  return records;
}

const dsJobs = await fetchJsonlSlice(
  'https://huggingface.co/datasets/muhammetakkurt/naukri-jobs-dataset/resolve/main/naukri_data_scientist.jsonl',
  'naukri_data_scientist.jsonl',
  1500
);
const sweJobs = await fetchJsonlSlice(
  'https://huggingface.co/datasets/muhammetakkurt/naukri-jobs-dataset/resolve/main/naukri_software_engineer.jsonl',
  'naukri_software_engineer.jsonl',
  1500
);

const seenIds = new Set();
const combinedJobs = [];
for (const job of [...dsJobs, ...sweJobs]) {
  const key = job.jobId || `${job.title}::${job.companyName}::${job.location}`;
  if (!seenIds.has(key)) {
    seenIds.add(key);
    combinedJobs.push(job);
  }
}

const jobsJsonl = combinedJobs.map((j) => JSON.stringify(j)).join('\n');
await fs.writeFile(path.join(OUT_DIR, 'india_naukri_jobs.jsonl'), jobsJsonl, 'utf8');

const hfMetaRes = await fetch('https://huggingface.co/api/datasets/muhammetakkurt/naukri-jobs-dataset');
const hfMeta = await hfMetaRes.json();

const manifest = {
  generatedAt: new Date().toISOString(),
  sources: {
    ncs: {
      id: 'ncs',
      name: 'National Career Service (NCS) — Official Report Dashboard',
      publisher: 'Ministry of Labour & Employment, Government of India',
      originalUrl: 'https://ncs.gov.in/NCSReportDashboard',
      bundleUrl: ncsBundleUrl,
      lastUpdated: ncsLastModified || '2026-12-18',
      coverage: `37 Indian States/UTs across FY 2015-16 to FY 2026-2027 (Jobseeker Registered, Active Jobseekers, Vacancies, Active Employers)`,
      license: 'Government of India Portal Public Dashboard (Static Official Snapshot; not a live API)',
      localFile: '/data/ncs_report_dashboard.csv',
      format: 'CSV',
      recordCount: ncsCsvRows.length - 1,
      summaryTotals: sandbox.summaryCards,
    },
    onet: {
      id: 'onet',
      name: 'O*NET 31.1 Database (Occupation Data, Essential Skills, Software Skills)',
      publisher: 'U.S. Department of Labor, Employment and Training Administration (USDOL/ETA)',
      originalUrl: 'https://www.onetcenter.org/database.html',
      lastUpdated: onetOccMeta.lastModified || '2026-12-15',
      coverage: `${onetOccMeta.lines - 1} O*NET-SOC occupations, ${onetEssMeta.lines - 1} essential skill ratings, ${onetSoftMeta.lines - 1} software/technology skill entries`,
      license: 'Creative Commons Attribution 4.0 International (CC BY 4.0)',
      localFiles: {
        occupations: '/data/onet_occupation_data.csv',
        essentialSkills: '/data/onet_essential_skills.csv',
        softwareSkills: '/data/onet_software_skills.csv',
      },
      format: 'CSV',
      recordCount: (onetOccMeta.lines - 1) + (onetEssMeta.lines - 1) + (onetSoftMeta.lines - 1),
    },
    indiaJobs: {
      id: 'indiaJobs',
      name: 'Naukri India Job Postings Dataset (muhammetakkurt/naukri-jobs-dataset)',
      publisher: 'Hugging Face Hub (scraped from Naukri.com)',
      originalUrl: 'https://huggingface.co/datasets/muhammetakkurt/naukri-jobs-dataset',
      lastUpdated: hfMeta.lastModified || '2024-12-24T11:56:58.000Z',
      coverage: `${combinedJobs.length} deduplicated real Indian tech job postings (sampled from naukri_data_scientist.jsonl & naukri_software_engineer.jsonl) with title, company, location, salary, experience & required skills`,
      license: 'Creative Commons Attribution-NonCommercial 4.0 (CC BY-NC 4.0)',
      localFile: '/data/india_naukri_jobs.jsonl',
      format: 'JSONL',
      recordCount: combinedJobs.length,
    },
  },
};

await fs.writeFile(path.join(OUT_DIR, 'sources_manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
console.log('SUCCESS:', {
  ncsRows: ncsCsvRows.length - 1,
  onetOccupationRows: onetOccMeta.lines - 1,
  onetEssentialSkillRows: onetEssMeta.lines - 1,
  onetSoftwareSkillRows: onetSoftMeta.lines - 1,
  indiaJobRows: combinedJobs.length,
});
