import java.util.ArrayList;
import java.util.List;

// Decorator: wraps a beverage and adds a price and ingredients. Add-ons stack.
public abstract class AddOn implements Beverage {
  protected final Beverage inner;

  AddOn(Beverage inner) {
    this.inner = inner;
  }

  abstract String label();

  abstract long extraPrice();

  abstract Need extra();

  public String name() {
    return inner.name() + " + " + label();
  }

  public long price() {
    return inner.price() + extraPrice();
  }

  public List<Need> needs() {
    Need e = extra();
    List<Need> merged = new ArrayList<>(inner.needs());
    for (int i = 0; i < merged.size(); i++) {
      if (merged.get(i).ingredient.equals(e.ingredient)) {
        merged.set(i, new Need(e.ingredient, merged.get(i).units + e.units));
        return merged;
      }
    }
    merged.add(e);
    return merged;
  }
}
