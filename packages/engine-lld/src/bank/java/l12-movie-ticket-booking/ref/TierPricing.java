public class TierPricing {
  long price(Seat seat) {
    return seat.tier() == Seat.Tier.PREMIUM ? 250 : 150;
  }
}
