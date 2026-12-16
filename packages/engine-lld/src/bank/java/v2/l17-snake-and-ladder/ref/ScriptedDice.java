/** The dice is injected (a scripted one here), so every game can be replayed exactly. */
public class ScriptedDice {
  private long next = 0;
  private boolean loaded = false;

  void set(double value) {
    if (value != Math.floor(value) || value < 1 || value > 6) throw new IllegalArgumentException("Dice shows 1 to 6");
    next = (long) value;
    loaded = true;
  }

  long roll() {
    if (!loaded) throw new IllegalArgumentException("No dice value loaded");
    loaded = false;
    return next;
  }
}
