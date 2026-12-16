public class Account {
  final String id;
  private KycTier tier;
  private String tierName;

  Account(String id, KycTier tier, String tierName) {
    this.id = id;
    setTier(tier, tierName);
  }

  void setTier(KycTier t, String name) {
    tier = t;
    tierName = name;
  }

  KycTier tier() {
    if (tier == null) throw new IllegalArgumentException("Unknown KYC tier " + tierName);
    return tier;
  }

  /** Would this balance break the tier's cap? */
  public boolean exceedsCap(long balance) {
    return tier().capExceeded(balance);
  }
}
