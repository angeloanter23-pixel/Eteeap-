import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Lightbulb,
  Pencil,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CheckStatus, ChunkMode, QAItem, SessionStats, TokenDiff, WordTile } from '../types/interview';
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
  onSelectIndex: (index: number) => void;
  onRecordResult: (itemId: string, wasCorrect: boolean) => void;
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

    const { isCorrect, diffs: evalDiffs } = evaluateAnswer(placedTiles, targetTokens, hardMode);
    setDiffs(evalDiffs);

    if (isCorrect) {
      setStatus('correct');
      playSuccessSound(muted);
      onRecordResult(currentItem.id, true);
    } else {
      setStatus('incorrect');
      playErrorSound(muted);
      onRecordResult(currentItem.id, false);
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
      playTilePickSound(muted);
    }
  };

  const handleRevealAnswer = () => {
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
    setStatus('revealed');
    setDiffs([]);
  };

  const handleReshuffle = () => {
    setBankTiles((prev) => shuffleTiles(prev));
  };

  const handleClearTray = () => {
    setPlacedTiles([]);
    setStatus('idle');
    setDiffs([]);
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
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-10">
          <h2 className="text-2xl font-bold text-slate-900 mb-3">Your Q&amp;A deck is empty</h2>
          <p className="text-slate-600 mb-6 max-w-md mx-auto">
            Add your interview questions and answers to start practicing with scrambled word tiles.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Add Your First Q&amp;A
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Session Progress & Compact Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3 flex-1 min-w-[220px]">
          <button
            type="button"
            onClick={handlePrevQuestion}
            aria-label="Previous question"
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex-1 h-2.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <button
            type="button"
            onClick={handleNextQuestion}
            aria-label="Next question"
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <span className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
            {currentIndex + 1} / {items.length}
          </span>
        </div>

        {/* Unboxed clean metrics + Sound toggle */}
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="font-mono tabular-nums">
            Streak: <strong className="text-slate-900">{sessionStats.currentStreak}</strong>
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono tabular-nums">
            Solved: <strong className="text-slate-900">{sessionStats.completedInSession}</strong>
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{muted ? 'Muted' : 'Sound'}</span>
          </button>
        </div>
      </div>

      {/* Main Practice Stage Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
        {/* Question Header & Controls */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-slate-700">{currentItem.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{targetTokens.length} tiles</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Mastered {currentItem.masteryCount}x</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug text-balance">
              {currentItem.question}
            </h1>
            {currentItem.notes && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowNotes((s) => !s)}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
                >
                  {showNotes ? 'Hide talking-point cue' : 'Show talking-point cue'}
                </button>
                {showNotes && (
                  <p className="mt-1.5 text-sm text-slate-600">{currentItem.notes}</p>
                )}
              </div>
            )}
          </div>

          {/* Mode & Helper Toolbar */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setChunkMode('word')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  chunkMode === 'word'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Words
              </button>
              <button
                type="button"
                onClick={() => setChunkMode('phrase')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  chunkMode === 'phrase'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Phrases
              </button>
            </div>

            <button
              type="button"
              onClick={() => setHardMode((h) => !h)}
              title="Strip capitals and punctuation clues"
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                hardMode
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              No Case Clues
            </button>

            <button
              type="button"
              onClick={() => setIncludeDistractors((d) => !d)}
              disabled={chunkMode === 'phrase'}
              title="Add 2 extra distractor words to the scrambled bank"
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap disabled:opacity-40 ${
                includeDistractors && chunkMode === 'word'
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              +2 Decoys
            </button>

            <button
              type="button"
              onClick={() => onEditItem(currentItem)}
              aria-label="Edit this Q&A"
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-colors"
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Zone 1: Ruled Answer Construction Tray (Drop Target) */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-medium text-slate-500">
              Drag or tap words below to arrange your answer
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSpeakAnswer}
                className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  isSpeaking ? 'text-blue-600' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{isSpeaking ? 'Stop audio' : 'Listen'}</span>
              </button>
              {placedTiles.length > 0 && status !== 'correct' && status !== 'revealed' && (
                <button
                  type="button"
                  onClick={handleClearTray}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap"
                >
                  Clear all
                </button>
              )}
            </div>
          </div>

          <div
            ref={trayRef}
            aria-label="Answer assembly tray"
            className={`relative min-h-[144px] rounded-xl border-2 border-dashed p-4 transition-colors select-none ${
              dragState?.isDragging && dragState.dropZone === 'tray'
                ? 'border-blue-500 bg-blue-50/40'
                : status === 'correct'
                ? 'border-emerald-300 bg-emerald-50/30'
                : status === 'incorrect'
                ? 'border-rose-300 bg-rose-50/20'
                : 'border-slate-200 bg-slate-50/60'
            }`}
          >
            {visibleTrayTiles.length === 0 && !(dragState?.isDragging && dragState.dropZone === 'tray') ? (
              <div className="h-[108px] flex items-center justify-center text-sm text-slate-400 pointer-events-none">
                Drop or tap scrambled word tiles here in order...
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5 min-h-[108px] content-start">
                {visibleTrayTiles.map((tile, idx) => {
                  const showInsertBefore =
                    dragState?.isDragging &&
                    dragState.dropZone === 'tray' &&
                    dragState.insertIndex === idx;

                  const diffEntry = status === 'incorrect' ? diffs[idx] : undefined;
                  const isBeingDragged =
                    dragState?.isDragging && dragState.source === 'tray' && dragState.tile.id === tile.id;

                  let tileClasses =
                    'bg-white text-slate-900 border-slate-300 hover:border-blue-400';

                  if (status === 'correct') {
                    tileClasses = 'bg-emerald-50 text-emerald-900 border-emerald-400';
                  } else if (status === 'incorrect' && diffEntry) {
                    tileClasses = diffEntry.isMatch
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-400'
                      : 'bg-rose-50 text-rose-900 border-rose-400';
                  } else if (tile.isHintLocked) {
                    tileClasses = 'bg-blue-50 text-blue-900 border-blue-400';
                  }

                  return (
                    <React.Fragment key={tile.id}>
                      {showInsertBefore && (
                        <span
                          aria-hidden="true"
                          className="w-1 h-9 bg-blue-600 rounded-full shrink-0 transition-transform"
                        />
                      )}
                      <button
                        ref={(el) => {
                          if (el) trayTileRefs.current.set(tile.id, el);
                          else trayTileRefs.current.delete(tile.id);
                        }}
                        type="button"
                        onPointerDown={(e) => handleTilePointerDown(e, tile, 'tray', idx)}
                        className={`touch-none cursor-grab active:cursor-grabbing px-3.5 py-2 text-sm sm:text-base font-medium rounded-xl border border-b-[3px] transition-transform duration-150 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${tileClasses} ${
                          isBeingDragged ? 'opacity-25' : 'opacity-100'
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
                      className="w-1 h-9 bg-blue-600 rounded-full shrink-0"
                    />
                  )}
              </div>
            )}
          </div>
        </div>

        {/* Zone 2: Scrambled Word Bank */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">
              Scrambled word bank
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleHintNextWord}
                disabled={status === 'correct' || status === 'revealed'}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-600 disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>Hint next</span>
              </button>
              <button
                type="button"
                onClick={handleReshuffle}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Shuffle</span>
              </button>
            </div>
          </div>

          <div
            ref={bankRef}
            aria-label="Scrambled word bank"
            className={`p-4 rounded-xl border transition-colors select-none ${
              dragState?.isDragging && dragState.dropZone === 'bank' && dragState.source === 'tray'
                ? 'border-blue-400 bg-blue-50/30'
                : 'border-slate-100 bg-slate-50/40'
            }`}
          >
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {bankTiles.map((tile, idx) => {
                const isUsed = placedIds.has(tile.id);
                const isBeingDragged =
                  dragState?.isDragging && dragState.source === 'bank' && dragState.tile.id === tile.id;

                if (isUsed) {
                  return (
                    <span
                      key={tile.id}
                      aria-hidden="true"
                      className="px-3.5 py-2 text-sm sm:text-base font-medium rounded-xl border border-slate-200/80 bg-slate-200/60 text-transparent select-none"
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
                    className={`touch-none cursor-grab active:cursor-grabbing px-3.5 py-2 text-sm sm:text-base font-medium rounded-xl bg-white text-slate-800 border border-slate-300 border-b-[3px] hover:border-blue-500 hover:bg-blue-50/40 active:translate-y-0.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                      isBeingDragged ? 'opacity-25' : 'opacity-100'
                    }`}
                  >
                    {tile.displayText}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Zone 3: Verification & Feedback Footer */}
        <div
          className={`mt-6 pt-5 border-t transition-colors ${
            status === 'correct'
              ? 'border-emerald-200'
              : status === 'incorrect'
              ? 'border-rose-200'
              : 'border-slate-100'
          }`}
        >
          {status === 'idle' && (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={handleRevealAnswer}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
                >
                  <Eye className="w-4 h-4" />
                  <span>Reveal Answer</span>
                </button>
                <button
                  type="button"
                  onClick={() => initQuestion(currentItem, chunkMode, hardMode, includeDistractors)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleCheck}
                disabled={placedTiles.length === 0}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-xl border-b-[3px] border-blue-800 hover:bg-blue-700 active:translate-y-px disabled:bg-slate-200 disabled:text-slate-400 disabled:border-slate-300 disabled:cursor-not-allowed transition-all whitespace-nowrap"
              >
                Check Answer
              </button>
            </div>
          )}

          {status === 'correct' && (
            <div className="flex flex-wrap items-center justify-between gap-4 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-emerald-900">Spot on — answer locked in</p>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Press Enter or Continue to advance to your next interview prompt.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleNextQuestion}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-xl border-b-[3px] border-emerald-800 hover:bg-emerald-700 transition-all whitespace-nowrap"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {status === 'incorrect' && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-6 h-6 text-rose-600 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-rose-900">
                      Not quite in order ({diffs.filter((d) => d.isMatch).length} of {targetTokens.length} positions matched)
                    </p>
                    <p className="text-xs text-rose-800 mt-0.5">
                      Green tiles are in the right spot. Drag red tiles to reorder or tap Hint next.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRevealAnswer}
                    className="px-4 py-2 text-xs font-semibold text-rose-800 bg-white border border-rose-200 rounded-lg hover:bg-rose-100/60 transition-colors whitespace-nowrap"
                  >
                    Show Answer
                  </button>
                  <button
                    type="button"
                    onClick={handleCheck}
                    className="px-5 py-2 text-xs font-semibold text-white bg-rose-600 rounded-lg border-b-2 border-rose-800 hover:bg-rose-700 transition-colors whitespace-nowrap"
                  >
                    Re-check
                  </button>
                </div>
              </div>
            </div>
          )}

          {status === 'revealed' && (
            <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-100 border border-slate-200 rounded-xl p-4">
              <div>
                <p className="text-sm font-bold text-slate-900">Reference answer shown</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Scramble again to test your recall from memory, or continue to the next question.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => initQuestion(currentItem, chunkMode, hardMode, includeDistractors)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  Practice Again
                </button>
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  <span>Next Question</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating Drag Ghost Tile */}
      {dragState?.isDragging && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 z-50 pointer-events-none px-3.5 py-2 text-sm sm:text-base font-medium rounded-xl bg-white text-blue-700 border-2 border-blue-500 shadow-lg"
          style={{
            transform: `translate3d(${dragState.currentX - dragState.offsetX}px, ${
              dragState.currentY - dragState.offsetY
            }px, 0) scale(1.04)`,
          }}
        >
          {dragState.tile.displayText}
        </div>
      )}
    </div>
  );
};
