/** What a hold of qty tickets of a type costs. */
public interface PricingPolicy {
  long price(TicketType type, long qty);
}
