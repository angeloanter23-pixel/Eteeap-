import React, { useEffect, useMemo, useState } from 'react';
import { Check, FileUp, Loader2, Sparkles, X } from 'lucide-react';
import { QACategory, QAItem } from '../types/interview';
import { parseBulkQA, tokenizeAnswer } from '../utils/tokenizer';
import { GeneratedQACard, extractQAFromDocx } from '../utils/docxAi';

interface QAEditorModalProps {
  isOpen: boolean;
  initialTab: 'single' | 'bulk' | 'docx';
  editingItem: QAItem | null;
  onClose: () => void;
  onSaveSingle: (payload: {
    id?: string;
    question: string;
    answer: string;
    category: QACategory;
    notes?: string;
  }) => void;
  onSaveBulk: (items: Array<Pick<QAItem, 'question' | 'answer' | 'category' | 'notes'>>) => void;
}

const CATEGORY_OPTIONS: QACategory[] = [
  'Behavioral',
  'Technical',
  'Leadership',
  'System Design',
  'Custom',
];

const BULK_PLACEHOLDER = `Q: What is your greatest strength as an engineer?
A: I translate ambiguous product goals into clean, testable milestones and keep stakeholders aligned early.

Q: How do you handle tight deadlines?
A: I cut non-essential scope first, communicate trade-offs transparently, and protect core reliability.`;

