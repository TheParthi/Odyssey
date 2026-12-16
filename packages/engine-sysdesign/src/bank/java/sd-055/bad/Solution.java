// Planted bug: on equal keys the older copy is kept instead of the newer one.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-055 Merge two SSTables: a linear merge where the newer copy of a key wins; tombstones vanish at the bottom. */
public final class Solution {
  private final List<Object> out = new ArrayList<>();
  private final boolean bottommost;

  private Solution(boolean bottommost) {
    this.bottommost = bottommost;
  }

  private void emit(Object e) {
    if (!(Json.list(e).get(1) == null && bottommost)) out.add(e);
  }

  static String key(Object e) {
    return Json.str(Json.list(e).get(0));
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> newer = Json.list(in.get("newer"));
    List<Object> older = Json.list(in.get("older"));
    String[] names = {"newer", "older"};
    List<List<Object>> both = new ArrayList<>();
    both.add(newer);
    both.add(older);
    for (int s = 0; s < 2; s++) {
      List<Object> t = both.get(s);
      for (int j = 1; j < t.size(); j++) if (key(t.get(j - 1)).compareTo(key(t.get(j))) >= 0) throw new IllegalArgumentException(names[s] + " must be sorted with unique keys");
    }
    Solution m = new Solution(Json.bool(in.get("bottommost")));
    int i = 0;
    int j = 0;
    long comparisons = 0;
    while (i < newer.size() && j < older.size()) {
      String a = key(newer.get(i));
      String b = key(older.get(j));
      comparisons++;
      int c = a.compareTo(b);
      if (c < 0) m.emit(newer.get(i++));
      else if (c > 0) m.emit(older.get(j++));
      else {
        m.emit(older.get(j++));
        i++;
      }
    }
    for (; i < newer.size(); i++) m.emit(newer.get(i));
    for (; j < older.size(); j++) m.emit(older.get(j));
    Map<String, Object> result = new LinkedHashMap<>();
    result.put("entries", m.out);
    result.put("comparisons", comparisons);
    return result;
  }
}
