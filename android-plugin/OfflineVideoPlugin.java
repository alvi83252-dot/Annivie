package com.anniefy.music;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;

import androidx.activity.result.ActivityResult;
import androidx.annotation.Nullable;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.Locale;

/**
 * Imports a viewer's own MP4 file into app-private storage for Greendale TV.
 *
 * The viewer picks a document with Android's own file picker (no storage
 * permission is needed). The stream is copied into `filesDir/tv/`, which only
 * this app can read, and the WebView plays it through Capacitor's local file
 * URL. Nothing is fetched from a streaming service and no download restriction
 * is bypassed. This is separate from {@link OfflineAudioPlugin}, which stores
 * music in `filesDir/offline/`.
 */
@CapacitorPlugin(name = "OfflineVideo")
public class OfflineVideoPlugin extends Plugin {

  private File folder() {
    File dir = new File(getContext().getFilesDir(), "tv");
    if (!dir.exists()) dir.mkdirs();
    return dir;
  }

  private static String safeId(String id) {
    return id.replaceAll("[^A-Za-z0-9_-]", "_");
  }

  private File fileFor(String id) {
    return new File(folder(), safeId(id) + ".mp4");
  }

  @PluginMethod
  public void importVideo(PluginCall call) {
    String id = call.getString("id");
    if (id == null || id.isEmpty()) {
      call.reject("An episode id is required.");
      return;
    }
    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
    intent.addCategory(Intent.CATEGORY_OPENABLE);
    intent.setType("video/mp4");
    intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[] { "video/mp4" });
    startActivityForResult(call, intent, "onPickVideo");
  }

  @ActivityCallback
  private void onPickVideo(PluginCall call, ActivityResult result) {
    if (call == null) return;
    String id = call.getString("id");
    if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
      call.reject("IMPORT_CANCELLED");
      return;
    }
    if (id == null || id.isEmpty()) {
      call.reject("An episode id is required.");
      return;
    }
    Uri uri = result.getData().getData();
    new Thread(() -> copy(call, id, uri), "greendale-tv-import").start();
  }

  private void copy(PluginCall call, String id, Uri uri) {
    ContentResolver resolver = getContext().getContentResolver();
    File partial = new File(folder(), safeId(id) + ".part");
    File target = fileFor(id);
    String displayName = null;
    String mime = resolver.getType(uri);
    long copied = 0;

    try {
      if (mime != null && !mime.isEmpty() && !mime.toLowerCase(Locale.ROOT).startsWith("video/") && !"application/mp4".equals(mime.toLowerCase(Locale.ROOT))) {
        throw new IllegalStateException("Only MP4 video files are supported.");
      }
      displayName = queryName(resolver, uri);
      String lowerName = displayName == null ? "" : displayName.toLowerCase(Locale.ROOT);
      boolean mp4Name = lowerName.endsWith(".mp4") || lowerName.endsWith(".m4v");
      boolean mp4Mime = mime != null && ("video/mp4".equalsIgnoreCase(mime) || "application/mp4".equalsIgnoreCase(mime));
      if (displayName != null && !mp4Name && !mp4Mime) {
        throw new IllegalStateException("Only MP4 video files are supported.");
      }

      byte[] buffer = new byte[128 * 1024];
      byte[] head = new byte[12];
      int headLength = 0;

      try (InputStream in = resolver.openInputStream(uri); FileOutputStream out = new FileOutputStream(partial)) {
        if (in == null) throw new IllegalStateException("The selected file could not be opened.");
        int read;
        while ((read = in.read(buffer)) != -1) {
          if (headLength < head.length) {
            int take = Math.min(read, head.length - headLength);
            System.arraycopy(buffer, 0, head, headLength, take);
            headLength += take;
          }
          out.write(buffer, 0, read);
          copied += read;
        }
        out.flush();
      }

      if (copied <= 0) throw new IllegalStateException("The selected file is empty.");
      if (!isMp4Header(head, headLength)) throw new IllegalStateException("This file is not a valid MP4 video.");

      if (target.exists() && !target.delete()) {
        throw new IllegalStateException("Could not replace the saved video.");
      }
      if (!partial.renameTo(target)) {
        throw new IllegalStateException("Could not store the video on this device.");
      }

      JSObject value = new JSObject();
      value.put("path", "file://" + target.getAbsolutePath());
      value.put("bytes", copied);
      value.put("mime", mime == null || mime.isEmpty() ? "video/mp4" : mime);
      value.put("name", displayName == null ? target.getName() : displayName);
      resolveOnUi(call, value);
    } catch (Exception error) {
      if (partial.exists()) partial.delete();
      rejectOnUi(call, error.getMessage() == null ? "The import failed." : error.getMessage());
    }
  }

  /** An MP4 begins with an `ftyp` box at byte 4. */
  private static boolean isMp4Header(byte[] head, int length) {
    return length >= 12 && head[4] == 'f' && head[5] == 't' && head[6] == 'y' && head[7] == 'p';
  }

  @Nullable
  private static String queryName(ContentResolver resolver, Uri uri) {
    Cursor cursor = null;
    try {
      cursor = resolver.query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null);
      if (cursor != null && cursor.moveToFirst()) {
        int index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
        if (index >= 0) return cursor.getString(index);
      }
    } catch (Exception ignored) {
      // Some providers do not support this query; the file header still decides.
    } finally {
      if (cursor != null) cursor.close();
    }
    return null;
  }

  @PluginMethod
  public void exists(PluginCall call) {
    String id = call.getString("id");
    File target = id == null || id.isEmpty() ? null : fileFor(id);
    boolean exists = target != null && target.exists() && target.length() > 0;
    JSObject value = new JSObject();
    value.put("exists", exists);
    value.put("bytes", exists ? target.length() : 0);
    value.put("path", target == null ? "" : "file://" + target.getAbsolutePath());
    call.resolve(value);
  }

  @PluginMethod
  public void remove(PluginCall call) {
    String id = call.getString("id");
    if (id != null && !id.isEmpty()) {
      String base = safeId(id);
      File[] files = folder().listFiles();
      if (files != null) {
        for (File file : files) {
          String name = file.getName();
          if (name.equals(base + ".mp4") || name.startsWith(base + ".")) file.delete();
        }
      }
    }
    call.resolve();
  }

  @PluginMethod
  public void clear(PluginCall call) {
    File[] files = folder().listFiles();
    if (files != null) {
      for (File file : files) file.delete();
    }
    call.resolve();
  }

  /**
   * Greendale TV full-screen mode. The app stays portrait-locked otherwise, so
   * this rotates only while the viewer is in full-screen video.
   */
  @PluginMethod
  public void setOrientation(PluginCall call) {
    boolean landscape = Boolean.TRUE.equals(call.getBoolean("landscape", false));
    Activity activity = getActivity();
    if (activity != null) {
      activity.runOnUiThread(
        () ->
          activity.setRequestedOrientation(
            landscape ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
          )
      );
    }
    call.resolve();
  }

  private void resolveOnUi(PluginCall call, JSObject value) {
    Activity activity = getActivity();
    if (activity == null) {
      call.resolve(value);
      return;
    }
    activity.runOnUiThread(() -> call.resolve(value));
  }

  private void rejectOnUi(PluginCall call, String message) {
    Activity activity = getActivity();
    if (activity == null) {
      call.reject(message);
      return;
    }
    activity.runOnUiThread(() -> call.reject(message));
  }
}
