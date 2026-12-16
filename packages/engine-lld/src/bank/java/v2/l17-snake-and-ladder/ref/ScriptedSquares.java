/** The random source for portals, injected (scripted here) so every game can be replayed exactly. */
public class ScriptedSquares {
  private double next = 0;
  private boolean loaded = false;

  void set(double square) {
    next = square;
    loaded = true;
  }

  double pick() {
    if (!loaded) throw new IllegalArgumentException("No portal value loaded");
    loaded = false;
    return next;
  }
}