export const QAEditorModal: React.FC<QAEditorModalProps> = ({
  isOpen,
  initialTab,
  editingItem,
  onClose,
  onSaveSingle,
  onSaveBulk,
}) => {
  const [tab, setTab] = useState<'single' | 'bulk' | 'docx'>(initialTab);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [category, setCategory] = useState<QACategory>('Behavioral');
  const [notes, setNotes] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [bulkCategory, setBulkCategory] = useState<QACategory>('Custom');

  const [docxFile, setDocxFile] = useState<File | null>(null);
  const [docxCategory, setDocxCategory] = useState<'Auto' | QACategory>('Auto');
  const [docxCount, setDocxCount] = useState<number | null>(null);
  const [isGeneratingDocx, setIsGeneratingDocx] = useState(false);
  const [generatedCards, setGeneratedCards] = useState<GeneratedQACard[]>([]);
  const [selectedGeneratedIndices, setSelectedGeneratedIndices] = useState<Set<number>>(new Set());

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingItem) {
      setTab('single');
      setQuestion(editingItem.question);
      setAnswer(editingItem.answer);
      setCategory(editingItem.category);
      setNotes(editingItem.notes ?? '');
    } else {
      setTab(initialTab);
      setQuestion('');
      setAnswer('');
      setCategory('Behavioral');
      setNotes('');
      setBulkText('');
      setBulkCategory('Custom');
      setDocxFile(null);
      setDocxCategory('Auto');
      setDocxCount(null);
      setIsGeneratingDocx(false);
      setGeneratedCards([]);
      setSelectedGeneratedIndices(new Set());
    }
  }, [editingItem, initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const wordTileCount = useMemo(() => tokenizeAnswer(answer, 'word').length, [answer]);
  const phraseTileCount = useMemo(() => tokenizeAnswer(answer, 'phrase').length, [answer]);
  const parsedBulkPreview = useMemo(() => parseBulkQA(bulkText, bulkCategory), [bulkText, bulkCategory]);

  if (!isOpen) return null;

  const handleSubmitSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    const a = answer.trim();
    if (!q || !a) {
      setError('Enter both a question and an answer.');
      return;
    }
    if (tokenizeAnswer(a, 'word').length < 2) {
      setError('Enter at least 2 words in your answer.');
      return;
    }
    onSaveSingle({
      id: editingItem?.id,
      question: q,
      answer: a,
      category,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  const handleSubmitBulk = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedBulkPreview.length === 0) {
      setError('No Q&A pairs found.');
      return;
    }
    onSaveBulk(parsedBulkPreview);
    onClose();
  };

  const handleGenerateFromDocx = async (targetFile?: File) => {
    const file = targetFile ?? docxFile;
    if (!file) {
      setError('Select a .docx file first.');
      return;
    }
    setError(null);
    setIsGeneratingDocx(true);
    try {
      const cards = await extractQAFromDocx(file, {
        defaultCategory: docxCategory,
        targetCount: docxCount,
      });
      setGeneratedCards(cards);
      setSelectedGeneratedIndices(new Set(cards.map((_, idx) => idx)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract Q&A from .docx.');
    } finally {
      setIsGeneratingDocx(false);
    }
  };

  const handleToggleGenerated = (idx: number) => {
    setSelectedGeneratedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleImportGenerated = () => {
    const chosen = generatedCards.filter((_, idx) => selectedGeneratedIndices.has(idx));
    if (chosen.length === 0) {
      setError('Select at least one Q&A card to import.');
      return;
    }
    onSaveBulk(chosen);
    onClose();
  };

  const selectedCount = selectedGeneratedIndices.size;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qa-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200/80 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-5 pb-3 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <h2 id="qa-modal-title" className="text-base font-semibold text-slate-900">
              {editingItem ? 'Edit Card' : 'Add Q&A'}
            </h2>

            {!editingItem && (
              <div className="flex items-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setTab('single');
                    setError(null);
                  }}
                  className={`pb-0.5 border-b transition-colors ${
                    tab === 'single'
                      ? 'border-slate-900 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-400 hover:text-slate-700'
                  }`}
                >
                  Single
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('bulk');
                    setError(null);
                  }}
                  className={`pb-0.5 border-b transition-colors ${
                    tab === 'bulk'
                      ? 'border-slate-900 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-400 hover:text-slate-700'
                  }`}
                >
                  Bulk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('docx');
                    setError(null);
                  }}
                  className={`pb-0.5 border-b transition-colors inline-flex items-center gap-1 ${
                    tab === 'docx'
                      ? 'border-slate-900 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-400 hover:text-slate-700'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>DOCX</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto">
          {error && (
            <div className="mb-4 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          {tab === 'single' ? (
            <form id="single-qa-form" onSubmit={handleSubmitSingle} className="space-y-4">
              <div>
                <label htmlFor="qa-category" className="block text-xs font-medium text-slate-500 mb-1.5">
                  Category
                </label>
                <select
                  id="qa-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as QACategory)}
                  className="w-full sm:w-48 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                >
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="qa-question" className="block text-xs font-medium text-slate-500 mb-1.5">
                  Question
                </label>
                <input
                  id="qa-question"
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Interview question"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="qa-answer" className="block text-xs font-medium text-slate-500">
                    Answer
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    {wordTileCount}w · {phraseTileCount}p
                  </span>
                </div>
                <textarea
                  id="qa-answer"
                  rows={4}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Answer to scramble into tiles"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400 leading-relaxed"
                />
              </div>

              <div>
                <label htmlFor="qa-notes" className="block text-xs font-medium text-slate-500 mb-1.5">
                  Cue (optional)
                </label>
                <input
                  id="qa-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Hint or key takeaway"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                />
              </div>
            </form>
          ) : tab === 'bulk' ? (
            <form id="bulk-qa-form" onSubmit={handleSubmitBulk} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Paste <code className="font-mono text-slate-700">Q:</code> /{' '}
                  <code className="font-mono text-slate-700">A:</code> pairs
                </p>
                <select
                  aria-label="Default category for bulk import"
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value as QACategory)}
                  className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                >
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                rows={7}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={BULK_PLACEHOLDER}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400 leading-relaxed"
              />

              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs text-slate-500 mb-2">
                  Detected: <span className="font-mono tabular-nums font-medium text-slate-900">{parsedBulkPreview.length}</span>
                </p>
                {parsedBulkPreview.length > 0 && (
                  <ul className="space-y-1.5 max-h-32 overflow-y-auto text-xs text-slate-500">
                    {parsedBulkPreview.map((item, idx) => (
                      <li key={idx} className="truncate">
                        <span className="font-medium text-slate-800">{item.question}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    setDocxFile(file);
                    setGeneratedCards([]);
                    setError(null);
                  }
                }}
                className="flex flex-col items-center justify-center gap-2 border border-dashed border-slate-300 hover:border-slate-400 rounded-xl px-4 py-6 bg-slate-50/60 cursor-pointer transition-colors"
              >
                <FileUp className="w-5 h-5 text-slate-500" />
                <span className="text-sm font-medium text-slate-800 text-center">
                  {docxFile ? docxFile.name : 'Select or drop .docx file'}
                </span>
                {docxFile && (
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {Math.max(1, Math.round(docxFile.size / 1024))} KB
                  </span>
                )}
                <input
                  type="file"
                  accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setDocxFile(file);
                    setGeneratedCards([]);
                    setError(null);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Category"
                    value={docxCategory}
                    onChange={(e) => setDocxCategory(e.target.value as 'Auto' | QACategory)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                  >
                    <option value="Auto">Auto category</option>
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Card count"
                    value={docxCount === null ? 'auto' : String(docxCount)}
                    onChange={(e) => setDocxCount(e.target.value === 'auto' ? null : Number(e.target.value))}
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                  >
                    <option value="auto">Auto count</option>
                    <option value="5">5 cards</option>
                    <option value="10">10 cards</option>
                    <option value="15">15 cards</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => handleGenerateFromDocx()}
                  disabled={!docxFile || isGeneratingDocx}
                  className="btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
                >
                  {isGeneratingDocx ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{isGeneratingDocx ? 'Generating...' : 'Generate Q&A'}</span>
                </button>
              </div>

              {generatedCards.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      Ready: <span className="font-mono font-semibold text-slate-900">{selectedCount}/{generatedCards.length}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedGeneratedIndices(
                          selectedCount === generatedCards.length
                            ? new Set()
                            : new Set(generatedCards.map((_, i) => i))
                        )
                      }
                      className="text-xs font-medium text-slate-500 hover:text-slate-900"
                    >
                      {selectedCount === generatedCards.length ? 'Clear all' : 'Select all'}
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto pr-1">
                    {generatedCards.map((card, idx) => {
                      const checked = selectedGeneratedIndices.has(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleToggleGenerated(idx)}
                          className="w-full py-2.5 flex items-start gap-2.5 text-left hover:bg-slate-50/70 rounded-lg px-1.5 transition-colors"
                        >
                          <span
                            className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                              checked
                                ? 'bg-blue-600 border-blue-600 text-white'
                                : 'bg-white border-slate-300'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="text-xs font-semibold text-slate-900 leading-snug">
                              {card.question}
                            </p>
                            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                              {card.answer}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            Cancel
          </button>
          {tab === 'single' ? (
            <button
              type="submit"
              form="single-qa-form"
              className="btn-3d-primary px-5 py-2 text-xs font-semibold rounded-xl"
            >
              {editingItem ? 'Save' : 'Add Card'}
            </button>
          ) : tab === 'bulk' ? (
            <button
              type="submit"
              form="bulk-qa-form"
              disabled={parsedBulkPreview.length === 0}
              className="btn-3d-primary px-5 py-2 text-xs font-semibold rounded-xl"
            >
              Import {parsedBulkPreview.length}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleImportGenerated}
              disabled={selectedCount === 0}
              className="btn-3d-primary px-5 py-2 text-xs font-semibold rounded-xl"
            >
              Import {selectedCount}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
