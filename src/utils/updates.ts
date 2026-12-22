import { Capacitor, registerPlugin } from '@capacitor/core';

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '1.0.0';

export const APP_BUILD_TIME: number =
  typeof __APP_BUILD_TIME__ !== 'undefined' && Number.isFinite(__APP_BUILD_TIME__)
    ? __APP_BUILD_TIME__
    : 0;

export const DEFAULT_GITHUB_REPO: string =
  typeof __DEFAULT_GITHUB_REPO__ !== 'undefined' ? __DEFAULT_GITHUB_REPO__ : '';

export const DEFAULT_API_URL: string =
  typeof __DEFAULT_API_URL__ !== 'undefined' ? __DEFAULT_API_URL__ : '';

const REPO_STORAGE_KEY = 'cuetile.githubRepo.v1';
const CACHE_STORAGE_KEY = 'cuetile.releasesCache.v1';
const APP_URL_STORAGE_KEY = 'cuetile.appServerUrl.v1';
const AUTO_UPDATE_STORAGE_KEY = 'cuetile.autoUpdate.v1';
const LAST_APPLIED_BUILD_KEY = 'cuetile.lastAppliedBuildAt.v1';

export interface ReleaseAsset {
  name: string;
  size: number;
  downloadUrl: string;
}

export interface GitHubRelease {
  id: number;
  tagName: string;
  version: string;
  name: string;
  body: string;
  publishedAt: string;
  htmlUrl: string;
  prerelease: boolean;
  assets: ReleaseAsset[];
  otaBundleAsset?: ReleaseAsset | null;
}

export interface CachedReleasesPayload {
  repo: string;
  fetchedAt: number;
  releases: GitHubRelease[];
}

export interface NativeUpdaterStatus {
  isNativeAndroid: boolean;
  otaActive: boolean;
  otaVersion: string | null;
  otaBuiltAt?: number | null;
  nativeVersionName: string;
  serverBasePath: string;
}

export interface LiveAppMeta {
  version: string;
  builtAt: number | null;
  hasOtaBundle: boolean;
  otaBundleUrl: string | null;
  githubRepo: string;
}

interface InAppUpdaterPlugin {
  getStatus(): Promise<NativeUpdaterStatus>;
  applyZipUpdate(options: { url: string; version: string; builtAt?: number }): Promise<{
    updated: boolean;
    version: string;
    builtAt?: number;
    path: string;
  }>;
  resetToBuiltIn(): Promise<{ reset: boolean }>;
}

const InAppUpdater = registerPlugin<InAppUpdaterPlugin>('InAppUpdater');

