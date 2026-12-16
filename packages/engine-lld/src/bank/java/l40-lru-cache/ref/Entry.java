public class Entry {
  String value;
  /** The time it expires, or -1 for never. */
  long expiresAt;

  Entry(String value, long expiresAt) {
    this.value = value;
    this.expiresAt = expiresAt;
  }

  boolean expired(long at) {
    return expiresAt != Cache.NEVER && at >= expiresAt;
  }
}
