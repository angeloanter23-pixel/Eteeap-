import { useCallback, useEffect, useState } from 'react';
import { STARTER_DECK } from './data/starterDeck';
import { QACategory, QAItem, SessionStats } from './types/interview';
import { ActiveView, TopBar } from './components/TopBar';
import { PracticeStage } from './components/PracticeStage';
import { DeckManager } from './components/DeckManager';
import { QAEditorModal } from './components/QAEditorModal';
import { OfflineIndicator, PWAInstallBanner } from './components/PWAControls';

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

  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialTab, setModalInitialTab] = useState<'single' | 'bulk'>('single');
  const [editingItem, setEditingItem] = useState<QAItem | null>(null);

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

  const handleOpenEdit = (item: QAItem) => {
    setEditingItem(item);
    setModalInitialTab('single');
    setModalOpen(true);
  };

  const handleSaveSingle = (payload: {
    id?: string;
    question: string;
    answer: string;
    category: QACategory;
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
                category: payload.category,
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
      category: payload.category,
      notes: payload.notes,
      masteryCount: 0,
      attempts: 0,
      createdAt: Date.now(),
    };

    setItems((prev) => {
      const next = [newItem, ...prev];
      return next;
    });
    setCurrentIndex(0);
    setActiveView('practice');
  };

  const handleSaveBulk = (newEntries: Array<Pick<QAItem, 'question' | 'answer' | 'category'>>) => {
    const created: QAItem[] = newEntries.map((entry, idx) => ({
      id: `qa-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      question: entry.question,
      answer: entry.answer,
      category: entry.category,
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

  const handleRecordResult = useCallback((itemId: string, wasCorrect: boolean) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              attempts: item.attempts + 1,
              masteryCount: wasCorrect ? item.masteryCount + 1 : item.masteryCount,
              lastPracticedAt: Date.now(),
            }
          : item
      )
    );

    setSessionStats((prev) => {
      if (wasCorrect) {
        const nextStreak = prev.currentStreak + 1;
        return {
          completedInSession: prev.completedInSession + 1,
          correctFirstTry: prev.correctFirstTry + 1,
          currentStreak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
        };
      }
      return {
        ...prev,
        currentStreak: 0,
      };
    });
  }, []);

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
        onNavigate={setActiveView}
        onOpenBulkPaste={handleOpenBulkPaste}
        onOpenAddModal={handleOpenAddSingle}
      />

      <main className="flex-1">
        {activeView === 'practice' ? (
          <PracticeStage
            items={items}
            currentIndex={currentIndex}
            onSelectIndex={setCurrentIndex}
            onRecordResult={handleRecordResult}
            onEditItem={handleOpenEdit}
            onOpenAddModal={handleOpenAddSingle}
            sessionStats={sessionStats}
          />
        ) : (
          <DeckManager
            items={items}
            onPracticeItem={handlePracticeItem}
            onEditItem={handleOpenEdit}
            onDeleteItem={handleDeleteItem}
            onOpenAddModal={handleOpenAddSingle}
            onOpenBulkModal={handleOpenBulkPaste}
            onResetStarterDeck={handleResetStarterDeck}
            onImportItems={handleImportItems}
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
