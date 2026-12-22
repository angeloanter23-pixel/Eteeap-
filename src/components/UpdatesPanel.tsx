import React, { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  CheckCircle2,
  Download,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { QAItem } from '../types/interview';
import {
  APP_VERSION,
  GitHubRelease,
  compareVersions,
  fetchGitHubReleases,
  formatBytes,
  getSavedRepoSlug,
  loadCachedReleases,
  normalizeRepoSlug,
  saveRepoSlug,
} from '../utils/updates';

interface UpdatesPanelProps {
  items: QAItem[];
  onReleasesUpdated: (releases: GitHubRelease[]) => void;
}

function renderChangelogLines(markdown: string): React.ReactNode {
  if (!markdown.trim()) {
    return <p className="text-sm text-slate-500 italic">No changelog notes included for this release.</p>;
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
  const [lastChecked, setLastChecked] = useState<number | null>(() => loadCachedReleases()?.fetchedAt ?? null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleCheckUpdates = async (targetInput?: string) => {
    setError(null);
    setStatusMessage(null);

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
      const list = await fetchGitHubReleases(slug);
      setReleases(list);
      setLastChecked(Date.now());
      onReleasesUpdated(list);

      if (list.length === 0) {
        setStatusMessage('Connected to GitHub, but no published releases were found yet.');
      } else {
        const latest = list[0];
        const cmp = compareVersions(latest.version, APP_VERSION);
        if (cmp > 0) {
          setStatusMessage(`New version ${latest.tagName} is available to download.`);
        } else {
          setStatusMessage(`You are on the latest version (v${APP_VERSION}).`);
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
            Updates &amp; Changelog
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1.5">
            <span className="font-mono tabular-nums font-medium text-slate-800">
              Installed: v{APP_VERSION}
            </span>
            {lastChecked && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>
                  Checked {new Date(lastChecked).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleBackupJson}
          disabled={items.length === 0}
          className="btn-3d-secondary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Backup Q&amp;A JSON</span>
        </button>
      </div>

      {/* In-Place Update Safety Notice */}
      <div className="flex items-start gap-3 p-4 rounded-2xl bg-white border border-slate-200/80">
        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <p className="text-sm text-slate-600 leading-relaxed">
          <strong className="font-semibold text-slate-900">Update without losing data:</strong>{' '}
          Download the newer APK and install it directly over your existing CueTile app (do not uninstall).
          All your Q&amp;A cards, mastery counts, and settings stay intact.
        </p>
      </div>

      {/* GitHub Repository Config Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleCheckUpdates();
        }}
        className="space-y-2.5"
      >
        <label htmlFor="gh-repo-input" className="block text-xs font-medium text-slate-500">
          GitHub Repository (owner/repo or URL)
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            id="gh-repo-input"
            type="text"
            value={repoInput}
            onChange={(e) => setRepoInput(e.target.value)}
            placeholder="username/cuetile"
            className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="btn-3d-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Checking...' : 'Check Updates'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {statusMessage && !error && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-xs font-medium ${
            hasNewerVersion
              ? 'bg-blue-50 border-blue-200 text-blue-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {hasNewerVersion ? (
            <ArrowDownToLine className="w-4 h-4 text-blue-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Release History & Changelog List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
          <h2 className="text-sm font-semibold text-slate-900">GitHub Releases</h2>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {releases.length} {releases.length === 1 ? 'release' : 'releases'}
          </span>
        </div>

        {releases.length === 0 ? (
          <div className="py-10 px-4 text-center space-y-3 bg-white border border-slate-200/70 rounded-2xl">
            <p className="text-sm font-medium text-slate-900">
              {normalizeRepoSlug(repoInput)
                ? 'No published releases found yet'
                : 'Connect your GitHub repository'}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              {normalizeRepoSlug(repoInput)
                ? 'Push to main (or run the Build Offline Android APK workflow in GitHub Actions) to publish a release with APK assets and a changelog.'
                : 'Enter your GitHub repository above and click Check Updates to load APKs and changelogs.'}
            </p>
            {normalizeRepoSlug(repoInput) && (
              <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                <a
                  href={`https://github.com/${normalizeRepoSlug(repoInput)}/actions`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-3d-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl"
                >
                  <span>Open Actions</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={`https://github.com/${normalizeRepoSlug(repoInput)}/releases`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-3d-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl"
                >
                  <span>Open Releases</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>
        ) : (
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
                      {releaseApk ? (
                        <a
                          href={releaseApk.downloadUrl}
                          download={releaseApk.name}
                          className={`${
                            isNewer ? 'btn-3d-primary' : 'btn-3d-secondary'
                          } inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap`}
                        >
                          <ArrowDownToLine className="w-3.5 h-3.5" />
                          <span>
                            Download APK
                            {releaseApk.size > 0 ? ` (${formatBytes(releaseApk.size)})` : ''}
                          </span>
                        </a>
                      ) : (
                        <a
                          href={release.htmlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-3d-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
                        >
                          <span>View Release</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Release Changelog */}
                  <div className="bg-white border border-slate-200/70 rounded-xl p-4">
                    <p className="text-xs font-medium text-slate-400 mb-2">Changelog</p>
                    {renderChangelogLines(release.body)}
                  </div>

                  {/* Secondary APK assets (e.g. debug APK) if more than one */}
                  {release.assets.length > 1 && (
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span>Other files:</span>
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
