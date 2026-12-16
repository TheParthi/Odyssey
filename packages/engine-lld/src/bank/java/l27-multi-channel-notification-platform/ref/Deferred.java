/** A notification held back until a time. */
public class Deferred {
  final Notification n;
  final long until;

  Deferred(Notification n, long until) {
    this.n = n;
    this.until = until;
  }
}
