import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  Lightbulb,
  Pencil,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import {
  CheckStatus,
  ChunkMode,
  QAItem,
  SessionStats,
  TokenDiff,
  TokenMatchStatus,
  WordTile,
} from '../types/interview';
import {
  buildScrambledBank,
  evaluateAnswer,
  formatTileDisplay,
  shuffleTiles,
} from '../utils/tokenizer';
import {
  playErrorSound,
  playSuccessSound,
  playTilePickSound,
  playTileReturnSound,
} from '../utils/sound';

interface PracticeStageProps {
  items: QAItem[];
  currentIndex: number;
  projectName?: string;
  onBackToProjects?: () => void;
  onOpenPool?: () => void;
  onSelectIndex: (index: number) => void;
  onRecordResult: (itemId: string, wasCorrect: boolean, accuracyPercent: number) => void;
  onEditItem: (item: QAItem) => void;
  onOpenAddModal: () => void;
  sessionStats: SessionStats;
}

interface DragState {
  tile: WordTile;
  source: 'tray' | 'bank';
  sourceIndex: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  isDragging: boolean;
  dropZone: 'tray' | 'bank' | null;
  insertIndex: number;
}

export const PracticeStage: React.FC<PracticeStageProps> = ({
  items,
  currentIndex,
  projectName,
  onBackToProjects,
  onOpenPool,
  onSelectIndex,
  onRecordResult,
  onEditItem,
  onOpenAddModal,
  sessionStats,
}) => {
  const currentItem = items[currentIndex] ?? null;

  const [chunkMode, setChunkMode] = useState<ChunkMode>('word');
  const [hardMode, setHardMode] = useState<boolean>(false);
  const [includeDistractors, setIncludeDistractors] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);

  const [targetTokens, setTargetTokens] = useState<string[]>([]);
  const [bankTiles, setBankTiles] = useState<WordTile[]>([]);
  const [placedTiles, setPlacedTiles] = useState<WordTile[]>([]);
  const [status, setStatus] = useState<CheckStatus>('idle');
  const [diffs, setDiffs] = useState<TokenDiff[]>([]);
  const [placedStatuses, setPlacedStatuses] = useState<TokenMatchStatus[]>([]);
  const [accuracyPercent, setAccuracyPercent] = useState<number | null>(null);
  const [showNotes, setShowNotes] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const [dragState, setDragState] = useState<DragState | null>(null);
  const dragStateRef = useRef<DragState | null>(null);

  const trayRef = useRef<HTMLDivElement | null>(null);
  const bankRef = useRef<HTMLDivElement | null>(null);
  const trayTileRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const initQuestion = useCallback(
    (item: QAItem | null, mode: ChunkMode, isHard: boolean, distractors: boolean) => {
      if (!item) {
        setTargetTokens([]);
        setBankTiles([]);
        setPlacedTiles([]);
        setStatus('idle');
        setDiffs([]);
        setPlacedStatuses([]);
        setAccuracyPercent(null);
        return;
      }
      const { targetTokens: nextTargets, bankTiles: nextBank } = buildScrambledBank(item.answer, {
        mode,
        hardMode: isHard,
        includeDistractors: distractors,
      });
      setTargetTokens(nextTargets);
      setBankTiles(nextBank);
      setPlacedTiles([]);
      setStatus('idle');
      setDiffs([]);
      setPlacedStatuses([]);
      setAccuracyPercent(null);
      setShowNotes(false);
    },
    []
  );

  useEffect(() => {
    initQuestion(currentItem, chunkMode, hardMode, includeDistractors);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }
    };
  }, [currentItem, chunkMode, hardMode, includeDistractors, initQuestion]);

  const placedIds = useMemo(() => new Set(placedTiles.map((t) => t.id)), [placedTiles]);

  const computeInsertIndex = useCallback(
    (clientX: number, clientY: number, excludingId?: string): number => {
      const visibleTiles = placedTiles.filter((t) => t.id !== excludingId);
      if (visibleTiles.length === 0) return 0;

      const rects: Array<{ idx: number; rect: DOMRect }> = [];
      visibleTiles.forEach((tile, idx) => {
        const el = trayTileRefs.current.get(tile.id);
        if (el) {
          rects.push({ idx, rect: el.getBoundingClientRect() });
        }
      });

      if (rects.length === 0) return visibleTiles.length;

      // Group into visual rows based on vertical overlap
      const rows: Array<Array<{ idx: number; rect: DOMRect }>> = [];
      for (const entry of rects) {
        const lastRow = rows[rows.length - 1];
        if (!lastRow || Math.abs(entry.rect.top - lastRow[0].rect.top) > entry.rect.height * 0.6) {
          rows.push([entry]);
        } else {
          lastRow.push(entry);
        }
      }

      // Find the row closest to clientY
      let targetRow = rows[rows.length - 1];
      for (const row of rows) {
        const rowTop = Math.min(...row.map((r) => r.rect.top)) - 10;
        const rowBottom = Math.max(...row.map((r) => r.rect.bottom)) + 10;
        if (clientY <= rowBottom) {
          if (clientY >= rowTop || row === rows[0]) {
            targetRow = row;
            break;
          }
          targetRow = row;
          break;
        }
      }

      for (const entry of targetRow) {
        const midX = entry.rect.left + entry.rect.width / 2;
        if (clientX < midX) {
          return entry.idx;
        }
      }

      return targetRow[targetRow.length - 1].idx + 1;
    },
    [placedTiles]
  );

  const moveBankToTray = useCallback(
    (tile: WordTile, insertAt?: number) => {
      if (status === 'correct' || status === 'revealed') return;
      if (status === 'incorrect') {
        setStatus('idle');
        setDiffs([]);
        setPlacedStatuses([]);
        setAccuracyPercent(null);
      }
      setPlacedTiles((prev) => {
        if (prev.some((t) => t.id === tile.id)) return prev;
        const next = [...prev];
        const idx = insertAt !== undefined ? Math.max(0, Math.min(insertAt, next.length)) : next.length;
        next.splice(idx, 0, tile);
        return next;
      });
      playTilePickSound(muted);
    },
    [muted, status]
  );

  const removeFromTray = useCallback(
    (tileId: string) => {
      if (status === 'correct' || status === 'revealed') return;
      if (status === 'incorrect') {
        setStatus('idle');
        setDiffs([]);
        setPlacedStatuses([]);
        setAccuracyPercent(null);
      }
      setPlacedTiles((prev) => prev.filter((t) => t.id !== tileId));
      playTileReturnSound(muted);
    },
    [muted, status]
  );

  const reorderTrayTile = useCallback(
    (tileId: string, targetInsertIndex: number) => {
      if (status === 'correct' || status === 'revealed') return;
      if (status === 'incorrect') {
        setStatus('idle');
        setDiffs([]);
        setPlacedStatuses([]);
        setAccuracyPercent(null);
      }
      setPlacedTiles((prev) => {
        const oldIndex = prev.findIndex((t) => t.id === tileId);
        if (oldIndex === -1) return prev;
        const tile = prev[oldIndex];
        const without = prev.filter((t) => t.id !== tileId);
        const clamped = Math.max(0, Math.min(targetInsertIndex, without.length));
        without.splice(clamped, 0, tile);
        return without;
      });
      playTilePickSound(muted);
    },
    [muted, status]
  );

  const handleTilePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    tile: WordTile,
    source: 'tray' | 'bank',
    sourceIndex: number
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (status === 'correct' || status === 'revealed') return;

    const rect = e.currentTarget.getBoundingClientRect();
    const initial: DragState = {
      tile,
      source,
      sourceIndex,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      isDragging: false,
      dropZone: null,
      insertIndex: placedTiles.length,
    };

    dragStateRef.current = initial;
  };

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const current = dragStateRef.current;
      if (!current) return;

      const dx = e.clientX - current.startX;
      const dy = e.clientY - current.startY;
      const distance = Math.hypot(dx, dy);

      const nextDragging = current.isDragging || distance >= 6;
      if (!nextDragging) return;

      const trayRect = trayRef.current?.getBoundingClientRect();
      const bankRect = bankRef.current?.getBoundingClientRect();

      let dropZone: 'tray' | 'bank' | null = null;
      let insertIndex = placedTiles.length;

      if (
        trayRect &&
        e.clientX >= trayRect.left - 16 &&
        e.clientX <= trayRect.right + 16 &&
        e.clientY >= trayRect.top - 16 &&
        e.clientY <= trayRect.bottom + 20
      ) {
        dropZone = 'tray';
        insertIndex = computeInsertIndex(
          e.clientX,
          e.clientY,
          current.source === 'tray' ? current.tile.id : undefined
        );
      } else if (
        bankRect &&
        e.clientX >= bankRect.left - 16 &&
        e.clientX <= bankRect.right + 16 &&
        e.clientY >= bankRect.top - 16 &&
        e.clientY <= bankRect.bottom + 16
      ) {
        dropZone = 'bank';
      }

      const updated: DragState = {
        ...current,
        currentX: e.clientX,
        currentY: e.clientY,
        isDragging: true,
        dropZone,
        insertIndex,
      };
      dragStateRef.current = updated;
      setDragState(updated);
    };

    const handlePointerUp = () => {
      const current = dragStateRef.current;
      if (!current) return;

      dragStateRef.current = null;
      setDragState(null);

      if (!current.isDragging) {
        // Click / Tap behavior
        if (current.source === 'bank') {
          moveBankToTray(current.tile);
        } else {
          removeFromTray(current.tile.id);
        }
        return;
      }

      // Drop behavior
      if (current.dropZone === 'tray') {
        if (current.source === 'bank') {
          moveBankToTray(current.tile, current.insertIndex);
        } else {
          reorderTrayTile(current.tile.id, current.insertIndex);
        }
      } else if (current.dropZone === 'bank' && current.source === 'tray') {
        removeFromTray(current.tile.id);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [computeInsertIndex, moveBankToTray, placedTiles.length, removeFromTray, reorderTrayTile]);

  const handleCheck = useCallback(() => {
    if (!currentItem || placedTiles.length === 0) return;

    const evaluation = evaluateAnswer(placedTiles, targetTokens, hardMode);
    setDiffs(evaluation.diffs);
    setPlacedStatuses(evaluation.placedStatuses);
    setAccuracyPercent(evaluation.accuracyPercent);

    if (evaluation.isCorrect) {
      setStatus('correct');
      playSuccessSound(muted);
      onRecordResult(currentItem.id, true, 100);
    } else {
      setStatus('incorrect');
      playErrorSound(muted);
      onRecordResult(currentItem.id, false, evaluation.accuracyPercent);
    }
  }, [currentItem, hardMode, muted, onRecordResult, placedTiles, targetTokens]);

  const handleHintNextWord = () => {
    if (!currentItem || status === 'correct' || status === 'revealed') return;

    // Find first index where placedTiles[i] is missing or doesn't match targetTokens[i]
    let mismatchIndex = placedTiles.length;
    for (let i = 0; i < targetTokens.length; i++) {
      const expected = formatTileDisplay(targetTokens[i], hardMode);
      const placed = placedTiles[i];
      if (!placed || formatTileDisplay(placed.text, hardMode) !== expected) {
        mismatchIndex = i;
        break;
      }
    }

    if (mismatchIndex >= targetTokens.length) return;

    const neededText = formatTileDisplay(targetTokens[mismatchIndex], hardMode);
    // Prefer an unplaced matching tile from the bank
    const bankCandidate = bankTiles.find(
      (t) => !placedIds.has(t.id) && !t.isDistractor && formatTileDisplay(t.text, hardMode) === neededText
    );

    if (bankCandidate) {
      const hintedTile = { ...bankCandidate, isHintLocked: true };
      setPlacedTiles((prev) => {
        const next = [...prev];
        next.splice(mismatchIndex, 0, hintedTile);
        return next;
      });
      setStatus('idle');
      setDiffs([]);
      setPlacedStatuses([]);
      setAccuracyPercent(null);
      playTilePickSound(muted);
      return;
    }

    // Otherwise pull a misplaced matching tile later in placedTiles
    const laterIdx = placedTiles.findIndex(
      (t, idx) => idx > mismatchIndex && formatTileDisplay(t.text, hardMode) === neededText
    );
    if (laterIdx !== -1) {
      const tile = { ...placedTiles[laterIdx], isHintLocked: true };
      setPlacedTiles((prev) => {
        const without = prev.filter((_, idx) => idx !== laterIdx);
        without.splice(mismatchIndex, 0, tile);
        return without;
      });
      setStatus('idle');
      setDiffs([]);
      setPlacedStatuses([]);
      setAccuracyPercent(null);
      playTilePickSound(muted);
    }
  };

  const handleAutoCorrect = () => {
    const ordered: WordTile[] = [];
    const usedIds = new Set<string>();

    for (const token of targetTokens) {
      const match = bankTiles.find(
        (t) => !usedIds.has(t.id) && !t.isDistractor && t.text === token
      );
      if (match) {
        usedIds.add(match.id);
        ordered.push(match);
      }
    }

    setPlacedTiles(ordered);
    setPlacedStatuses(ordered.map(() => 'correct'));
    setStatus('revealed');
    setDiffs([]);
    playTilePickSound(muted);
  };

  const handleRevealAnswer = () => {
    handleAutoCorrect();
  };

  const handleReshuffle = () => {
    setBankTiles((prev) => shuffleTiles(prev));
  };

  const handleClearTray = () => {
    setPlacedTiles([]);
    setStatus('idle');
    setDiffs([]);
    setPlacedStatuses([]);
    setAccuracyPercent(null);
    playTileReturnSound(muted);
  };

  const handleNextQuestion = useCallback(() => {
    if (items.length === 0) return;
    const nextIdx = (currentIndex + 1) % items.length;
    onSelectIndex(nextIdx);
  }, [currentIndex, items.length, onSelectIndex]);

  const handlePrevQuestion = useCallback(() => {
    if (items.length === 0) return;
    const prevIdx = (currentIndex - 1 + items.length) % items.length;
    onSelectIndex(prevIdx);
  }, [currentIndex, items.length, onSelectIndex]);

  const handleSpeakAnswer = () => {
    if (!currentItem || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (isSpeaking) {
      setIsSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(currentItem.answer);
    utterance.rate = 0.96;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  // Keyboard shortcuts: Enter to check/advance, Backspace to pop last tile
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Enter') {
        if (status === 'correct' || status === 'revealed') {
          e.preventDefault();
          handleNextQuestion();
        } else if (placedTiles.length > 0) {
          e.preventDefault();
          handleCheck();
        }
      } else if (e.key === 'Backspace' && status !== 'correct' && status !== 'revealed') {
        if (placedTiles.length > 0) {
          e.preventDefault();
          const last = placedTiles[placedTiles.length - 1];
          removeFromTray(last.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCheck, handleNextQuestion, placedTiles, removeFromTray, status]);

  if (!currentItem) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-20">
        {onBackToProjects && (
          <div className="flex items-center justify-between gap-3 mb-10">
            <button
              type="button"
              onClick={onBackToProjects}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Projects</span>
            </button>
            {projectName && (
              <span className="text-xs font-semibold text-slate-700 truncate">{projectName}</span>
            )}
          </div>
        )}
        <div className="max-w-xl mx-auto py-16 text-center">
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight mb-2">
            {projectName ? `${projectName} is empty` : 'Your deck is empty'}
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            Add your interview questions and target answers to start arranging scrambled words.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="btn-3d-primary px-5 py-2.5 text-sm font-semibold rounded-xl"
          >
            Add First Q&amp;A
          </button>
        </div>
      </div>
    );
  }

  const visibleTrayTiles =
    dragState?.isDragging && dragState.source === 'tray' && dragState.dropZone === 'tray'
      ? placedTiles.filter((t) => t.id !== dragState.tile.id)
      : placedTiles;

  const progressPercent = items.length > 0 ? Math.round(((currentIndex + 1) / items.length) * 100) : 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-16 sm:pt-7">
      {/* Compact Project Context Row */}
      {onBackToProjects && (
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBackToProjects}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Projects</span>
            </button>
            {projectName && (
              <>
                <span aria-hidden="true" className="text-slate-300 text-xs">/</span>
                <span className="text-xs font-semibold text-slate-800 truncate">{projectName}</span>
              </>
            )}
          </div>
          {onOpenPool && (
            <button
              type="button"
              onClick={onOpenPool}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Pool</span>
            </button>
          )}
        </div>
      )}

      {/* Progress Strip with 3D Prev & Next Buttons */}
      <div className="flex items-center justify-between gap-3 mb-8">
        <div className="flex items-center gap-2.5 flex-1">
          <button
            type="button"
            onClick={handlePrevQuestion}
            aria-label="Previous question"
            className="btn-3d-secondary min-h-[38px] px-3 rounded-xl inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          <div className="flex-1 max-w-xs h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <button
            type="button"
            onClick={handleNextQuestion}
            aria-label="Next question"
            className="btn-3d-secondary min-h-[38px] px-3 rounded-xl inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>

          <span className="text-xs font-mono tabular-nums text-slate-500 pl-0.5 whitespace-nowrap">
            {currentIndex + 1}/{items.length}
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-xs text-slate-500 shrink-0">
          {sessionStats.currentStreak > 0 && (
            <span className="font-mono tabular-nums hidden sm:inline">
              {sessionStats.currentStreak} streak
            </span>
          )}
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="btn-3d-secondary min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl"
            title={muted ? 'Sound off' : 'Sound on'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Question Block (categories removed) */}
      <section className="mb-8">
        <div className="flex items-center justify-between gap-4 mb-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            {currentItem.masteryCount > 0 && (
              <span className="font-mono tabular-nums text-slate-500">{currentItem.masteryCount}x</span>
            )}
            {typeof currentItem.lastAccuracy === 'number' && (
              <>
                {currentItem.masteryCount > 0 && <span aria-hidden="true">·</span>}
                <span className="font-mono tabular-nums">
                  Last {currentItem.lastAccuracy}%
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleSpeakAnswer}
              aria-label={isSpeaking ? 'Stop audio' : 'Listen to answer'}
              className={`p-1.5 rounded-md transition-colors ${
                isSpeaking
                  ? 'text-blue-600 bg-blue-50'
                  : 'text-slate-400 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
              title={isSpeaking ? 'Stop' : 'Listen'}
            >
              <Volume2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onEditItem(currentItem)}
              aria-label="Edit this Q&A"
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-200/60 transition-colors"
              title="Edit"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-slate-900 leading-[1.3] text-balance">
          {currentItem.question}
        </h1>

        {currentItem.notes && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowNotes((s) => !s)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 underline underline-offset-4 decoration-slate-300 hover:decoration-slate-500 transition-colors"
            >
              {showNotes ? 'Hide cue' : 'Show cue'}
            </button>
            {showNotes && (
              <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-2xl">
                {currentItem.notes}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Answer Construction Tray */}
      <section className="mb-8">
        <div
          ref={trayRef}
          aria-label="Answer assembly tray"
          className={`relative min-h-[136px] rounded-2xl p-5 transition-all select-none border ${
            dragState?.isDragging && dragState.dropZone === 'tray'
              ? 'border-blue-400 bg-blue-50/40 ring-2 ring-blue-500/15'
              : status === 'correct'
              ? 'border-emerald-200 bg-emerald-50/40'
              : status === 'incorrect'
              ? 'border-rose-200 bg-rose-50/30'
              : 'border-slate-200/80 bg-white'
          }`}
        >
          {placedTiles.length > 0 && status !== 'correct' && status !== 'revealed' && (
            <button
              type="button"
              onClick={handleClearTray}
              className="absolute top-3 right-3.5 text-[11px] font-medium text-slate-400 hover:text-slate-900 transition-colors"
            >
              Clear
            </button>
          )}
          {visibleTrayTiles.length === 0 && !(dragState?.isDragging && dragState.dropZone === 'tray') ? (
            <div className="h-[94px] flex items-center justify-center text-sm text-slate-400 pointer-events-none">
              Tap or drag words
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 min-h-[98px] content-start">
              {visibleTrayTiles.map((tile, idx) => {
                const showInsertBefore =
                  dragState?.isDragging &&
                  dragState.dropZone === 'tray' &&
                  dragState.insertIndex === idx;

                const tileStatus =
                  status === 'incorrect' || status === 'correct' || status === 'revealed'
                    ? placedStatuses[idx]
                    : undefined;
                const isBeingDragged =
                  dragState?.isDragging && dragState.source === 'tray' && dragState.tile.id === tile.id;

                let tileClasses =
                  'bg-white text-slate-900 border-slate-200 hover:border-slate-400';

                if (status === 'correct' || tileStatus === 'correct') {
                  tileClasses = 'bg-emerald-50 text-emerald-950 border-emerald-400 border-b-emerald-600';
                } else if (status === 'incorrect' && tileStatus === 'misplaced') {
                  tileClasses = 'bg-blue-50 text-blue-950 border-blue-400 border-b-blue-600';
                } else if (status === 'incorrect' && tileStatus === 'wrong') {
                  tileClasses = 'bg-rose-50 text-rose-950 border-rose-400 border-b-rose-600';
                } else if (tile.isHintLocked) {
                  tileClasses = 'bg-blue-50 text-blue-900 border-blue-300';
                }

                return (
                  <React.Fragment key={tile.id}>
                    {showInsertBefore && (
                      <span
                        aria-hidden="true"
                        className="w-0.5 h-8 bg-blue-600 rounded-full shrink-0"
                      />
                    )}
                    <button
                      ref={(el) => {
                        if (el) trayTileRefs.current.set(tile.id, el);
                        else trayTileRefs.current.delete(tile.id);
                      }}
                      type="button"
                      onPointerDown={(e) => handleTilePointerDown(e, tile, 'tray', idx)}
                      className={`touch-none cursor-grab active:cursor-grabbing min-h-[42px] px-3.5 py-1.5 text-[15px] font-medium rounded-xl tile-3d focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${tileClasses} ${
                        isBeingDragged ? 'opacity-20' : 'opacity-100'
                      }`}
                    >
                      {tile.displayText}
                    </button>
                  </React.Fragment>
                );
              })}

              {dragState?.isDragging &&
                dragState.dropZone === 'tray' &&
                dragState.insertIndex >= visibleTrayTiles.length && (
                  <span
                    aria-hidden="true"
                    className="w-0.5 h-8 bg-blue-600 rounded-full shrink-0"
                  />
                )}
            </div>
          )}
        </div>
      </section>

      {/* Scrambled Word Bank (Open Canvas — no nested box) */}
      <section className="mb-10">
        <div
          ref={bankRef}
          aria-label="Scrambled word bank"
          className={`rounded-2xl py-2 transition-colors select-none ${
            dragState?.isDragging && dragState.dropZone === 'bank' && dragState.source === 'tray'
              ? 'bg-slate-200/40'
              : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-center gap-2">
            {bankTiles.map((tile, idx) => {
              const isUsed = placedIds.has(tile.id);
              const isBeingDragged =
                dragState?.isDragging && dragState.source === 'bank' && dragState.tile.id === tile.id;

              if (isUsed) {
                return (
                  <span
                    key={tile.id}
                    aria-hidden="true"
                    className="min-h-[40px] inline-flex items-center px-3.5 py-1.5 text-[15px] font-medium rounded-xl bg-slate-200/60 text-transparent select-none"
                  >
                    {tile.displayText}
                  </span>
                );
              }

              return (
                <button
                  key={tile.id}
                  type="button"
                  onPointerDown={(e) => handleTilePointerDown(e, tile, 'bank', idx)}
                  className={`touch-none cursor-grab active:cursor-grabbing min-h-[42px] px-3.5 py-1.5 text-[15px] font-medium rounded-xl bg-white text-slate-800 border-slate-300 hover:border-slate-400 tile-3d focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    isBeingDragged ? 'opacity-20' : 'opacity-100'
                  }`}
                >
                  {tile.displayText}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quiet Mode Toolbar & Utility Links */}
      <div className="pt-5 border-t border-slate-200/80 space-y-5">
        {status === 'idle' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
                <button
                  type="button"
                  onClick={handleHintNextWord}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors whitespace-nowrap"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Hint</span>
                </button>
                <button
                  type="button"
                  onClick={handleReshuffle}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Shuffle</span>
                </button>
                <button
                  type="button"
                  onClick={handleRevealAnswer}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Reveal</span>
                </button>
                <button
                  type="button"
                  onClick={() => initQuestion(currentItem, chunkMode, hardMode, includeDistractors)}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleCheck}
                disabled={placedTiles.length === 0}
                className="btn-3d-primary px-6 py-2.5 text-sm font-semibold rounded-xl whitespace-nowrap"
              >
                Check
              </button>
            </div>

            {/* Subtle difficulty controls */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setChunkMode('word')}
                  className={`transition-colors whitespace-nowrap ${
                    chunkMode === 'word'
                      ? 'text-slate-900 font-semibold'
                      : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  Words
                </button>
                <span aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={() => setChunkMode('phrase')}
                  className={`transition-colors whitespace-nowrap ${
                    chunkMode === 'phrase'
                      ? 'text-slate-900 font-semibold'
                      : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  Phrases
                </button>
              </div>

              <span aria-hidden="true" className="text-slate-300">·</span>

              <button
                type="button"
                onClick={() => setHardMode((h) => !h)}
                className={`transition-colors whitespace-nowrap ${
                  hardMode
                    ? 'text-blue-600 font-semibold'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                Case clues
              </button>

              <span aria-hidden="true" className="text-slate-300">·</span>

              <button
                type="button"
                onClick={() => setIncludeDistractors((d) => !d)}
                disabled={chunkMode === 'phrase'}
                className={`transition-colors whitespace-nowrap disabled:opacity-40 ${
                  includeDistractors && chunkMode === 'word'
                    ? 'text-blue-600 font-semibold'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                +2 decoys
              </button>
            </div>
          </>
        )}

        {status === 'correct' && (
          <div className="bg-emerald-50/85 border border-emerald-200/90 rounded-2xl px-5 py-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-emerald-950">Correct · 100% accuracy</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleNextQuestion}
                className="btn-3d-success inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold rounded-xl whitespace-nowrap"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="h-1.5 rounded-full bg-emerald-200/70 overflow-hidden">
              <div className="h-full w-full bg-emerald-600 rounded-full" />
            </div>
          </div>
        )}

        {status === 'incorrect' && (() => {
          const greenCount = placedStatuses.filter((s) => s === 'correct').length;
          const blueCount = placedStatuses.filter((s) => s === 'misplaced').length;
          const redCount = placedStatuses.filter((s) => s === 'wrong').length;
          const acc = accuracyPercent ?? 0;

          return (
            <div className="bg-white border border-slate-200/90 rounded-2xl px-5 py-4 space-y-3.5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <AlertCircle
                    className={`w-5 h-5 shrink-0 ${
                      acc >= 75 ? 'text-blue-600' : 'text-rose-600'
                    }`}
                  />
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold text-slate-900">Accuracy</span>
                    <span
                      className={`font-mono tabular-nums font-bold ${
                        acc >= 80
                          ? 'text-emerald-700'
                          : acc >= 50
                            ? 'text-blue-700'
                            : 'text-rose-700'
                      }`}
                    >
                      {acc}%
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" aria-hidden="true" />
                    <span className="font-mono tabular-nums font-semibold text-emerald-800">
                      {greenCount}
                    </span>
                    <span>right</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" aria-hidden="true" />
                    <span className="font-mono tabular-nums font-semibold text-blue-800">
                      {blueCount}
                    </span>
                    <span>moved</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" aria-hidden="true" />
                    <span className="font-mono tabular-nums font-semibold text-rose-800">
                      {redCount}
                    </span>
                    <span>wrong</span>
                  </span>
                </div>
              </div>

              {/* Visual Accuracy Bar */}
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    acc >= 80 ? 'bg-emerald-500' : acc >= 50 ? 'bg-blue-500' : 'bg-rose-500'
                  }`}
                  style={{ width: `${acc}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <p className="text-xs text-slate-500">
                  {diffs.filter((d) => d.isMatch).length}/{targetTokens.length} exact spots
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleHintNextWord}
                    className="btn-3d-secondary px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
                  >
                    Hint
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoCorrect}
                    className="btn-3d-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Auto-correct</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCheck}
                    className="btn-3d-danger px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
                  >
                    Re-check
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {status === 'revealed' && (
          <div className="flex flex-wrap items-center justify-between gap-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl px-5 py-3.5">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <p className="text-sm font-semibold text-emerald-950">
                Auto-corrected
                {accuracyPercent !== null && (
                  <span className="font-mono tabular-nums text-emerald-700 font-medium ml-2">
                    (was {accuracyPercent}%)
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => initQuestion(currentItem, chunkMode, hardMode, includeDistractors)}
                className="btn-3d-secondary px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={handleNextQuestion}
                className="btn-3d-dark inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
              >
                <span>Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating Drag Ghost Tile */}
      {dragState?.isDragging && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 z-50 pointer-events-none min-h-[40px] inline-flex items-center px-3.5 py-1.5 text-[15px] font-medium rounded-xl bg-white text-blue-700 border border-blue-500 shadow-lg"
          style={{
            transform: `translate3d(${dragState.currentX - dragState.offsetX}px, ${
              dragState.currentY - dragState.offsetY
            }px, 0) scale(1.03)`,
          }}
        >
          {dragState.tile.displayText}
        </div>
      )}
    </div>
  );
};
