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
    // Maintenance requested during this yellow: the junction flashes red once the yellow ends.
    if (c.toFlash) {
      c.toFlash = false;
      return new FlashingState();
    }
    return new AllRedState(c.preempt != Controller.NONE ? c.preempt : (phase + 1) % c.phases.size());
  }
}
