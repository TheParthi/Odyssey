public class PremiumTier implements Tier {
  public String name() {
    return "premium";
  }

  public Long skipsPerSession() {
    return null;
  }

  public Long adEvery() {
    return null;
  }
}
