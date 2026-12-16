// Planted bug: the oat-milk swap adds oat but still uses the milk, so it is an addition, not a replacement.
import java.util.ArrayList;
import java.util.List;

// Decorator that replaces one ingredient with another (all of it, including earlier add-ons).
public class SwapIngredient extends AddOn {
  private final String from;
  private final String to;
  private final String text;
  private final long cost;

  SwapIngredient(Beverage inner, String from, String to, String text, long cost) {
    super(inner);
    this.from = from;
    this.to = to;
    this.text = text;
    this.cost = cost;
  }

  String label() {
    return text;
  }

  long extraPrice() {
    return cost;
  }

  /** A swap adds nothing of its own; it changes what the inner drink needs. */
  Need extra() {
    return new Need(to, 0);
  }

  public List<Need> needs() {
    List<Need> merged = new ArrayList<>();
    for (Need n : inner.needs()) {
      add(merged, n.ingredient, n.units);
      if (n.ingredient.equals(from)) add(merged, to, n.units);
    }
    return merged;
  }

  private static void add(List<Need> merged, String ingredient, long units) {
    for (int i = 0; i < merged.size(); i++) {
      if (merged.get(i).ingredient.equals(ingredient)) {
        merged.set(i, new Need(ingredient, merged.get(i).units + units));
        return;
      }
    }
    merged.add(new Need(ingredient, units));
  }
}
