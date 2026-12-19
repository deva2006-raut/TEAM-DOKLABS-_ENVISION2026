import React, { useState } from 'react';
import {
  Database,
  ExternalLink,
  Upload,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Link2,
} from 'lucide-react';
import {
  parseNcsData,
  parseIndiaJobsData,
  parseOnetOccupations,
  parseOnetEssentialSkills,
  parseOnetSoftwareSkills,
} from '../utils/dataIngestion';

export default function DataSourcesModule({
  sources,
  onUpdateSource,
  onUnloadSource,
  onReloadAll,
}) {
  const [importError, setImportError] = useState(null);
  const [importStatus, setImportStatus] = useState(null);
  const [urlInput, setUrlInput] = useState('');
  const [urlTarget, setUrlTarget] = useState('indiaJobs');
  const [fetchingUrl, setFetchingUrl] = useState(false);

  const sourceList = [
    { key: 'ncs', state: sources.ncs },
    { key: 'onet', state: sources.onet },
    { key: 'indiaJobs', state: sources.indiaJobs },
  ];

  const handleFileUpload = async (sourceKey, file, onetSubType = null) => {
    if (!file) return;
    setImportError(null);
    setImportStatus(null);
    try {
      const text = await file.text();
      if (sourceKey === 'ncs') {
        const parsed = parseNcsData(text, file.name);
        onUpdateSource('ncs', {
          status: 'loaded',
          error: null,
          data: parsed,
          meta: {
            ...sources.ncs.meta,
            name: `User-Imported NCS File (${file.name})`,
            lastUpdated: new Date(file.lastModified).toISOString(),
            coverage: `${parsed.states.length} States/UTs across ${parsed.metrics.length} metrics`,
            recordCount: parsed.recordCount,
            isLiveApi: false,
          },
        });
        setImportStatus(`Imported ${parsed.recordCount} NCS records from ${file.name}.`);
      } else if (sourceKey === 'indiaJobs') {
        const jobs = parseIndiaJobsData(text, file.name);
        onUpdateSource('indiaJobs', {
          status: 'loaded',
          error: null,
          data: jobs,
          meta: {
            ...sources.indiaJobs.meta,
            name: `User-Imported Job Postings (${file.name})`,
            lastUpdated: new Date(file.lastModified).toISOString(),
            coverage: `${jobs.length.toLocaleString()} job postings parsed from ${file.name}`,
            recordCount: jobs.length,
            isLiveApi: false,
          },
        });
        setImportStatus(`Imported ${jobs.length.toLocaleString()} job postings from ${file.name}.`);
      } else if (sourceKey === 'onet') {
        const prevData = sources.onet.data || {
          occupations: [],
          essentialByOcc: {},
          softwareByOcc: {},
          uniqueSoftwareSkills: [],
          counts: { occupations: 0, essentialRatings: 0, softwareSkills: 0 },
        };
        const nextData = { ...prevData, counts: { ...prevData.counts } };
        if (onetSubType === 'occupations') {
          const occs = parseOnetOccupations(text);
          nextData.occupations = occs;
          nextData.counts.occupations = occs.length;
        } else if (onetSubType === 'essential') {
          const ess = parseOnetEssentialSkills(text);
          nextData.essentialByOcc = ess.byOcc;
          nextData.counts.essentialRatings = ess.recordCount;
        } else if (onetSubType === 'software') {
          const sw = parseOnetSoftwareSkills(text);
          nextData.softwareByOcc = sw.byOcc;
          nextData.uniqueSoftwareSkills = sw.uniqueExamples;
          nextData.counts.softwareSkills = sw.recordCount;
        }
        const total =
          nextData.counts.occupations +
          nextData.counts.essentialRatings +
          nextData.counts.softwareSkills;
        onUpdateSource('onet', {
          status: total > 0 ? 'loaded' : 'unavailable',
          error: null,
          data: nextData,
          meta: {
            ...sources.onet.meta,
            lastUpdated: new Date().toISOString(),
            coverage: `${nextData.counts.occupations.toLocaleString()} occupations, ${nextData.counts.essentialRatings.toLocaleString()} essential ratings, ${nextData.counts.softwareSkills.toLocaleString()} software skills`,
            recordCount: total,
            isLiveApi: false,
          },
        });
        setImportStatus(`Updated O*NET ${onetSubType} table from ${file.name}.`);
      }
    } catch (err) {
      setImportError(err.message || 'Failed to parse uploaded file');
    }
  };

  const handleFetchFromUrl = async (e) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setFetchingUrl(true);
    setImportError(null);
    setImportStatus(null);
    try {
      const res = await fetch(urlInput.trim());
      if (!res.ok) throw new Error(`HTTP ${res.status} fetching URL`);
      const text = await res.text();
      if (urlTarget === 'ncs') {
        const parsed = parseNcsData(text, urlInput.trim());
        onUpdateSource('ncs', {
          status: 'loaded',
          error: null,
          data: parsed,
          meta: {
            ...sources.ncs.meta,
            name: 'Live Endpoint — NCS Employment Data',
            originalUrl: urlInput.trim(),
            lastUpdated: res.headers.get('last-modified') || new Date().toISOString(),
            coverage: `${parsed.states.length} States/UTs`,
            recordCount: parsed.recordCount,
            isLiveApi: true,
          },
        });
        setImportStatus(`Connected and ingested ${parsed.recordCount} NCS records from live URL.`);
      } else {
        const jobs = parseIndiaJobsData(text, urlInput.trim());
        onUpdateSource('indiaJobs', {
          status: 'loaded',
          error: null,
          data: jobs,
          meta: {
            ...sources.indiaJobs.meta,
            name: 'Live Endpoint — Job Postings Feed',
            originalUrl: urlInput.trim(),
            lastUpdated: res.headers.get('last-modified') || new Date().toISOString(),
            coverage: `${jobs.length.toLocaleString()} live job postings`,
            recordCount: jobs.length,
            isLiveApi: true,
          },
        });
        setImportStatus(`Connected and ingested ${jobs.length.toLocaleString()} job postings from live URL.`);
      }
    } catch (err) {
      setImportError(
        `Could not fetch URL (${err.message}). If blocked by CORS or unavailable, data remains unchanged.`
      );
    } finally {
      setFetchingUrl(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-300 bg-blue-500/15 border border-blue-500/30 px-3 py-1 rounded-full mb-2">
            <Database className="w-3.5 h-3.5" />
            <span>Data Provenance, Licensing &amp; Ingestion Layer</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-white">
            Verified Data Sources &amp; Live Ingestion Controls
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Inspect original source URLs, licenses, last-updated timestamps, and exact record counts. Unload any source to verify &quot;Data unavailable&quot; handling.
          </p>
        </div>

        <button
          type="button"
          onClick={onReloadAll}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition cursor-pointer shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Reload Bundled Real Sources</span>
        </button>
      </div>

      {importError && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{importError}</span>
        </div>
      )}
      {importStatus && (
        <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{importStatus}</span>
        </div>
      )}

      {/* Source Provenance Cards */}
      <div className="grid grid-cols-1 gap-4">
        {sourceList.map(({ key, state }) => {
          const loaded = state?.status === 'loaded';
          const meta = state?.meta || {};
          return (
            <div
              key={key}
              className={`glass-panel rounded-2xl p-5 border ${
                loaded ? 'border-slate-800' : 'border-amber-500/40'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                        loaded
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {loaded ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Loaded ({meta.recordCount?.toLocaleString()} records)
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3 h-3" /> Data unavailable
                        </>
                      )}
                    </span>

                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {meta.isLiveApi ? 'Live API Connected' : 'Local CSV / JSONL Ingestion (Not Live API)'}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-bold text-white">{meta.name}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs pt-1">
                    <div>
                      <span className="text-slate-400">Publisher: </span>
                      <span className="text-slate-200">{meta.publisher}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Last Updated: </span>
                      <span className="font-mono text-slate-200">{meta.lastUpdated}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">License / Terms: </span>
                      <span className="text-emerald-300">{meta.license}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Original Source: </span>
                      <a
                        href={meta.originalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline inline-flex items-center gap-1"
                      >
                        <span className="truncate max-w-xs">{meta.originalUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-400">Coverage: </span>
                      <span className="text-slate-200">{meta.coverage}</span>
                    </div>
                  </div>
                </div>

                {/* Upload & Unload Actions */}
                <div className="flex flex-col gap-2 shrink-0">
                  {key === 'onet' ? (
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { sub: 'occupations', label: 'Import Occupations CSV' },
                        { sub: 'essential', label: 'Import Essential Skills CSV' },
                        { sub: 'software', label: 'Import Software Skills CSV' },
                      ].map((btn) => (
                        <label
                          key={btn.sub}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{btn.label}</span>
                          <input
                            type="file"
                            accept=".csv"
                            className="hidden"
                            onChange={(e) => handleFileUpload('onet', e.target.files?.[0], btn.sub)}
                          />
                        </label>
                      ))}
                    </div>
                  ) : (
                    <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Import {key === 'ncs' ? 'NCS CSV / JSON' : 'Jobs CSV / JSONL'}</span>
                      <input
                        type="file"
                        accept=".csv,.json,.jsonl"
                        className="hidden"
                        onChange={(e) => handleFileUpload(key, e.target.files?.[0])}
                      />
                    </label>
                  )}

                  {loaded && (
                    <button
                      type="button"
                      onClick={() => onUnloadSource(key)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Unload Source (Test Unavailable)</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live API / Remote CSV/JSON URL Ingestion */}
      <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Link2 className="w-4 h-4 text-purple-400" />
          <span>Connect a Supported CSV / JSON / JSONL Endpoint</span>
        </div>
        <p className="text-xs text-slate-400">
          Provide a CORS-enabled URL serving CSV, JSON, or JSONL records matching NCS or Job Postings schemas.
        </p>
        <form onSubmit={handleFetchFromUrl} className="flex flex-col sm:flex-row gap-2.5">
          <select
            value={urlTarget}
            onChange={(e) => setUrlTarget(e.target.value)}
            className="bg-[#090F22] border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-100"
          >
            <option value="indiaJobs">India Job Postings (CSV/JSON/JSONL)</option>
            <option value="ncs">NCS Employment Stats (CSV/JSON)</option>
          </select>
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.org/dataset.csv"
            className="flex-1 bg-[#090F22] border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={fetchingUrl}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white cursor-pointer"
          >
            {fetchingUrl ? 'Fetching...' : 'Fetch & Ingest'}
          </button>
        </form>
      </div>
    </div>
  );
}
