/** The request being served right now, if any; every record logged meanwhile carries its id. */
public class RequestScope {
  static final RequestScope SCOPE = new RequestScope();

  private String current = null;

  public String current() { return current; }

  public void begin(String id) {
    if (current != null) throw new IllegalArgumentException("Request " + current + " is still in progress");
    current = id;
  }

  public String end() {
    if (current == null) throw new IllegalArgumentException("No request in progress");
    String id = current;
    current = null;
    return id;
  }

  void reset() { current = null; }
}
