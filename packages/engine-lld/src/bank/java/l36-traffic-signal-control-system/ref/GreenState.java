public class GreenState implements SignalState {
  final int phase;

  GreenState(int phase) {
    this.phase = phase;
  }

  public String describe() {
    return "green";
  }

  @Override
  public String label(Controller c) {
    return c.phase(phase).name + " " + describe();
  }

  public long duration(Controller c) {
    // An emergency vehicle's direction stays green until the emergency is cleared.
    return c.preempt == phase ? Controller.INFINITY : c.phase(phase).green;
  }

  public SignalState next(Controller c) {
    return new YellowState(phase);
  }
}
