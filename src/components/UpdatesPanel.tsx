import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { QAItem } from '../types/interview';
import {
  APP_VERSION,
  GitHubRelease,
  NativeUpdaterStatus,
  RepoDiagnostics,
  applyInAppOtaUpdate,
  checkWebAppUpdate,
  compareVersions,
  fetchGitHubReleases,
  fetchRepoDiagnostics,
  formatBytes,
  getNativeUpdaterStatus,
  getSavedRepoSlug,
  isNativeAndroidApp,
  loadCachedReleases,
  normalizeRepoSlug,
  resetOtaToBuiltIn,
  saveRepoSlug,
} from '../utils/updates';

interface UpdatesPanelProps {
  items: QAItem[];
  onReleasesUpdated: (releases: GitHubRelease[]) => void;
}

function renderChangelogLines(markdown: string): React.ReactNode {
  if (!markdown.trim()) {
    return null;
  }

  const lines = markdown.split(/\r?\n/);
  const nodes: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = (keyPrefix: number) => {
    if (bulletBuffer.length === 0) return;
    nodes.push(
      <ul key={`ul-${keyPrefix}`} className="list-disc pl-5 space-y-1 text-sm text-slate-600">
        {bulletBuffer.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushBullets(idx);
      return;
    }

    const headingMatch = line.match(/^#{1,4}\s+(.*)$/);
    if (headingMatch) {
      flushBullets(idx);
      nodes.push(
        <h4 key={`h-${idx}`} className="text-xs font-semibold text-slate-900 pt-2">
          {headingMatch[1]}
        </h4>
      );
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      bulletBuffer.push(bulletMatch[1].replace(/\*\*/g, ''));
      return;
    }

    flushBullets(idx);
    nodes.push(
      <p key={`p-${idx}`} className="text-sm text-slate-600 leading-relaxed">
        {line.replace(/\*\*/g, '')}
      </p>
    );
  });

  flushBullets(lines.length);
  return <div className="space-y-2">{nodes}</div>;
}

function formatDate(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export const UpdatesPanel: React.FC<UpdatesPanelProps> = ({ items, onReleasesUpdated }) => {
  const [repoInput, setRepoInput] = useState<string>(() => getSavedRepoSlug());
  const [releases, setReleases] = useState<GitHubRelease[]>(() => loadCachedReleases()?.releases ?? []);
  const [diagnostics, setDiagnostics] = useState<RepoDiagnostics | null>(null);
  const [nativeStatus, setNativeStatus] = useState<NativeUpdaterStatus | null>(null);
  const [applyingReleaseId, setApplyingReleaseId] = useState<number | null>(null);
  const [lastChecked, setLastChecked] = useState<number | null>(() => loadCachedReleases()?.fetchedAt ?? null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isAndroid = isNativeAndroidApp();

  useEffect(() => {
    if (isAndroid) {
      getNativeUpdaterStatus().then(setNativeStatus);
    }
  }, [isAndroid]);

  const handleApplyInAppUpdate = async (release: GitHubRelease) => {
    if (!release.otaBundleAsset) return;
    setError(null);
    setStatusMessage(null);
    setApplyingReleaseId(release.id);

    try {
      await applyInAppOtaUpdate(release.otaBundleAsset.downloadUrl, release.version);
      setStatusMessage(`Applied v${release.version} inside the app. Reloading...`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to apply in-app update.';
      setError(msg);
      setApplyingReleaseId(null);
    }
  };

  const handleResetBuiltIn = async () => {
    setError(null);
    try {
      await resetOtaToBuiltIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not revert to APK built-in bundle.';
      setError(msg);
    }
  };

  const handleCheckUpdates = async (targetInput?: string) => {
    setError(null);
    setStatusMessage(null);
    setDiagnostics(null);

    const candidate = targetInput ?? repoInput;
    const slug = normalizeRepoSlug(candidate);
    if (!slug) {
      setError('Enter a valid GitHub repository like owner/repo or a github.com URL.');
      return;
    }

    saveRepoSlug(slug);
    setRepoInput(slug);
    setIsLoading(true);

    try {
      if (!isAndroid) {
        const swUpdated = await checkWebAppUpdate();
        if (swUpdated) {
          setStatusMessage('A newer web version is ready—reloading...');
          window.setTimeout(() => window.location.reload(), 600);
          return;
        }
      }

      const list = await fetchGitHubReleases(slug);
      setReleases(list);
      setLastChecked(Date.now());
      onReleasesUpdated(list);

      if (list.length === 0) {
        const diag = await fetchRepoDiagnostics(slug);
        setDiagnostics(diag);
        const latestRun = diag?.recentRuns[0];
        if (latestRun && (latestRun.status === 'in_progress' || latestRun.status === 'queued')) {
          setStatusMessage(`Build #${latestRun.runNumber} running`);
        } else if (latestRun && latestRun.conclusion === 'failure') {
          setStatusMessage(`Build #${latestRun.runNumber} failed`);
        } else {
          setStatusMessage('No releases yet');
        }
      } else {
        const latest = list[0];
        const cmp = compareVersions(latest.version, APP_VERSION);
        if (cmp > 0) {
          setStatusMessage(`${latest.tagName} available`);
        } else {
          setStatusMessage(`Up to date (v${APP_VERSION})`);
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach GitHub right now.';
      setError(
        releases.length > 0
          ? `${msg} Showing your cached release list offline.`
          : msg
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const saved = getSavedRepoSlug();
    const cached = loadCachedReleases();
    const isFresh =
      cached &&
      cached.repo === saved &&
      cached.releases.length > 0 &&
      Date.now() - cached.fetchedAt < 5 * 60 * 1000;

    if (saved && navigator.onLine && !isFresh) {
      handleCheckUpdates(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleBackupJson = () => {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cuetile-backup-v${APP_VERSION}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const latestRelease = releases[0] ?? null;
  const hasNewerVersion = latestRelease
    ? compareVersions(latestRelease.version, APP_VERSION) > 0
    : false;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Updates
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
            <span className="font-mono tabular-nums font-medium text-slate-800">
              v{APP_VERSION}
            </span>
            {nativeStatus?.otaActive && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-emerald-700 font-medium">In-app</span>
              </>
            )}
            {lastChecked && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>
                  {new Date(lastChecked).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {nativeStatus?.otaActive && (
            <button
              type="button"
              onClick={handleResetBuiltIn}
              className="btn-3d-secondary inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleBackupJson}
            disabled={items.length === 0}
            className="btn-3d-secondary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Backup</span>
          </button>
        </div>
      </div>

      {/* GitHub Repository Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleCheckUpdates();
        }}
        className="flex flex-col sm:flex-row gap-2.5"
      >
        <input
          id="gh-repo-input"
          aria-label="GitHub Repository"
          type="text"
          value={repoInput}
          onChange={(e) => setRepoInput(e.target.value)}
          placeholder="owner/repo"
          className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="btn-3d-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isLoading ? 'Checking' : 'Check'}</span>
        </button>
      </form>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {statusMessage && !error && (() => {
        const latestRun = diagnostics?.recentRuns[0];
        const isBuildFailed = releases.length === 0 && latestRun?.conclusion === 'failure';
        const isBuildRunning =
          releases.length === 0 &&
          (latestRun?.status === 'in_progress' || latestRun?.status === 'queued');
        const isNoReleasesYet = releases.length === 0 && !isBuildFailed && !isBuildRunning;

        const toneClass = isBuildFailed
          ? 'bg-rose-50 border-rose-200 text-rose-900'
          : hasNewerVersion || isBuildRunning
            ? 'bg-blue-50 border-blue-200 text-blue-900'
            : isNoReleasesYet
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900';

        return (
          <div className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-xs font-medium ${toneClass}`}>
            {isBuildFailed ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : isBuildRunning ? (
              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
            ) : hasNewerVersion ? (
              <ArrowDownToLine className="w-4 h-4 text-blue-600 shrink-0" />
            ) : isNoReleasesYet ? (
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{statusMessage}</span>
          </div>
        );
      })()}

      {/* Release History & Changelog List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
          <h2 className="text-sm font-semibold text-slate-900">Releases</h2>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {releases.length}
          </span>
        </div>

        {releases.length === 0 ? (() => {
          const slug = normalizeRepoSlug(repoInput);
          const latestRun = diagnostics?.recentRuns[0];

          return (
            <div className="py-8 px-5 bg-white border border-slate-200/70 rounded-2xl space-y-4">
              <div className="text-center space-y-1.5">
                <p className="text-sm font-semibold text-slate-900">
                  {slug ? 'No releases yet' : 'Enter a GitHub repository'}
                </p>
                {slug && (
                  <p className="text-xs text-slate-500">
                    {latestRun && (latestRun.status === 'in_progress' || latestRun.status === 'queued')
                      ? `Build #${latestRun.runNumber} in progress.`
                      : latestRun && latestRun.conclusion === 'failure'
                        ? `Build #${latestRun.runNumber} failed.`
                        : `Push to ${diagnostics?.defaultBranch || 'main'} or run Actions to publish.`}
                  </p>
                )}
              </div>

              {slug && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <a
                    href={`https://github.com/${slug}/actions/workflows/build-apk.yml`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-3d-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl"
                  >
                    <span>Actions</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={`https://github.com/${slug}/releases`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-3d-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl"
                  >
                    <span>Releases</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {diagnostics && diagnostics.recentRuns.length > 0 && (
                <div className="pt-3 border-t border-slate-100 divide-y divide-slate-100">
                  {diagnostics.recentRuns.slice(0, 3).map((run) => {
                    const stateLabel =
                      run.status === 'completed'
                        ? run.conclusion || 'done'
                        : run.status.replace('_', ' ');
                    const stateColor =
                      run.conclusion === 'success'
                        ? 'text-emerald-700'
                        : run.conclusion === 'failure'
                          ? 'text-rose-700'
                          : 'text-blue-700';

                    return (
                      <div key={run.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-1.5 min-w-0 truncate text-slate-500">
                          <span className="font-mono font-medium text-slate-800">#{run.runNumber}</span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className={`font-medium capitalize ${stateColor}`}>{stateLabel}</span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="font-mono">{run.branch || 'main'}</span>
                        </div>
                        <a
                          href={run.htmlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium shrink-0"
                        >
                          <span>Log</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })() : (
          <div className="divide-y divide-slate-200/80">
            {releases.map((release, idx) => {
              const cmp = compareVersions(release.version, APP_VERSION);
              const isNewer = cmp > 0;
              const isInstalled = cmp === 0;
              const releaseApk =
                release.assets.find((a) => a.name.toLowerCase().includes('release')) ||
                release.assets[0];

              return (
                <article key={release.id} className="py-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {release.tagName}
                        </span>
                        {idx === 0 && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="font-medium text-blue-600">Latest</span>
                          </>
                        )}
                        {isNewer && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="font-semibold text-emerald-700">Update available</span>
                          </>
                        )}
                        {isInstalled && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="font-medium text-slate-600">Installed</span>
                          </>
                        )}
                        {release.publishedAt && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span>{formatDate(release.publishedAt)}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">{release.name}</h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isAndroid && release.otaBundleAsset ? (
                        <button
                          type="button"
                          onClick={() => handleApplyInAppUpdate(release)}
                          disabled={applyingReleaseId !== null}
                          className={`${
                            isNewer ? 'btn-3d-primary' : 'btn-3d-secondary'
                          } inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap`}
                        >
                          {applyingReleaseId === release.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {applyingReleaseId === release.id
                              ? 'Applying Update...'
                              : isInstalled
                                ? 'Re-apply'
                                : 'Update'}
                            {release.otaBundleAsset.size > 0
                              ? ` · ${formatBytes(release.otaBundleAsset.size)}`
                              : ''}
                          </span>
                        </button>
                      ) : releaseApk ? (
                        <a
                          href={releaseApk.downloadUrl}
                          download={releaseApk.name}
                          className={`${
                            isNewer ? 'btn-3d-primary' : 'btn-3d-secondary'
                          } inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap`}
                        >
                          <ArrowDownToLine className="w-3.5 h-3.5" />
                          <span>
                            APK
                            {releaseApk.size > 0 ? ` · ${formatBytes(releaseApk.size)}` : ''}
                          </span>
                        </a>
                      ) : (
                        <a
                          href={release.htmlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-3d-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
                        >
                          <span>Release</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}

                      {isAndroid && release.otaBundleAsset && releaseApk && (
                        <a
                          href={releaseApk.downloadUrl}
                          download={releaseApk.name}
                          className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>APK</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Release Changelog */}
                  {release.body.trim() && (
                    <div className="pt-1">
                      {renderChangelogLines(release.body)}
                    </div>
                  )}

                  {/* Secondary APK assets */}
                  {release.assets.length > 1 && (
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      {release.assets
                        .filter((a) => a !== releaseApk)
                        .map((asset) => (
                          <a
                            key={asset.downloadUrl}
                            href={asset.downloadUrl}
                            download={asset.name}
                            className="inline-flex items-center gap-1 underline underline-offset-4 decoration-slate-300 hover:text-slate-900"
                          >
                            <Download className="w-3 h-3" />
                            <span>
                              {asset.name}
                              {asset.size > 0 ? ` (${formatBytes(asset.size)})` : ''}
                            </span>
                          </a>
                        ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
