import java.util.ArrayDeque;
import java.util.Deque;

public class TicketType {
  // Tickets held or paid. Held tickets count, so two buyers can never pay for the same seat.
  long issued = 0;
  /** First come, first served. */
  final Deque<Hold> waitlist = new ArrayDeque<>();
  final TypeSpec spec;

  TicketType(TypeSpec spec) {
    this.spec = spec;
  }

  long available() {
    return spec.capacity - issued;
  }
}
