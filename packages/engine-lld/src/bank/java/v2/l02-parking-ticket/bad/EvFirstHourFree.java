// Planted bug: the EV decorator takes the first hour off every car, not only electric ones.
/** Electric cars get the first hour free: a decorator around another fee policy. */
public class EvFirstHourFree implements FeePolicy {
  private final HourlyFee inner;

  EvFirstHourFree(HourlyFee inner) {
    this.inner = inner;
  }

  public long fee(Ticket ticket, long outAt) {
    long full = inner.fee(ticket, outAt);
    if (!ticket.type().equals("car")) return full;
    return Math.max(0, full - inner.perHour(ticket.type()));
  }

  public long lostFee() {
    return inner.lostFee();
  }
}
