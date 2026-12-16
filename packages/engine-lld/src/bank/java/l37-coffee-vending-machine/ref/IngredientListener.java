public interface IngredientListener {
  /** A warning line, or null when there is nothing to say. */
  String onLevel(String ingredient, long units);

  void onRefill(String ingredient, long units);
}
