import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { STARTER_DECK } from './data/starterDeck';
import { Project, QACategory, QAItem, SessionStats } from './types/interview';
import { ActiveView, TopBar } from './components/TopBar';
import { AppDrawer } from './components/AppDrawer';
import { ProjectsView } from './components/ProjectsView';
import { PracticeStage } from './components/PracticeStage';
import { DeckManager } from './components/DeckManager';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { QAEditorModal } from './components/QAEditorModal';
import { UpdatesPanel } from './components/UpdatesPanel';
import { OfflineIndicator, PWAInstallBanner } from './components/PWAControls';
import {
  APP_VERSION,
  GitHubRelease,
  applyInAppOtaUpdate,
  applyWebInAppUpdate,
  checkWebAppUpdate,
  compareVersions,
  fetchGitHubReleases,
  fetchLiveAppMeta,
  getAutoUpdateEnabled,
  getNativeUpdaterStatus,
  getSavedRepoSlug,
  isNativeAndroidApp,
  isRemoteMetaNewer,
  loadCachedReleases,
} from './utils/updates';

const ScrabbleGame = lazy(() =>
  import('./components/ScrabbleGame').then((m) => ({ default: m.ScrabbleGame }))
);

const STORAGE_KEY = 'cuetile.qaDeck.v1';
const PROJECTS_STORAGE_KEY = 'cuetile.projects.v1';
const ACTIVE_PROJECT_KEY = 'cuetile.activeProjectId.v1';
const DEFAULT_PROJECT_ID = 'proj-default';

function createDefaultProject(): Project {
  const now = Date.now();
  return {
    id: DEFAULT_PROJECT_ID,
    name: 'General',
    createdAt: now,
    updatedAt: now,
  };
}

function loadInitialState(): {
  projects: Project[];
  items: QAItem[];
  activeProjectId: string | null;
} {
  if (typeof window === 'undefined') {
    const def = createDefaultProject();
    return {
      projects: [def],
      items: STARTER_DECK.map((item) => ({ ...item, projectId: def.id })),
      activeProjectId: def.id,
    };
  }

  let loadedProjects: Project[] = [];
  try {
    const rawProjects = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (rawProjects) {
      const parsed = JSON.parse(rawProjects);
      if (Array.isArray(parsed)) {
        loadedProjects = parsed.filter(
          (p) => p && typeof p.id === 'string' && typeof p.name === 'string'
        );
      }
    }
  } catch {
    loadedProjects = [];
  }

  let loadedItems: QAItem[] = STARTER_DECK;
  try {
    const rawItems = window.localStorage.getItem(STORAGE_KEY);
    if (rawItems) {
      const parsed = JSON.parse(rawItems);
      if (Array.isArray(parsed)) {
        loadedItems = parsed;
      }
    }
  } catch {
    loadedItems = STARTER_DECK;
  }

  if (loadedProjects.length === 0 && loadedItems.length > 0) {
    loadedProjects = [createDefaultProject()];
  }

  const validProjectIds = new Set(loadedProjects.map((p) => p.id));
  const fallbackProjectId = loadedProjects[0]?.id ?? null;

  const migratedItems: QAItem[] = fallbackProjectId
    ? loadedItems.map((item) =>
        item.projectId && validProjectIds.has(item.projectId)
          ? item
          : { ...item, projectId: fallbackProjectId }
      )
    : loadedItems;

  let savedActiveId: string | null = null;
  try {
    const rawActive = window.localStorage.getItem(ACTIVE_PROJECT_KEY);
    if (rawActive && validProjectIds.has(rawActive)) {
      savedActiveId = rawActive;
    }
  } catch {
    savedActiveId = null;
  }

  return {
    projects: loadedProjects,
    items: migratedItems,
    activeProjectId: savedActiveId ?? fallbackProjectId,
  };
}

