import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class CoffeeMachine {
  private final Menu menu;
  private final List<IngredientListener> listeners;
  private final IngredientStore store = new IngredientStore();

  CoffeeMachine(Menu menu, List<IngredientListener> listeners) {
    this.menu = menu;
    this.listeners = listeners;
  }

  String refill(String ing, long units, boolean whole) {
    if (!whole || units < 1) throw new IllegalArgumentException("Refill must be a positive whole number");
    store.add(ing, units);
    for (IngredientListener l : listeners) l.onRefill(ing, store.have(ing));
    return ing + ": " + store.have(ing);
  }

  String order(String drink, List<String> addons, long paid, boolean whole) {
    if (!whole || paid < 0) throw new IllegalArgumentException("Payment must be a whole number of at least 0");
    Beverage b = menu.build(drink, addons);
    if (paid < b.price()) return "refused: " + b.name() + " costs " + b.price() + "; " + paid + " returned";
    // Check every ingredient before touching any: a drink is made completely or not at all.
    for (Need x : b.needs()) {
      if (store.have(x.ingredient) < x.units) return "refused: not enough " + x.ingredient + " for " + drink + " (needs " + x.units + ", has " + store.have(x.ingredient) + "); " + paid + " returned";
    }
    store.take(b.needs());
    List<String> ings = new ArrayList<>();
    for (Need x : b.needs()) ings.add(x.ingredient);
    Collections.sort(ings);
    List<String> low = new ArrayList<>();
    for (String ing : ings) {
      for (IngredientListener l : listeners) {
        String w = l.onLevel(ing, store.have(ing));
        if (w != null) low.add(w);
      }
    }
    String head = b.name() + ": " + b.price() + ", paid " + paid + ", change " + (paid - b.price());
    return low.isEmpty() ? head : head + " | low: " + String.join(", ", low);
  }

  String stock() {
    List<String> names = store.names();
    if (names.isEmpty()) return "empty";
    List<String> parts = new ArrayList<>();
    for (String n : names) parts.add(n + " " + store.have(n));
    return String.join(", ", parts);
  }
}
