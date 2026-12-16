// Planted bug: the score is the raw dot product, not normalised by the vector lengths.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-047 Cosine nearest neighbours: score by cosine similarity, highest first, ties by id. */
public final class Solution {
  static double norm(List<Object> v) {
    double s = 0;
    for (Object x : v) s += Json.num(x) * Json.num(x);
    return Math.sqrt(s);
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> query = Json.list(in.get("query"));
    double qn = norm(query);
    if (qn == 0) throw new IllegalArgumentException("The query vector is all zeros; cosine similarity is undefined");
    double k = Json.num(in.get("k"));
    if (k != Math.rint(k) || k < 1) throw new IllegalArgumentException("k must be a whole number ≥ 1");
    List<Object[]> scored = new ArrayList<>();
    for (Object o : Json.list(in.get("items"))) {
      Map<String, Object> item = Json.map(o);
      String id = Json.str(item.get("id"));
      List<Object> vector = Json.list(item.get("vector"));
      if (vector.size() != query.size()) throw new IllegalArgumentException(id + ": dimension " + vector.size() + " ≠ query dimension " + query.size());
      double vn = norm(vector);
      if (vn == 0) throw new IllegalArgumentException(id + " is all zeros");
      double dot = 0;
      for (int i = 0; i < vector.size(); i++) dot += Json.num(vector.get(i)) * Json.num(query.get(i));
      scored.add(new Object[] {id, dot / qn});
    }
    scored.sort((a, b) -> {
      int c = Double.compare((Double) b[1], (Double) a[1]);
      return c != 0 ? c : ((String) a[0]).compareTo((String) b[0]);
    });
    List<Object> out = new ArrayList<>();
    for (int i = 0; i < scored.size() && i < k; i++) {
      Map<String, Object> r = new LinkedHashMap<>();
      r.put("id", scored.get(i)[0]);
      r.put("score", scored.get(i)[1]);
      out.add(r);
    }
    return out;
  }
}