export default function App() {
  const initialState = useMemo(() => loadInitialState(), []);
  const [projects, setProjects] = useState<Project[]>(initialState.projects);
  const [items, setItems] = useState<QAItem[]>(initialState.items);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(
    initialState.activeProjectId
  );
  const [activeView, setActiveView] = useState<ActiveView>('projects');
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialTab, setModalInitialTab] = useState<'single' | 'bulk' | 'docx'>('single');
  const [editingItem, setEditingItem] = useState<QAItem | null>(null);

  const [latestRelease, setLatestRelease] = useState<GitHubRelease | null>(
    () => loadCachedReleases()?.releases[0] ?? null
  );

  const [sessionStats, setSessionStats] = useState<SessionStats>({
    completedInSession: 0,
    correctFirstTry: 0,
    currentStreak: 0,
    bestStreak: 0,
  });

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null,
    [projects, activeProjectId]
  );

  const activeItems = useMemo(() => {
    if (!activeProject) return [];
    return items.filter((item) => item.projectId === activeProject.id);
  }, [items, activeProject]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [projects]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [items]);

  useEffect(() => {
    try {
      if (activeProjectId) {
        window.localStorage.setItem(ACTIVE_PROJECT_KEY, activeProjectId);
      } else {
        window.localStorage.removeItem(ACTIVE_PROJECT_KEY);
      }
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [activeProjectId]);

  // Keep currentIndex within bounds for the active project's cards
  useEffect(() => {
    if (activeItems.length === 0) {
      setCurrentIndex(0);
    } else if (currentIndex >= activeItems.length) {
      setCurrentIndex(activeItems.length - 1);
    }
  }, [activeItems.length, currentIndex]);

  // Quiet background check & auto-apply inside app (zero downloads)
  useEffect(() => {
    if (!navigator.onLine) return;

    const runCheck = async () => {
      const autoEnabled = getAutoUpdateEnabled();

      if (!isNativeAndroidApp() && autoEnabled) {
        try {
          const swUpdated = await checkWebAppUpdate();
          if (swUpdated) {
            await applyWebInAppUpdate();
            return;
          }
        } catch {
          // Ignore silent SW check error
        }
      }

      const autoApplyNative = isNativeAndroidApp() && autoEnabled;
      const slug = getSavedRepoSlug();

      if (slug) {
        try {
          const list = await fetchGitHubReleases(slug);
          if (list.length > 0) {
            const latest = list[0];
            setLatestRelease(latest);
            if (
              autoApplyNative &&
              latest.otaBundleAsset &&
              compareVersions(latest.version, APP_VERSION) > 0
            ) {
              await applyInAppOtaUpdate(latest.otaBundleAsset.downloadUrl, latest.version);
              return;
            }
          }
        } catch {
          // Silent background check
        }
      }

      if (autoApplyNative) {
        try {
          const [liveMeta, nativeStatus] = await Promise.all([
            fetchLiveAppMeta(),
            getNativeUpdaterStatus(),
          ]);
          if (liveMeta?.otaBundleUrl && isRemoteMetaNewer(liveMeta, nativeStatus)) {
            await applyInAppOtaUpdate(liveMeta.otaBundleUrl, liveMeta.version, liveMeta.builtAt);
          }
        } catch {
          // Silent fallback check
        }
      }
    };

    runCheck();
  }, []);

  const hasUpdateAvailable = Boolean(
    latestRelease && compareVersions(latestRelease.version, APP_VERSION) > 0
  );

  const handleOpenAddSingle = () => {
    setEditingItem(null);
    setModalInitialTab('single');
    setModalOpen(true);
  };

  const handleOpenBulkPaste = () => {
    setEditingItem(null);
    setModalInitialTab('bulk');
    setModalOpen(true);
  };

  const handleOpenDocxImport = () => {
    setEditingItem(null);
    setModalInitialTab('docx');
    setModalOpen(true);
  };

  const handleOpenEdit = (item: QAItem) => {
    setEditingItem(item);
    setModalInitialTab('single');
    setModalOpen(true);
  };

  const ensureTargetProjectId = (): string => {
    if (activeProject) return activeProject.id;
    const fallback = createDefaultProject();
    setProjects([fallback]);
    setActiveProjectId(fallback.id);
    return fallback.id;
  };

  const handleCreateProject = (name: string) => {
    const now = Date.now();
    const newProject: Project = {
      id: `proj-${now}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      createdAt: now,
      updatedAt: now,
    };
    setProjects((prev) => [newProject, ...prev]);
    setActiveProjectId(newProject.id);
  };

  const handleRenameProject = (projectId: string, name: string) => {
    const now = Date.now();
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, name, updatedAt: now } : p))
    );
  };

  const handleDeleteProject = (projectId: string) => {
    const remaining = projects.filter((p) => p.id !== projectId);
    setProjects(remaining);
    setItems((prev) => prev.filter((item) => item.projectId !== projectId));
    if (activeProjectId === projectId) {
      setActiveProjectId(remaining[0]?.id ?? null);
      setCurrentIndex(0);
    }
  };

  const handleOpenProject = (projectId: string) => {
    setActiveProjectId(projectId);
    setCurrentIndex(0);
    setActiveView('practice');
  };

  const handleOpenProjectPool = (projectId: string) => {
    setActiveProjectId(projectId);
    setCurrentIndex(0);
    setActiveView('deck');
  };

  const handleSaveSingle = (payload: {
    id?: string;
    question: string;
    answer: string;
    category?: QACategory;
    notes?: string;
  }) => {
    if (payload.id) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === payload.id
            ? {
                ...item,
                question: payload.question,
                answer: payload.answer,
                category: payload.category ?? item.category ?? 'Custom',
                notes: payload.notes,
              }
            : item
        )
      );
      return;
    }

    const targetProjectId = ensureTargetProjectId();
    const newItem: QAItem = {
      id: `qa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId: targetProjectId,
      question: payload.question,
      answer: payload.answer,
      category: payload.category ?? 'Custom',
      notes: payload.notes,
      masteryCount: 0,
      attempts: 0,
      createdAt: Date.now(),
    };

    setItems((prev) => [newItem, ...prev]);
    setCurrentIndex(0);
    setActiveView('practice');
  };

  const handleSaveBulk = (newEntries: Array<Pick<QAItem, 'question' | 'answer' | 'notes'>>) => {
    const targetProjectId = ensureTargetProjectId();
    const created: QAItem[] = newEntries.map((entry, idx) => ({
      id: `qa-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      projectId: targetProjectId,
      question: entry.question,
      answer: entry.answer,
      category: 'Custom',
      notes: entry.notes,
      masteryCount: 0,
      attempts: 0,
      createdAt: Date.now() + idx,
    }));

    setItems((prev) => [...created, ...prev]);
    setCurrentIndex(0);
    setActiveView('practice');
  };

  const handleDeleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePracticeItem = (id: string) => {
    const target = items.find((item) => item.id === id);
    if (!target) return;
    const targetProjectId = target.projectId ?? activeProject?.id ?? null;
    if (targetProjectId && targetProjectId !== activeProjectId) {
      setActiveProjectId(targetProjectId);
    }
    const scoped = targetProjectId
      ? items.filter((item) => item.projectId === targetProjectId)
      : items;
    const idx = scoped.findIndex((item) => item.id === id);
    setCurrentIndex(idx >= 0 ? idx : 0);
    setActiveView('practice');
  };

  const handleRecordResult = useCallback(
    (itemId: string, wasCorrect: boolean, accuracyPercent: number) => {
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? {
                ...item,
                attempts: item.attempts + 1,
                masteryCount: wasCorrect ? item.masteryCount + 1 : item.masteryCount,
                lastAccuracy: accuracyPercent,
                totalAccuracySum: (item.totalAccuracySum ?? 0) + accuracyPercent,
                lastPracticedAt: Date.now(),
              }
            : item
        )
      );

      setSessionStats((prev) => {
        const nextTotalChecks = (prev.totalChecks ?? 0) + 1;
        const nextAccSum = (prev.totalAccuracySum ?? 0) + accuracyPercent;
        if (wasCorrect) {
          const nextStreak = prev.currentStreak + 1;
          return {
            completedInSession: prev.completedInSession + 1,
            correctFirstTry: prev.correctFirstTry + 1,
            currentStreak: nextStreak,
            bestStreak: Math.max(prev.bestStreak, nextStreak),
            totalChecks: nextTotalChecks,
            totalAccuracySum: nextAccSum,
          };
        }
        return {
          ...prev,
          currentStreak: 0,
          totalChecks: nextTotalChecks,
          totalAccuracySum: nextAccSum,
        };
      });
    },
    []
  );

  const handleResetAnalytics = () => {
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        attempts: 0,
        masteryCount: 0,
        lastAccuracy: undefined,
        totalAccuracySum: undefined,
        lastPracticedAt: undefined,
      }))
    );
    setSessionStats({
      completedInSession: 0,
      correctFirstTry: 0,
      currentStreak: 0,
      bestStreak: 0,
      totalChecks: 0,
      totalAccuracySum: 0,
    });
  };

  const handleResetStarterDeck = () => {
    const targetProjectId = ensureTargetProjectId();
    setItems((prev) => {
      const existingIds = new Set(prev.map((i) => i.id));
      const missingStarters = STARTER_DECK.filter((s) => !existingIds.has(s.id)).map((s) => ({
        ...s,
        projectId: targetProjectId,
      }));
      return [...prev, ...missingStarters];
    });
  };

  const handleImportItems = (imported: QAItem[]) => {
    const targetProjectId = ensureTargetProjectId();
    setItems((prev) => {
      const existingIds = new Set(prev.map((i) => i.id));
      const fresh = imported
        .filter((i) => !existingIds.has(i.id))
        .map((i) => ({ ...i, projectId: targetProjectId }));
      return [...fresh, ...prev];
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] text-slate-900">
      <TopBar
        activeView={activeView}
        hasUpdateAvailable={hasUpdateAvailable}
        onOpenDrawer={() => setDrawerOpen(true)}
        onNavigate={setActiveView}
        onOpenAddModal={handleOpenAddSingle}
      />

      <AppDrawer
        isOpen={drawerOpen}
        activeView={activeView}
        projectCount={projects.length}
        itemCount={activeItems.length}
        hasUpdateAvailable={hasUpdateAvailable}
        latestVersionTag={latestRelease?.tagName}
        onClose={() => setDrawerOpen(false)}
        onNavigate={setActiveView}
        onOpenAddSingle={handleOpenAddSingle}
        onOpenBulkPaste={handleOpenBulkPaste}
        onOpenDocxImport={handleOpenDocxImport}
      />

      <main className="flex-1">
        {activeView === 'projects' && (
          <ProjectsView
            projects={projects}
            items={items}
            activeProjectId={activeProject?.id ?? null}
            onOpenProject={handleOpenProject}
            onOpenProjectPool={handleOpenProjectPool}
            onCreateProject={handleCreateProject}
            onRenameProject={handleRenameProject}
            onDeleteProject={handleDeleteProject}
          />
        )}

        {activeView === 'practice' && (
          <PracticeStage
            items={activeItems}
            currentIndex={currentIndex}
            projectName={activeProject?.name}
            onBackToProjects={() => setActiveView('projects')}
            onOpenPool={() => setActiveView('deck')}
            onSelectIndex={setCurrentIndex}
            onRecordResult={handleRecordResult}
            onEditItem={handleOpenEdit}
            onOpenAddModal={handleOpenAddSingle}
            sessionStats={sessionStats}
          />
        )}

        {activeView === 'deck' && (
          <DeckManager
            items={activeItems}
            projectName={activeProject?.name}
            activeProjectId={activeProject?.id}
            onBackToProjects={() => setActiveView('projects')}
            onPracticeItem={handlePracticeItem}
            onEditItem={handleOpenEdit}
            onDeleteItem={handleDeleteItem}
            onOpenAddModal={handleOpenAddSingle}
            onResetStarterDeck={handleResetStarterDeck}
            onImportItems={handleImportItems}
          />
        )}

        {activeView === 'analytics' && (
          <AnalyticsPanel
            items={items}
            sessionStats={sessionStats}
            onPracticeItem={handlePracticeItem}
            onResetStats={handleResetAnalytics}
          />
        )}

        {activeView === 'scrabble' && (
          <Suspense
            fallback={
              <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-slate-500">
                Loading Scrabble...
              </div>
            }
          >
            <ScrabbleGame />
          </Suspense>
        )}

        {activeView === 'updates' && (
          <UpdatesPanel
            items={items}
            onReleasesUpdated={(list) => setLatestRelease(list[0] ?? null)}
          />
        )}
      </main>

      <QAEditorModal
        isOpen={modalOpen}
        initialTab={modalInitialTab}
        editingItem={editingItem}
        onClose={() => setModalOpen(false)}
        onSaveSingle={handleSaveSingle}
        onSaveBulk={handleSaveBulk}
      />

      <OfflineIndicator />
      <PWAInstallBanner />
    </div>
  );
}
