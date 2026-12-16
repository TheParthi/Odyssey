// Planted bug: equal timestamps are not tie-broken by id, so items sharing a timestamp are skipped by the cursor.
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-031 Cursor vs offset pagination: inserts during scrolling shift offset pages but not cursor pages. */
public final class Solution {
  static final class Item {
    final String id;
    final double createdAt;

    Item(String id, double createdAt) {
      this.id = id;
      this.createdAt = createdAt;
    }
  }

  static final Comparator<Item> NEWEST_FIRST = (a, b) -> {
    int byTime = Double.compare(b.createdAt, a.createdAt);
    return byTime;
  };

  static List<Item> items(Object raw) {
    List<Item> out = new ArrayList<>();
    for (Object o : Json.list(raw)) {
      Map<String, Object> m = Json.map(o);
      out.add(new Item(Json.str(m.get("id")), Json.num(m.get("createdAt"))));
    }
    return out;
  }

  static List<Object> ids(List<Item> xs) {
    List<Object> out = new ArrayList<>();
    for (Item i : xs) out.add(i.id);
    return out;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double size = Json.num(in.get("pageSize"));
    if (size != Math.rint(size) || size < 1) throw new IllegalArgumentException("pageSize must be ≥ 1");
    int pageSize = (int) Math.min(size, 1e9);
    List<Item> list = items(in.get("items"));
    HashSet<String> unique = new HashSet<>();
    for (Item i : list) unique.add(i.id);
    if (unique.size() != list.size()) throw new IllegalArgumentException("Item ids must be unique");
    List<Object> inserts = Json.list(in.get("insertBeforePage"));
    List<Object> cursorPages = new ArrayList<>();
    List<Object> offsetPages = new ArrayList<>();
    Item cursor = null;
    for (int page = 0; page < 1000; page++) {
      for (Object o : inserts) {
        Map<String, Object> ins = Json.map(o);
        if (Json.num(ins.get("page")) == page) list.addAll(items(ins.get("items")));
      }
      List<Item> sorted = new ArrayList<>(list);
      sorted.sort(NEWEST_FIRST);
      List<Item> after = new ArrayList<>();
      for (Item i : sorted) if (cursor == null || NEWEST_FIRST.compare(cursor, i) < 0) after.add(i);
      List<Item> byCursor = after.subList(0, Math.min(after.size(), pageSize));
      long from = (long) page * pageSize;
      List<Item> byOffset = from >= sorted.size() ? new ArrayList<Item>() : sorted.subList((int) from, (int) Math.min(sorted.size(), from + pageSize));
      if (byCursor.isEmpty()) break;
      cursorPages.add(ids(byCursor));
      offsetPages.add(ids(byOffset));
      cursor = byCursor.get(byCursor.size() - 1);
      if (byCursor.size() < pageSize) break;
    }
    Map<String, Integer> seen = new LinkedHashMap<>();
    for (Object p : offsetPages) for (Object id : (List<?>) p) seen.merge((String) id, 1, Integer::sum);
    List<String> dups = new ArrayList<>();
    for (Map.Entry<String, Integer> e : seen.entrySet()) if (e.getValue() > 1) dups.add(e.getKey());
    Collections.sort(dups);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("cursorPages", cursorPages);
    out.put("offsetPages", offsetPages);
    out.put("duplicatesWithOffset", new ArrayList<Object>(dups));
    return out;
  }
}
