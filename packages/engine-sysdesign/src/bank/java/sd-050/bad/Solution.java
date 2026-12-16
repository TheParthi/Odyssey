// Planted bug: the words are not lower-cased, so capitalised words never match the phrase.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** sd-050 Phrase query: a positional index; the phrase starts at p when word i sits at p + i in the same doc. */
public final class Solution {
  static List<String> words(String text) {
    List<String> out = new ArrayList<>();
    String lower = text;
    StringBuilder cur = new StringBuilder();
    for (int i = 0; i <= lower.length(); i++) {
      char c = i < lower.length() ? lower.charAt(i) : ' ';
      if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) cur.append(c);
      else if (cur.length() > 0) {
        out.add(cur.toString());
        cur.setLength(0);
      }
    }
    return out;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<String> q = words(Json.str(in.get("phrase")));
    if (q.isEmpty()) throw new IllegalArgumentException("The phrase has no words");
    Map<String, Map<String, List<Long>>> index = new LinkedHashMap<>();
    for (Map.Entry<String, Object> e : Json.map(in.get("docs")).entrySet()) {
      List<String> ws = words(Json.str(e.getValue()));
      for (int pos = 0; pos < ws.size(); pos++) index.computeIfAbsent(ws.get(pos), k -> new LinkedHashMap<>()).computeIfAbsent(e.getKey(), k -> new ArrayList<>()).add((long) pos);
    }
    Map<String, List<Long>> first = index.getOrDefault(q.get(0), new LinkedHashMap<>());
    List<Object> out = new ArrayList<>();
    for (Map.Entry<String, List<Long>> e : new TreeMap<>(first).entrySet()) {
      String doc = e.getKey();
      List<Object> positions = new ArrayList<>();
      for (long p : e.getValue()) {
        boolean all = true;
        for (int i = 0; i < q.size() && all; i++) {
          Map<String, List<Long>> postings = index.get(q.get(i));
          List<Long> at = postings == null ? null : postings.get(doc);
          all = at != null && at.contains(p + i);
        }
        if (all) positions.add(p);
      }
      if (!positions.isEmpty()) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("doc", doc);
        m.put("positions", positions);
        out.add(m);
      }
    }
    return out;
  }
}
