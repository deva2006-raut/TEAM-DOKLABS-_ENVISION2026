# CareerLens AI — Real-Data Career Readiness & Skill-Gap Intelligence

CareerLens AI is a career readiness, job-market exploration, and skill-gap intelligence platform powered **exclusively by verified real datasets** and **voluntary user-entered student profiles** (zero synthetic students, zero hardcoded job listings, zero fabricated statistics).

---

## Live Data Sources & Licenses

All source metadata, original URLs, last-updated timestamps, coverage, and licenses are visible in-app on the **Data Sources** page and stored in `public/data/sources_manifest.json`:

1. **National Career Service (NCS) — Official Report Dashboard**
   - **Publisher:** Ministry of Labour & Employment, Government of India
   - **Original URL:** https://ncs.gov.in/NCSReportDashboard
   - **Format & Ingestion:** `public/data/ncs_report_dashboard.csv` (`153` state × metric rows across 37 States/UTs, FY 2015-16 to FY 2026-2027)
   - **Status Disclosure:** Static Official Snapshot extracted from `ncs.gov.in/NCSReportDashboard` (not claimed as a live real-time API unless the user connects a live URL).
2. **O*NET 31.1 Database**
   - **Publisher:** U.S. Department of Labor, Employment and Training Administration (USDOL/ETA)
   - **Original URL:** https://www.onetcenter.org/database.html
   - **License:** Creative Commons Attribution 4.0 International (**CC BY 4.0**)
   - **Format & Ingestion:** Official CSV tables (`onet_occupation_data.csv`, `onet_essential_skills.csv`, `onet_software_skills.csv`) covering `1,016` occupations, `18,200` essential skill ratings, and `31,821` software/technology skill rows.
3. **Naukri India Job Postings Dataset (`muhammetakkurt/naukri-jobs-dataset`)**
   - **Publisher:** Hugging Face Hub (listings scraped from Naukri.com)
   - **Original URL:** https://huggingface.co/datasets/muhammetakkurt/naukri-jobs-dataset
   - **License:** Creative Commons Attribution-NonCommercial 4.0 (**CC BY-NC 4.0**)
   - **Format & Ingestion:** `public/data/india_naukri_jobs.jsonl` (`3,000` deduplicated real Indian tech postings sampled from `naukri_data_scientist.jsonl` & `naukri_software_engineer.jsonl`) with title, company name, location, salary, experience, required skills, and original listing URL.

---

## Setup & Refreshing Source Data

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Re-fetch official O*NET 31.1 CSVs, NCS Report Dashboard CSV, and Naukri dataset
npm run fetch-data

# 3. Start local development server
npm run dev

# 4. Build production bundle
npm run build
```

---

## Analysis Notebook (`CareerLens_AI_Analysis.ipynb`)

A complete, 20-section Jupyter / Google Colab notebook is included at the repository root: **[CareerLens_AI_Analysis.ipynb](CareerLens_AI_Analysis.ipynb)**.

### What It Covers (20 Sections)
1. Project Title & PS02 Problem Statement
2. Project Objective & Problem Understanding
3. Real Dataset Sources, Original URLs & Licenses
4. Dataset Loading (local CSV/JSONL + official O*NET CSV URLs)
5. Dataset Overview (shape, columns, dtypes, nulls, sample rows)
6. Data Cleaning & Preprocessing
7. Exploratory Data Analysis (EDA)
8. Job Role Distribution Analysis
9. Most In-Demand Skills Analysis
10. Location-wise Job Market Analysis
11. Salary Analysis (disclosed numeric INR LPA ranges only)
12. Job Role vs. Required Skills Analysis
13. Skill Normalization & NLP-based Skill Extraction (`regex` + alias map + `TF-IDF`)
14. Voluntary Student Profile Input & Skill Assessment (no fake pre-filled students)
15. Student Skill-Gap Analysis against real job requirements & O*NET 31.1
16. Career Role Recommendation with explainable scoring
17. Visualizations (`Matplotlib`, `Seaborn`, and `Plotly`)
18. Key Findings & Insights (computed dynamically)
19. Limitations & Future Scope
20. Final Conclusion

### Running in Google Colab
1. Open [Google Colab](https://colab.research.google.com/) and upload `CareerLens_AI_Analysis.ipynb` (or open directly from GitHub).
2. *(Optional for NCS & Naukri local files)* Upload the `public/data/` folder to `/content/data/`. O*NET 31.1 CSVs automatically fall back to official `onetcenter.org` download URLs if not found locally.
3. Click **Runtime → Run all**. Plotly installs automatically inside Colab when missing.
4. To test personalized skill-gap scoring and role recommendations, edit `STUDENT_PROFILE` in **Section 14** (or set `USE_INTERACTIVE_INPUT = True`).

### Running Locally in Jupyter
```bash
pip install pandas numpy matplotlib seaborn scikit-learn plotly jupyter
jupyter notebook CareerLens_AI_Analysis.ipynb
```

---

## Architecture & Modules

```text
public/data/                        # Real ingested CSV / JSONL source files + sources_manifest.json
scripts/fetch_real_data.mjs         # Reproducible script to fetch official O*NET, NCS & Naukri data
src/
├── utils/
│   ├── dataIngestion.js            # CSV (PapaParse), JSON & JSONL ingestion + "Data unavailable" error handling
│   └── realAnalyticsEngine.js      # Real filtering, aggregation & explainable student-vs-market matching
└── components/
    ├── Layout.jsx                  # Navigation, ingested source counter, voluntary user profile selector
    ├── DashboardModule.jsx         # NCS India macro stats & trends + verified India job postings overview
    ├── MarketExplorerModule.jsx    # O*NET 1,016-occupation explorer + India job postings filters & table
    ├── StudentProfileModule.jsx    # Voluntary student profile entry (zero fake profiles)
    ├── SkillGapModule.jsx          # Compares user skills vs real O*NET + filtered India job postings
    ├── LearningPlanModule.jsx      # Explainable learning recommendations derived from actual missing skills
    └── DataSourcesModule.jsx       # Provenance, licenses, CSV/JSON file upload, URL fetch & unload testing
```

---

## Data Integrity & Explainability Guarantees

- **No Synthetic Fallbacks:** If any source is unloaded or fails to fetch, the UI explicitly displays **"Data unavailable"** rather than inventing numbers.
- **Observed vs. Calculated Distinction:** Every chart on **Dashboard** and **Job & O*NET Explorer** reflects raw observed record counts. Skill-match percentages and prioritized skill gaps on **Skill-Gap & Match** and **Learning Plan** are explicitly labelled as **Calculated Recommendations** derived from comparing user-entered skills against observed O*NET and India job-posting frequencies.
- **Voluntary Student Data:** Starts with `0` student profiles; users enter their own skills and education voluntarily (persisted locally in `localStorage`).
