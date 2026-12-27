package com.cuetile.interview.v2;

import android.app.Activity;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.plugin.WebView;
import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

@CapacitorPlugin(name = "InAppUpdater")
public class InAppUpdaterPlugin extends Plugin {

    private static final String OTA_PREFS_NAME = "CueTileOtaPrefs";
    private static final String KEY_OTA_VERSION = "otaVersion";
    private static final String KEY_OTA_BUILT_AT = "otaBuiltAt";
    private static final String OTA_ROOT_DIR = "cuetile-ota";
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void getStatus(PluginCall call) {
        SharedPreferences webPrefs = getContext().getSharedPreferences(WebView.WEBVIEW_PREFS_NAME, Activity.MODE_PRIVATE);
        SharedPreferences otaPrefs = getContext().getSharedPreferences(OTA_PREFS_NAME, Activity.MODE_PRIVATE);

        String savedServerPath = webPrefs.getString(WebView.CAP_SERVER_PATH, "");
        String otaVersion = otaPrefs.getString(KEY_OTA_VERSION, "");
        long otaBuiltAt = otaPrefs.getLong(KEY_OTA_BUILT_AT, 0L);
        boolean otaActive = savedServerPath != null && !savedServerPath.isEmpty() && new File(savedServerPath).exists();

        String nativeVersionName = "";
        try {
            PackageManager pm = getContext().getPackageManager();
            PackageInfo pInfo = pm.getPackageInfo(getContext().getPackageName(), 0);
            nativeVersionName = pInfo.versionName != null ? pInfo.versionName : "";
        } catch (Exception ignored) {
            // Ignore package lookup error
        }

        JSObject ret = new JSObject();
        ret.put("isNativeAndroid", true);
        ret.put("otaActive", otaActive);
        ret.put("otaVersion", otaActive && otaVersion != null && !otaVersion.isEmpty() ? otaVersion : null);
        ret.put("otaBuiltAt", otaActive && otaBuiltAt > 0L ? otaBuiltAt : null);
        ret.put("nativeVersionName", nativeVersionName);
        ret.put("serverBasePath", savedServerPath != null ? savedServerPath : "");
        call.resolve(ret);
    }

    @PluginMethod
    public void applyZipUpdate(PluginCall call) {
        String downloadUrl = call.getString("url");
        String version = call.getString("version", "");
        Double builtAtObj = call.getDouble("builtAt");
        long builtAt = builtAtObj != null && builtAtObj > 0 ? builtAtObj.longValue() : System.currentTimeMillis();

        if (downloadUrl == null || downloadUrl.trim().isEmpty()) {
            call.reject("Missing update bundle URL.");
            return;
        }

        String trimmedUrl = downloadUrl.trim();
        if (!isAllowedOtaUrl(trimmedUrl)) {
            call.reject("Only public HTTPS update URLs are permitted.");
            return;
        }

        executor.execute(() -> {
            File stagingDir = null;
            try {
                File otaRoot = new File(getContext().getFilesDir(), OTA_ROOT_DIR);
                if (!otaRoot.exists() && !otaRoot.mkdirs()) {
                    throw new IOException("Could not create OTA storage directory.");
                }

                String timestamp = String.valueOf(System.currentTimeMillis());
                stagingDir = new File(otaRoot, "staging-" + timestamp);
                if (!stagingDir.mkdirs()) {
                    throw new IOException("Could not create staging directory.");
                }

                downloadAndExtractZip(trimmedUrl, stagingDir);

                File bundleRoot = resolveBundleRoot(stagingDir);
                if (bundleRoot == null) {
                    throw new IOException("Update archive is missing index.html.");
                }

                String safeVersion = version.replaceAll("[^A-Za-z0-9._-]", "_");
                if (safeVersion.isEmpty()) {
                    safeVersion = timestamp;
                }

                File finalDir = new File(otaRoot, "bundle-" + safeVersion + "-" + timestamp);
                if (bundleRoot.equals(stagingDir)) {
                    if (!stagingDir.renameTo(finalDir)) {
                        throw new IOException("Failed to finalize update bundle directory.");
                    }
                    stagingDir = null;
                } else {
                    if (!bundleRoot.renameTo(finalDir)) {
                        throw new IOException("Failed to finalize extracted bundle directory.");
                    }
                    deleteRecursively(stagingDir);
                    stagingDir = null;
                }

                // Clean up older bundle folders so storage stays minimal
                File[] children = otaRoot.listFiles();
                if (children != null) {
                    for (File child : children) {
                        if (!child.equals(finalDir)) {
                            deleteRecursively(child);
                        }
                    }
                }

                String finalPath = finalDir.getAbsolutePath();

                SharedPreferences webPrefs = getContext().getSharedPreferences(WebView.WEBVIEW_PREFS_NAME, Activity.MODE_PRIVATE);
                webPrefs.edit().putString(WebView.CAP_SERVER_PATH, finalPath).commit();

                SharedPreferences otaPrefs = getContext().getSharedPreferences(OTA_PREFS_NAME, Activity.MODE_PRIVATE);
                otaPrefs.edit()
                    .putString(KEY_OTA_VERSION, version)
                    .putLong(KEY_OTA_BUILT_AT, builtAt)
                    .commit();

                JSObject ret = new JSObject();
                ret.put("updated", true);
                ret.put("version", version);
                ret.put("builtAt", builtAt);
                ret.put("path", finalPath);
                call.resolve(ret);

                Activity activity = getActivity();
                if (activity != null) {
                    activity.runOnUiThread(() -> {
                        if (bridge != null && bridge.getWebView() != null) {
                            bridge.getWebView().clearCache(true);
                        }
                        if (bridge != null) {
                            bridge.setServerBasePath(finalPath);
                        }
                    });
                }
            } catch (Exception ex) {
                if (stagingDir != null) {
                    deleteRecursively(stagingDir);
                }
                call.reject("In-app update failed: " + ex.getMessage(), ex);
            }
        });
    }

