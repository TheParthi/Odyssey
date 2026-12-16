/** Decides the closing time after a bid. */
public interface ExtensionPolicy {
  long newClose(long closesAt, long bidAt);
}
