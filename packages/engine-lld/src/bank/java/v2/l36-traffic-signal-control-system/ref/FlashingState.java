public class FlashingState implements SignalState {
  public String describe() {
    return "flashing red";
  }

  public long duration(Controller c) {
    return Controller.INFINITY;
  }

  public SignalState next(Controller c) {
    return this;
  }
}
