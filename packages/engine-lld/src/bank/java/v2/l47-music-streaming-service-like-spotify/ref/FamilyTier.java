/** A family member's tier: no per-session limit and no ads, but skips come from the shared plan. */
public class FamilyTier implements Tier {
  static final long SHARED_SKIPS = 3;
  private final FamilyPlan plan;

  FamilyTier(FamilyPlan plan) {
    this.plan = plan;
  }

  public String name() {
    return "family " + plan.name;
  }

  public Long skipsPerSession() {
    return null;
  }

  public Long adEvery() {
    return null;
  }

  @Override
  public FamilyPlan plan() {
    return plan;
  }
}
