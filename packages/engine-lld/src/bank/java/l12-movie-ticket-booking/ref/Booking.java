import java.util.Collections;
import java.util.List;

public class Booking {
  private final String id;
  private final String user;
  private final String showId;
  private final List<String> seatIds;
  private final long amount;
  private boolean cancelled = false;

  Booking(String id, String user, String showId, List<String> seatIds, long amount) {
    this.id = id;
    this.user = user;
    this.showId = showId;
    this.seatIds = seatIds;
    this.amount = amount;
  }

  public String id() { return id; }
  public String user() { return user; }
  public String showId() { return showId; }
  public List<String> seatIds() { return Collections.unmodifiableList(seatIds); }
  public long amount() { return amount; }
  public boolean isCancelled() { return cancelled; }
  void cancel() { cancelled = true; }
}
