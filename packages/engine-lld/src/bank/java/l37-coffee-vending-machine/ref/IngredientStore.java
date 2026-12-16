import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class IngredientStore {
  private final Map<String, Long> units = new LinkedHashMap<>();

  long have(String ing) {
    Long n = units.get(ing);
    return n == null ? 0 : n;
  }

  void add(String ing, long n) {
    units.put(ing, have(ing) + n);
  }

  void take(List<Need> needs) {
    for (Need x : needs) units.put(x.ingredient, have(x.ingredient) - x.units);
  }

  List<String> names() {
    List<String> out = new ArrayList<>(units.keySet());
    Collections.sort(out);
    return out;
  }
}
