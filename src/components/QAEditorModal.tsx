import React, { useEffect, useMemo, useState } from 'react';
import { Check, FileText, FileUp, Loader2, X } from 'lucide-react';
import { QACategory, QAItem } from '../types/interview';
import { parseBulkQA, tokenizeAnswer } from '../utils/tokenizer';
import { DocxParsedCard, parseDocxOffline } from '../utils/docxOffline';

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
  const [docxCategory, setDocxCategory] = useState<QACategory>('Custom');
  const [docxRawText, setDocxRawText] = useState('');
  const [isParsingDocx, setIsParsingDocx] = useState(false);
  const [docxCards, setDocxCards] = useState<DocxParsedCard[]>([]);
  const [selectedDocxIndices, setSelectedDocxIndices] = useState<Set<number>>(new Set());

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
      setDocxCategory('Custom');
      setDocxRawText('');
      setIsParsingDocx(false);
      setDocxCards([]);
      setSelectedDocxIndices(new Set());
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
      setError('No Q: / A: pairs found.');
      return;
    }
    onSaveBulk(parsedBulkPreview);
    onClose();
  };

  const handleProcessDocxFile = async (file: File, categoryOverride?: QACategory) => {
    const activeCat = categoryOverride ?? docxCategory;
    setDocxFile(file);
    setError(null);
    setIsParsingDocx(true);
    setDocxCards([]);
    setSelectedDocxIndices(new Set());

    try {
      const result = await parseDocxOffline(file, activeCat);
      setDocxRawText(result.rawText);
      setDocxCards(result.cards);
      setSelectedDocxIndices(new Set(result.cards.map((_, idx) => idx)));
      if (result.cards.length === 0) {
        setError('No Q: / A: pairs found in this document.');
      }
    } catch (err) {
      setDocxRawText('');
      setError(err instanceof Error ? err.message : 'Could not convert .docx file.');
    } finally {
      setIsParsingDocx(false);
    }
  };

  const handleDocxCategoryChange = (nextCategory: QACategory) => {
    setDocxCategory(nextCategory);
    setDocxCards((prev) => prev.map((card) => ({ ...card, category: nextCategory })));
  };

  const handleToggleDocxCard = (idx: number) => {
    setSelectedDocxIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleOpenExtractedInBulk = () => {
    if (!docxRawText.trim()) return;
    setBulkCategory(docxCategory);
    setBulkText(docxRawText);
    setError(null);
    setTab('bulk');
  };

  const handleImportDocx = () => {
    const chosen = docxCards.filter((_, idx) => selectedDocxIndices.has(idx));
    if (chosen.length === 0) {
      setError('Select at least one Q&A card to import.');
      return;
    }
    onSaveBulk(chosen);
    onClose();
  };

  const selectedCount = selectedDocxIndices.size;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qa-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200/80 rounded-t-3xl sm:rounded-2xl w-full max-w-xl max-h-[92vh] sm:max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h2 id="qa-modal-title" className="text-base font-semibold tracking-tight text-slate-900">
              {editingItem ? 'Edit Card' : 'Add Q&A'}
            </h2>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="min-w-[40px] min-h-[40px] -mr-1.5 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!editingItem && (
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl" role="tablist" aria-label="Import mode">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'single'}
                onClick={() => {
                  setTab('single');
                  setError(null);
                }}
                className={`min-h-[38px] px-3 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                  tab === 'single'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Single
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'bulk'}
                onClick={() => {
                  setTab('bulk');
                  setError(null);
                }}
                className={`min-h-[38px] px-3 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                  tab === 'bulk'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Bulk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'docx'}
                onClick={() => {
                  setTab('docx');
                  setError(null);
                }}
                className={`min-h-[38px] px-3 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                  tab === 'docx'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                DOCX
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="px-5 sm:px-6 py-5 overflow-y-auto flex-1">
          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-center justify-between gap-3">
              <span>{error}</span>
              {tab === 'docx' && docxRawText.trim() && (
                <button
                  type="button"
                  onClick={handleOpenExtractedInBulk}
                  className="text-xs font-semibold text-rose-900 underline underline-offset-2 shrink-0"
                >
                  Edit text
                </button>
              )}
            </div>
          )}

          {tab === 'single' ? (
            <form id="single-qa-form" onSubmit={handleSubmitSingle} className="space-y-4">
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
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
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
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400 leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="qa-category" className="block text-xs font-medium text-slate-500 mb-1.5">
                    Category
                  </label>
                  <select
                    id="qa-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as QACategory)}
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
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
                    placeholder="Key takeaway"
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
            </form>
          ) : tab === 'bulk' ? (
            <form id="bulk-qa-form" onSubmit={handleSubmitBulk} className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-mono text-slate-500">
                  Q: / A:
                </span>
                <select
                  aria-label="Default category for bulk import"
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value as QACategory)}
                  className="min-h-[38px] px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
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
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400 leading-relaxed"
              />

              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs text-slate-500 mb-2">
                  Detected:{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {parsedBulkPreview.length}
                  </span>
                </p>
                {parsedBulkPreview.length > 0 && (
                  <ul className="divide-y divide-slate-100 max-h-36 overflow-y-auto text-xs">
                    {parsedBulkPreview.map((item, idx) => (
                      <li key={idx} className="py-2 space-y-0.5">
                        <p className="font-semibold text-slate-900 truncate">{item.question}</p>
                        <p className="text-slate-500 truncate">{item.answer}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs text-slate-500 font-mono">
                  Q: / A: · Offline
                </div>

                <div className="flex items-center gap-2">
                  {docxRawText.trim() && (
                    <button
                      type="button"
                      onClick={handleOpenExtractedInBulk}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Edit text</span>
                    </button>
                  )}

                  <select
                    aria-label="Category for imported DOCX cards"
                    value={docxCategory}
                    onChange={(e) => handleDocxCategoryChange(e.target.value as QACategory)}
                    className="min-h-[38px] px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    handleProcessDocxFile(file);
                  }
                }}
                className="flex flex-col items-center justify-center gap-2 border border-dashed border-slate-300 hover:border-slate-400 rounded-2xl px-4 py-7 bg-slate-50/70 hover:bg-slate-50 cursor-pointer transition-colors"
              >
                {isParsingDocx ? (
                  <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                ) : (
                  <FileUp className="w-5 h-5 text-slate-500" />
                )}
                <span className="text-sm font-semibold text-slate-900 text-center break-all">
                  {isParsingDocx
                    ? 'Converting...'
                    : docxFile
                      ? docxFile.name
                      : 'Upload .docx file'}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {docxFile
                    ? `${Math.max(1, Math.round(docxFile.size / 1024))} KB`
                    : 'Format: Q: question / A: answer'}
                </span>
                <input
                  type="file"
                  accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleProcessDocxFile(file);
                    }
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>

              {docxCards.length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      Ready:{' '}
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {selectedCount}/{docxCards.length}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedDocxIndices(
                          selectedCount === docxCards.length
                            ? new Set()
                            : new Set(docxCards.map((_, i) => i))
                        )
                      }
                      className="min-h-[36px] px-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      {selectedCount === docxCards.length ? 'Clear' : 'Select all'}
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto pr-1">
                    {docxCards.map((card, idx) => {
                      const checked = selectedDocxIndices.has(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleToggleDocxCard(idx)}
                          className="w-full min-h-[44px] py-2.5 flex items-start gap-3 text-left hover:bg-slate-50 rounded-xl px-2 transition-colors"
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
        <div className="px-5 sm:px-6 py-4 bg-slate-50/80 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-xl transition-colors"
          >
            Cancel
          </button>
          {tab === 'single' ? (
            <button
              type="submit"
              form="single-qa-form"
              className="btn-3d-primary min-h-[42px] px-5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
            >
              {editingItem ? 'Save' : 'Add Card'}
            </button>
          ) : tab === 'bulk' ? (
            <button
              type="submit"
              form="bulk-qa-form"
              disabled={parsedBulkPreview.length === 0}
              className="btn-3d-primary min-h-[42px] px-5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
            >
              Import {parsedBulkPreview.length}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleImportDocx}
              disabled={selectedCount === 0}
              className="btn-3d-primary min-h-[42px] px-5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
            >
              Import {selectedCount}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
