import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Folder,
  Layers,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Project, QAItem } from '../types/interview';

interface ProjectsViewProps {
  projects: Project[];
  items: QAItem[];
  activeProjectId: string | null;
  onOpenProject: (projectId: string) => void;
  onOpenProjectPool: (projectId: string) => void;
  onCreateProject: (name: string) => void;
  onRenameProject: (projectId: string, name: string) => void;
  onDeleteProject: (projectId: string) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  items,
  activeProjectId,
  onOpenProject,
  onOpenProjectPool,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
}) => {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const statsByProject = useMemo(() => {
    const map = new Map<string, { count: number; avgAcc: number | null; mastered: number }>();
    for (const p of projects) {
      map.set(p.id, { count: 0, avgAcc: null, mastered: 0 });
    }

    const sums = new Map<string, { accSum: number; accCount: number }>();

    for (const item of items) {
      const pid = item.projectId;
      if (!pid || !map.has(pid)) continue;
      const entry = map.get(pid)!;
      entry.count += 1;
      if (item.masteryCount > 0) entry.mastered += 1;

      const acc =
        item.attempts > 0 && typeof item.totalAccuracySum === 'number'
          ? item.totalAccuracySum / item.attempts
          : typeof item.lastAccuracy === 'number'
            ? item.lastAccuracy
            : null;
      if (acc !== null) {
        const s = sums.get(pid) ?? { accSum: 0, accCount: 0 };
        s.accSum += acc;
        s.accCount += 1;
        sums.set(pid, s);
      }
    }

    for (const [pid, s] of sums.entries()) {
      const entry = map.get(pid);
      if (entry && s.accCount > 0) {
        entry.avgAcc = Math.round(s.accSum / s.accCount);
      }
    }

    return map;
  }, [projects, items]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setError('Enter a project name.');
      inputRef.current?.focus();
      return;
    }
    onCreateProject(trimmed);
    setNewName('');
    setError(null);
  };

  const handleStartRename = (project: Project) => {
    setPendingDeleteId(null);
    setEditingId(project.id);
    setEditingName(project.name);
  };

  const handleSaveRename = (projectId: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) return;
    onRenameProject(projectId, trimmed);
    setEditingId(null);
    setEditingName('');
  };

  const handleDeleteClick = (projectId: string) => {
    if (pendingDeleteId === projectId) {
      onDeleteProject(projectId);
      setPendingDeleteId(null);
    } else {
      setEditingId(null);
      setPendingDeleteId(projectId);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-24 space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Projects
          </h1>
          <p className="text-xs font-mono tabular-nums text-slate-400 mt-1">
            {projects.length} {projects.length === 1 ? 'project' : 'projects'} · {items.length}{' '}
            {items.length === 1 ? 'card' : 'cards'}
          </p>
        </div>
      </div>

      {/* Inline Project Adder */}
      <form onSubmit={handleCreate} className="space-y-2">
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Folder className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="New project or folder name..."
              aria-label="New project name"
              className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-2xl focus:outline-none focus:border-slate-400 transition-colors"
            />
          </div>
          <button
            type="submit"
            className="btn-3d-primary min-h-[46px] px-5 py-2.5 text-sm font-semibold rounded-2xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            <span>Add</span>
          </button>
        </div>
        {error && <p className="text-xs font-medium text-rose-600 pl-1">{error}</p>}
      </form>

      {/* Project List */}
      {projects.length === 0 ? (
        <div className="py-16 px-6 bg-white border border-dashed border-slate-200 rounded-2xl text-center space-y-2">
          <Folder className="w-7 h-7 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-slate-600">No projects yet</p>
          <p className="text-xs text-slate-400">Add a folder above to start organizing your Q&amp;A cards.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {projects.map((project) => {
            const stat = statsByProject.get(project.id) ?? { count: 0, avgAcc: null, mastered: 0 };
            const isEditing = editingId === project.id;
            const isConfirmingDelete = pendingDeleteId === project.id;
            const isActive = activeProjectId === project.id;

            return (
              <div
                key={project.id}
                className={`bg-white border rounded-2xl p-4 sm:p-5 transition-colors ${
                  isActive
                    ? 'border-blue-200 shadow-sm'
                    : 'border-slate-200/80 hover:border-slate-300'
                }`}
              >
                {isEditing ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveRename(project.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      aria-label="Rename project"
                      className="flex-1 min-h-[40px] px-3 py-1.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-slate-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveRename(project.id)}
                      aria-label="Save project name"
                      className="btn-3d-primary min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel rename"
                      className="btn-3d-secondary min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onOpenProject(project.id)}
                      className="flex items-center gap-3.5 text-left min-w-0 flex-1 group"
                    >
                      <span
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isActive
                            ? 'bg-blue-50 text-blue-600'
                            : 'bg-slate-100 text-slate-600 group-hover:bg-blue-50 group-hover:text-blue-600'
                        }`}
                      >
                        <Folder className="w-5 h-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="text-[15px] font-semibold text-slate-900 truncate group-hover:text-blue-700 transition-colors">
                          {project.name}
                        </h2>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-0.5">
                          <span className="font-mono tabular-nums">
                            {stat.count} {stat.count === 1 ? 'card' : 'cards'}
                          </span>
                          {stat.avgAcc !== null && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`font-mono tabular-nums font-medium ${
                                  stat.avgAcc >= 80
                                    ? 'text-emerald-700'
                                    : stat.avgAcc >= 50
                                      ? 'text-blue-700'
                                      : 'text-rose-700'
                                }`}
                              >
                                {stat.avgAcc}% avg
                              </span>
                            </>
                          )}
                          {stat.mastered > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{stat.mastered} mastered</span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenProject(project.id)}
                        className="btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Open</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenProjectPool(project.id)}
                        aria-label={`Open ${project.name} question pool`}
                        title="Question Pool"
                        className="btn-3d-secondary p-2 rounded-xl"
                      >
                        <Layers className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartRename(project)}
                        aria-label={`Rename ${project.name}`}
                        title="Rename"
                        className="btn-3d-secondary p-2 rounded-xl"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(project.id)}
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
                          onClick={() => handleDeleteClick(project.id)}
                          aria-label={`Delete ${project.name}`}
                          title="Delete"
                          className="btn-3d-secondary p-2 rounded-xl text-rose-600 hover:bg-rose-50 hover:border-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
