public class Hold {
  /** Where a request for tickets is. Prints in lower case. */
  enum State {
    HELD("held"), WAITLISTED("waitlisted"), PAID("paid"), REFUNDED("refunded"), EXPIRED("expired"), CANCELLED("cancelled");

    private final String label;

    State(String label) {
      this.label = label;
    }

    @Override
    public String toString() {
      return label;
    }
  }

  State state = State.HELD;
  long amount = 0;
  long until = 0;
  final String id;
  final String customer;
  final EventListing event;
  final TicketType type;
  final long qty;

  Hold(String id, String customer, EventListing event, TicketType type, long qty) {
    this.id = id;
    this.customer = customer;
    this.event = event;
    this.type = type;
    this.qty = qty;
  }

  boolean counts() {
    return state == State.HELD || state == State.PAID || state == State.WAITLISTED;
  }
}
