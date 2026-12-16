/** Electric cars get the first hour free: a decorator around another fee policy. */
public class EvFirstHourFree implements FeePolicy {
  private final HourlyFee inner;

  EvFirstHourFree(HourlyFee inner) {
    this.inner = inner;
  }

  public long fee(Ticket ticket, long outAt) {
    long full = inner.fee(ticket, outAt);
    if (!ticket.isElectric()) return full;
    return Math.max(0, full - inner.perHour(ticket.type()));
  }

  public long lostFee() {
    return inner.lostFee();
  }
}
