import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Layout from './components/Layout';
import DashboardModule from './components/DashboardModule';
import MarketExplorerModule from './components/MarketExplorerModule';
import StudentProfileModule from './components/StudentProfileModule';
import SkillGapModule from './components/SkillGapModule';
import LearningPlanModule from './components/LearningPlanModule';
import DataSourcesModule from './components/DataSourcesModule';
import { loadBundledRealSources } from './utils/dataIngestion';

const STORAGE_KEYS = {
  STUDENTS: 'careerlens_real_students_v1',
  ACTIVE_ID: 'careerlens_real_active_id_v1',
  ROADMAP_TASKS: 'careerlens_real_plan_tasks_v1',
};

function loadUserStudents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STUDENTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function loadActiveId(students) {
  try {
    const id = localStorage.getItem(STORAGE_KEYS.ACTIVE_ID);
    if (id && students.some((s) => s.id === id)) return id;
  } catch {
    // ignore
  }
  return students[0]?.id || '';
}

function loadPlanTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ROADMAP_TASKS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore
  }
  return {};
}

const INITIAL_UNAVAILABLE = {
  ncs: { status: 'unavailable', error: 'Not loaded', data: null, meta: {} },
  onet: { status: 'unavailable', error: 'Not loaded', data: null, meta: {} },
  indiaJobs: { status: 'unavailable', error: 'Not loaded', data: null, meta: {} },
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sources, setSources] = useState(INITIAL_UNAVAILABLE);
  const [sourcesLoading, setSourcesLoading] = useState(true);

  const [students, setStudents] = useState(loadUserStudents);
  const [activeStudentId, setActiveStudentId] = useState(() =>
    loadActiveId(loadUserStudents())
  );
  const [completedTasks, setCompletedTasks] = useState(loadPlanTasks);

  const [selectedOnetCode, setSelectedOnetCode] = useState('15-2051.00');
  const [filters, setFilters] = useState({
    roleQuery: '',
    location: 'All',
    experienceBracket: 'All',
    skill: 'All',
  });
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const reloadBundledSources = useCallback(async () => {
    setSourcesLoading(true);
    const loaded = await loadBundledRealSources();
    setSources(loaded);
    setSourcesLoading(false);
  }, []);

  useEffect(() => {
    reloadBundledSources();
  }, [reloadBundledSources]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
    } catch {
      // ignore
    }
  }, [students]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_ID, activeStudentId);
    } catch {
      // ignore
    }
  }, [activeStudentId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ROADMAP_TASKS, JSON.stringify(completedTasks));
    } catch {
      // ignore
    }
  }, [completedTasks]);

  const activeStudent = useMemo(
    () => students.find((s) => s.id === activeStudentId) || students[0] || null,
    [students, activeStudentId]
  );

  const handleSaveStudent = (newStudent) => {
    setStudents((prev) => [newStudent, ...prev]);
    setActiveStudentId(newStudent.id);
    if (newStudent.targetOnetCode) setSelectedOnetCode(newStudent.targetOnetCode);
    if (newStudent.roleKeyword !== undefined) {
      setFilters((prev) => ({ ...prev, roleQuery: newStudent.roleKeyword }));
    }
    showToast(`Saved profile for ${newStudent.name}`);
  };

  const handleSelectStudent = (id) => {
    setActiveStudentId(id);
    const found = students.find((s) => s.id === id);
    if (found?.targetOnetCode) setSelectedOnetCode(found.targetOnetCode);
    if (found?.roleKeyword !== undefined) {
      setFilters((prev) => ({ ...prev, roleQuery: found.roleKeyword }));
    }
  };

  const handleClearStudents = () => {
    localStorage.removeItem(STORAGE_KEYS.STUDENTS);
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_ID);
    localStorage.removeItem(STORAGE_KEYS.ROADMAP_TASKS);
    setStudents([]);
    setActiveStudentId('');
    setCompletedTasks({});
    showToast('Cleared all user-entered student profiles');
  };

  const handleUpdateSource = (key, nextState) => {
    setSources((prev) => ({ ...prev, [key]: nextState }));
    showToast(`Updated ${key} data source`);
  };

  const handleUnloadSource = (key) => {
    setSources((prev) => ({
      ...prev,
      [key]: {
        status: 'unavailable',
        error: 'Unloaded by user',
        data: null,
        meta: {
          ...prev[key]?.meta,
          lastUpdated: 'Unavailable',
          coverage: 'Unavailable',
          recordCount: 0,
          isLiveApi: false,
        },
      },
    }));
    showToast(`Unloaded ${key} source (showing Data unavailable)`);
  };

  const handleToggleTask = (taskId) => {
    setCompletedTasks((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  return (
    <Layout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      sources={sources}
      sourcesLoading={sourcesLoading}
      students={students}
      activeStudent={activeStudent}
      onSelectStudent={handleSelectStudent}
      onClearStudents={handleClearStudents}
    >
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F172A] border border-blue-500/50 text-slate-100 text-xs sm:text-sm px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {activeTab === 'dashboard' && (
        <DashboardModule
          sources={sources}
          sourcesLoading={sourcesLoading}
          onNavigate={setActiveTab}
        />
      )}

      {activeTab === 'explorer' && (
        <MarketExplorerModule
          sources={sources}
          filters={filters}
          setFilters={setFilters}
          selectedOnetCode={selectedOnetCode}
          setSelectedOnetCode={setSelectedOnetCode}
        />
      )}

      {activeTab === 'student-profile' && (
        <StudentProfileModule
          sources={sources}
          onSaveStudent={handleSaveStudent}
          selectedOnetCode={selectedOnetCode}
          onNavigate={setActiveTab}
        />
      )}

      {activeTab === 'skill-gaps' && (
        <SkillGapModule
          sources={sources}
          activeStudent={activeStudent}
          selectedOnetCode={selectedOnetCode}
          setSelectedOnetCode={setSelectedOnetCode}
          filters={filters}
          setFilters={setFilters}
          onNavigate={setActiveTab}
        />
      )}

      {activeTab === 'learning-plan' && (
        <LearningPlanModule
          sources={sources}
          activeStudent={activeStudent}
          selectedOnetCode={selectedOnetCode}
          filters={filters}
          completedTasks={completedTasks}
          onToggleTask={handleToggleTask}
          onNavigate={setActiveTab}
        />
      )}

      {activeTab === 'data-sources' && (
        <DataSourcesModule
          sources={sources}
          onUpdateSource={handleUpdateSource}
          onUnloadSource={handleUnloadSource}
          onReloadAll={async () => {
            await reloadBundledSources();
            showToast('Reloaded bundled real datasets');
          }}
        />
      )}
    </Layout>
  );
}