    @PluginMethod
    public void resetToBuiltIn(PluginCall call) {
        executor.execute(() -> {
            SharedPreferences webPrefs = getContext().getSharedPreferences(WebView.WEBVIEW_PREFS_NAME, Activity.MODE_PRIVATE);
            webPrefs.edit().putString(WebView.CAP_SERVER_PATH, "").commit();

            SharedPreferences otaPrefs = getContext().getSharedPreferences(OTA_PREFS_NAME, Activity.MODE_PRIVATE);
            otaPrefs.edit().remove(KEY_OTA_VERSION).remove(KEY_OTA_BUILT_AT).commit();

            File otaRoot = new File(getContext().getFilesDir(), OTA_ROOT_DIR);
            if (otaRoot.exists()) {
                deleteRecursively(otaRoot);
            }

            JSObject ret = new JSObject();
            ret.put("reset", true);
            call.resolve(ret);

            Activity activity = getActivity();
            if (activity != null) {
                activity.runOnUiThread(() -> {
                    if (bridge != null && bridge.getWebView() != null) {
                        bridge.getWebView().clearCache(true);
                    }
                    if (bridge != null) {
                        bridge.setServerAssetPath("public");
                    }
                });
            }
        });
    }

    private boolean isAllowedOtaUrl(String rawUrl) {
        try {
            URL parsed = new URL(rawUrl);
            if (!"https".equalsIgnoreCase(parsed.getProtocol())) {
                return false;
            }
            String host = parsed.getHost() != null ? parsed.getHost().toLowerCase() : "";
            if (host.isEmpty()
                || host.equals("localhost")
                || host.equals("127.0.0.1")
                || host.startsWith("10.")
                || host.startsWith("192.168.")
                || host.startsWith("169.254.")
                || host.endsWith(".local")) {
                return false;
            }
            String path = parsed.getPath() != null ? parsed.getPath().toLowerCase() : "";
            boolean isGitHubHost =
                host.equals("github.com")
                    || host.equals("api.github.com")
                    || host.endsWith(".githubusercontent.com");
            boolean isCueTileBundleEndpoint = path.endsWith("/api/ota-bundle.zip") || path.endsWith(".zip");
            return isGitHubHost || isCueTileBundleEndpoint;
        } catch (Exception ex) {
            return false;
        }
    }

