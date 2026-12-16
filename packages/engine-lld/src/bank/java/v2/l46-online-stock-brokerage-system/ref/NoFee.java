public class NoFee implements FeePolicy {
  public long charge(long proceeds) {
    return 0;
  }
}
