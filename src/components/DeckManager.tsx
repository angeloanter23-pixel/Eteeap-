import React, { useMemo, useState } from 'react';
import { Download, Pencil, Play, Plus, RotateCcw, Search, Trash2, Upload } from 'lucide-react';
import { QACategory, QAItem } from '../types/interview';
import { tokenizeAnswer } from '../utils/tokenizer';

interface DeckManagerProps {
  items: QAItem[];
  onPracticeItem: (id: string) => void;
  onEditItem: (item: QAItem) => void;
  onDeleteItem: (id: string) => void;
  onOpenAddModal: () => void;
  onOpenBulkModal: () => void;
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
  onResetStarterDeck,
  onImportItems,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | QACategory>('All');
  const [importError, setImportError] = useState<string | null>(null);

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
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          setImportError('Expected a JSON array of Q&A items.');
          return;
        }
        const valid: QAItem[] = parsed
          .filter((entry) => entry && typeof entry.question === 'string' && typeof entry.answer === 'string')
          .map((entry, idx) => ({
            id: typeof entry.id === 'string' ? entry.id : `import-${Date.now()}-${idx}`,
            question: entry.question.trim(),
            answer: entry.answer.trim(),
            category: CATEGORIES.includes(entry.category) && entry.category !== 'All' ? entry.category : 'Custom',
            notes: typeof entry.notes === 'string' ? entry.notes.trim() : undefined,
            masteryCount: typeof entry.masteryCount === 'number' ? entry.masteryCount : 0,
            attempts: typeof entry.attempts === 'number' ? entry.attempts : 0,
            createdAt: typeof entry.createdAt === 'number' ? entry.createdAt : Date.now(),
          }));

        if (valid.length === 0) {
          setImportError('No valid Q&A entries found in this JSON file.');
          return;
        }
        onImportItems(valid);
      } catch {
        setImportError('Could not read file. Make sure it is valid JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Q&amp;A Deck</h1>
          <p className="text-sm text-slate-500 mt-1">
            {items.length} saved {items.length === 1 ? 'card' : 'cards'} stored locally offline.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenBulkModal}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:border-slate-300 transition-colors whitespace-nowrap"
          >
            Bulk Paste
          </button>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Q&amp;A</span>
          </button>
        </div>
      </div>

      {/* Underline Filter Tabs & Quiet Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80 pb-3">
        <div className="flex items-center gap-5 overflow-x-auto">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`pb-2 -mb-[13px] border-b-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === category
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-60">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search deck..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
          />
        </div>
      </div>

      {importError && (
        <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {importError}
        </div>
      )}

      {/* Clean Hairline-Divided Editorial List */}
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
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
            >
              Add Q&amp;A
            </button>
          </div>
        ) : (
          filteredItems.map((item) => {
            const wordCount = tokenizeAnswer(item.answer, 'word').length;
            return (
              <div
                key={item.id}
                className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-medium text-slate-600">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{wordCount} words</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Mastered {item.masteryCount}x</span>
                  </div>
                  <h2 className="text-[15px] font-semibold text-slate-900 leading-snug">
                    {item.question}
                  </h2>
                  <p className="text-sm text-slate-500 line-clamp-1">{item.answer}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPracticeItem(item.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg hover:border-slate-400 transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3 h-3" />
                    <span>Practice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditItem(item)}
                    aria-label="Edit question"
                    className="p-2 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-200/60 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label="Delete question"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Quiet Footer Utilities */}
      <div className="mt-8 pt-6 border-t border-slate-200/80 flex flex-wrap items-center gap-5 text-xs text-slate-500">
        <button
          type="button"
          onClick={handleExportJson}
          disabled={items.length === 0}
          className="inline-flex items-center gap-1.5 hover:text-slate-900 disabled:opacity-40 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export JSON</span>
        </button>

        <label className="inline-flex items-center gap-1.5 hover:text-slate-900 cursor-pointer transition-colors">
          <Upload className="w-3.5 h-3.5" />
          <span>Import JSON</span>
          <input type="file" accept=".json,application/json" onChange={handleFileImport} className="hidden" />
        </label>

        <button
          type="button"
          onClick={onResetStarterDeck}
          className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restore Starter Cards</span>
        </button>
      </div>
    </div>
  );
};
