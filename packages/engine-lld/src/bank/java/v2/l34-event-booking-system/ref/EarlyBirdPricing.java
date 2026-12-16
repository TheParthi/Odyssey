public class EarlyBirdPricing implements PricingPolicy {
  public long price(TicketType type, long qty) {
    long total = 0;
    for (long i = 0; i < qty; i += 1) total += type.issued + i < type.spec.early ? type.spec.earlyPrice : type.spec.price;
    return total;
  }
}
