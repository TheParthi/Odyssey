public class Seat {
  /** The fixed price tiers a seat can be in. */
  public enum Tier { REGULAR, PREMIUM }

  private final String id;
  private final Tier tier;
  private String bookedBy = null;
  private SeatHold hold = null;

  Seat(String id, Tier tier) {
    this.id = id;
    this.tier = tier;
  }

  public String id() { return id; }
  public Tier tier() { return tier; }
  void holdFor(SeatHold next) { hold = next; }
  void bookFor(String user) { bookedBy = user; }

  void release() {
    bookedBy = null;
    hold = null;
  }

  boolean isFree(long at) {
    return bookedBy == null && (hold == null || !hold.live(at));
  }
}
