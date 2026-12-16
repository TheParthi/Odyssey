/** What a subscription tier allows. null means "no limit" / "no ads". */
public interface Tier {
  String name();

  Long skipsPerSession();

  Long adEvery();

  /** The shared family plan, or null for tiers that have none. */
  default FamilyPlan plan() {
    return null;
  }
}
