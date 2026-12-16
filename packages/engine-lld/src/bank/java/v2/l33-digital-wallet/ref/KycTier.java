/** Limits that depend on how well the user is verified. */
public enum KycTier {
  BASIC("basic", 10000L, 5000, 12000),
  FULL("full", null, 50000, 200000);

  final String name;
  final Long maxBalance;
  final long dailyOut;
  final long monthlyOut;

  KycTier(String name, Long maxBalance, long dailyOut, long monthlyOut) {
    this.name = name;
    this.maxBalance = maxBalance;
    this.dailyOut = dailyOut;
    this.monthlyOut = monthlyOut;
  }

  /** The tier with this name, or null when there is none. */
  static KycTier named(String name) {
    for (KycTier t : values()) if (t.name.equals(name)) return t;
    return null;
  }

  public boolean capExceeded(long balance) {
    return maxBalance != null && balance > maxBalance;
  }

  public boolean overDaily(long total) {
    return total > dailyOut;
  }

  public boolean overMonthly(long total) {
    return total > monthlyOut;
  }
}
