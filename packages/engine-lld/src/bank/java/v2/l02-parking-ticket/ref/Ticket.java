public class Ticket {
  private boolean closed = false;
  private final String id;
  private final String plate;
  private final String type;
  private final long inAt;
  private final boolean electric;

  Ticket(String id, String plate, String type, long inAt, boolean electric) {
    this.id = id;
    this.plate = plate;
    this.type = type;
    this.inAt = inAt;
    this.electric = electric;
  }

  public String id() { return id; }
  public String plate() { return plate; }
  public String type() { return type; }
  public long inAt() { return inAt; }
  public boolean isElectric() { return electric; }
  public boolean isClosed() { return closed; }
  void close() { closed = true; }
}
