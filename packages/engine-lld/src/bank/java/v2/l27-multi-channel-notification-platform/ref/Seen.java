/** The first use of an idempotency key. */
public class Seen {
  final String id;
  final long at;

  Seen(String id, long at) {
    this.id = id;
    this.at = at;
  }
}
