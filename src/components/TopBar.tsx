import React from 'react';

export type ActiveView = 'practice' | 'deck';

interface TopBarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  onOpenBulkPaste: () => void;
  onOpenAddModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onNavigate,
  onOpenBulkPaste,
  onOpenAddModal,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#fafafa]/90 backdrop-blur-md border-b border-slate-200/70">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('practice')}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-900 rounded"
        >
          CueTile
        </button>

        {/* Zone 2: Minimalist single-line text navigation links */}
        <nav className="flex items-center gap-6 text-sm">
          <button
            type="button"
            onClick={() => onNavigate('practice')}
            className={`py-1 border-b transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-900 ${
              activeView === 'practice'
                ? 'border-slate-900 text-slate-900 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
            }`}
          >
            Practice
          </button>
          <button
            type="button"
            onClick={() => onNavigate('deck')}
            className={`py-1 border-b transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-900 ${
              activeView === 'deck'
                ? 'border-slate-900 text-slate-900 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
            }`}
          >
            Deck
          </button>
          <button
            type="button"
            onClick={onOpenBulkPaste}
            className="hidden sm:inline-block py-1 border-b border-transparent text-slate-500 hover:text-slate-900 font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-900"
          >
            Bulk Paste
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <button
          type="button"
          onClick={onOpenAddModal}
          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 active:translate-y-px transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          Add Q&amp;A
        </button>
      </div>
    </header>
  );
};
