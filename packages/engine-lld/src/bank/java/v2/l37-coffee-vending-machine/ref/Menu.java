import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Supplier;

// Factory: builds a drink from the menu and wraps the requested add-ons in order.
public class Menu {
  private final Map<String, Supplier<Beverage>> drinks = new LinkedHashMap<>();
  private final Map<String, Function<Beverage, Beverage>> addons = new LinkedHashMap<>();

  Menu() {
    drinks.put("espresso", () -> new BaseDrink("espresso", 100, Arrays.asList(new Need("coffee", 1), new Need("water", 1))));
    drinks.put("latte", () -> new BaseDrink("latte", 150, Arrays.asList(new Need("coffee", 1), new Need("water", 1), new Need("milk", 2))));
    drinks.put("cappuccino", () -> new BaseDrink("cappuccino", 140, Arrays.asList(new Need("coffee", 1), new Need("water", 1), new Need("milk", 1))));
    addons.put("extra-shot", b -> new ExtraShot(b));
    addons.put("sugar", b -> new Sugar(b));
    addons.put("extra-milk", b -> new ExtraMilk(b));
    addons.put("oat-milk", b -> new SwapIngredient(b, "milk", "oat", "oat milk", 25));
  }

  Beverage build(String drink, List<String> wanted) {
    Supplier<Beverage> make = drinks.get(drink);
    if (make == null) throw new IllegalArgumentException("Unknown drink " + drink);
    Beverage b = make.get();
    for (String a : wanted) {
      Function<Beverage, Beverage> wrap = addons.get(a);
      if (wrap == null) throw new IllegalArgumentException("Unknown add-on " + a);
      b = wrap.apply(b);
    }
    return b;
  }
}
