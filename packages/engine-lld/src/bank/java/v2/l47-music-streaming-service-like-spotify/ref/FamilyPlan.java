public class FamilyPlan {
  final String name;
  private long skipsUsed = 0;

  FamilyPlan(String name) {
    this.name = name;
  }

  // The whole family shares one pool; starting a playlist does not refill it.
  boolean takeSkip() {
    if (skipsUsed >= FamilyTier.SHARED_SKIPS) return false;
    skipsUsed += 1;
    return true;
  }
}
