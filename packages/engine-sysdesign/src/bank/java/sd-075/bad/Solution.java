// Planted bug: a retried complete after success is refused as NoSuchUpload instead of returning the first result.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** sd-075 Multipart upload (S3 style): parts can be replaced; complete checks order, etags and minimum size; retries are idempotent. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double minPart = Json.num(in.get("minPart"));
    if (!(minPart >= 1)) throw new IllegalArgumentException("Minimum part size must be at least 1");
    Map<String, Map<Double, Object[]>> open = new HashMap<>(); // part -> etag, size
    Map<String, String[]> done = new HashMap<>(); // key, result
    List<Object> results = new ArrayList<>();
    for (Object raw : Json.list(in.get("ops"))) {
      Map<String, Object> o = Json.map(raw);
      String op = Json.str(o.get("op"));
      String upload = Json.str(o.get("upload"));
      Map<Double, Object[]> parts = open.get(upload);
      String out;
      if (op.equals("init")) {
        open.put(upload, new HashMap<>());
        out = "ok";
      } else if (op.equals("abort")) {
        out = open.remove(upload) != null ? "aborted" : "NoSuchUpload";
      } else if (op.equals("part")) {
        if (parts == null) out = "NoSuchUpload";
        else {
          parts.put(Json.num(o.get("part")), new Object[] {Json.str(o.get("etag")), Json.num(o.get("size"))});
          out = "ok";
        }
      } else {
        List<Object> list = Json.list(o.get("parts"));
        StringBuilder key = new StringBuilder();
        for (Object p : list) {
          List<Object> pe = Json.list(p);
          if (key.length() > 0) key.append(',');
          key.append(Json.write(pe.get(0))).append(':').append(Json.str(pe.get(1)));
        }
        String[] prior = done.get(upload);
        if (parts == null) {
          out = "NoSuchUpload";
        } else {
          boolean ordered = true;
          for (int i = 1; i < list.size(); i++) if (Json.num(Json.list(list.get(i)).get(0)) <= Json.num(Json.list(list.get(i - 1)).get(0))) ordered = false;
          if (!ordered) out = "InvalidPartOrder";
          else {
            Object bad = null;
            Object small = null;
            for (int i = 0; i < list.size(); i++) {
              List<Object> pe = Json.list(list.get(i));
              Object[] have = parts.get(Json.num(pe.get(0)));
              if (bad == null && (have == null || !have[0].equals(Json.str(pe.get(1))))) bad = pe.get(0);
              double size = have == null ? 0 : (Double) have[1];
              if (small == null && i < list.size() - 1 && size < minPart) small = pe.get(0);
            }
            if (bad != null) out = "InvalidPart " + Json.write(bad);
            else if (small != null) out = "EntityTooSmall " + Json.write(small);
            else {
              StringBuilder tags = new StringBuilder("done ");
              for (int i = 0; i < list.size(); i++) tags.append(i > 0 ? "+" : "").append(Json.str(Json.list(list.get(i)).get(1)));
              out = tags.toString();
              open.remove(upload);
              done.put(upload, new String[] {key.toString(), out});
            }
          }
        }
      }
      results.add(out);
    }
    return results;
  }
}
