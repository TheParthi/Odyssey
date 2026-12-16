public class Slot {
  private final String name;
  private final long price;
  private long qty;

  Slot(String name, long price, long qty) {
    this.name = name;
    this.price = price;
    this.qty = qty;
  }

  public String name() { return name; }
  public long price() { return price; }
  public long qty() { return qty; }
  public void takeOne() { qty -= 1; }
}
