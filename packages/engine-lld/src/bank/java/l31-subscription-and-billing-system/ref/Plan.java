public class Plan {
  final String id;
  final long price;

  Plan(String id, long price) {
    this.id = id;
    this.price = price;
  }

  public boolean costsMoreThan(Plan other) {
    return price > other.price;
  }
}