    private void downloadAndExtractZip(String initialUrl, File targetDir) throws IOException {
        HttpURLConnection conn = openWithRedirects(initialUrl, 0);
        try {
            int status = conn.getResponseCode();
            if (status < 200 || status >= 300) {
                throw new IOException("HTTP " + status + " while fetching update bundle.");
            }

            String canonicalTarget = targetDir.getCanonicalPath() + File.separator;
            byte[] buffer = new byte[16384];

            try (InputStream rawIn = new BufferedInputStream(conn.getInputStream())) {
                rawIn.mark(16);
                byte[] magic = new byte[4];
                int readTotal = 0;
                while (readTotal < 2) {
                    int n = rawIn.read(magic, readTotal, magic.length - readTotal);
                    if (n < 0) break;
                    readTotal += n;
                }
                if (readTotal < 2 || magic[0] != 0x50 || magic[1] != 0x4b) {
                    String ct = conn.getContentType();
                    if (ct != null && ct.toLowerCase().contains("text/html")) {
                        throw new IOException("Server returned a web page instead of a zip bundle. Use a public GitHub release or shared app URL.");
                    }
                    throw new IOException("Downloaded file is not a valid zip update bundle.");
                }
                rawIn.reset();

                try (ZipInputStream zis = new ZipInputStream(rawIn)) {
                    ZipEntry entry;
                    while ((entry = zis.getNextEntry()) != null) {
                        File outFile = new File(targetDir, entry.getName());
                        String canonicalOut = outFile.getCanonicalPath();
                        if (!canonicalOut.equals(targetDir.getCanonicalPath()) && !canonicalOut.startsWith(canonicalTarget)) {
                            throw new IOException("Blocked unsafe path in update archive: " + entry.getName());
                        }

                        if (entry.isDirectory()) {
                            if (!outFile.exists() && !outFile.mkdirs()) {
                                throw new IOException("Could not create directory: " + entry.getName());
                            }
                        } else {
                            File parent = outFile.getParentFile();
                            if (parent != null && !parent.exists() && !parent.mkdirs()) {
                                throw new IOException("Could not create parent directory for: " + entry.getName());
                            }
                            try (BufferedOutputStream bos = new BufferedOutputStream(new FileOutputStream(outFile))) {
                                int len;
                                while ((len = zis.read(buffer)) != -1) {
                                    bos.write(buffer, 0, len);
                                }
                            }
                        }
                        zis.closeEntry();
                    }
                }
            }
        } finally {
            conn.disconnect();
        }
    }

    private HttpURLConnection openWithRedirects(String urlStr, int depth) throws IOException {
        if (depth > 6) {
            throw new IOException("Too many redirects while downloading update.");
        }
        if (!urlStr.startsWith("https://")) {
            throw new IOException("Insecure redirect URL rejected.");
        }

        URL url = new URL(urlStr);
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setInstanceFollowRedirects(false);
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(30000);
        conn.setRequestProperty("User-Agent", "CueTile-Android-Updater");

        int code = conn.getResponseCode();
        if (code == HttpURLConnection.HTTP_MOVED_PERM
            || code == HttpURLConnection.HTTP_MOVED_TEMP
            || code == HttpURLConnection.HTTP_SEE_OTHER
            || code == 307
            || code == 308) {
            String location = conn.getHeaderField("Location");
            conn.disconnect();
            if (location == null || location.isEmpty()) {
                throw new IOException("Empty redirect location.");
            }
            URL nextUrl = new URL(url, location);
            return openWithRedirects(nextUrl.toString(), depth + 1);
        }

        return conn;
    }

    private File resolveBundleRoot(File stagingDir) {
        if (new File(stagingDir, "index.html").isFile()) {
            return stagingDir;
        }
        File[] children = stagingDir.listFiles();
        if (children != null && children.length == 1 && children[0].isDirectory()) {
            if (new File(children[0], "index.html").isFile()) {
                return children[0];
            }
        }
        return null;
    }

    private void deleteRecursively(File file) {
        if (file == null || !file.exists()) return;
        File[] children = file.listFiles();
        if (children != null) {
            for (File child : children) {
                deleteRecursively(child);
            }
        }
        file.delete();
    }
}
