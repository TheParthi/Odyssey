// Every vehicle phase is red while pedestrians cross; then the cycle starts again.
public class WalkState implements SignalState {
  public String describe() {
    return "pedestrians walk";
  }

  public long duration(Controller c) {
    return c.walk;
  }

  public SignalState next(Controller c) {
    return new GreenState(c.preempt != Controller.NONE ? c.preempt : 0);
  }
}
