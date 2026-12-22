import React, { useMemo } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { QAItem, SessionStats } from '../types/interview';
import { ScrabbleStats } from '../types/scrabble';

interface AnalyticsPanelProps {
  items: QAItem[];
  sessionStats: SessionStats;
  onPracticeItem: (id: string) => void;
  onResetStats: () => void;
}

const SCRABBLE_STATS_KEY = 'cuetile.scrabble.stats.v1';

function readScrabbleStats(): ScrabbleStats | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SCRABBLE_STATS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ScrabbleStats;
  } catch {
    return null;
  }
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({
  items,
  sessionStats,
  onPracticeItem,
  onResetStats,
}) => {
  const summary = useMemo(() => {
    let totalAttempts = 0;
    let totalMastery = 0;
    let accuracySum = 0;
    let accuracyCount = 0;

    let highCount = 0; // >=80%
    let midCount = 0; // 50-79%
    let lowCount = 0; // <50%
    let unpracticedCount = 0;

    const cardRows = items.map((item) => {
      totalAttempts += item.attempts;
      totalMastery += item.masteryCount;

      const avgAccuracy =
        item.attempts > 0 && typeof item.totalAccuracySum === 'number'
          ? Math.round(item.totalAccuracySum / item.attempts)
          : typeof item.lastAccuracy === 'number'
            ? item.lastAccuracy
            : item.attempts > 0
              ? Math.round((item.masteryCount / item.attempts) * 100)
              : null;

      if (avgAccuracy !== null) {
        accuracySum += avgAccuracy;
        accuracyCount++;
        if (avgAccuracy >= 80) highCount++;
        else if (avgAccuracy >= 50) midCount++;
        else lowCount++;
      } else {
        unpracticedCount++;
      }

      return { item, avgAccuracy };
    });

    const overallAccuracy =
      accuracyCount > 0 ? Math.round(accuracySum / accuracyCount) : 0;

    const masteredCards = items.filter((i) => i.masteryCount > 0).length;

    const sortedRows = [...cardRows].sort((a, b) => {
      if (a.avgAccuracy === null && b.avgAccuracy !== null) return 1;
      if (a.avgAccuracy !== null && b.avgAccuracy === null) return -1;
      if (a.avgAccuracy !== null && b.avgAccuracy !== null && a.avgAccuracy !== b.avgAccuracy) {
        return a.avgAccuracy - b.avgAccuracy;
      }
      return b.item.attempts - a.item.attempts;
    });

    return {
      totalAttempts,
      totalMastery,
      overallAccuracy,
      masteredCards,
      accuracyCount,
      highCount,
      midCount,
      lowCount,
      unpracticedCount,
      sortedRows,
    };
  }, [items]);

  const scrabbleStats = useMemo(() => readScrabbleStats(), []);
  const totalForBar = Math.max(items.length, 1);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Analytics
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Accuracy, mastery, and offline game progress
          </p>
        </div>

        {summary.totalAttempts > 0 && (
          <button
            type="button"
            onClick={onResetStats}
            className="btn-3d-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset stats</span>
          </button>
        )}
      </div>

      {/* KPI Strip (Single-level elevation) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Avg accuracy</div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
            {summary.accuracyCount > 0 ? `${summary.overallAccuracy}%` : '—'}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Total checks</div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
            {summary.totalAttempts}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Mastered</div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
            {summary.masteredCards}
            <span className="text-base font-medium text-slate-400">/{items.length}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Best streak</div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
            {sessionStats.bestStreak}
          </div>
        </div>
      </div>

      {/* Accuracy Level Distribution (Green / Blue / Red) */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-slate-900">Accuracy Breakdown</h2>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {summary.accuracyCount} practiced
          </span>
        </div>

        <div className="h-3 rounded-full bg-slate-100 overflow-hidden flex">
          {summary.highCount > 0 && (
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${(summary.highCount / totalForBar) * 100}%` }}
            />
          )}
          {summary.midCount > 0 && (
            <div
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ width: `${(summary.midCount / totalForBar) * 100}%` }}
            />
          )}
          {summary.lowCount > 0 && (
            <div
              className="h-full bg-rose-500 transition-all duration-300"
              style={{ width: `${(summary.lowCount / totalForBar) * 100}%` }}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" aria-hidden="true" />
            <span>Strong (80–100%)</span>
            <strong className="font-mono tabular-nums text-slate-900">{summary.highCount}</strong>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" aria-hidden="true" />
            <span>Close (50–79%)</span>
            <strong className="font-mono tabular-nums text-slate-900">{summary.midCount}</strong>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" aria-hidden="true" />
            <span>Needs work (&lt;50%)</span>
            <strong className="font-mono tabular-nums text-slate-900">{summary.lowCount}</strong>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-200" aria-hidden="true" />
            <span>Unpracticed</span>
            <strong className="font-mono tabular-nums text-slate-900">{summary.unpracticedCount}</strong>
          </span>
        </div>
      </section>

      {/* Card Performance List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
          <h2 className="text-sm font-semibold text-slate-900">Card Accuracy</h2>
          <span className="text-xs text-slate-400">Lowest first</span>
        </div>

        {summary.sortedRows.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No cards in your pool yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200/70">
            {summary.sortedRows.map(({ item, avgAccuracy }) => (
              <div
                key={item.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                    {item.question}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums">
                      {item.attempts} {item.attempts === 1 ? 'check' : 'checks'}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-mono tabular-nums">
                      {item.masteryCount} correct
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-28 space-y-1">
                    <div className="flex items-center justify-end text-xs font-mono tabular-nums font-semibold">
                      <span
                        className={
                          avgAccuracy === null
                            ? 'text-slate-400'
                            : avgAccuracy >= 80
                              ? 'text-emerald-700'
                              : avgAccuracy >= 50
                                ? 'text-blue-700'
                                : 'text-rose-700'
                        }
                      >
                        {avgAccuracy === null ? 'New' : `${avgAccuracy}%`}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          avgAccuracy === null
                            ? 'bg-slate-200'
                            : avgAccuracy >= 80
                              ? 'bg-emerald-500'
                              : avgAccuracy >= 50
                                ? 'bg-blue-500'
                                : 'bg-rose-500'
                        }`}
                        style={{ width: `${avgAccuracy ?? 0}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPracticeItem(item.id)}
                    className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap"
                  >
                    <Play className="w-3 h-3" />
                    <span>Drill</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Scrabble Stats Summary */}
      {scrabbleStats && scrabbleStats.gamesPlayed > 0 && (
        <section className="pt-6 border-t border-slate-200/80 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Scrabble</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white border border-slate-200/80 rounded-xl p-3.5">
              <div className="text-slate-500">Played</div>
              <div className="mt-1 font-mono tabular-nums text-lg font-bold text-slate-900">
                {scrabbleStats.gamesPlayed}
              </div>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-xl p-3.5">
              <div className="text-slate-500">Wins</div>
              <div className="mt-1 font-mono tabular-nums text-lg font-bold text-slate-900">
                {scrabbleStats.wins}
              </div>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-xl p-3.5">
              <div className="text-slate-500">Best score</div>
              <div className="mt-1 font-mono tabular-nums text-lg font-bold text-slate-900">
                {scrabbleStats.bestScore}
              </div>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-xl p-3.5">
              <div className="text-slate-500">Top word</div>
              <div className="mt-1 font-mono tabular-nums text-base font-bold text-slate-900 truncate">
                {scrabbleStats.bestWord ? `${scrabbleStats.bestWord} (${scrabbleStats.bestWordScore})` : '—'}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
