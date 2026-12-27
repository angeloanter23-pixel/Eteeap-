import React, { useEffect } from 'react';
import {
  ArrowDownToLine,
  BarChart3,
  FileText,
  FileUp,
  Folder,
  Gamepad2,
  Layers,
  Play,
  Plus,
  X,
} from 'lucide-react';
import { ActiveView } from './TopBar';
import { APP_VERSION } from '../utils/updates';

interface AppDrawerProps {
  isOpen: boolean;
  activeView: ActiveView;
  projectCount: number;
  itemCount: number;
  hasUpdateAvailable: boolean;
  latestVersionTag?: string | null;
  onClose: () => void;
  onNavigate: (view: ActiveView) => void;
  onOpenAddSingle: () => void;
  onOpenBulkPaste: () => void;
  onOpenDocxImport: () => void;
}

export const AppDrawer: React.FC<AppDrawerProps> = ({
  isOpen,
  activeView,
  projectCount,
  itemCount,
  hasUpdateAvailable,
  latestVersionTag,
  onClose,
  onNavigate,
  onOpenAddSingle,
  onOpenBulkPaste,
  onOpenDocxImport,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const goTo = (view: ActiveView) => {
    onNavigate(view);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Menu drawer"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px] cursor-default"
      />

      {/* Slide-out Drawer Panel */}
      <aside className="relative z-10 w-[300px] max-w-[85vw] h-full bg-[#fafafa] border-r border-slate-200 shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="px-5 h-14 border-b border-slate-200/80 flex items-center justify-between">
          <span className="text-base font-bold tracking-tight text-slate-900">CueTile</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
          {/* Primary Navigation */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => goTo('projects')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${
                activeView === 'projects'
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'text-slate-700 hover:bg-slate-200/60 font-medium'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Folder className="w-4 h-4" />
                <span>Projects</span>
              </span>
              <span className={`text-xs font-mono tabular-nums ${activeView === 'projects' ? 'text-slate-300' : 'text-slate-400'}`}>
                {projectCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => goTo('practice')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${
                activeView === 'practice'
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'text-slate-700 hover:bg-slate-200/60 font-medium'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Play className="w-4 h-4" />
                <span>Practice</span>
              </span>
            </button>
          </div>

          {/* Q&A Builder */}
          <div className="space-y-2.5 pt-2 border-t border-slate-200/70">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAddSingle();
              }}
              className="btn-3d-primary w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl"
            >
              <Plus className="w-4 h-4" />
              <span>Add Q&amp;A</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBulkPaste();
              }}
              className="btn-3d-secondary w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl"
            >
              <FileText className="w-4 h-4" />
              <span>Bulk Paste</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDocxImport();
              }}
              className="btn-3d-secondary w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl"
            >
              <FileUp className="w-4 h-4" />
              <span>Upload DOCX</span>
            </button>

            <button
              type="button"
              onClick={() => goTo('deck')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${
                activeView === 'deck'
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'text-slate-700 hover:bg-slate-200/60 font-medium'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Layers className="w-4 h-4" />
                <span>Question Pool</span>
              </span>
              <span className={`text-xs font-mono tabular-nums ${activeView === 'deck' ? 'text-slate-300' : 'text-slate-400'}`}>
                {itemCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => goTo('analytics')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${
                activeView === 'analytics'
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'text-slate-700 hover:bg-slate-200/60 font-medium'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <BarChart3 className="w-4 h-4" />
                <span>Analytics</span>
              </span>
            </button>
          </div>

          {/* Games */}
          <div className="space-y-1.5 pt-2 border-t border-slate-200/70">
            <p className="px-3 text-[11px] font-semibold text-slate-400">
              Games
            </p>
            <button
              type="button"
              onClick={() => goTo('scrabble')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${
                activeView === 'scrabble'
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'text-slate-700 hover:bg-slate-200/60 font-medium'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Gamepad2 className="w-4 h-4" />
                <span>Scrabble</span>
              </span>
              <span
                className={`text-xs ${
                  activeView === 'scrabble' ? 'text-slate-300' : 'text-slate-400'
                }`}
              >
                Offline
              </span>
            </button>
          </div>

          {/* Updates */}
          <div className="pt-2 border-t border-slate-200/70">
            <button
              type="button"
              onClick={() => goTo('updates')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${
                activeView === 'updates'
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'text-slate-700 hover:bg-slate-200/60 font-medium'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <ArrowDownToLine className="w-4 h-4" />
                <span>Updates</span>
              </span>
              {hasUpdateAvailable && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    activeView === 'updates' ? 'text-blue-200' : 'text-blue-600 font-semibold'
                  }`}
                >
                  {latestVersionTag || 'New'}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200/80 flex items-center justify-end text-xs text-slate-400">
          <span className="font-mono tabular-nums">v{APP_VERSION}</span>
        </div>
      </aside>
    </div>
  );
};
