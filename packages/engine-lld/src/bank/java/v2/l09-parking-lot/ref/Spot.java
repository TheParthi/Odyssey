public class Spot {
  private final String id;
  private final Sizes.Size size;
  private Vehicle vehicle = null;

  Spot(String id, Sizes.Size size) {
    this.id = id;
    this.size = size;
  }

  public String id() { return id; }
  public Sizes.Size size() { return size; }
  public boolean isFree() { return vehicle == null; }
  void occupy(Vehicle next) { vehicle = next; }
  void vacate() { vehicle = null; }

  public boolean fits(Vehicle candidate) {
    return vehicle == null && Sizes.rank(size) >= Sizes.rank(candidate.size());
  }
}
