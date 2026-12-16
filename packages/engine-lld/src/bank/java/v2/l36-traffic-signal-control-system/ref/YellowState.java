public class YellowState implements SignalState {
  final int phase;

  YellowState(int phase) {
    this.phase = phase;
  }

  public String describe() {
    return "yellow";
  }

  @Override
  public String label(Controller c) {
    return c.phase(phase).name + " " + describe();
  }

  public long duration(Controller c) {
    return c.phase(phase).yellow;
  }

  public SignalState next(Controller c) {
    return new AllRedState(c.preempt != Controller.NONE ? c.preempt : (phase + 1) % c.phases.size());
  }
}
