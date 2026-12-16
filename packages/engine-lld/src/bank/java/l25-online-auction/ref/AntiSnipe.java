public class AntiSnipe implements ExtensionPolicy {
  private final long window;

  AntiSnipe(long window) {
    this.window = window;
  }

  public long newClose(long closesAt, long bidAt) {
    return bidAt >= closesAt - window ? Math.max(closesAt, bidAt + window) : closesAt;
  }
}
