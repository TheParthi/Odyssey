/** Charity auctions close exactly on time: a late bid never moves the close. */
public class NoExtension implements ExtensionPolicy {
  public long newClose(long closesAt, long bidAt) {
    return closesAt;
  }
}
