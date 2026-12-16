import java.util.List;

public class Reservation {
  final String order;
  final Product product;
  final List<Allocation> lines;
  State state = State.HELD;

  /** A reservation is held until it is released or shipped; prints as its label. */
  enum State {
    HELD("held"), RELEASED("released"), SHIPPED("shipped");

    private final String label;

    State(String label) {
      this.label = label;
    }

    @Override
    public String toString() {
      return label;
    }
  }

  Reservation(String order, Product product, List<Allocation> lines) {
    this.order = order;
    this.product = product;
    this.lines = lines;
  }

  long total() {
    long s = 0;
    for (Allocation a : lines) s += a.qty;
    return s;
  }
}
