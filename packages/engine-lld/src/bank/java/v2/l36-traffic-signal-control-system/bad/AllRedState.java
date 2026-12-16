// Planted bug: the walk phase is entered after every all-red, not only after the last phase of the cycle.
// A short all-red gap clears the junction before the next direction moves.
public class AllRedState implements SignalState {
  final int upcoming;

  AllRedState(int upcoming) {
    this.upcoming = upcoming;
  }

  public String describe() {
    return "all red";
  }

  public long duration(Controller c) {
    return c.allRed;
  }

  public SignalState next(Controller c) {
    // The cycle has ended when the upcoming phase is the first one again: pedestrians cross then.
    if (c.preempt == Controller.NONE && c.walk > 0) return new WalkState();
    return new GreenState(c.preempt != Controller.NONE ? c.preempt : upcoming);
  }
}
