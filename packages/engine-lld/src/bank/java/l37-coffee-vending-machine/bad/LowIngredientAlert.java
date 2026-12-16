// Planted bug: the low-ingredient alert is never re-armed by a refill, so a second low period stays silent.
import java.util.LinkedHashSet;
import java.util.Set;

// Alerts once when an ingredient drops below 2 units; refilling re-arms it.
public class LowIngredientAlert implements IngredientListener {
  private final Set<String> alerted = new LinkedHashSet<>();

  public String onLevel(String ingredient, long units) {
    if (units >= 2 || alerted.contains(ingredient)) return null;
    alerted.add(ingredient);
    return ingredient + " " + units + " left";
  }

  // A refill to 2 or more re-arms the warning; a refill that is still low does not warn by itself.
  public void onRefill(String ingredient, long units) {
  }
}
