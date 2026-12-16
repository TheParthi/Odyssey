// Planted bug: the demand check looks only at tickets issued before the hold, so a multi-ticket hold that crosses 80% pays the old price for all of it.
/** Once 80% of a type is issued, each further ticket costs 10% more (rounded) than the inner pricing says. */
public class DemandPricing implements PricingPolicy {
  private final PricingPolicy inner;

  DemandPricing(PricingPolicy inner) {
    this.inner = inner;
  }

  public long price(TicketType type, long qty) {
    long total = 0;
    for (long i = 0; i < qty; i += 1) {
      TicketType probe = new TicketType(type.spec);
      probe.issued = type.issued + i;
      long base = inner.price(probe, 1);
      total += type.issued * 5 >= type.spec.capacity * 4 ? Math.round(base * 1.1) : base;
    }
    return total;
  }
}
