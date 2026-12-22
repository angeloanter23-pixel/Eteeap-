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

  const wordTileCount = useMemo(() => tokenizeAnswer(answer, 'word').length, [answer]);
  const phraseTileCount = useMemo(() => tokenizeAnswer(answer, 'phrase').length, [answer]);
  const parsedBulkPreview = useMemo(() => parseBulkQA(bulkText, bulkCategory), [bulkText, bulkCategory]);

  if (!isOpen) return null;

  const handleSubmitSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    const a = answer.trim();
    if (!q || !a) {
      setError('Please enter both an interview question and the answer you want to practice.');
      return;
    }
    if (tokenizeAnswer(a, 'word').length < 2) {
      setError('Please enter at least 2 words in your answer so it can be scrambled into tiles.');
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
      setError('No Q&A pairs detected. Format with "Q: ..." and "A: ..." on separate lines.');
      return;
    }
    onSaveBulk(parsedBulkPreview);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qa-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h2 id="qa-modal-title" className="text-lg font-bold text-slate-900">
              {editingItem ? 'Edit Q&A Card' : 'Add Interview Q&A'}
            </h2>

            {!editingItem && (
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setTab('single');
                    setError(null);
                  }}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    tab === 'single'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Single Q&amp;A
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('bulk');
                    setError(null);
                  }}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    tab === 'bulk'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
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
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          {tab === 'single' ? (
            <form id="single-qa-form" onSubmit={handleSubmitSingle} className="space-y-4">
              <div>
                <label htmlFor="qa-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Category
                </label>
                <select
                  id="qa-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as QACategory)}
                  className="w-full sm:w-56 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                >
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="qa-question" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Interview Question
                </label>
                <input
                  id="qa-question"
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g., Tell me about a challenging project you delivered."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="qa-answer" className="block text-xs font-semibold text-slate-700">
                    Target Answer (gets scrambled into word tiles)
                  </label>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {wordTileCount} words · {phraseTileCount} phrases
                  </span>
                </div>
                <textarea
                  id="qa-answer"
                  rows={4}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type or paste the exact answer you want to memorize and rearrange..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 leading-relaxed"
                />
              </div>

              <div>
                <label htmlFor="qa-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Talking-Point Cue (optional)
                </label>
                <input
                  id="qa-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Mention the 35% latency drop and rollout plan"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>
            </form>
          ) : (
            <form id="bulk-qa-form" onSubmit={handleSubmitBulk} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  Paste multiple pairs using <code className="font-mono text-slate-800">Q:</code> and{' '}
                  <code className="font-mono text-slate-800">A:</code> markers, or blank-line separated blocks.
                </p>
                <select
                  aria-label="Default category for bulk import"
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value as QACategory)}
                  className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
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
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 font-sans leading-relaxed"
              />

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  Detected Q&amp;A pairs: <span className="font-mono tabular-nums">{parsedBulkPreview.length}</span>
                </p>
                {parsedBulkPreview.length > 0 ? (
                  <ul className="space-y-2 max-h-36 overflow-y-auto text-xs text-slate-600">
                    {parsedBulkPreview.map((item, idx) => (
                      <li key={idx} className="pb-2 border-b border-slate-200 last:border-b-0 last:pb-0">
                        <p className="font-semibold text-slate-900 truncate">{item.question}</p>
                        <p className="truncate">{item.answer}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500">
                    Paste your notes above to preview extracted questions before importing.
                  </p>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          {tab === 'single' ? (
            <button
              type="submit"
              form="single-qa-form"
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
            >
              {editingItem ? 'Save Changes' : 'Save & Practice'}
            </button>
          ) : (
            <button
              type="submit"
              form="bulk-qa-form"
              disabled={parsedBulkPreview.length === 0}
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
            >
              Import {parsedBulkPreview.length} Q&amp;As
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
