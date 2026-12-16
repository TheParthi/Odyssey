public class WindowReturn implements ReturnPolicy {
  private final long days;

  WindowReturn(long days) {
    this.days = days;
  }

  public long closesOn(long lastDelivery) {
    return lastDelivery + days;
  }
}
