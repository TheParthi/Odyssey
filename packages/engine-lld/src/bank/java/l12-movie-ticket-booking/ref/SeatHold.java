import java.util.Collections;
import java.util.List;

public class SeatHold {
  private final String id;
  private final String user;
  private final String showId;
  private final List<String> seatIds;
  private final long expiresAt;
  private boolean confirmed = false;

  SeatHold(String id, String user, String showId, List<String> seatIds, long expiresAt) {
    this.id = id;
    this.user = user;
    this.showId = showId;
    this.seatIds = seatIds;
    this.expiresAt = expiresAt;
  }

  public String id() { return id; }
  public String user() { return user; }
  public String showId() { return showId; }
  public List<String> seatIds() { return Collections.unmodifiableList(seatIds); }
  public long expiresAt() { return expiresAt; }
  void confirm() { confirmed = true; }

  boolean live(long at) {
    return !confirmed && at < expiresAt;
  }
}
