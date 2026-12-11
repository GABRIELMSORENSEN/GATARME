package com.gatarme.app;

import android.webkit.MimeTypeMap;
import android.webkit.WebResourceResponse;
import java.io.*;
import java.net.URLConnection;
import java.util.*;

/** Local media only. Byte ranges allow offline video playback and seeking in WebView. */
final class MediaResponse {
  static WebResourceResponse open(File file, Map<String, String> request) throws IOException {
    if (!file.getName().matches("media_[a-zA-Z0-9_-]+\\.[a-zA-Z0-9]{1,12}") || !file.isFile())
      throw new FileNotFoundException();
    long size = file.length(), start = 0, end = size - 1;
    String type =
        MimeTypeMap.getSingleton()
            .getMimeTypeFromExtension(
                file.getName()
                    .substring(file.getName().lastIndexOf('.') + 1)
                    .toLowerCase(Locale.ROOT));
    if (type == null) {
      try (BufferedInputStream probe = new BufferedInputStream(new FileInputStream(file))) {
        type = URLConnection.guessContentTypeFromStream(probe);
      }
    }
    if (type == null) type = "application/octet-stream";
    String range = null;
    for (Map.Entry<String, String> header : request.entrySet())
      if (header.getKey().equalsIgnoreCase("Range")) range = header.getValue();
    Map<String, String> headers = new HashMap<>();
    headers.put("Accept-Ranges", "bytes");
    if (range != null) {
      try {
        if (!range.matches("bytes=\\d*-\\d*")) throw new IllegalArgumentException();
        String[] parts = range.substring(6).split("-", -1);
        if (parts[0].isEmpty()) start = Math.max(0, size - Long.parseLong(parts[1]));
        else {
          start = Long.parseLong(parts[0]);
          if (!parts[1].isEmpty()) end = Math.min(end, Long.parseLong(parts[1]));
        }
        if (start > end || start >= size) throw new IllegalArgumentException();
      } catch (IllegalArgumentException e) {
        headers.put("Content-Range", "bytes */" + size);
        return new WebResourceResponse(
            type,
            null,
            416,
            "Range Not Satisfiable",
            headers,
            new ByteArrayInputStream(new byte[0]));
      }
      headers.put("Content-Range", "bytes " + start + "-" + end + "/" + size);
    }
    final long length = end - start + 1;
    headers.put("Content-Length", Long.toString(length));
    FileInputStream input = new FileInputStream(file);
    input.getChannel().position(start);
    InputStream limited =
        new FilterInputStream(input) {
          long remaining = length;

          @Override
          public int read() throws IOException {
            if (remaining <= 0) return -1;
            int value = in.read();
            if (value >= 0) remaining--;
            return value;
          }

          @Override
          public int read(byte[] buffer, int offset, int count) throws IOException {
            if (remaining <= 0) return -1;
            int read = in.read(buffer, offset, (int) Math.min(count, remaining));
            if (read > 0) remaining -= read;
            return read;
          }
        };
    return new WebResourceResponse(
        type,
        null,
        range == null ? 200 : 206,
        range == null ? "OK" : "Partial Content",
        headers,
        limited);
  }
}
