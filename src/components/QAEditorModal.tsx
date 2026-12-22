import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { QACategory, QAItem } from '../types/interview';
import { parseBulkQA, tokenizeAnswer } from '../utils/tokenizer';

interface QAEditorModalProps {
  isOpen: boolean;
  initialTab: 'single' | 'bulk';
  editingItem: QAItem | null;
  onClose: () => void;
  onSaveSingle: (payload: {
    id?: string;
    question: string;
    answer: string;
    category: QACategory;
    notes?: string;
  }) => void;
  onSaveBulk: (items: Array<Pick<QAItem, 'question' | 'answer' | 'category'>>) => void;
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
  const [tab, setTab] = useState<'single' | 'bulk'>(initialTab);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [category, setCategory] = useState<QACategory>('Behavioral');
  const [notes, setNotes] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [bulkCategory, setBulkCategory] = useState<QACategory>('Custom');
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
      setError('Please enter both a question and an answer.');
      return;
    }
    if (tokenizeAnswer(a, 'word').length < 2) {
      setError('Please enter at least 2 words in your answer.');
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
      setError('No Q&A pairs found. Use "Q: ..." and "A: ..." on separate lines.');
      return;
    }
    onSaveBulk(parsedBulkPreview);
    onClose();
  };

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
                  Bulk Paste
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
                  placeholder="Tell me about a challenging project you delivered."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="qa-answer" className="block text-xs font-medium text-slate-500">
                    Answer
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    {wordTileCount} words · {phraseTileCount} phrases
                  </span>
                </div>
                <textarea
                  id="qa-answer"
                  rows={4}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type or paste the exact answer to scramble into tiles..."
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
                  placeholder="Mention the key metric or outcome"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                />
              </div>
            </form>
          ) : (
            <form id="bulk-qa-form" onSubmit={handleSubmitBulk} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Use <code className="font-mono text-slate-700">Q:</code> and{' '}
                  <code className="font-mono text-slate-700">A:</code> lines or blank-line blocks.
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
              {editingItem ? 'Save Changes' : 'Save & Practice'}
            </button>
          ) : (
            <button
              type="submit"
              form="bulk-qa-form"
              disabled={parsedBulkPreview.length === 0}
              className="btn-3d-primary px-5 py-2 text-xs font-semibold rounded-xl"
            >
              Import {parsedBulkPreview.length}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