export function isNativeAndroidApp(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function getLastAppliedBuildTime(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(LAST_APPLIED_BUILD_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

export function setLastAppliedBuildTime(builtAt: number): void {
  if (typeof window === 'undefined' || !Number.isFinite(builtAt) || builtAt <= 0) return;
  try {
    window.localStorage.setItem(LAST_APPLIED_BUILD_KEY, String(Math.floor(builtAt)));
  } catch {
    // Ignore storage error
  }
}

export function getEffectiveLocalBuildTime(nativeStatus?: NativeUpdaterStatus | null): number {
  return Math.max(APP_BUILD_TIME, nativeStatus?.otaBuiltAt ?? 0, getLastAppliedBuildTime());
}

export function isRemoteMetaNewer(
  remote: LiveAppMeta | null,
  nativeStatus?: NativeUpdaterStatus | null
): boolean {
  if (!remote) return false;
  const cmp = compareVersions(remote.version, APP_VERSION);
  if (cmp > 0) return true;
  if (cmp === 0 && remote.builtAt != null) {
    const localBuild = getEffectiveLocalBuildTime(nativeStatus);
    if (localBuild > 0 && remote.builtAt > localBuild + 1000) {
      return true;
    }
  }
  return false;
}

export function getSavedAppUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_API_URL;
  try {
    return window.localStorage.getItem(APP_URL_STORAGE_KEY) || DEFAULT_API_URL;
  } catch {
    return DEFAULT_API_URL;
  }
}

export function saveAppUrl(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) {
    try {
      window.localStorage.removeItem(APP_URL_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    return '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const normalized = parsed.origin;
    window.localStorage.setItem(APP_URL_STORAGE_KEY, normalized);
    return normalized;
  } catch {
    return null;
  }
}

export function getApiBaseUrl(): string {
  if (!isNativeAndroidApp()) {
    return '';
  }
  return getSavedAppUrl();
}

export function getAutoUpdateEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const val = window.localStorage.getItem(AUTO_UPDATE_STORAGE_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setAutoUpdateEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTO_UPDATE_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export async function getNativeUpdaterStatus(): Promise<NativeUpdaterStatus | null> {
  if (!isNativeAndroidApp()) return null;
  try {
    return await InAppUpdater.getStatus();
  } catch {
    return null;
  }
}

export async function applyInAppOtaUpdate(
  url: string,
  version: string,
  builtAt?: number | null
): Promise<void> {
  if (!isNativeAndroidApp()) {
    throw new Error('In-app bundle updates run inside the installed CueTile Android app.');
  }
  const cacheBustedUrl = url.includes('/api/ota-bundle.zip') && !url.includes('?')
    ? `${url}?t=${Date.now()}`
    : url;
  const resolvedBuiltAt = typeof builtAt === 'number' && builtAt > 0 ? builtAt : Date.now();
  await InAppUpdater.applyZipUpdate({ url: cacheBustedUrl, version, builtAt: resolvedBuiltAt });
  setLastAppliedBuildTime(resolvedBuiltAt);
}

export async function resetOtaToBuiltIn(): Promise<void> {
  if (!isNativeAndroidApp()) return;
  try {
    window.localStorage.removeItem(LAST_APPLIED_BUILD_KEY);
  } catch {
    // Ignore storage error
  }
  await InAppUpdater.resetToBuiltIn();
}

export async function fetchLiveAppMeta(customBaseUrl?: string): Promise<LiveAppMeta | null> {
  const base = customBaseUrl !== undefined ? customBaseUrl.replace(/\/+$/, '') : getApiBaseUrl();
  if (isNativeAndroidApp() && !base) return null;

  try {
    const res = await fetch(`${base}/api/app-meta?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      version?: string;
      builtAt?: number | null;
      hasOtaBundle?: boolean;
      otaBundlePath?: string;
      githubRepo?: string;
    };
    const version = (data.version || APP_VERSION).replace(/^v/i, '');
    const otaBundleUrl =
      data.hasOtaBundle && data.otaBundlePath
        ? base
          ? `${base}${data.otaBundlePath}`
          : `${window.location.origin}${data.otaBundlePath}`
        : null;

    return {
      version,
      builtAt: typeof data.builtAt === 'number' ? data.builtAt : null,
      hasOtaBundle: Boolean(data.hasOtaBundle),
      otaBundleUrl,
      githubRepo: data.githubRepo || '',
    };
  } catch {
    return null;
  }
}

export async function checkWebAppUpdate(): Promise<boolean> {
  if (isNativeAndroidApp() || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return false;
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return false;
    await reg.update();
    if (reg.waiting) {
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function applyWebInAppUpdate(): Promise<void> {
  if (typeof window === 'undefined') return;
  if ('serviceWorker' in navigator) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update()));
      const waitingWorker = regs.find((r) => r.waiting)?.waiting;
      if (waitingWorker) {
        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            navigator.serviceWorker.removeEventListener('controllerchange', finish);
            resolve();
          };
          navigator.serviceWorker.addEventListener('controllerchange', finish);
          waitingWorker.postMessage({ type: 'SKIP_WAITING' });
          window.setTimeout(finish, 1500);
        });
      }
    } catch {
      // Ignore SW update failure and reload
    }
  }
  window.location.reload();
}

export function normalizeRepoSlug(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Accept full GitHub URLs or owner/repo shorthand
  const urlMatch = trimmed.match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
  if (urlMatch) {
    const repoName = urlMatch[2].replace(/\.git$/i, '');
    return `${urlMatch[1]}/${repoName}`;
  }

  const slugMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (slugMatch) {
    const repoName = slugMatch[2].replace(/\.git$/i, '');
    return `${slugMatch[1]}/${repoName}`;
  }

  return null;
}

export function getSavedRepoSlug(): string {
  if (typeof window === 'undefined') return DEFAULT_GITHUB_REPO;
  try {
    const saved = window.localStorage.getItem(REPO_STORAGE_KEY);
    return saved || DEFAULT_GITHUB_REPO;
  } catch {
    return DEFAULT_GITHUB_REPO;
  }
}

export function saveRepoSlug(slug: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REPO_STORAGE_KEY, slug);
  } catch {
    // Ignore storage errors
  }
}

export function loadCachedReleases(): CachedReleasesPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedReleasesPayload;
    if (parsed && Array.isArray(parsed.releases) && typeof parsed.repo === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedReleases(payload: CachedReleasesPayload): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

function parseVersionParts(version: string): number[] {
  return version
    .trim()
    .replace(/^v/i, '')
    .split(/[-+]/)[0]
    .split('.')
    .map((n) => {
      const parsed = parseInt(n, 10);
      return Number.isFinite(parsed) ? parsed : 0;
    });
}

/**
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareVersions(a: string, b: string): number {
  const pa = parseVersionParts(a);
  const pb = parseVersionParts(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface WorkflowRunSummary {
  id: number;
  name: string;
  runNumber: number;
  status: string;
  conclusion: string | null;
  branch: string;
  event: string;
  createdAt: string;
  htmlUrl: string;
}

export interface RepoDiagnostics {
  defaultBranch: string;
  htmlUrl: string;
  recentRuns: WorkflowRunSummary[];
  tagNames: string[];
}

export async function fetchRepoDiagnostics(repoSlug: string): Promise<RepoDiagnostics | null> {
  const headers = {
    Accept: 'application/vnd.github+json',
  };

  try {
    const [repoRes, runsRes, tagsRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${repoSlug}`, { headers }),
      fetch(`https://api.github.com/repos/${repoSlug}/actions/runs?per_page=5`, { headers }),
      fetch(`https://api.github.com/repos/${repoSlug}/tags?per_page=5`, { headers }),
    ]);

    if (!repoRes.ok) return null;

    const repoData = (await repoRes.json()) as {
      default_branch?: string;
      html_url?: string;
    };

    let recentRuns: WorkflowRunSummary[] = [];
    if (runsRes.ok) {
      const runsData = (await runsRes.json()) as {
        workflow_runs?: Array<{
          id: number;
          name?: string;
          run_number: number;
          status?: string;
          conclusion?: string | null;
          head_branch?: string;
          event?: string;
          created_at?: string;
          html_url: string;
        }>;
      };
      recentRuns = (runsData.workflow_runs || []).map((run) => ({
        id: run.id,
        name: run.name || 'Workflow',
        runNumber: run.run_number,
        status: run.status || 'unknown',
        conclusion: run.conclusion ?? null,
        branch: run.head_branch || '',
        event: run.event || '',
        createdAt: run.created_at || '',
        htmlUrl: run.html_url,
      }));
    }

    let tagNames: string[] = [];
    if (tagsRes.ok) {
      const tagsData = (await tagsRes.json()) as Array<{ name: string }>;
      tagNames = tagsData.map((t) => t.name);
    }

    return {
      defaultBranch: repoData.default_branch || 'main',
      htmlUrl: repoData.html_url || `https://github.com/${repoSlug}`,
      recentRuns,
      tagNames,
    };
  } catch {
    return null;
  }
}

export async function fetchGitHubReleases(repoSlug: string): Promise<GitHubRelease[]> {
  const url = `https://api.github.com/repos/${repoSlug}/releases?per_page=20`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
    },
  });

  if (res.status === 404) {
    throw new Error('Repository not found or has no public releases.');
  }
  if (res.status === 403) {
    throw new Error('GitHub API rate limit reached. Try again in a few minutes.');
  }
  if (!res.ok) {
    throw new Error(`Could not fetch releases (HTTP ${res.status}).`);
  }

  const data = (await res.json()) as Array<{
    id: number;
    tag_name: string;
    name?: string | null;
    body?: string | null;
    published_at?: string | null;
    created_at?: string | null;
    html_url: string;
    draft?: boolean;
    prerelease?: boolean;
    assets?: Array<{
      name: string;
      size: number;
      browser_download_url: string;
    }>;
  }>;

  const releases: GitHubRelease[] = data
    .filter((r) => !r.draft)
    .map((r) => {
      const allAssets = r.assets || [];
      const zipAsset =
        allAssets.find((a) => a.name.toLowerCase() === 'cuetile-web-bundle.zip') ||
        allAssets.find((a) => a.name.toLowerCase().endsWith('.zip')) ||
        null;

      return {
        id: r.id,
        tagName: r.tag_name,
        version: r.tag_name.replace(/^v/i, ''),
        name: r.name?.trim() || r.tag_name,
        body: (r.body || '').trim(),
        publishedAt: r.published_at || r.created_at || '',
        htmlUrl: r.html_url,
        prerelease: Boolean(r.prerelease),
        otaBundleAsset: zipAsset
          ? {
              name: zipAsset.name,
              size: zipAsset.size,
              downloadUrl: zipAsset.browser_download_url,
            }
          : null,
        assets: allAssets
          .filter((a) => a.name.toLowerCase().endsWith('.apk'))
          .map((a) => ({
            name: a.name,
            size: a.size,
            downloadUrl: a.browser_download_url,
          })),
      };
    });

  saveCachedReleases({
    repo: repoSlug,
    fetchedAt: Date.now(),
    releases,
  });

  return releases;
}
