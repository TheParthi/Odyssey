public class FreeTier implements Tier {
  public String name() {
    return "free";
  }

  public Long skipsPerSession() {
    return 2L;
  }

  public Long adEvery() {
    return 2L;
  }
}
