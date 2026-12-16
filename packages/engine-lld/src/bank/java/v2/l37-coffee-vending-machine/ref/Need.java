/** One ingredient a drink needs, and how many units. */
public class Need {
  final String ingredient;
  final long units;

  Need(String ingredient, long units) {
    this.ingredient = ingredient;
    this.units = units;
  }
}
