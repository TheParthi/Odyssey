/** Every started hour is charged, with a minimum of one hour. */
public class HourlyFee implements FeePolicy {
  private long perHour(String type) {
    if (type.equals("car")) return 20;
    if (type.equals("bike")) return 10;
    if (type.equals("truck")) return 50;
    throw new IllegalArgumentException("Unknown vehicle type " + type);
  }

  public long fee(Ticket ticket, long outAt) {
    long minutes = outAt - ticket.inAt();
    long hours = Math.max(1, (minutes + 59) / 60);
    return hours * perHour(ticket.type());
  }

  public long lostFee() {
    return 200;
  }
}
