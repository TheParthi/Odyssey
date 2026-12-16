/** One line of an allocation: this many units from this warehouse. */
public class Allocation {
  final Warehouse warehouse;
  final long qty;

  Allocation(Warehouse warehouse, long qty) {
    this.warehouse = warehouse;
    this.qty = qty;
  }
}
