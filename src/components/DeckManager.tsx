import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { QACategory, QAItem } from '../types/interview';
import { tokenizeAnswer } from '../utils/tokenizer';

interface DeckManagerProps {
  items: QAItem[];
  onPracticeItem: (id: string) => void;
  onEditItem: (item: QAItem) => void;
  onDeleteItem: (id: string) => void;
  onOpenAddModal: () => void;
  onOpenBulkModal: () => void;
  onOpenDocxModal: () => void;
  onResetStarterDeck: () => void;
  onImportItems: (newItems: QAItem[]) => void;
}

const CATEGORIES: Array<'All' | QACategory> = [
  'All',
  'Behavioral',
  'Technical',
  'Leadership',
  'System Design',
  'Custom',
];

export const DeckManager: React.FC<DeckManagerProps> = ({
  items,
  onPracticeItem,
  onEditItem,
  onDeleteItem,
  onOpenAddModal,
  onOpenBulkModal,
  onOpenDocxModal,
  onResetStarterDeck,
  onImportItems,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | QACategory>('All');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        (item.notes && item.notes.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [items, searchQuery, selectedCategory]);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cuetile-interview-deck-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'success', text: `Exported ${items.length} cards to JSON.` });
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFeedback(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          setFeedback({ type: 'error', text: 'Expected a JSON array of Q&A items.' });
          return;
        }
        const valid: QAItem[] = parsed
          .filter((entry) => entry && typeof entry.question === 'string' && typeof entry.answer === 'string')
          .map((entry, idx) => ({
            id: typeof entry.id === 'string' ? entry.id : `import-${Date.now()}-${idx}`,
            question: entry.question.trim(),
            answer: entry.answer.trim(),
            category:
              CATEGORIES.includes(entry.category) && entry.category !== 'All'
                ? entry.category
                : 'Custom',
            notes: typeof entry.notes === 'string' ? entry.notes.trim() : undefined,
            masteryCount: typeof entry.masteryCount === 'number' ? entry.masteryCount : 0,
            attempts: typeof entry.attempts === 'number' ? entry.attempts : 0,
            createdAt: typeof entry.createdAt === 'number' ? entry.createdAt : Date.now(),
          }));

        if (valid.length === 0) {
          setFeedback({ type: 'error', text: 'No valid Q&A entries found in this JSON file.' });
          return;
        }
        onImportItems(valid);
        setFeedback({ type: 'success', text: `Imported ${valid.length} cards from JSON.` });
      } catch {
        setFeedback({ type: 'error', text: 'Could not read file. Make sure it is valid JSON.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDeleteClick = (id: string) => {
    if (pendingDeleteId === id) {
      onDeleteItem(id);
      setPendingDeleteId(null);
    } else {
      setPendingDeleteId(id);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Header Row with 3D Builder CTAs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Question Pool
          </h1>
          <p className="text-xs font-mono tabular-nums text-slate-400 mt-1">
            {items.length} {items.length === 1 ? 'card' : 'cards'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenDocxModal}
            className="btn-3d-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>DOCX AI</span>
          </button>
          <button
            type="button"
            onClick={onOpenBulkModal}
            className="btn-3d-secondary px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
          >
            Bulk
          </button>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
        </div>
      </div>

      {/* Underline Filter Tabs (unclipped) & Quiet Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80">
        <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((category) => {
            const count =
              category === 'All'
                ? items.length
                : items.filter((i) => i.category === category).length;
            const isActive = selectedCategory === category;

            return (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setSelectedCategory(category);
                  setPendingDeleteId(null);
                }}
                className={`py-2.5 border-b-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <span>{category}</span>
                {count > 0 && (
                  <span className={`font-mono tabular-nums text-[11px] ${isActive ? 'text-slate-500' : 'text-slate-400'}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-60 pb-2.5 md:pb-1.5">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-[13px] md:top-[11px] pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search pool..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
          />
        </div>
      </div>

      {feedback && (
        <div
          className={`mt-4 px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {feedback.type === 'success' && <Check className="w-3.5 h-3.5 shrink-0" />}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline underline-offset-2 opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Clean Pool List with 3D Tactile Edit & Practice Controls */}
      <div className="mt-2 divide-y divide-slate-200/70">
        {filteredItems.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm text-slate-500 mb-4">
              {items.length === 0
                ? 'No interview questions saved yet.'
                : 'No cards match your filter.'}
            </p>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="btn-3d-primary px-5 py-2.5 text-xs font-semibold rounded-xl"
            >
              Add Q&amp;A
            </button>
          </div>
        ) : (
          filteredItems.map((item) => {
            const wordCount = tokenizeAnswer(item.answer, 'word').length;
            const isConfirmingDelete = pendingDeleteId === item.id;

            return (
              <div
                key={item.id}
                className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-medium text-slate-600">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{wordCount}w</span>
                    {item.masteryCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.masteryCount}x</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-[15px] font-semibold text-slate-900 leading-snug">
                    {item.question}
                  </h2>
                  <p className="text-sm text-slate-500 line-clamp-1">{item.answer}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPracticeItem(item.id)}
                    className="btn-3d-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
                  >
                    <Play className="w-3 h-3" />
                    <span>Practice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditItem(item)}
                    aria-label="Edit question"
                    title="Edit"
                    className="btn-3d-secondary p-2 rounded-xl"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDeleteClick(item.id)}
                        className="btn-3d-danger px-2.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(null)}
                        className="px-2 py-2 text-xs font-medium text-slate-500 hover:text-slate-900"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDeleteClick(item.id)}
                      aria-label="Delete question"
                      className="btn-3d-secondary p-2 rounded-xl text-rose-600 hover:bg-rose-50 hover:border-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Utilities */}
      <div className="mt-8 pt-6 border-t border-slate-200/80 flex flex-wrap items-center gap-5 text-xs text-slate-500">
        <button
          type="button"
          onClick={handleExportJson}
          disabled={items.length === 0}
          className="inline-flex items-center gap-1.5 hover:text-slate-900 disabled:opacity-40 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>

        <label className="inline-flex items-center gap-1.5 hover:text-slate-900 cursor-pointer transition-colors">
          <Upload className="w-3.5 h-3.5" />
          <span>Import</span>
          <input type="file" accept=".json,application/json" onChange={handleFileImport} className="hidden" />
        </label>

        <button
          type="button"
          onClick={() => {
            onResetStarterDeck();
            setFeedback({ type: 'success', text: 'Starter cards restored.' });
          }}
          className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restore starters</span>
        </button>
      </div>
    </div>
  );
};
