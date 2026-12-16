import java.util.List;

public class BaseDrink implements Beverage {
  private final String drinkName;
  private final long cost;
  private final List<Need> recipe;

  BaseDrink(String drinkName, long cost, List<Need> recipe) {
    this.drinkName = drinkName;
    this.cost = cost;
    this.recipe = recipe;
  }

  public String name() {
    return drinkName;
  }

  public long price() {
    return cost;
  }

  public List<Need> needs() {
    return recipe;
  }
}
