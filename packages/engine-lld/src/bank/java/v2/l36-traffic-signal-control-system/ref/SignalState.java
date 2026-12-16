// State pattern: each signal state knows how long it lasts and what comes next.
public interface SignalState {
  String describe();

  /** What the status line calls this state; green and yellow name their phase. */
  default String label(Controller c) {
    return describe();
  }

  /** Seconds this state lasts; Controller.INFINITY when it lasts until something changes it. */
  long duration(Controller c);

  SignalState next(Controller c);
}
