import java.util.ArrayList;
import java.util.List;

public class Controller {
  /** Stands in for JavaScript's Infinity: a state that lasts until something changes it. */
  static final long INFINITY = Long.MAX_VALUE;
  static final int NONE = -1;

  final List<Phase> phases;
  final long allRed;
  /** Seconds of the pedestrian phase after each cycle; 0 for none. */
  final long walk;
  private long now = 0;
  int preempt = NONE;
  /** Maintenance was requested during a yellow: flash red once that yellow ends. */
  boolean toFlash = false;
  private SignalState state;
  private long left;

  Controller(List<Op> specs, long allRed, boolean allRedWhole, double walk) {
    if (walk != Math.floor(walk) || Double.isInfinite(walk) || walk < 0) throw new IllegalArgumentException("Walk must be a whole number of seconds");
    this.walk = (long) walk;
    if (specs.size() < 2) throw new IllegalArgumentException("A junction needs at least two phases");
    this.phases = new ArrayList<>();
    for (Op p : specs) {
      if (!p.has("green") || !p.has("yellow") || !isNumber(p, "green") || !isNumber(p, "yellow") || !p.isWhole("green") || p.num("green") < 1 || !p.isWhole("yellow") || p.num("yellow") < 1) {
        throw new IllegalArgumentException("Green and yellow must be positive whole seconds");
      }
      phases.add(new Phase(p.str("name"), p.num("green"), p.num("yellow")));
    }
    if (!allRedWhole || allRed < 0) throw new IllegalArgumentException("All-red must be a whole number of seconds");
    this.allRed = allRed;
    this.state = new GreenState(0);
    this.left = state.duration(this);
  }

  private static boolean isNumber(Op o, String key) {
    Object v = o.raw(key);
    return v instanceof Long || v instanceof Double;
  }

  Phase phase(int i) {
    if (i < 0 || i >= phases.size()) throw new IllegalArgumentException("No phase " + i);
    return phases.get(i);
  }

  private int index(String name) {
    for (int i = 0; i < phases.size(); i++) if (phases.get(i).name.equals(name)) return i;
    throw new IllegalArgumentException("Unknown phase " + name);
  }

  private String label() {
    return state.label(this);
  }

  String tick(long seconds, boolean whole) {
    if (!whole || seconds < 0) throw new IllegalArgumentException("Seconds must be a whole number of at least 0");
    List<String> changes = new ArrayList<>();
    long rest = seconds;
    while (left != INFINITY && rest >= left) {
      rest -= left;
      now += left;
      enter(state.next(this));
      String held = left == INFINITY && state instanceof GreenState ? " (held)" : "";
      changes.add("t=" + now + " " + label() + held);
    }
    if (left != INFINITY) left -= rest;
    now += rest;
    return changes.isEmpty() ? "no change (t=" + now + ")" : String.join("; ", changes);
  }

  String status() {
    if (state instanceof FlashingState) return "t=" + now + ": flashing red";
    if (left == INFINITY) return "t=" + now + ": " + label() + " (held for emergency)";
    return "t=" + now + ": " + label() + " (" + left + " s left)";
  }

  String emergency(String name) {
    int target = index(name);
    if (state instanceof FlashingState || toFlash) return "refused: signal is in maintenance";
    if (preempt != NONE) return "refused: emergency for " + phase(preempt).name + " already active";
    preempt = target;
    if (state instanceof GreenState) {
      if (((GreenState) state).phase == target) {
        left = INFINITY;
        return "emergency for " + name + ": " + name + " green held";
      }
      // Cut the current green short, but never skip yellow: drivers need the warning.
      enter(new YellowState(((GreenState) state).phase));
      return "emergency for " + name + ": t=" + now + " " + label();
    }
    return "emergency for " + name + ": " + name + " green after " + label();
  }

  String clear() {
    if (preempt == NONE) return "refused: no emergency active";
    preempt = NONE;
    if (state instanceof GreenState && left == INFINITY) {
      left = state.duration(this);
      return "emergency cleared at t=" + now + ": " + label() + " for " + left + " s";
    }
    return "emergency cleared at t=" + now;
  }

  String flash(boolean on) {
    if (on) {
      if (state instanceof FlashingState || toFlash) return "refused: already in maintenance";
      preempt = NONE;
      // Never skip yellow: a green ends through yellow, and the junction flashes red after it.
      if (state instanceof GreenState) enter(new YellowState(((GreenState) state).phase));
      if (state instanceof YellowState) {
        toFlash = true;
        return "t=" + now + " " + label() + " (entering maintenance)";
      }
      enter(new FlashingState());
      return "t=" + now + " " + label() + " (maintenance)";
    }
    if (toFlash) {
      toFlash = false;
      return "t=" + now + " maintenance cancelled: " + label();
    }
    if (!(state instanceof FlashingState)) return "refused: not in maintenance";
    // Leave through an all-red gap: no direction goes green straight from flashing red.
    enter(new AllRedState(0));
    return "t=" + now + " " + label() + " (leaving maintenance)";
  }

  private void enter(SignalState s) {
    state = s;
    left = s.duration(this);
  }
}
