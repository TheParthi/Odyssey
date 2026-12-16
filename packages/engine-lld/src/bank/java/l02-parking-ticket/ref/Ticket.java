public class Ticket {
  private boolean closed = false;
  private final String id;
  private final String plate;
  private final String type;
  private final long inAt;

  Ticket(String id, String plate, String type, long inAt) {
    this.id = id;
    this.plate = plate;
    this.type = type;
    this.inAt = inAt;
  }

  public String id() { return id; }
  public String plate() { return plate; }
  public String type() { return type; }
  public long inAt() { return inAt; }
  public boolean isClosed() { return closed; }
  void close() { closed = true; }
}
