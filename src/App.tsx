import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { STARTER_DECK } from './data/starterDeck';
import { QACategory, QAItem, SessionStats } from './types/interview';
import { ActiveView, TopBar } from './components/TopBar';
import { AppDrawer } from './components/AppDrawer';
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

function loadInitialDeck(): QAItem[] {
  if (typeof window === 'undefined') return STARTER_DECK;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return STARTER_DECK;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return STARTER_DECK;
  } catch {
    return STARTER_DECK;
  }
}

export default function App() {
  const [items, setItems] = useState<QAItem[]>(loadInitialDeck);
  const [activeView, setActiveView] = useState<ActiveView>('practice');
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

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [items]);

  // Keep currentIndex within bounds when items are deleted
  useEffect(() => {
    if (items.length === 0) {
      setCurrentIndex(0);
    } else if (currentIndex >= items.length) {
      setCurrentIndex(items.length - 1);
    }
  }, [items.length, currentIndex]);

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

    const newItem: QAItem = {
      id: `qa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
    const created: QAItem[] = newEntries.map((entry, idx) => ({
      id: `qa-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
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
    const idx = items.findIndex((item) => item.id === id);
    if (idx !== -1) {
      setCurrentIndex(idx);
      setActiveView('practice');
    }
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
    setItems((prev) => {
      const existingIds = new Set(prev.map((i) => i.id));
      const missingStarters = STARTER_DECK.filter((s) => !existingIds.has(s.id));
      return [...prev, ...missingStarters];
    });
  };

  const handleImportItems = (imported: QAItem[]) => {
    setItems((prev) => {
      const existingIds = new Set(prev.map((i) => i.id));
      const fresh = imported.filter((i) => !existingIds.has(i.id));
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
        itemCount={items.length}
        hasUpdateAvailable={hasUpdateAvailable}
        latestVersionTag={latestRelease?.tagName}
        onClose={() => setDrawerOpen(false)}
        onNavigate={setActiveView}
        onOpenAddSingle={handleOpenAddSingle}
        onOpenBulkPaste={handleOpenBulkPaste}
        onOpenDocxImport={handleOpenDocxImport}
      />

      <main className="flex-1">
        {activeView === 'practice' && (
          <PracticeStage
            items={items}
            currentIndex={currentIndex}
            onSelectIndex={setCurrentIndex}
            onRecordResult={handleRecordResult}
            onEditItem={handleOpenEdit}
            onOpenAddModal={handleOpenAddSingle}
            sessionStats={sessionStats}
          />
        )}

        {activeView === 'deck' && (
          <DeckManager
            items={items}
            onPracticeItem={handlePracticeItem}
            onEditItem={handleOpenEdit}
            onDeleteItem={handleDeleteItem}
            onOpenAddModal={handleOpenAddSingle}
            onOpenBulkModal={handleOpenBulkPaste}
            onOpenDocxModal={handleOpenDocxImport}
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
