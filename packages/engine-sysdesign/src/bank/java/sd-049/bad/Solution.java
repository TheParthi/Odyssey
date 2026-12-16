// Planted bug: documents scoring zero (terms in every document) are kept in the results.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;

/** sd-049 Inverted index search: score = sum over query terms of tf × ln(N / df); zero scores dropped. */
public final class Solution {
  static List<String> tokens(String text) {
    List<String> out = new ArrayList<>();
    String lower = text.toLowerCase();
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
    List<Object> docs = Json.list(in.get("docs"));
    Map<String, Map<String, Long>> index = new LinkedHashMap<>();
    for (Object o : docs) {
      Map<String, Object> d = Json.map(o);
      String id = Json.str(d.get("id"));
      for (String t : tokens(Json.str(d.get("text")))) index.computeIfAbsent(t, k -> new LinkedHashMap<>()).merge(id, 1L, Long::sum);
    }
    int n = docs.size();
    Map<String, Double> scores = new LinkedHashMap<>();
    for (String term : new LinkedHashSet<>(tokens(Json.str(in.get("query"))))) {
      Map<String, Long> postings = index.get(term);
      if (postings == null) continue;
      double idf = Math.log((double) n / postings.size());
      for (Map.Entry<String, Long> p : postings.entrySet()) scores.put(p.getKey(), scores.getOrDefault(p.getKey(), 0.0) + p.getValue() * idf);
    }
    List<Object[]> ranked = new ArrayList<>();
    for (Map.Entry<String, Double> e : scores.entrySet()) if (e.getValue() >= 0) ranked.add(new Object[] {e.getKey(), e.getValue()});
    ranked.sort((a, b) -> {
      int c = Double.compare((Double) b[1], (Double) a[1]);
      return c != 0 ? c : ((String) a[0]).compareTo((String) b[0]);
    });
    List<Object> out = new ArrayList<>();
    for (Object[] r : ranked) {
      Map<String, Object> m = new LinkedHashMap<>();
      m.put("id", r[0]);
      m.put("score", r[1]);
      out.add(m);
    }
    return out;
  }
}
