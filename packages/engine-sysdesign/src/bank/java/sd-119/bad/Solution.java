// Planted bug: words are not lower-cased, so "The" and "the" are counted separately.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** sd-119 MapReduce word count with a combiner: each mapper pre-sums its words; the reducer finds the top word (ties alphabetical). */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> splits = Json.list(in.get("splits"));
    if (splits.isEmpty()) throw new IllegalArgumentException("At least one split (mapper) is needed");
    List<Object> perMapper = new ArrayList<>();
    TreeMap<String, Long> totals = new TreeMap<>();
    for (Object split : splits) {
      Map<String, Long> local = new LinkedHashMap<>();
      for (Object doc : Json.list(split)) {
        String text = Json.str(doc);
        int i = 0;
        while (i < text.length()) {
          int j = i;
          while (j < text.length() && isWordChar(text.charAt(j))) j++;
          if (j > i) {
            String w = text.substring(i, j);
            local.put(w, local.containsKey(w) ? local.get(w) + 1 : 1L);
            i = j;
          } else i++;
        }
      }
      perMapper.add((long) local.size());
      for (Map.Entry<String, Long> e : local.entrySet()) totals.put(e.getKey(), totals.containsKey(e.getKey()) ? totals.get(e.getKey()) + e.getValue() : e.getValue());
    }
    String word = null;
    long count = 0;
    for (Map.Entry<String, Long> e : totals.entrySet()) {
      if (e.getValue() > count) {
        word = e.getKey();
        count = e.getValue();
      }
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("word", word);
    out.put("count", count);
    out.put("perMapper", perMapper);
    return out;
  }

  private static boolean isWordChar(char c) {
    return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c == '\'';
  }
}
