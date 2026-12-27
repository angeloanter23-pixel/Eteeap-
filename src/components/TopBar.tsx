import React from 'react';
import { Menu } from 'lucide-react';

export type ActiveView = 'projects' | 'practice' | 'deck' | 'analytics' | 'scrabble' | 'updates';

interface TopBarProps {
  activeView: ActiveView;
  hasUpdateAvailable: boolean;
  onOpenDrawer: () => void;
  onNavigate: (view: ActiveView) => void;
  onOpenAddModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  hasUpdateAvailable,
  onOpenDrawer,
  onNavigate,
  onOpenAddModal,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#fafafa]/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Left Zone: Hamburger Menu Button + Single-element Brand Wordmark */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open navigation menu"
            className="relative p-2 -ml-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-200/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <Menu className="w-5 h-5" />
            {hasUpdateAvailable && (
              <span
                aria-label="Update available"
                className="w-2 h-2 rounded-full bg-blue-600 absolute top-1.5 right-1.5"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-900 rounded"
          >
            CueTile
          </button>
        </div>

        {/* Right Zone: Single 3D Primary CTA inside project views */}
        {activeView !== 'projects' && activeView !== 'scrabble' && activeView !== 'updates' && (
          <button
            type="button"
            onClick={onOpenAddModal}
            className="btn-3d-dark px-4 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Add Q&amp;A
          </button>
        )}
      </div>
    </header>
  );
};
